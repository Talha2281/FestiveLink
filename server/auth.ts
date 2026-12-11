import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';

if (!process.env.SESSION_SECRET) {
  console.warn(
    '[FestiveLink] SESSION_SECRET is not set. A temporary secret is used, so admin logins are lost on every restart. Set SESSION_SECRET (32+ random characters) in your environment.'
  );
}
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export function getOwnerAdminEmail(): string {
  return (process.env.OWNER_ADMIN_EMAIL || '').trim().toLowerCase();
}

// When OWNER_ADMIN_EMAIL is set, only that email may claim or use the admin account.
// When it is unset, the first person to claim the admin account becomes the owner
// (setup locks after the first claim). Always set it on a public deployment.
export function isOwnerEmail(email: string): boolean {
  const owner = getOwnerAdminEmail();
  if (!owner) return true;
  return email.trim().toLowerCase() === owner;
}

export interface SessionPayload {
  sub: string;
  email: string;
  fullName: string;
  role: 'admin';
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  adminUser?: SessionPayload;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuffer.length) return false;
  return crypto.timingSafeEqual(derived, keyBuffer);
}

export function issueSessionToken(user: {
  id: string;
  email: string;
  fullName: string;
  role: 'admin';
}): string {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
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

export function isPasscodeEnvConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length >= 8);
}

export function verifyPasscodeEnv(password: string): boolean {
  const configured = process.env.ADMIN_PASSCODE?.trim();
  if (!configured || configured.length < 8) return false;
  const a = Buffer.from(password, 'utf8');
  const b = Buffer.from(configured, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function hasAdminAccount(db: DatabaseSync): boolean {
  const row = db
    .prepare("SELECT COUNT(*) as count FROM profiles WHERE role = 'admin'")
    .get() as { count: number };
  return row.count > 0;
}

export function requireAdminMiddleware() {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    const session = verifySessionToken(token);
    if (!session) {
      res.status(401).json({ error: 'Invalid or expired session token' });
      return;
    }
    req.adminUser = session;
    next();
  };
}
