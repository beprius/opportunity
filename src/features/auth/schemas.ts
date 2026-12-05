import { z } from 'zod';

export const PASSWORD_MIN = 10;

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'required_field').email('incorrect_email'),
  password: z.string().min(1, 'required_field'),
});

export const passwordRules = z.string().min(PASSWORD_MIN, 'app.validation.passwordMin').max(72, 'app.validation.passwordMax');

export const registerSchema = z.object({
  email: z.string().trim().min(1, 'required_field').email('incorrect_email').max(254),
  name: z.string().trim().min(1, 'required_field').max(100),
  surname: z.string().trim().min(1, 'required_field').max(100),
  organization: z.string().trim().min(1, 'required_field').max(200),
  password: passwordRules,
  confirmPassword: z.string().min(1, 'required_field'),
  terms: z.literal(true, { error: 'terms_error' }),
}).refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'passwords_dont_match' });

export const newPasswordSchema = z.object({
  password: passwordRules,
  confirmPassword: z.string().min(1, 'required_field'),
}).refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'passwords_dont_match' });

export type LoginForm = z.infer<typeof loginSchema>;
export type RegisterForm = z.infer<typeof registerSchema>;
export type NewPasswordForm = z.infer<typeof newPasswordSchema>;
