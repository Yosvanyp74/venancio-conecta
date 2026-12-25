import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { MailService } from './mail.service';

/** Va detrás de `JwtAuthGuard`: para publicar hay que confirmar el correo, salvo que el servidor no pueda enviarlos. */
@Injectable()
export class VerifiedEmailGuard implements CanActivate {
  constructor(private readonly mail: MailService) {}

  canActivate(context: ExecutionContext): boolean {
    const user = context.switchToHttp().getRequest().user;
    if (this.mail.enabled && !user?.emailVerified) throw new ForbiddenException('Confirma tu correo antes de publicar');
    return true;
  }
}
