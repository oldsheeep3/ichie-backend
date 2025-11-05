"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.postMe = postMe;
exports.putMe = putMe;
const crypto_1 = __importDefault(require("crypto"));
const db_1 = require("./db");
async function postMe(req, res) {
    const { username, x, github, email } = req.body || {};
    if (!username || typeof username !== 'string')
        return res.status(400).json({ error: 'username is required' });
    const userUuid = crypto_1.default.randomUUID();
    const udUuid = crypto_1.default.randomUUID();
    const shortUuid = crypto_1.default.randomBytes(3).toString('hex');
    try {
        const conn = await db_1.pool.getConnection();
        try {
            await conn.beginTransaction();
            await conn.query('INSERT INTO users (uuid, short_uuid) VALUES (?, ?)', [userUuid, shortUuid]);
            await conn.query('INSERT INTO userdata (uuid, user_uuid, username, x, github, email) VALUES (?, ?, ?, ?, ?, ?)', [udUuid, userUuid, username, x || null, github || null, email || null]);
            await conn.commit();
        }
        catch (err) {
            await conn.rollback();
            throw err;
        }
        finally {
            conn.release();
        }
        return res.status(201).json({ username, x: x || null, github: github || null, email: email || null, shortUuid });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ error: 'DB error' });
    }
}
async function putMe(req, res) {
    const { username, x, github, email } = req.body || {};
    if (!username || typeof username !== 'string')
        return res.status(400).json({ error: 'username is required' });
    try {
        await db_1.pool.query('UPDATE userdata SET username = ?, x = ?, github = ?, email = ? WHERE user_uuid = ?', [username, x || null, github || null, email || null, req.user?.uuid]);
        return res.json({ username, x: x || null, github: github || null, email: email || null });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ error: 'DB error' });
    }
}
//# sourceMappingURL=me.js.map