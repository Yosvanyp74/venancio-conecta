import { registerAs } from '@nestjs/config';

// Cualquier servicio con SMTP (Gmail, Brevo, el correo del hosting): cambiar de uno a otro es cambiar estos datos.
export default registerAs('mail', () => ({
  host: process.env.SMTP_HOST || '',
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  user: process.env.SMTP_USER || '',
  password: process.env.SMTP_PASSWORD || '',
  from: process.env.EMAIL_FROM || '',
}));
