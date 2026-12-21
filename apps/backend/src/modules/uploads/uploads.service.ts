import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { UploadFolder } from './dto';
import * as crypto from 'crypto';
import * as path from 'path';
import * as fs from 'fs/promises';

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
];
const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.heif'];
const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const MAX_IMAGE_SIZE = 12 * 1024 * 1024; // 12MB
const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024; // 10MB

@Injectable()
export class UploadsService {
  private uploadsDir: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    this.uploadsDir = path.join(process.cwd(), 'uploads');
    this.ensureUploadDirs();
  }

  private async ensureUploadDirs() {
    const folders = Object.values(UploadFolder);
    for (const folder of folders) {
      const dir = path.join(this.uploadsDir, folder);
      await fs.mkdir(dir, { recursive: true }).catch(() => {});
    }
  }

  async uploadImage(
    file: Express.Multer.File,
    folder: UploadFolder,
    userId: string,
  ): Promise<{ url: string; filename: string }> {
    this.validateImage(file);
    return this.saveFile(file, folder, userId);
  }

  async uploadImages(
    files: Express.Multer.File[],
    folder: UploadFolder,
    userId: string,
  ): Promise<{ urls: string[]; filenames: string[] }> {
    if (!files || files.length === 0) {
      throw new BadRequestException('No se proporcionaron archivos');
    }
    if (files.length > 10) {
      throw new BadRequestException('Máximo 10 imágenes por carga');
    }

    files.forEach((file) => this.validateImage(file));

    const results = await Promise.all(
      files.map((file) => this.saveFile(file, folder, userId)),
    );

    return {
      urls: results.map((r) => r.url),
      filenames: results.map((r) => r.filename),
    };
  }

  async uploadDocument(
    file: Express.Multer.File,
    folder: UploadFolder,
    userId: string,
  ): Promise<{ url: string; filename: string }> {
    this.validateDocument(file);
    return this.saveFile(file, folder, userId);
  }

  async deleteFile(fileUrl: string): Promise<void> {
    try {
      // Extract relative path from URL
      const baseUrl = this.config.get<string>('APP_URL', 'http://localhost:3001');
      const relativePath = fileUrl.replace(`${baseUrl}/uploads/`, '');
      const filePath = path.join(this.uploadsDir, relativePath);

      await fs.access(filePath);
      await fs.unlink(filePath);
    } catch {
      // File might not exist, silently ignore
    }
  }

  private validateImage(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No se proporcionó archivo');
    }

    const extension = path.extname(file.originalname || '').toLowerCase();
    const hasAllowedMime = ALLOWED_IMAGE_TYPES.includes(file.mimetype);
    const hasAllowedExtension = ALLOWED_IMAGE_EXTENSIONS.includes(extension);

    if (!hasAllowedMime && !hasAllowedExtension) {
      throw new BadRequestException(
        `Tipo de archivo no permitido. Tipos permitidos: ${ALLOWED_IMAGE_TYPES.join(', ')}`,
      );
    }
    if (file.size > MAX_IMAGE_SIZE) {
      throw new BadRequestException(
        `El archivo excede el tamaño máximo de ${MAX_IMAGE_SIZE / 1024 / 1024}MB`,
      );
    }
  }

  private validateDocument(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No se proporcionó archivo');
    }
    if (!ALLOWED_DOCUMENT_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        `Tipo de documento no permitido. Tipos permitidos: PDF, DOC, DOCX`,
      );
    }
    if (file.size > MAX_DOCUMENT_SIZE) {
      throw new BadRequestException(
        `El archivo excede el tamaño máximo de ${MAX_DOCUMENT_SIZE / 1024 / 1024}MB`,
      );
    }
  }

  private async saveFile(
    file: Express.Multer.File,
    folder: UploadFolder,
    userId: string,
  ): Promise<{ url: string; filename: string }> {
    try {
      const ext = path.extname(file.originalname);
      const hash = crypto.randomBytes(16).toString('hex');
      const filename = `${Date.now()}-${hash}${ext}`;
      const filePath = path.join(this.uploadsDir, folder, filename);

      await fs.writeFile(filePath, file.buffer);

      const baseUrl = this.config.get<string>('APP_URL', 'http://localhost:3001');
      const url = `${baseUrl}/uploads/${folder}/${filename}`;

      return { url, filename };
    } catch (error) {
      throw new InternalServerErrorException('Error al subir el archivo');
    }
  }
}
