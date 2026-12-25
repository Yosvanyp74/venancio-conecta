import { z } from 'zod';

type T = (key: string) => string;

/** Las mismas reglas que pide el servidor. */
export const makePasswordSchema = (t: T) =>
  z
    .string()
    .min(8, t('mobile.validation.min8'))
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, t('mobile.validation.passwordRules'));

export const makeCodeSchema = (t: T) => z.string().trim().regex(/^\d{6}$/, t('mobile.emailCode.invalid'));

/** Texto para los fallos de pedir o escribir un código, en el idioma de la app. */
export function emailCodeError(error: any, t: T, fallback: string): string {
  const status = error?.response?.status;
  if (status === 400) return t('mobile.emailCode.wrong');
  if (status === 429) return t('mobile.emailCode.wait');
  if (status === 503) return t('mobile.emailCode.unavailable');
  return t(fallback);
}
