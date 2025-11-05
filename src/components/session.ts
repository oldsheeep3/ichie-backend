import * as jwt from 'jsonwebtoken';

const SECRET = process.env.SESSION_SECRET || '';
const EXPIRES = process.env.SESSION_EXPIRES || '7d';

if (!SECRET) {
  // do not throw here; server will fail to issue sessions until configured
}

export type SessionPayload = {
  useruuid: string;
  shortUuid?: string;
};

export function createSession(payload: SessionPayload): string {
  if (!SECRET) throw new Error('SESSION_SECRET not configured');
  return jwt.sign(payload as object, SECRET as jwt.Secret, { expiresIn: EXPIRES } as jwt.SignOptions);
}

export function verifySession(token: string): SessionPayload {
  if (!SECRET) throw new Error('SESSION_SECRET not configured');
  const decoded = jwt.verify(token, SECRET as jwt.Secret) as unknown;
  return decoded as SessionPayload;
}
