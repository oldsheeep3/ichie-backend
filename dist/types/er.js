"use strict";
/**
 * Types generated from `docs/er.mmd` (Mermaid ER diagram)
 *
 * - DB row types use snake_case to match typical SQL column naming (DB* prefixed).
 * - App types use camelCase for consumption in TypeScript code.
 * - UUID is represented as string here; adjust to a branded type if you want stronger guarantees.
 *
 * NOTE: assumptions
 * - `uuid` is treated as a string (e.g. UUID like `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`).
 * - `short_uuid` is a short identifier, assumed to be 6 characters (char(6)).
 * - Fields marked optional in the ER diagram are optional/nullable here.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.mapMessage = exports.mapUserData = exports.mapUser = void 0;
/**
 * Small mapping helpers (DB -> App) to convert snake_case -> camelCase
 * Use these when you want a clear separation between DB rows and runtime objects.
 */
const mapUser = (db) => ({
    uuid: db.uuid,
    shortUuid: db.short_uuid,
});
exports.mapUser = mapUser;
const mapUserData = (db) => ({
    uuid: db.uuid,
    userUuid: db.user_uuid,
    x: db.x ?? null,
    github: db.github ?? null,
    email: db.email ?? null,
});
exports.mapUserData = mapUserData;
const mapMessage = (db) => ({
    uuid: db.uuid,
    userUuid: db.user_uuid,
    message: db.message,
});
exports.mapMessage = mapMessage;
/**
 * Relationship notes (for runtime logic):
 * - User (1) -> UserData (1)
 * - User (1) -> Message (N)
 */
exports.default = {};
//# sourceMappingURL=er.js.map