import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { dbStore, type SafeUser } from '../data/store.ts';

// Keep JWT signing key from process.env with a secure in-memory random fallback
const RUNTIME_JWT_SECRET = process.env.JWT_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

export const AUTH_COOKIE_NAME = 'flowboard_token';

export interface AuthenticatedRequest extends Request {
  user?: SafeUser;
  workspaceId?: string;
}

export function signAuthToken(userId: string): string {
  return jwt.sign({ sub: userId }, RUNTIME_JWT_SECRET, { expiresIn: '7d' });
}

export function verifyAuthToken(token: string): { sub: string } | null {
  try {
    const decoded = jwt.verify(token, RUNTIME_JWT_SECRET);
    if (typeof decoded === 'object' && decoded !== null && typeof decoded.sub === 'string') {
      return { sub: decoded.sub };
    }
    return null;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

export function setAuthCookie(req: Request, res: Response, token: string): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';

  if (isHttps) {
    res.setHeader(
      'Set-Cookie',
      `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${7 * 24 * 60 * 60}`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}`
    );
  }
}

export function clearAuthCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';

  if (isHttps) {
    res.setHeader(
      'Set-Cookie',
      `${AUTH_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${AUTH_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
    );
  }
}

export async function protect(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    let token: string | null = null;
    let usingCookie = false;

    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else {
      const cookies = parseCookies(req.headers.cookie);
      if (cookies[AUTH_COOKIE_NAME]) {
        token = cookies[AUTH_COOKIE_NAME];
        usingCookie = true;
      }
    }

    if (!token) {
      res.status(401).json({ message: 'Authentication required. Please sign in.' });
      return;
    }

    // CSRF protection for cookie-authenticated mutating requests
    if (usingCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
      const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
      const origin = req.headers.origin;
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      let originMatches = false;
      if (origin && host) {
        try {
          const originHost = new URL(origin).host;
          originMatches = originHost === String(host);
        } catch {
          originMatches = false;
        }
      }
      if (!hasCustomHeader && !originMatches) {
        res.status(403).json({ message: 'Invalid request origin.' });
        return;
      }
    }

    const payload = verifyAuthToken(token);
    if (!payload) {
      res.status(401).json({ message: 'Invalid or expired session token.' });
      return;
    }

    const user = await dbStore.findUserById(payload.sub);
    if (!user) {
      res.status(401).json({ message: 'Account not found.' });
      return;
    }

    req.user = user;

    // Resolve and authorize workspace scope
    const requestedWorkspace =
      typeof req.headers['x-workspace-id'] === 'string'
        ? req.headers['x-workspace-id'].trim()
        : '';

    const workspaces = await dbStore.listWorkspacesForUser(user._id);
    if (requestedWorkspace) {
      const allowed = workspaces.find((w) => w._id === requestedWorkspace);
      if (!allowed) {
        res.status(403).json({ message: 'Access denied to the selected workspace.' });
        return;
      }
      req.workspaceId = allowed._id;
    } else if (workspaces.length > 0) {
      req.workspaceId = workspaces[0]._id;
    }

    next();
  } catch (err) {
    console.error('[Auth Middleware Error]', err);
    res.status(500).json({ message: 'Authentication verification failed.' });
  }
}
