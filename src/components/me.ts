import { Request, Response } from 'express';
import crypto from 'crypto';
import { pool } from './db';
import { AuthenticatedRequest } from './auth';

export async function postMe(req: Request, res: Response) {
  const { username, x, github, email } = req.body || {};
  if (!username || typeof username !== 'string') return res.status(400).json({ error: 'username is required' });
  const userUuid = crypto.randomUUID();
  const udUuid = crypto.randomUUID();
  const shortUuid = crypto.randomBytes(3).toString('hex');
  try {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('INSERT INTO users (uuid, short_uuid) VALUES (?, ?)', [userUuid, shortUuid]);
      await conn.query('INSERT INTO userdata (uuid, user_uuid, username, x, github, email) VALUES (?, ?, ?, ?, ?, ?)', [udUuid, userUuid, username, x || null, github || null, email || null]);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
    return res.status(201).json({ username, x: x || null, github: github || null, email: email || null, shortUuid });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'DB error' });
  }
}

export async function putMe(req: AuthenticatedRequest, res: Response) {
  const { username, x, github, email } = req.body || {};
  if (!username || typeof username !== 'string') return res.status(400).json({ error: 'username is required' });
  try {
    await pool.query('UPDATE userdata SET username = ?, x = ?, github = ?, email = ? WHERE user_uuid = ?', [username, x || null, github || null, email || null, req.user?.uuid]);
    return res.json({ username, x: x || null, github: github || null, email: email || null });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'DB error' });
  }
}
