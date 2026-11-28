export const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;
export const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const UUID_RULE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const TOTP_CODE_RULE = /^\d{6}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RULE.test(email.trim());
}

export function isValidUuid(value: string): boolean {
  return UUID_RULE.test(value.trim());
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'El correo electrónico es obligatorio.';
  if (trimmed.length > 150) return 'El correo no puede superar 150 caracteres.';
  if (!isValidEmail(trimmed)) return 'Ingresa un correo electrónico válido.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'La contraseña es obligatoria.';
  if (password.length < 8) return 'Debe tener al menos 8 caracteres.';
  if (password.length > 72) return 'No puede superar 72 caracteres.';
  if (!PASSWORD_RULE.test(password)) {
    return 'Debe incluir al menos una mayúscula, una minúscula y un número.';
  }
  return null;
}

export function validateFullName(fullName: string): string | null {
  const trimmed = fullName.trim();
  if (!trimmed) return 'El nombre completo es obligatorio.';
  if (trimmed.length > 150) return 'El nombre no puede superar 150 caracteres.';
  return null;
}

export function validateTotpCode(code: string): string | null {
  const trimmed = code.trim();
  if (!trimmed) return 'Ingresa el código de verificación.';
  if (!TOTP_CODE_RULE.test(trimmed)) {
    return 'El código debe contener exactamente 6 dígitos numéricos.';
  }
  return null;
}

export function validateRoomDimensions(rows: number, columns: number): string | null {
  if (!Number.isInteger(rows) || rows < 1 || rows > 50) {
    return 'Las filas deben ser un número entero entre 1 y 50.';
  }
  if (!Number.isInteger(columns) || columns < 1 || columns > 50) {
    return 'Las columnas deben ser un número entero entre 1 y 50.';
  }
  return null;
}

export function validatePositiveNumber(value: number, label: string): string | null {
  if (!Number.isFinite(value) || value <= 0) {
    return `${label} debe ser un número mayor a 0.`;
  }
  return null;
}
