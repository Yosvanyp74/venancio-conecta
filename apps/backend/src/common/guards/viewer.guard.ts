import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Para listados @Public() que cambian un poco según quién mira.
 * Nunca rechaza: con un token vencido o inválido se ve lo mismo que un visitante.
 */
@Injectable()
export class ViewerGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    if (!context.switchToHttp().getRequest().headers.authorization) return true;
    return super.canActivate(context);
  }

  handleRequest<TUser>(_err: Error | null, user: TUser): TUser {
    return (user || undefined) as TUser;
  }
}
