import {
  Controller,
  Post,
  Delete,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { UploadsService } from './uploads.service';
import { UploadFolder, DeleteFileDto } from './dto';
import { JwtAuthGuard } from '../../common/guards';
import { CurrentUser } from '../../common/decorators';

@ApiTags('Uploads')
@Controller('uploads')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('image')
  @ApiOperation({ summary: 'Subir una imagen' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        folder: { type: 'string', enum: Object.values(UploadFolder) },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @Query('folder') folder: UploadFolder,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadsService.uploadImage(file, folder || UploadFolder.LISTINGS, userId);
  }

  @Post('images')
  @ApiOperation({ summary: 'Subir múltiples imágenes (max 10)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
        folder: { type: 'string', enum: Object.values(UploadFolder) },
      },
    },
  })
  @UseInterceptors(FilesInterceptor('files', 10))
  uploadImages(
    @UploadedFiles() files: Express.Multer.File[],
    @Query('folder') folder: UploadFolder,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadsService.uploadImages(files, folder || UploadFolder.LISTINGS, userId);
  }

  @Post('document')
  @ApiOperation({ summary: 'Subir un documento' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        folder: { type: 'string', enum: Object.values(UploadFolder) },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  uploadDocument(
    @UploadedFile() file: Express.Multer.File,
    @Query('folder') folder: UploadFolder,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadsService.uploadDocument(file, folder || UploadFolder.DOCUMENTS, userId);
  }

  @Delete()
  @ApiOperation({ summary: 'Eliminar un archivo' })
  deleteFile(@Body() dto: DeleteFileDto) {
    return this.uploadsService.deleteFile(dto.fileUrl);
  }
}
