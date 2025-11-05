# SureChigai - Backend (local/dev)

This workspace includes a minimal MySQL schema and a small Express server implementing the endpoints defined in `docs/swagger.yaml`.

Quick steps

1. Start MySQL (initializes schema):

```bash
docker-compose up -d
```

The compose file starts a MySQL 8 instance and applies `docker/mysql/init.sql` to create the database and tables.

2. Install dependencies and run the server locally:

```bash
pnpm install
cp .env.example .env
# adjust .env if your DB is remote or credentials differ
pnpm start
```

Defaults assume MySQL listening on localhost:3306 with user/password set in `.env.example`.

Endpoints implemented (per `docs/swagger.yaml`):
- GET /public/messages?short_useruuid=abc123&short_useruuid=def456
 - POST /auth/google (register/login via Google ID token)
 - PUT /message  (Authorization: Bearer <Google ID token>)
 - POST /me (register) NOTE: legacy; prefer /auth/google flow
 - PUT /me (update, Authorization: Bearer <Google ID token>)

Auth (Google-only):
- New flow uses Google ID tokens. Client should authenticate with Google, then call `POST /auth/google` with the `idToken` and optional fields (username, x, github, email, message) to register or update the user. The server verifies the token using the configured `GOOGLE_CLIENT_ID` and maps users by Google `sub`.

Legacy short_uuid tokens are no longer used for auth; the server requires Google ID tokens for protected endpoints.

Environment (new):
- Set `GOOGLE_CLIENT_ID` in `.env` to your OAuth client ID to enable ID token verification.
