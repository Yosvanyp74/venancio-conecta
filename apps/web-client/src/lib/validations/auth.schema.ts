import { z } from 'zod';

type T = (key: string) => string;

/** Las mismas reglas que pide el servidor. */
const makePasswordSchema = (t: T) =>
  z
    .string()
    .min(8, t('web.validation.min8'))
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, t('mobile.validation.passwordRules'));

const makeCodeSchema = (t: T) => z.string().trim().regex(/^\d{6}$/, t('mobile.emailCode.invalid'));

export const makeVerifyEmailSchema = (t: T) => z.object({ code: makeCodeSchema(t) });

export const makeResetPasswordSchema = (t: T) =>
  z
    .object({ code: makeCodeSchema(t), password: makePasswordSchema(t), confirmPassword: z.string() })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('web.validation.passwordMismatch'),
      path: ['confirmPassword'],
    });

export const makeLoginSchema = (t: T) =>
  z.object({
    email: z.string().email(t('web.validation.emailInvalid')),
    password: z.string().min(6, t('web.validation.min6')),
  });

export const makeRegisterSchema = (t: T) =>
  z
    .object({
      firstName: z.string().min(2, t('web.validation.min2')),
      lastName: z.string().min(2, t('web.validation.min2')),
      email: z.string().email(t('web.validation.emailInvalid')),
      phone: z.string().optional(),
      password: makePasswordSchema(t),
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('web.validation.passwordMismatch'),
      path: ['confirmPassword'],
    });

export const makeForgotPasswordSchema = (t: T) =>
  z.object({
    email: z.string().email(t('web.validation.emailInvalid')),
  });

export type LoginFormData = z.infer<ReturnType<typeof makeLoginSchema>>;
export type RegisterFormData = z.infer<ReturnType<typeof makeRegisterSchema>>;
export type VerifyEmailFormData = z.infer<ReturnType<typeof makeVerifyEmailSchema>>;
export type ResetPasswordFormData = z.infer<ReturnType<typeof makeResetPasswordSchema>>;
export type ForgotPasswordFormData = z.infer<ReturnType<typeof makeForgotPasswordSchema>>;
