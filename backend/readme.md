# Vault API

## Local setup

1. Create a PostgreSQL database and copy `.env.example` to `.env`.
2. Set `DATABASE_URL`, `JWT_SECRET`, and `ENCRYPTION_KEY`. Use a long random JWT secret and generate the encryption key with the command in `.env.example`. Keep both secrets outside source control.
3. Run `psql "$DATABASE_URL" -f src/db/index.sql`. The schema script is safe to run against an existing database and keeps existing records.
4. Run `npm install` and `npm run dev`.
5. Start the frontend with `cd ../frontend && npm run dev`. Set `VITE_API_URL` if the API is not at `http://localhost:3000`.

The API provides registration and login at `/auth/register` and `/auth/login`. Authenticated password operations use `/passwords` and require `Authorization: Bearer <token>`.
