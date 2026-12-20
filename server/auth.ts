import type { Db } from './db-adapter.ts';
import type { Handler } from './router.ts';

export interface AuthConfig {
  /** HMAC secret for session tokens. Required in production. */
  sessionSecret?: string;
  /** Only this email may claim/use the admin account. */
  ownerEmail?: string;
  /** Optional shared admin password (8+ chars). Recommended on Cloudflare free (no password hashing cost). */
  adminPasscode?: string;
  /** Production mode: refuse to run admin setup/login without OWNER_ADMIN_EMAIL or ADMIN_PASSCODE. */
  strict?: boolean;
}

export interface SessionPayload {
  sub: string;
  email: string;
  fullName: string;
  role: 'admin';
  exp: number;
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const PBKDF2_ITERATIONS = 100_000; // Workers maximum
const enc = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  let diff = a.length ^ b.length;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

async function pbkdf2(password: string, salt: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: PBKDF2_ITERATIONS },
    key,
    256
  );
  return new Uint8Array(bits);
}

export function createAuth(config: AuthConfig) {
  let sessionSecret = config.sessionSecret?.trim() || '';
  if (!sessionSecret) {
    console.warn(
      '[FestiveLink] SESSION_SECRET is not set. A temporary secret is used, so admin logins are lost on restart. Set SESSION_SECRET (32+ random characters).'
    );
    sessionSecret = toHex(crypto.getRandomValues(new Uint8Array(32)));
  }

  let hmacKey: Promise<CryptoKey> | null = null;
  const getHmacKey = () =>
    (hmacKey ??= crypto.subtle.importKey(
      'raw',
      enc.encode(sessionSecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    ));

  const sign = async (data: string): Promise<string> =>
    toBase64Url(new Uint8Array(await crypto.subtle.sign('HMAC', await getHmacKey(), enc.encode(data))));

  function getOwnerAdminEmail(): string {
    return (config.ownerEmail || '').trim().toLowerCase();
  }

  // When OWNER_ADMIN_EMAIL is set only that email may claim/use admin. When unset, the first
  // claimant becomes the owner (local dev only: in strict/production mode it is refused).
  function isOwnerEmail(email: string): boolean {
    const owner = getOwnerAdminEmail();
    if (!owner) return !config.strict;
    return email.trim().toLowerCase() === owner;
  }

  function isPasscodeEnvConfigured(): boolean {
    return Boolean(config.adminPasscode && config.adminPasscode.trim().length >= 8);
  }

  function verifyPasscodeEnv(password: string): boolean {
    const configured = config.adminPasscode?.trim();
    if (!configured || configured.length < 8) return false;
    return timingSafeEqualBytes(enc.encode(password), enc.encode(configured));
  }

  async function hashPassword(password: string): Promise<string> {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    return `pbkdf2$${toHex(salt)}$${toHex(await pbkdf2(password, salt))}`;
  }

  async function verifyPassword(password: string, stored: string): Promise<boolean> {
    const parts = stored.split('$');
    if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
    const derived = await pbkdf2(password, fromHex(parts[1]));
    return timingSafeEqualBytes(derived, fromHex(parts[2]));
  }

  async function issueSessionToken(user: {
    id: string;
    email: string;
    fullName: string;
    role: 'admin';
  }): Promise<string> {
    const payload: SessionPayload = {
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      exp: Date.now() + TOKEN_TTL_MS,
    };
    const encoded = toBase64Url(enc.encode(JSON.stringify(payload)));
    return `${encoded}.${await sign(encoded)}`;
  }

  async function verifySessionToken(token: string): Promise<SessionPayload | null> {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, signature] = parts;
    const expected = await sign(encoded);
    if (!timingSafeEqualBytes(enc.encode(signature), enc.encode(expected))) return null;
    try {
      const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(encoded))) as SessionPayload;
      if (
        !payload.sub ||
        payload.role !== 'admin' ||
        !isOwnerEmail(payload.email) ||
        Date.now() > payload.exp
      ) {
        return null;
      }
      return payload;
    } catch {
      return null;
    }
  }

  async function hasAdminAccount(db: Db): Promise<boolean> {
    const row = await db
      .prepare("SELECT COUNT(*) as count FROM profiles WHERE role = 'admin'")
      .get<{ count: number }>();
    return (row?.count ?? 0) > 0;
  }

  function requireAdminMiddleware(): Handler {
    return async (req, res, next) => {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }
      const session = await verifySessionToken(authHeader.slice('Bearer '.length).trim());
      if (!session) {
        res.status(401).json({ error: 'Invalid or expired session token' });
        return;
      }
      req.adminUser = session;
      next();
    };
  }

  return {
    getOwnerAdminEmail,
    isOwnerEmail,
    isPasscodeEnvConfigured,
    verifyPasscodeEnv,
    hashPassword,
    verifyPassword,
    issueSessionToken,
    verifySessionToken,
    hasAdminAccount,
    requireAdminMiddleware,
  };
}

export type Auth = ReturnType<typeof createAuth>;
