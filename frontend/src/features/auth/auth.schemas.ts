import { z } from 'zod';

const name = z.string().trim().min(2, 'Enter at least 2 characters.').max(50, 'Use at most 50 characters.');
const email = z.string().trim().toLowerCase().email('Enter a valid email address.');
export const passwordSchema = z.string()
  .min(8, 'Use at least 8 characters.')
  .max(72, 'Use at most 72 characters.')
  .refine(v => new TextEncoder().encode(v).length <= 72, 'Password exceeds 72 UTF-8 bytes.')
  .regex(/[A-Z]/, 'Include an uppercase letter.')
  .regex(/[a-z]/, 'Include a lowercase letter.')
  .regex(/[0-9]/, 'Include a number.')
  .regex(/[^A-Za-z0-9]/, 'Include a special character.');

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password.').max(72) }).strict();
export const registerSchema = z.object({
  name, email, password: passwordSchema, confirmPassword: z.string(),
}).strict().refine(v => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });
export const profileSchema = z.object({ name }).strict();
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.').max(72),
  newPassword: passwordSchema,
  confirmPassword: z.string(),
}).strict()
  .refine(v => v.newPassword !== v.currentPassword, { path: ['newPassword'], message: 'Choose a different password.' })
  .refine(v => v.newPassword === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

// Only validated, public fields are accepted from the backend; extra fields are stripped.
export const userSchema = z.object({
  _id: z.string().min(1), name: z.string(), email: z.string().email(),
  role: z.enum(['USER', 'ADMIN']), status: z.enum(['ACTIVE', 'SUSPENDED']),
  avatar: z.string().nullable().optional(),
  lastLogin: z.string().nullable().optional(),
  createdAt: z.string().optional(), updatedAt: z.string().optional(),
});
const paise = z.number().int().refine(Number.isSafeInteger, 'Unsafe paise value');
export const portfolioSchema = z.object({
  _id: z.string().optional(),
  userId: z.string().min(1), initialBalance: paise, availableBalance: paise,
  investedAmount: paise, realizedPnL: paise,
  currency: z.literal('INR'), tradingMode: z.literal('PAPER'),
});
export const sessionSchema = z.object({ user: userSchema, portfolio: portfolioSchema })
  .refine(v => v.user._id === v.portfolio.userId, 'Portfolio owner does not match user');
export const authResultSchema = z.object({
  user: userSchema, portfolio: portfolioSchema, accessToken: z.string().min(1),
}).refine(v => v.user._id === v.portfolio.userId, 'Portfolio owner does not match user');
export const refreshResultSchema = z.object({ accessToken: z.string().min(1) });
export const profileResultSchema = z.object({ user: userSchema });
export const adminResultSchema = z.object({ role: z.literal('ADMIN') });
export type User = z.infer<typeof userSchema>;
export type Portfolio = z.infer<typeof portfolioSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type UserRole = User['role'];

export function envelope<T extends z.ZodType>(schema: T) {
  return z.object({ statusCode: z.number(), success: z.literal(true), message: z.string(), data: schema });
}
