import { describe, expect, it } from 'vitest';
import { registerSchema, loginSchema, changePasswordSchema, portfolioSchema } from '../features/auth/auth.schemas';
import { formatPaise } from '../lib/format';

const valid = { name: 'Shebin', email: 'SHEBIN@example.com', password: 'StrongPass#123', confirmPassword: 'StrongPass#123' };

describe('authentication schemas', () => {
  it('accepts and normalizes a valid registration', () => expect(registerSchema.parse(valid).email).toBe('shebin@example.com'));
  it('rejects mismatching passwords', () => expect(registerSchema.safeParse({ ...valid, confirmPassword: 'NoMatch#3' }).success).toBe(false));
  it('rejects a weak password', () => expect(registerSchema.safeParse({ ...valid, password: 'password', confirmPassword: 'password' }).success).toBe(false));
  it('rejects role injection during registration', () => expect(registerSchema.safeParse({ ...valid, role: 'ADMIN' }).success).toBe(false));
  it('rejects passwords longer than 72 UTF-8 bytes', () => {
    const password = 'Aa1#' + '😀'.repeat(20);
    expect(registerSchema.safeParse({ ...valid, password, confirmPassword: password }).success).toBe(false);
  });
  it('rejects invalid emails', () => expect(loginSchema.safeParse({ email: 'bad', password: 'anything' }).success).toBe(false));
  it('rejects blank login passwords', () => expect(loginSchema.safeParse({ email: 'a@b.com', password: '' }).success).toBe(false));
  it('rejects unchanged passwords', () => expect(changePasswordSchema.safeParse({ currentPassword: 'Strong#123', newPassword: 'Strong#123', confirmPassword: 'Strong#123' }).success).toBe(false));
  it('displays one lakh from integer paise', () => expect(formatPaise(10_000_000)).toBe('₹1,00,000.00'));
  it('rejects fractional paise', () => expect(portfolioSchema.safeParse({ userId: 'u1', initialBalance: 10_000_000, availableBalance: 1.5, investedAmount: 0, realizedPnL: 0, currency: 'INR', tradingMode: 'PAPER' }).success).toBe(false));
});
