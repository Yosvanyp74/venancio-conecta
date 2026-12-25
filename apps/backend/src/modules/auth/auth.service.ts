import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  HttpException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { resolveLanguage, SupportedLanguage } from '../../common/utils/language';
import { MailService } from '../mail/mail.service';
import { CODE_MINUTES, EmailCodesService } from '../mail/email-codes.service';
import { passwordChangedMail, resetCodeMail, verifyCodeMail } from '../mail/mail-templates';
import { JwtPayload } from '../../common/interfaces';
import { BCRYPT_ROUNDS, PHONE_OTP_EXPIRY, MAX_LOGIN_ATTEMPTS } from '../../common/constants';
import {
  RegisterDto,
  LoginDto,
  RefreshTokenDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  VerifyEmailDto,
  VerifyPhoneDto,
} from './dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
    private readonly mail: MailService,
    private readonly codes: EmailCodesService,
  ) {}

  // ──────────────────────────────────────────
  // REGISTRO
  // ──────────────────────────────────────────
  async register(dto: RegisterDto, language: SupportedLanguage = 'pt') {
    // Verificar si el email ya está en uso
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictException('El email ya está registrado');
    }

    // Invitación de equipo: el token debe existir, estar vigente y ser para este email
    let invitation: { id: string; role: any } | null = null;
    if (dto.inviteToken) {
      invitation = await this.prisma.teamInvitation.findFirst({
        where: {
          token: dto.inviteToken,
          email: dto.email.toLowerCase(),
          acceptedAt: null,
          expiresAt: { gt: new Date() },
        },
        select: { id: true, role: true },
      });
      if (!invitation) {
        throw new BadRequestException('La invitación no es válida o ya venció');
      }
    }

    // Hash de la contraseña
    const hashedPassword = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    // Crear usuario
    const user = await this.prisma.user.create({
      data: {
        ...(invitation ? { role: invitation.role } : {}),
        email: dto.email.toLowerCase(),
        password: hashedPassword,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        city: dto.city,
        state: dto.state,
        language,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    if (invitation) {
      await this.prisma.teamInvitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      });
    }

    // El registro no espera al correo: si no llega, se pide otro código.
    if (this.mail.available) {
      const code = await this.codes.issue('verify', user.id);
      this.mail.sendInBackground(user.email, verifyCodeMail(code, CODE_MINUTES.verify, language));
    }

    // Generar tokens JWT
    const tokens = await this.generateTokens({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user,
      ...tokens,
    };
  }

  // ──────────────────────────────────────────
  // LOGIN
  // ──────────────────────────────────────────
  async login(dto: LoginDto) {
    // Verificar intentos de login
    const attemptsKey = `login_attempts:${dto.email.toLowerCase()}`;
    const attempts = await this.redisService.get<string>(attemptsKey);

    if (attempts && parseInt(attempts) >= MAX_LOGIN_ATTEMPTS) {
      throw new BadRequestException(
        'Demasiados intentos de login. Intenta de nuevo en 15 minutos.',
      );
    }

    // Validar credenciales
    const user = await this.validateUser(dto.email, dto.password);
    if (!user) {
      // Incrementar intentos fallidos
      const currentAttempts = attempts ? parseInt(attempts) + 1 : 1;
      await this.redisService.set(attemptsKey, currentAttempts.toString(), 900); // 15 min
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // Limpiar intentos de login
    await this.redisService.del(attemptsKey);

    // Actualizar lastLoginAt
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Generar tokens
    const tokens = await this.generateTokens({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        status: user.status,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
        avatar: user.avatar,
      },
      ...tokens,
    };
  }

  // ──────────────────────────────────────────
  // VALIDAR USUARIO (para estrategia local)
  // ──────────────────────────────────────────
  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user || user.deletedAt) {
      return null;
    }

    if (user.status === 'SUSPENDED' || user.status === 'BANNED') {
      throw new UnauthorizedException('Tu cuenta ha sido suspendida o baneada');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    return user;
  }

  // ──────────────────────────────────────────
  // REFRESH TOKEN
  // ──────────────────────────────────────────
  async refreshToken(dto: RefreshTokenDto) {
    try {
      // Verificar refresh token
      const payload = this.jwtService.verify(dto.refreshToken, {
        secret: this.configService.get<string>('jwt.refreshSecret') || 'fallback-refresh-secret',
      });

      // Verificar que el refresh token está en Redis (no fue revocado)
      const storedToken = await this.redisService.get<string>(
        `refresh_token:${payload.sub}`,
      );

      if (!storedToken || storedToken !== dto.refreshToken) {
        throw new UnauthorizedException('Refresh token inválido o revocado');
      }

      // Obtener usuario actualizado
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          deletedAt: true,
        },
      });

      if (!user || user.deletedAt) {
        throw new UnauthorizedException('Usuario no encontrado');
      }

      if (user.status === 'SUSPENDED' || user.status === 'BANNED') {
        throw new UnauthorizedException('Tu cuenta ha sido suspendida');
      }

      // Generar nuevos tokens
      const tokens = await this.generateTokens({
        sub: user.id,
        email: user.email,
        role: user.role,
      });

      return tokens;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Refresh token inválido o expirado');
    }
  }

  // ──────────────────────────────────────────
  // FORGOT PASSWORD
  // ──────────────────────────────────────────
  async forgotPassword(dto: ForgotPasswordDto) {
    if (!this.mail.available) throw new ServiceUnavailableException('Ahora no podemos enviar correos');

    // Todo lo demás va aparte: la respuesta es igual, y tarda lo mismo, exista o no la cuenta.
    this.sendResetCode(dto.email.toLowerCase()).catch((error: Error) => {
      if (!(error instanceof HttpException)) this.logger.error(`No se pudo enviar el código de contraseña: ${error.message}`);
    });
    return { message: 'Si el email existe, recibirás un código para cambiar tu contraseña' };
  }

  private async sendResetCode(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email }, select: { id: true, email: true, language: true, deletedAt: true } });
    if (!user || user.deletedAt) return;
    const code = await this.codes.issue('reset', user.id);
    try {
      await this.mail.send(user.email, resetCodeMail(code, CODE_MINUTES.reset, resolveLanguage(user.language)));
    } catch (error) {
      await this.codes.release('reset', user.id);
      throw error;
    }
  }

  // ──────────────────────────────────────────
  // RESET PASSWORD
  // ──────────────────────────────────────────
  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      select: { id: true, email: true, language: true, deletedAt: true, emailVerified: true },
    });
    if (!user || user.deletedAt || !(await this.codes.consume('reset', user.id, dto.code))) {
      throw new BadRequestException('El código no es correcto o ya venció');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        password: await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS),
        // Quien recibió el código tiene acceso a ese correo.
        ...(user.emailVerified ? {} : { emailVerified: true, emailVerifiedAt: new Date() }),
      },
    });

    // Cierra las sesiones abiertas y quita el bloqueo por intentos fallidos
    await this.redisService.del(`refresh_token:${user.id}`);
    await this.redisService.del(`login_attempts:${user.email}`);
    this.mail.sendInBackground(user.email, passwordChangedMail(resolveLanguage(user.language)));

    return { message: 'Contraseña actualizada correctamente' };
  }

  // ──────────────────────────────────────────
  // CONFIRMAR EL CORREO
  // ──────────────────────────────────────────
  async verifyEmail(userId: string, dto: VerifyEmailDto) {
    if (!(await this.codes.consume('verify', userId, dto.code))) {
      throw new BadRequestException('El código no es correcto o ya venció');
    }
    await this.prisma.user.update({ where: { id: userId }, data: { emailVerified: true, emailVerifiedAt: new Date() } });
    return { message: 'Email verificado correctamente' };
  }

  async resendVerification(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true, language: true, emailVerified: true } });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    if (user.emailVerified) throw new BadRequestException('El email ya está verificado');
    if (!this.mail.available) throw new ServiceUnavailableException('Ahora no podemos enviar correos');

    const code = await this.codes.issue('verify', userId);
    try {
      await this.mail.send(user.email, verifyCodeMail(code, CODE_MINUTES.verify, resolveLanguage(user.language)));
    } catch (error) {
      this.logger.error(`No se pudo enviar el código de confirmación: ${(error as Error).message}`);
      await this.codes.release('verify', userId);
      throw new ServiceUnavailableException('No se pudo enviar el correo');
    }
    return { message: 'Código enviado' };
  }

  // ──────────────────────────────────────────
  // VERIFICAR TELÉFONO (OTP)
  // ──────────────────────────────────────────
  async verifyPhone(dto: VerifyPhoneDto) {
    const storedCode = await this.redisService.get<string>(
      `phone_otp:${dto.phone}`,
    );

    if (!storedCode || storedCode !== dto.code) {
      throw new BadRequestException('Código OTP inválido o expirado');
    }

    // Encontrar usuario con ese teléfono
    const user = await this.prisma.user.findFirst({
      where: { phone: dto.phone },
    });

    if (!user) {
      throw new NotFoundException('No se encontró usuario con ese teléfono');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        phoneVerified: true,
        phoneVerifiedAt: new Date(),
      },
    });

    // Invalidar OTP
    await this.redisService.del(`phone_otp:${dto.phone}`);

    return { message: 'Teléfono verificado correctamente' };
  }

  // ──────────────────────────────────────────
  // SOLICITAR OTP DE TELÉFONO
  // ──────────────────────────────────────────
  async requestPhoneOtp(userId: string, phone: string) {
    // Generar código OTP de 6 dígitos
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await this.redisService.set(
      `phone_otp:${phone}`,
      otp,
      PHONE_OTP_EXPIRY,
    );

    // TODO: Enviar SMS con Twilio
    this.logger.log(`Phone OTP for ${phone}: ${otp}`);

    return { message: 'Código OTP enviado' };
  }

  // ──────────────────────────────────────────
  // OBTENER USUARIO ACTUAL
  // ──────────────────────────────────────────
  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        emailVerified: true,
        firstName: true,
        lastName: true,
        phone: true,
        phoneVerified: true,
        avatar: true,
        coverImage: true,
        bio: true,
        city: true,
        neighborhood: true,
        state: true,
        country: true,
        role: true,
        status: true,
        language: true,
        timezone: true,
        notificationsEnabled: true,
        emailNotifications: true,
        pushNotifications: true,
        totalListings: true,
        totalSales: true,
        totalPurchases: true,
        averageRating: true,
        totalReviews: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    // Qué se le pide: nada si ya confirmó o si no hay forma de enviarle el código.
    const emailVerification = user.emailVerified || !this.mail.available ? 'none' : this.mail.enabled ? 'required' : 'optional';
    return { ...user, emailVerification };
  }

  // ──────────────────────────────────────────
  // LOGOUT
  // ──────────────────────────────────────────
  async logout(userId: string) {
    // Revocar refresh token
    await this.redisService.del(`refresh_token:${userId}`);
    return { message: 'Sesión cerrada correctamente' };
  }

  // ──────────────────────────────────────────
  // HELPERS PRIVADOS
  // ──────────────────────────────────────────
  private async generateTokens(payload: JwtPayload) {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('jwt.secret') || 'fallback-secret',
        expiresIn: (this.configService.get<string>('jwt.expiresIn') || '15m') as any,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('jwt.refreshSecret') || 'fallback-refresh-secret',
        expiresIn: (this.configService.get<string>('jwt.refreshExpiresIn') || '7d') as any,
      }),
    ]);

    // Guardar refresh token en Redis (90 días = 7776000s)
    await this.redisService.set(
      `refresh_token:${payload.sub}`,
      refreshToken,
      7776000,
    );

    return {
      accessToken,
      refreshToken,
    };
  }
}
