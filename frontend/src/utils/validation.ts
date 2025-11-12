export function validateUsername(username: string): { valid: boolean; error?: string } {
  if (!username) return { valid: false, error: 'Username is required' };
  if (username.length < 3 || username.length > 50) return { valid: false, error: 'Username must be 3-50 characters' };
  if (/\s/.test(username)) return { valid: false, error: 'Username cannot contain spaces' };
  if (/^guest_/i.test(username)) return { valid: false, error: 'Username starting with "guest_" is reserved' };
  if (!/^[A-Za-z0-9_-]+$/.test(username)) return { valid: false, error: 'Only letters, numbers, underscore and dash are allowed' };
  return { valid: true };
}

export function validateEmail(email: string): { valid: boolean; error?: string } {
  if (!email) return { valid: true }; // optional
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email)) return { valid: false, error: 'Invalid email format' };
  return { valid: true };
}

export function validatePassword(password: string): { valid: boolean; error?: string; strength?: 'weak' | 'medium' | 'strong' } {
  if (!password) return { valid: false, error: 'Password is required', strength: 'weak' };
  if (password.length < 8) return { valid: false, error: 'Password must be at least 8 characters', strength: 'weak' };
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const score = [hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;
  let strength: 'weak' | 'medium' | 'strong' = 'weak';
  if (score >= 3) strength = 'strong';
  else if (score === 2) strength = 'medium';
  return { valid: true, strength };
}

export function validateRoomCode(code: string): { valid: boolean; error?: string } {
  if (!code) return { valid: false, error: 'Room code is required' };
  if (code.length !== 6) return { valid: false, error: 'Room code must be 6 characters' };
  if (!/^[A-Z0-9]{6}$/.test(code)) return { valid: false, error: 'Room code must be A-Z and 0-9 only' };
  return { valid: true };
}

export function validatePasswordMatch(password: string, confirmPassword: string): { valid: boolean; error?: string } {
  if (password !== confirmPassword) return { valid: false, error: 'Passwords do not match' };
  return { valid: true };
}

export function sanitizeInput(input: string): string {
  return input.replace(/<[^>]*>?/gm, '').trim();
}

export function isValidLength(str: string, min: number, max: number): boolean {
  return str.length >= min && str.length <= max;
}

export function containsSpecialChars(str: string): boolean {
  return /[^A-Za-z0-9]/.test(str);
}
