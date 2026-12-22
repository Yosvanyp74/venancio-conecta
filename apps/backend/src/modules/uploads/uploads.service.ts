import { uploadPathOf } from '../../common/utils/upload-urls';
import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UploadFolder } from './dto';
import { optimizeImage, thumbnailPathOf } from './image-optimizer';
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
export const MAX_IMAGE_SIZE = 12 * 1024 * 1024; // 12MB
export const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024; // 10MB

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);
  private uploadsDir: string;

  constructor(
    private readonly prisma: PrismaService,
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
    this.validateFolder(folder);
    this.validateImage(file);
    return this.saveImage(file, folder);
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

    this.validateFolder(folder);
    files.forEach((file) => this.validateImage(file));

    // De una en una: descomprimir varias fotos grandes a la vez gastaría mucha memoria.
    const results: { url: string; filename: string }[] = [];
    for (const file of files) results.push(await this.saveImage(file, folder));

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
    this.validateFolder(folder);
    return this.saveFile(file, folder, userId);
  }

  async deleteFile(fileUrl: string): Promise<void> {
    const uploadPath = uploadPathOf(fileUrl);
    const filePath = uploadPath && path.resolve(this.uploadsDir, uploadPath.replace(/^\/uploads\//, ''));
    // Nunca salir de la carpeta de subidas (p. ej. /uploads/../.env).
    if (!filePath || !filePath.startsWith(this.uploadsDir + path.sep)) {
      throw new BadRequestException('Archivo inválido');
    }
    try {
      const thumbnail = thumbnailPathOf(uploadPath);
      if (thumbnail) await fs.rm(path.join(this.uploadsDir, thumbnail.replace(/^\/uploads\//, '')), { force: true });
      await fs.unlink(filePath);
    } catch (error) {
      // Que ya no exista no es un fallo.
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  // Llega por la URL: sin esto, `?folder=../..` escribiría fuera de uploads.
  private validateFolder(folder: UploadFolder) {
    if (!Object.values(UploadFolder).includes(folder)) {
      throw new BadRequestException('Carpeta no válida');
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

  private async saveImage(
    file: Express.Multer.File,
    folder: UploadFolder,
  ): Promise<{ url: string; filename: string }> {
    let optimized: Awaited<ReturnType<typeof optimizeImage>>;
    try {
      optimized = await optimizeImage(file.buffer, folder === UploadFolder.LISTINGS);
    } catch (error) {
      this.logger.warn(`Imagen rechazada (${file.originalname}): ${(error as Error).message}`);
      throw new BadRequestException('La imagen está dañada o no se puede procesar');
    }

    const filename = `${Date.now()}-${crypto.randomBytes(16).toString('hex')}.webp`;
    const url = `/uploads/${folder}/${filename}`;
    try {
      await fs.writeFile(path.join(this.uploadsDir, folder, filename), optimized.image);
      const thumbnail = thumbnailPathOf(url);
      if (thumbnail && optimized.thumbnail) {
        await fs.writeFile(path.join(this.uploadsDir, folder, path.basename(thumbnail)), optimized.thumbnail);
      }
    } catch (error) {
      this.logger.error('No se pudo guardar la imagen', (error as Error).stack);
      throw new InternalServerErrorException('Error al subir el archivo');
    }
    // Solo la ruta: UploadUrlsInterceptor antepone la dirección al responder.
    return { url, filename };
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

      // Solo la ruta: UploadUrlsInterceptor antepone la dirección al responder.
      return { url: `/uploads/${folder}/${filename}`, filename };
    } catch (error) {
      throw new InternalServerErrorException('Error al subir el archivo');
    }
  }
}
