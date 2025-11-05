import { Request, Response } from 'express';
import type { RowDataPacket } from 'mysql2';
import { pool } from './db';

type MessageRow = RowDataPacket & {
  messageId: string;
  useruuid: string;
  short_uuid: string;
  created_at: string; // ISO datetime from DB
};

export type MessageRef = {
  messageId: string;
  useruuid: string;
  shortUuid?: string;
  receivedAt: string; // ISO datetime
};

/**
 * GET /messages
 * Query: short_useruuid (array)
 * Returns: array of MessageRef { messageId, useruuid, shortUuid, receivedAt }
 */
export async function getPublicMessages(req: Request, res: Response) {
  const shortIds = req.query.short_useruuid;
  let arr = Array.isArray(shortIds) ? shortIds.map(String) : (shortIds ? [String(shortIds)] : []);
  // Sanitize and validate short IDs to expected short_uuid format (hex 6 chars)
  arr = arr.map(s => String(s).trim()).filter(s => /^[0-9a-fA-F]{6}$/.test(s));
  // Limit the number of IDs to avoid very large IN(...) clauses
  const MAX_IDS = 50;
  if (arr.length > MAX_IDS) arr = arr.slice(0, MAX_IDS);
  try {
    if (arr.length === 0) return res.json([] as MessageRef[]);
    const placeholders = arr.map(() => '?').join(',');
    const sql = `
      SELECT m.uuid as messageId, u.uuid as useruuid, u.short_uuid, m.created_at
      FROM users u
      JOIN messages m ON m.user_uuid = u.uuid
      WHERE u.short_uuid IN (${placeholders})
      ORDER BY m.created_at ASC
    `;
    const [rows] = await pool.query<MessageRow[]>(sql, arr);
    const out: MessageRef[] = rows.map((r: MessageRow) => ({
      messageId: r.messageId,
      useruuid: r.useruuid,
      shortUuid: r.short_uuid,
      receivedAt: new Date(r.created_at).toISOString(),
    }));
    return res.json(out);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'DB error' });
  }
}
