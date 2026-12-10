// Security Hashing & Password Policy Utility (PBKDF2-HMAC-SHA256 100,000 Iterations + Legacy SHA-256 Compatibility)

const PBKDF2_PREFIX = 'pbkdf2_100k$';
const PBKDF2_ITERATIONS = 100000;

export async function hashPasswordLegacySha256(password: string, salt: string): Promise<string> {
  const text = `${password}:${salt}:chemsafe_secret_salt_2026`;
  if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `hash_${Math.abs(hash).toString(16)}`;
}

// Primary Password Hasher: PBKDF2-HMAC-SHA256 (100,000 iterations, 256-bit derived key)
export async function hashPassword(password: string, salt: string): Promise<string> {
  if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) {
    const encoder = new TextEncoder();
    const keyMaterial = await globalThis.crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const derivedBits = await globalThis.crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: encoder.encode(`${salt}:chemsafe_pbkdf2_2026`),
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    const hex = Array.from(new Uint8Array(derivedBits))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    return `${PBKDF2_PREFIX}${hex}`;
  }
  return hashPasswordLegacySha256(password, salt);
}

// Verify password against stored hash (supports both PBKDF2-100k and legacy SHA-256 seamlessly)
export async function verifyPassword(
  password: string,
  salt: string,
  storedHash: string
): Promise<{ valid: boolean; needsUpgrade: boolean }> {
  if (!storedHash) return { valid: false, needsUpgrade: false };
  if (storedHash.startsWith(PBKDF2_PREFIX)) {
    const computed = await hashPassword(password, salt);
    return { valid: computed === storedHash, needsUpgrade: false };
  }
  const legacyComputed = await hashPasswordLegacySha256(password, salt);
  const isValid = legacyComputed === storedHash;
  return { valid: isValid, needsUpgrade: isValid };
}

export interface PasswordStrengthResult {
  valid: boolean;
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
  errorMessage?: string;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  const valid = checks.minLength && checks.hasUpper && checks.hasLower && checks.hasNumber;

  let rawScore = 0;
  if (checks.minLength) rawScore++;
  if (checks.hasUpper && checks.hasLower) rawScore++;
  if (checks.hasNumber) rawScore++;
  if (checks.hasSpecial || password.length >= 12) rawScore++;

  const score = Math.min(4, Math.max(0, rawScore)) as 0 | 1 | 2 | 3 | 4;

  const labels = ['อ่อนมาก', 'อ่อน', 'ปานกลาง', 'แข็งแกร่ง', 'ปลอดภัยสูงมาก'];
  let errorMessage: string | undefined;
  if (!valid) {
    errorMessage =
      'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร และประกอบด้วยตัวพิมพ์ใหญ่ (A-Z), ตัวพิมพ์เล็ก (a-z) และตัวเลข (0-9)';
  }

  return {
    valid,
    score,
    label: password.length === 0 ? 'ยังไม่ได้กรอก' : labels[score],
    checks,
    errorMessage,
  };
}

// Generate unambiguous 10-character temporary password guaranteed to contain Upper, Lower, and Digit
export function generateTempPassword(length = 10): string {
  const uppers = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lowers = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const all = uppers + lowers + digits;

  const pick = (pool: string, seed: number) => pool[seed % pool.length];

  const finalLen = Math.max(8, length);
  const rand = new Uint32Array(finalLen);
  if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(rand);
  } else {
    for (let i = 0; i < finalLen; i++) {
      rand[i] = Math.floor(Math.random() * 100000);
    }
  }

  const chars = [
    pick(uppers, rand[0]),
    pick(lowers, rand[1]),
    pick(digits, rand[2]),
  ];
  for (let i = 3; i < finalLen; i++) {
    chars.push(pick(all, rand[i]));
  }

  // Deterministic Fisher-Yates shuffle using rand values
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rand[i] % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}
