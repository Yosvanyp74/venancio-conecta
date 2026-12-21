import { z } from 'zod';

type T = (key: string) => string;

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
      password: z.string().min(8, t('web.validation.min8')),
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
export type ForgotPasswordFormData = z.infer<ReturnType<typeof makeForgotPasswordSchema>>;
