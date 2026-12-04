/**
 * Security and validation utilities (SRS 3.3.8, 3.2.2, 3.2.6, 3.2.7).
 * Uses Web Crypto API for SHA-256 password hashing so plain-text passwords
 * are never stored in browser storage.
 */

export async function hashPassword(plainText) {
  const normalized = String(plainText ?? '');
  const encoder = new TextEncoder();
  const data = encoder.encode(`novacart-salt-v1:${normalized}`);
  if (globalThis.crypto?.subtle) {
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic hash for non-WebCrypto test environments
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

export function formatINR(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email ?? '').trim());
}

export function isValidMobile(mobile) {
  return /^[6-9]\d{9}$/.test(String(mobile ?? '').trim());
}

export function isValidPinCode(pin) {
  return /^\d{6}$/.test(String(pin ?? '').trim());
}

export function isValidUpiId(upi) {
  return /^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(String(upi ?? '').trim());
}

export function maskCardNumber(cardNumber) {
  const digits = String(cardNumber ?? '').replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `•••• •••• •••• ${digits.slice(-4)}`;
}

export function generateId(prefix = 'id') {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const time = Date.now().toString(36).toUpperCase().slice(-4);
  return `${prefix}-${time}${rand}`;
}
