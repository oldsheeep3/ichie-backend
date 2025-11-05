import { OAuth2Client, TokenPayload } from 'google-auth-library';
import type { RowDataPacket } from 'mysql2';
import { pool } from './db';
import crypto from 'crypto';

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';

if (!CLIENT_ID) {
  // Note: we don't throw here because tests/local runs may not set it.
  // Verification will fail at runtime if not configured.
}

const client = new OAuth2Client(CLIENT_ID);

export async function verifyGoogleIdToken(idToken: string): Promise<TokenPayload> {
  if (!CLIENT_ID) throw new Error('GOOGLE_CLIENT_ID not configured');
  const ticket = await client.verifyIdToken({ idToken, audience: CLIENT_ID });
  const payload = ticket.getPayload();
  if (!payload) throw new Error('Invalid token payload');
  return payload;
}

export async function findUserByGoogleSub(sub: string) {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT uuid, short_uuid, provider, provider_id FROM users WHERE provider = ? AND provider_id = ? LIMIT 1', ['google', sub]);
  if (!rows || rows.length === 0) return null;
  const r = rows[0];
  return { uuid: String(r.uuid), short_uuid: String(r.short_uuid), provider: r.provider, provider_id: r.provider_id };
}

export async function findUserByUuid(uuid: string) {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT uuid, short_uuid, provider, provider_id FROM users WHERE uuid = ? LIMIT 1', [uuid]);
  if (!rows || rows.length === 0) return null;
  const r = rows[0];
  return { uuid: String(r.uuid), short_uuid: String(r.short_uuid), provider: r.provider, provider_id: r.provider_id };
}

export async function createUserFromGoogle(sub: string, username: string, x?: string | null, github?: string | null, email?: string | null) {
  const userUuid = crypto.randomUUID();
  const udUuid = crypto.randomUUID();
  const shortUuid = crypto.randomBytes(3).toString('hex');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('INSERT INTO users (uuid, short_uuid, provider, provider_id) VALUES (?, ?, ?, ?)', [userUuid, shortUuid, 'google', sub]);
    await conn.query('INSERT INTO userdata (uuid, user_uuid, username, x, github, email) VALUES (?, ?, ?, ?, ?, ?)', [udUuid, userUuid, username, x || null, github || null, email || null]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  return { uuid: userUuid, short_uuid: shortUuid };
}

export async function updateUserData(userUuid: string, username: string, x?: string | null, github?: string | null, email?: string | null) {
  await pool.query('UPDATE userdata SET username = ?, x = ?, github = ?, email = ? WHERE user_uuid = ?', [username, x || null, github || null, email || null, userUuid]);
}

export async function createMessageForUser(userUuid: string, message: string) {
  const trimmed = String(message || '');
  const MAX_MESSAGE_LEN = 2000;
  if (trimmed.length === 0) throw new Error('message is required');
  if (trimmed.length > MAX_MESSAGE_LEN) throw new Error('message too long');
  const id = crypto.randomUUID();
  await pool.query('INSERT INTO messages (uuid, user_uuid, message) VALUES (?, ?, ?)', [id, userUuid, trimmed]);
}
