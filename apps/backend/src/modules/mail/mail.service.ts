import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import { APP_NAME } from '../../common/constants';
import { MailContent, renderMail } from './mail-templates';

const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

/** Correo saliente por SMTP. Sin `SMTP_HOST` no sale nada; en desarrollo, el mensaje se ve en la consola. */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transport: Transporter | null;
  private readonly from: string;
  private readonly production: boolean;

  constructor(config: ConfigService) {
    const host = config.get<string>('mail.host') ?? '';
    const port = config.get<number>('mail.port') ?? 587;
    const user = config.get<string>('mail.user') ?? '';
    const gmail = host === 'smtp.gmail.com';
    // Google muestra la contraseña de aplicación en grupos separados por espacios.
    const password = (config.get<string>('mail.password') ?? '').replace(gmail ? /\s/g : /^$/, '');
    // Gmail solo envía desde su propia cuenta.
    this.from = gmail ? user : config.get<string>('mail.from') || user;
    this.production = config.get<string>('app.nodeEnv') === 'production';
    this.transport = host
      ? createTransport({
          host,
          port,
          secure: port === 465,
          requireTLS: port !== 465 && !LOCAL_HOSTS.includes(host),
          auth: user ? { user, pass: password } : undefined,
          connectionTimeout: 10_000,
          greetingTimeout: 10_000,
          socketTimeout: 20_000,
        })
      : null;
  }

  /** Los correos salen de verdad: solo entonces se puede exigir confirmar la dirección. */
  get enabled() {
    return this.transport !== null;
  }

  /** Se puede ofrecer algo que dependa de un correo (en desarrollo basta con la consola). */
  get available() {
    return this.enabled || !this.production;
  }

  /** Lanza si no se pudo enviar. */
  async send(to: string, content: MailContent): Promise<void> {
    const { text, html } = renderMail(content);
    if (!this.transport) {
      if (this.production) throw new Error('El correo no está configurado (SMTP_HOST)');
      this.logger.warn(`[correo sin enviar: falta SMTP_HOST] Para: ${to} | ${content.subject}\n${text}`);
      return;
    }
    await this.transport.sendMail({ from: { name: APP_NAME, address: this.from }, to, subject: content.subject, text, html });
  }

  /** Sin esperar ni lanzar: para avisos que no deben frenar lo que los origina. */
  sendInBackground(to: string, content: MailContent) {
    // El asunto lleva el código: no se escribe en el registro.
    this.send(to, content).catch((error: Error) => this.logger.error(`No se pudo enviar un correo: ${error.message}`));
  }
}
