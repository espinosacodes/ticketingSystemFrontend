import { describe, expect, it } from 'vitest';
import {
  formatCountdown,
  formatCurrency,
  formatDuration,
  formatRowLetter,
  formatSeatLabel,
  isValidEmail,
  isValidUuid,
  parseApiError,
  validatePassword,
  validateRoomDimensions,
  validateTotpCode,
} from '@/lib';

describe('Validators', () => {
  it('validates email addresses', () => {
    expect(isValidEmail('admin@cinereserva.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
  });

  it('enforces backend password complexity rules', () => {
    expect(validatePassword('Admin123')).toBeNull();
    expect(validatePassword('short1A')).toContain('8 caracteres');
    expect(validatePassword('lowercase123')).toContain('mayúscula');
    expect(validatePassword('UPPERCASE123')).toContain('minúscula');
    expect(validatePassword('NoNumbersHere')).toContain('número');
  });

  it('validates 6-digit TOTP codes', () => {
    expect(validateTotpCode('123456')).toBeNull();
    expect(validateTotpCode('12345')).not.toBeNull();
    expect(validateTotpCode('abcdef')).not.toBeNull();
  });

  it('validates UUIDs and room dimensions', () => {
    expect(isValidUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isValidUuid('invalid-uuid')).toBe(false);
    expect(validateRoomDimensions(8, 10)).toBeNull();
    expect(validateRoomDimensions(0, 10)).not.toBeNull();
    expect(validateRoomDimensions(8, 51)).not.toBeNull();
  });
});

describe('Formatters', () => {
  it('formats duration, row letters, seat labels and countdowns', () => {
    expect(formatDuration(148)).toBe('2h 28m');
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(45)).toBe('45 min');
    expect(formatRowLetter(1)).toBe('A');
    expect(formatRowLetter(26)).toBe('Z');
    expect(formatRowLetter(27)).toBe('AA');
    expect(formatSeatLabel(2, 5)).toBe('B5');
    expect(formatCountdown(299)).toBe('04:59');
    expect(formatCountdown(-10)).toBe('00:00');
  });

  it('formats COP currency from both numbers and numeric strings', () => {
    expect(formatCurrency(15000)).toContain('15.000');
    expect(formatCurrency('15000.00')).toContain('15.000');
  });
});

describe('parseApiError', () => {
  it('normalizes generic Error instances safely', () => {
    const err = parseApiError(new Error('Fallo controlado'));
    expect(err.statusCode).toBe(500);
    expect(err.message).toBe('Fallo controlado');
  });
});
