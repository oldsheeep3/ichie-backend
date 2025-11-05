"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bearerAuth = bearerAuth;
const google_1 = require("./google");
const session_1 = require("./session");
/**
 * Auth middleware supports either:
 * - Session JWT (signed by server) OR
 * - Google ID token (idToken)
 *
 * Preference: try session verification first, then fall back to Google ID token verification.
 */
async function bearerAuth(req, res, next) {
    const auth = req.header('authorization');
    if (!auth || !auth.startsWith('Bearer '))
        return res.status(401).json({ error: 'Missing token' });
    const token = auth.slice('Bearer '.length).trim();
    // 1) Try session JWT
    try {
        const payload = (0, session_1.verifySession)(token);
        // payload contains useruuid
        const user = await (0, google_1.findUserByUuid)(payload.useruuid);
        if (!user)
            return res.status(401).json({ error: 'Invalid session' });
        req.user = user;
        return next();
    }
    catch (sessionErr) {
        // ignore and try Google ID token path
    }
    // 2) Fall back to Google ID token
    try {
        const payload = await (0, google_1.verifyGoogleIdToken)(token);
        const sub = String(payload.sub);
        const user = await (0, google_1.findUserByGoogleSub)(sub);
        if (!user)
            return res.status(401).json({ error: 'User not registered' });
        req.user = user;
        req.googlePayload = payload;
        return next();
    }
    catch (err) {
        console.error('Auth error', err?.message || err);
        return res.status(401).json({ error: 'Invalid or missing token' });
    }
}
//# sourceMappingURL=auth.js.map