"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const body_parser_1 = __importDefault(require("body-parser"));
const crypto_1 = __importDefault(require("crypto"));
const db_1 = require("./components/db");
const auth_1 = require("./components/auth");
const messages_1 = require("./components/messages");
const me_1 = require("./components/me");
const google_1 = require("./components/google");
const app = (0, express_1.default)();
app.use(body_parser_1.default.json());
app.get('/messages', messages_1.getPublicMessages);
app.put('/message', auth_1.bearerAuth, async (req, res) => {
    const { message } = req.body || {};
    if (typeof message !== 'string' || message.trim() === '') {
        return res.status(400).json({ error: 'message is required' });
    }
    const trimmed = message.trim();
    const MAX_MESSAGE_LEN = 2000;
    if (trimmed.length > MAX_MESSAGE_LEN) {
        return res.status(400).json({ error: `message must be <= ${MAX_MESSAGE_LEN} chars` });
    }
    const id = crypto_1.default.randomUUID();
    try {
        const userUuid = req.user?.uuid;
        if (!userUuid)
            return res.status(401).json({ error: 'Unauthorized' });
        await db_1.pool.query('INSERT INTO messages (uuid, user_uuid, message) VALUES (?, ?, ?)', [id, userUuid, trimmed]);
        return res.json({ useruuid: userUuid, messageId: id });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ error: 'DB error' });
    }
});
app.post('/me', me_1.postMe);
app.put('/me', auth_1.bearerAuth, me_1.putMe);
/**
 * POST /auth/google
 * Body: { idToken, username?, x?, github?, email?, message? }
 * - Verifies Google ID token
 * - If user exists (provider_id), update userdata and optionally create message
 * - If user does not exist, create user + userdata and optionally create message
 */
app.post('/auth/google', async (req, res) => {
    const { idToken, username, x, github, email, message } = req.body || {};
    if (!idToken || typeof idToken !== 'string')
        return res.status(400).json({ error: 'idToken is required' });
    try {
        const payload = await (0, google_1.verifyGoogleIdToken)(idToken);
        const sub = String(payload.sub);
        // Lazy import to avoid circular issues
        const { findUserByGoogleSub, createUserFromGoogle, updateUserData, createMessageForUser } = await Promise.resolve().then(() => __importStar(require('./components/google')));
        const existing = await findUserByGoogleSub(sub);
        if (existing) {
            // update userdata if provided
            if (username)
                await updateUserData(existing.uuid, username, x, github, email);
            if (message)
                await createMessageForUser(existing.uuid, message);
            // create session token
            const { createSession } = await Promise.resolve().then(() => __importStar(require('./components/session')));
            const sessionToken = createSession({ useruuid: existing.uuid, shortUuid: existing.short_uuid });
            return res.json({ useruuid: existing.uuid, shortUuid: existing.short_uuid, sessionToken });
        }
        // create new user
        const nameToUse = username || payload.name || 'unknown';
        const created = await createUserFromGoogle(sub, nameToUse, x || null, github || null, email || null);
        if (message)
            await createMessageForUser(created.uuid, message);
        const { createSession } = await Promise.resolve().then(() => __importStar(require('./components/session')));
        const sessionToken = createSession({ useruuid: created.uuid, shortUuid: created.short_uuid });
        return res.status(201).json({ useruuid: created.uuid, shortUuid: created.short_uuid, sessionToken });
    }
    catch (err) {
        console.error('auth/google error', err?.message || err);
        return res.status(400).json({ error: 'Invalid Google token or request' });
    }
});
const port = process.env.PORT ? Number(process.env.PORT) : 3000;
(0, db_1.initDb)().then(() => {
    app.listen(port, () => console.log(`Server listening on ${port}`));
}).catch(err => {
    console.error('Failed to initialize DB pool', err);
    process.exit(1);
});
//# sourceMappingURL=server.js.map