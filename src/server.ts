import express, { Response } from 'express';
import bodyParser from 'body-parser';
import crypto from 'crypto';
import { initDb, pool } from './components/db';
import { bearerAuth, AuthenticatedRequest } from './components/auth';
import { getPublicMessages } from './components/messages';
import { postMe, putMe } from './components/me';
import { verifyGoogleIdToken } from './components/google';
import { Request } from 'express';

const app = express();
app.use(bodyParser.json());

app.get('/messages', getPublicMessages);
app.put('/message', bearerAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { message } = req.body || {};
  if (typeof message !== 'string' || message.trim() === '') {
    return res.status(400).json({ error: 'message is required' });
  }
  const trimmed = message.trim();
  const MAX_MESSAGE_LEN = 2000;
  if (trimmed.length > MAX_MESSAGE_LEN) {
    return res.status(400).json({ error: `message must be <= ${MAX_MESSAGE_LEN} chars` });
  }
  const id = crypto.randomUUID();
  try {
    const userUuid = req.user?.uuid;
    if (!userUuid) return res.status(401).json({ error: 'Unauthorized' });
  await pool.query('INSERT INTO messages (uuid, user_uuid, message) VALUES (?, ?, ?)', [id, userUuid, trimmed]);
  return res.json({ useruuid: userUuid, messageId: id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'DB error' });
  }
});

app.post('/me', postMe);
app.put('/me', bearerAuth, putMe as express.RequestHandler);

/**
 * POST /auth/google
 * Body: { idToken, username?, x?, github?, email?, message? }
 * - Verifies Google ID token
 * - If user exists (provider_id), update userdata and optionally create message
 * - If user does not exist, create user + userdata and optionally create message
 */
app.post('/auth/google', async (req: Request, res: Response) => {
  const { idToken, username, x, github, email, message } = req.body || {};
  if (!idToken || typeof idToken !== 'string') return res.status(400).json({ error: 'idToken is required' });
  try {
    const payload = await verifyGoogleIdToken(idToken);
    const sub = String(payload.sub);
    // Lazy import to avoid circular issues
    const { findUserByGoogleSub, createUserFromGoogle, updateUserData, createMessageForUser } = await import('./components/google');
    const existing = await findUserByGoogleSub(sub);
    if (existing) {
      // update userdata if provided
      if (username) await updateUserData(existing.uuid, username, x, github, email);
      if (message) await createMessageForUser(existing.uuid, message);
      // create session token
      const { createSession } = await import('./components/session');
      const sessionToken = createSession({ useruuid: existing.uuid, shortUuid: existing.short_uuid });
      return res.json({ useruuid: existing.uuid, shortUuid: existing.short_uuid, sessionToken });
    }
    // create new user
    const nameToUse = username || payload.name || 'unknown';
    const created = await createUserFromGoogle(sub, nameToUse, x || null, github || null, email || null);
    if (message) await createMessageForUser(created.uuid, message);
    const { createSession } = await import('./components/session');
    const sessionToken = createSession({ useruuid: created.uuid, shortUuid: created.short_uuid });
    return res.status(201).json({ useruuid: created.uuid, shortUuid: created.short_uuid, sessionToken });
  } catch (err: any) {
    console.error('auth/google error', err?.message || err);
    return res.status(400).json({ error: 'Invalid Google token or request' });
  }
});

const port = process.env.PORT ? Number(process.env.PORT) : 3000;
initDb().then(() => {
  app.listen(port, () => console.log(`Server listening on ${port}`));
}).catch(err => {
  console.error('Failed to initialize DB pool', err);
  process.exit(1);
});
