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

export type UUID = string;
export type ShortUUID = string; // expected length 6

/** DB row shapes (snake_case) — use when reading/writing DB directly */
export interface DBUser {
  uuid: UUID;
  short_uuid: ShortUUID;
  /** OAuth provider name, e.g. 'google' */
  provider?: string | null;
  /** Provider-specific id (Google sub) */
  provider_id?: string | null;
}

export interface DBUserData {
  uuid: UUID;
  user_uuid: UUID;
  name: string;
  x?: string | null;
  github?: string | null;
  email?: string | null;
}

export interface DBMessage {
  uuid: UUID;
  user_uuid: UUID;
  message: string;
}

/** Application shapes (camelCase) — more ergonomic in TS code */
export interface User {
  uuid: UUID;
  shortUuid: ShortUUID;
}

export interface UserData {
  uuid: UUID;
  userUuid: UUID;
  x?: string | null;
  github?: string | null;
  email?: string | null;
}

export interface Message {
  uuid: UUID;
  userUuid: UUID;
  message: string;
}

/**
 * Small mapping helpers (DB -> App) to convert snake_case -> camelCase
 * Use these when you want a clear separation between DB rows and runtime objects.
 */
export const mapUser = (db: DBUser): User => ({
  uuid: db.uuid,
  shortUuid: db.short_uuid,
});

export const mapUserData = (db: DBUserData): UserData => ({
  uuid: db.uuid,
  userUuid: db.user_uuid,
  x: db.x ?? null,
  github: db.github ?? null,
  email: db.email ?? null,
});

export const mapMessage = (db: DBMessage): Message => ({
  uuid: db.uuid,
  userUuid: db.user_uuid,
  message: db.message,
});

/**
 * Relationship notes (for runtime logic):
 * - User (1) -> UserData (1)
 * - User (1) -> Message (N)
 */

export default {} as const;
