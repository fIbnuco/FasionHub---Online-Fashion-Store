export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}

export function isValidPassword(value: string): boolean {
  return value.length >= 8
}

export function isValidPhone(value: string): boolean {
  return /^[0-9+\-\s]{8,20}$/.test(value.trim())
}

export function validateRequired(value: string, label: string): string | null {
  return value.trim().length === 0 ? `${label} wajib diisi.` : null
}
