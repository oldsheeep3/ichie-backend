import { Request, Response, NextFunction } from 'express';
import { verifyGoogleIdToken, findUserByGoogleSub, findUserByUuid } from './google';
import { DBUser } from '../types/er';
import { verifySession } from './session';

export interface AuthenticatedRequest extends Request {
  user?: DBUser;
  googlePayload?: unknown;
}

/**
 * Auth middleware supports either:
 * - Session JWT (signed by server) OR
 * - Google ID token (idToken)
 *
 * Preference: try session verification first, then fall back to Google ID token verification.
 */
export async function bearerAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const auth = req.header('authorization');
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing token' });
  const token = auth.slice('Bearer '.length).trim();

  // 1) Try session JWT
  try {
    const payload = verifySession(token);
    // payload contains useruuid
    const user = await findUserByUuid(payload.useruuid);
    if (!user) return res.status(401).json({ error: 'Invalid session' });
    req.user = user as DBUser;
    return next();
  } catch (sessionErr) {
    // ignore and try Google ID token path
  }

  // 2) Fall back to Google ID token
  try {
    const payload = await verifyGoogleIdToken(token);
    const sub = String((payload as any).sub);
    const user = await findUserByGoogleSub(sub);
    if (!user) return res.status(401).json({ error: 'User not registered' });
    req.user = user as DBUser;
    req.googlePayload = payload;
    return next();
  } catch (err: any) {
    console.error('Auth error', err?.message || err);
    return res.status(401).json({ error: 'Invalid or missing token' });
  }
}
