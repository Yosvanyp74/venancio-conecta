import { APP_NAME } from '../../common/constants';
import { SupportedLanguage } from '../../common/utils/language';

export interface MailContent {
  subject: string;
  /** Un párrafo por elemento. */
  lines: string[];
  code?: string;
}

// Sin el nombre de la persona: lo escribe quien se registra y podría usarse para enviar texto ajeno a otros.
export const resetCodeMail = (code: string, minutes: number, lang: SupportedLanguage): MailContent =>
  lang === 'es'
    ? {
        subject: `${code} es tu código para cambiar la contraseña`,
        lines: ['Escribe este código para elegir una contraseña nueva:', `Vale durante ${minutes} minutos. No se lo des a nadie.`, 'Si no lo pediste tú, ignora este correo: tu contraseña no cambia.'],
        code,
      }
    : {
        subject: `${code} é o seu código para trocar a senha`,
        lines: ['Digite este código para escolher uma senha nova:', `Ele vale por ${minutes} minutos. Não passe para ninguém.`, 'Se não foi você que pediu, ignore este e-mail: sua senha não muda.'],
        code,
      };

export const verifyCodeMail = (code: string, minutes: number, lang: SupportedLanguage): MailContent =>
  lang === 'es'
    ? {
        subject: `${code} es tu código para confirmar el correo`,
        lines: ['Escribe este código para confirmar tu correo:', `Vale durante ${minutes} minutos.`, `Si no creaste una cuenta en ${APP_NAME}, ignora este correo.`],
        code,
      }
    : {
        subject: `${code} é o seu código para confirmar o e-mail`,
        lines: ['Digite este código para confirmar o seu e-mail:', `Ele vale por ${minutes} minutos.`, `Se você não criou uma conta na ${APP_NAME}, ignore este e-mail.`],
        code,
      };

export const passwordChangedMail = (lang: SupportedLanguage): MailContent =>
  lang === 'es'
    ? {
        subject: 'Tu contraseña ha cambiado',
        lines: [`La contraseña de tu cuenta de ${APP_NAME} acaba de cambiar.`, 'Si fuiste tú, no tienes que hacer nada.', 'Si no fuiste tú, abre la app, toca «¿Olvidaste tu contraseña?» y elige otra cuanto antes.'],
      }
    : {
        subject: 'Sua senha foi alterada',
        lines: [`A senha da sua conta na ${APP_NAME} acabou de ser alterada.`, 'Se foi você, não precisa fazer nada.', 'Se não foi você, abra o app, toque em "Esqueceu sua senha?" e escolha outra o quanto antes.'],
      };

/** El código va detrás del primer párrafo. */
export function renderMail({ lines, code }: MailContent): { text: string; html: string } {
  const [first, ...rest] = lines;
  const p = (line: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:24px">${line}</p>`;
  const box = code
    ? `<p style="margin:0 0 16px;padding:16px;background:#E4F2EA;border-radius:8px;text-align:center;font-size:32px;font-weight:bold;letter-spacing:8px;color:#14573A">${code}</p>`
    : '';
  return {
    text: [first, ...(code ? [code] : []), ...rest, APP_NAME].join('\n\n'),
    // Colores de packages/brand/tokens.js (los correos no admiten hojas de estilo).
    html: `<div style="background:#FAF7F0;padding:24px;font-family:Arial,sans-serif;color:#2B332E"><div style="max-width:480px;margin:0 auto;padding:24px;background:#FFFFFF;border-radius:12px"><p style="margin:0 0 24px;font-size:20px;font-weight:bold;color:#1F7A4D">${APP_NAME}</p>${p(first)}${box}${rest.map(p).join('')}</div></div>`,
  };
}
