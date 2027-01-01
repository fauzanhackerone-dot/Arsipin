import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { query } from './db.js';

const JWT_SECRET = process.env.JWT_SECRET || process.env.SESSION_SECRET || 'arsipin-dev-secret-change-in-prod';
export const COOKIE_NAME = 'arsipin_session';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'Super Admin' | 'Administrator' | 'Staff' | 'Viewer';
  division: string;
  status: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export function signSessionToken(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      division: user.division,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function verifySessionToken(token: string): AuthUser | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    return {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      name: decoded.name,
      division: decoded.division || 'Umum',
      status: 'Aktif',
    };
  } catch {
    return null;
  }
}

export function signFileToken(fileId: string, userId: string): string {
  return jwt.sign({ fileId, userId, type: 'file_download' }, JWT_SECRET, { expiresIn: '15m' });
}

export function verifyFileToken(token: string): { fileId: string; userId: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    if (decoded.type !== 'file_download') return null;
    return { fileId: decoded.fileId, userId: decoded.userId };
  } catch {
    return null;
  }
}

export function setSessionCookie(res: Response, token: string): void {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan login kembali.' });
      return;
    }
    const decoded = verifySessionToken(token);
    if (!decoded) {
      res.status(401).json({ error: 'Sesi telah kedaluwarsa. Silakan login kembali.' });
      return;
    }
    const dbUser = await query<AuthUser>(
      `SELECT id, name, email, role, division, status FROM users WHERE id = $1`,
      [decoded.id]
    );
    if (dbUser.rows.length === 0 || dbUser.rows[0].status !== 'Aktif') {
      res.status(401).json({ error: 'Akun tidak aktif atau tidak ditemukan.' });
      return;
    }
    req.user = dbUser.rows[0];
    next();
  } catch (err) {
    res.status(500).json({ error: 'Gagal memverifikasi autentikasi.' });
  }
}

export function requireRoles(...allowedRoles: AuthUser['role'][]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Tidak terautentikasi.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'Anda tidak memiliki izin untuk aksi ini.' });
      return;
    }
    next();
  };
}

export async function logActivity(params: {
  userId?: string | null;
  userName: string;
  action: string;
  objectType?: string;
  objectId?: string | null;
  description: string;
  ipAddress?: string;
}): Promise<void> {
  try {
    await query(
      `INSERT INTO activity_logs (user_id, user_name, action, object_type, object_id, description, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        params.userId || null,
        params.userName,
        params.action,
        params.objectType || 'SYSTEM',
        params.objectId || null,
        params.description,
        params.ipAddress || null,
      ]
    );
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

export function generateRandomToken(): string {
  return crypto.randomBytes(32).toString('hex');
}
