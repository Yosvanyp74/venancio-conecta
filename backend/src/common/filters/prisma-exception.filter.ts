import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

/**
 * Filtro para manejar excepciones de Prisma
 * Transforma errores de base de datos en respuestas HTTP amigables
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Error en la base de datos';

    switch (exception.code) {
      // Unique constraint violation
      case 'P2002': {
        status = HttpStatus.CONFLICT;
        const fields = (exception.meta?.target as string[]) || [];
        message = `El valor de ${fields.join(', ')} ya existe`;
        break;
      }

      // Record not found
      case 'P2025':
        status = HttpStatus.NOT_FOUND;
        message = 'Registro no encontrado';
        break;

      // Foreign key constraint failure
      case 'P2003':
        status = HttpStatus.BAD_REQUEST;
        message = 'Referencia a un registro que no existe';
        break;

      // Required relation violation
      case 'P2014':
        status = HttpStatus.BAD_REQUEST;
        message = 'Violación de relación requerida';
        break;

      default:
        this.logger.error(
          `Prisma error ${exception.code}: ${exception.message}`,
        );
        break;
    }

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      message,
      error: exception.code,
    });
  }
}
