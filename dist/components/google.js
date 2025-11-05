"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyGoogleIdToken = verifyGoogleIdToken;
exports.findUserByGoogleSub = findUserByGoogleSub;
exports.findUserByUuid = findUserByUuid;
exports.createUserFromGoogle = createUserFromGoogle;
exports.updateUserData = updateUserData;
exports.createMessageForUser = createMessageForUser;
const google_auth_library_1 = require("google-auth-library");
const db_1 = require("./db");
const crypto_1 = __importDefault(require("crypto"));
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
if (!CLIENT_ID) {
    // Note: we don't throw here because tests/local runs may not set it.
    // Verification will fail at runtime if not configured.
}
const client = new google_auth_library_1.OAuth2Client(CLIENT_ID);
async function verifyGoogleIdToken(idToken) {
    if (!CLIENT_ID)
        throw new Error('GOOGLE_CLIENT_ID not configured');
    const ticket = await client.verifyIdToken({ idToken, audience: CLIENT_ID });
    const payload = ticket.getPayload();
    if (!payload)
        throw new Error('Invalid token payload');
    return payload;
}
async function findUserByGoogleSub(sub) {
    const [rows] = await db_1.pool.query('SELECT uuid, short_uuid, provider, provider_id FROM users WHERE provider = ? AND provider_id = ? LIMIT 1', ['google', sub]);
    if (!rows || rows.length === 0)
        return null;
    const r = rows[0];
    return { uuid: String(r.uuid), short_uuid: String(r.short_uuid), provider: r.provider, provider_id: r.provider_id };
}
async function findUserByUuid(uuid) {
    const [rows] = await db_1.pool.query('SELECT uuid, short_uuid, provider, provider_id FROM users WHERE uuid = ? LIMIT 1', [uuid]);
    if (!rows || rows.length === 0)
        return null;
    const r = rows[0];
    return { uuid: String(r.uuid), short_uuid: String(r.short_uuid), provider: r.provider, provider_id: r.provider_id };
}
async function createUserFromGoogle(sub, username, x, github, email) {
    const userUuid = crypto_1.default.randomUUID();
    const udUuid = crypto_1.default.randomUUID();
    const shortUuid = crypto_1.default.randomBytes(3).toString('hex');
    const conn = await db_1.pool.getConnection();
    try {
        await conn.beginTransaction();
        await conn.query('INSERT INTO users (uuid, short_uuid, provider, provider_id) VALUES (?, ?, ?, ?)', [userUuid, shortUuid, 'google', sub]);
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
    return { uuid: userUuid, short_uuid: shortUuid };
}
async function updateUserData(userUuid, username, x, github, email) {
    await db_1.pool.query('UPDATE userdata SET username = ?, x = ?, github = ?, email = ? WHERE user_uuid = ?', [username, x || null, github || null, email || null, userUuid]);
}
async function createMessageForUser(userUuid, message) {
    const trimmed = String(message || '');
    const MAX_MESSAGE_LEN = 2000;
    if (trimmed.length === 0)
        throw new Error('message is required');
    if (trimmed.length > MAX_MESSAGE_LEN)
        throw new Error('message too long');
    const id = crypto_1.default.randomUUID();
    await db_1.pool.query('INSERT INTO messages (uuid, user_uuid, message) VALUES (?, ?, ?)', [id, userUuid, trimmed]);
}
//# sourceMappingURL=google.js.map