# ShaDrive

ShaDrive is a self-hosted cloud-drive application. It provides account-based file storage, nested folders, file previews, trash and restore workflows, and public share links. The web client is built with React and Vite; the API is an Express service backed by Neon Postgres and S3-compatible object storage.

## Features

- User registration, login, and cookie-based authentication.
- Upload, browse, search, sort, preview, rename, and move files.
- Create, nest, move, rename, and trash folders.
- Restore items or permanently delete them.
- Generate, list, copy, open, and revoke share links.
- Per-user storage quota tracking.
- Responsive web interface with protected drive and trash pages.

## Architecture

```text
Browser -> React/Vite static web app -> Express API
                                      -> Neon Postgres (metadata)
                                      -> S3-compatible storage (file objects)
```

The API initializes the database tables and indexes during startup. File metadata and share-link records are stored in Postgres; uploaded file content is stored in the configured object-storage bucket. Preview and download URLs are signed and expire after five hours.

## Requirements

- Node.js and npm versions supported by the Vite version in `web/package-lock.json`.
- A Neon-compatible Postgres database.
- An existing S3-compatible bucket and credentials.
- HTTPS for production deployments.

## Configuration

Keep server secrets on the API host. Do not commit `.env` files or expose server credentials through `VITE_*` variables.

Create `server/.env` with the following settings:

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Neon/Postgres connection string. |
| `JWT_SECRET` | Yes | High-entropy secret used to sign authentication tokens. |
| `JWT_EXPIRE` | No | JWT lifetime; defaults to `7d`. |
| `NODE_ENV` | Production | Set to `production` to enable secure, `SameSite=None` authentication cookies. |
| `PORT` | No | API listening port; defaults to `4000`. |
| `CORS_ORIGIN` | No | Comma-separated list of allowed web-app origins; defaults to `http://localhost:5173`. Use exact origins without paths. |
| `AWS_ACCESS_KEY_ID` | Yes | Object-storage access key. |
| `AWS_SECRET_ACCESS_KEY` | Yes | Object-storage secret key. |
| `AWS_REGION` | Yes | Object-storage region. |
| `AWS_ENDPOINT_URL_S3` | Provider-dependent | S3-compatible endpoint. Set this for providers that require a custom endpoint; AWS deployments may use the SDK default endpoint. |
| `AWS_S3_BUCKET` | Yes | Name of an already-created bucket. |
| `MAX_FILE_SIZE` | Yes | Maximum upload size in bytes. Configure a positive integer; uploads are buffered in API memory before being sent to object storage. |
| `MAX_STORAGE_PER_USER` | No | New-account quota in bytes; defaults to 1 GiB. |

The web client reads `VITE_BASE_URL` at build time. Set it to the API origin, for example `https://api.example.com` (without an `/api` suffix). For production, provide it as a build environment variable or in `web/.env.production`.

## Local development

### Start the API

1. Create `server/.env` and configure the database, JWT, and object-storage variables.
2. Install dependencies and start the server:

   ```bash
   cd server
   npm ci
   node ./src/server.js
   ```

The API defaults to `http://localhost:4000`. Database initialization runs before the API begins listening.

### Start the web client

In a second terminal:

```bash
cd web
npm ci
npm run dev
```

The Vite development server defaults to `http://localhost:5173`. The client uses `http://localhost:4000` as its default API origin; set `VITE_BASE_URL` if the API is running elsewhere.

## Production deployment

Deploy the API and web client as separate services, or serve them behind a reverse proxy. This repository does not include a container image, process manager, or provider-specific deployment configuration.

### API service

1. Provision Postgres and an S3-compatible bucket. Keep the bucket private and grant the API credentials only the object-storage permissions it needs.
2. Install production dependencies in `server/` with `npm ci --omit=dev`.
3. Inject the server environment variables through the hosting provider's secret/configuration facility. Set `NODE_ENV=production`, a strong `JWT_SECRET`, `DATABASE_URL`, object-storage credentials, and a positive `MAX_FILE_SIZE`.
4. Start the API with:

   ```bash
   node ./src/server.js
   ```

5. Configure TLS and a reverse proxy or platform router to forward requests to the configured `PORT`.

Database initialization uses `CREATE TABLE IF NOT EXISTS` and creates indexes at startup; it is not a versioned migration system. The database role must be able to create the required tables and indexes. Back up the database and object-storage bucket according to your operational requirements.

### Web client

Build the static client with the public API origin set at build time:

```bash
cd web
npm ci
npm run lint
npm run build
```

Publish `web/dist/` to an HTTPS static host. Configure the host to serve `index.html` for application routes such as `/drive/...`, `/shared`, and `/s/:token`, while allowing `/api/...` requests to reach the API. `npm run preview` is for local build review, not a production web server.

### Cross-origin cookies and CORS

The API enables credentialed CORS for the origins in `CORS_ORIGIN`, and the web client sends cookies with API requests. Configure every production web origin exactly in `CORS_ORIGIN`. With `NODE_ENV=production`, authentication cookies are `Secure` and `SameSite=None`, so both the web app and API must use HTTPS. Browser policies may block third-party cookies; deploying the web app and API on the same site is recommended.

## Operations and security

- Keep `DATABASE_URL`, `JWT_SECRET`, and object-storage credentials in the hosting provider's secret manager.
- Use a private bucket; the API provides access using expiring signed URLs and authenticated endpoints.
- Set the hosting platform's maximum request size consistently with `MAX_FILE_SIZE`. Uploads are buffered in memory, so set a safe limit for the available API memory and expected concurrency.
- The built-in authentication rate limits use in-process memory. If running multiple API instances, use a shared rate-limit store at the hosting layer or configure a distributed store.
- `/health` is a basic liveness endpoint. It does not verify database or object-storage connectivity.
- User registration is enabled through the web app and the `/api/auth/register` endpoint. Apply any account-creation restrictions required by your deployment.

## API overview

| Route | Purpose |
| --- | --- |
| `/api/auth` | Registration, login, logout, and authenticated profile. |
| `/api/files` | Upload, list, preview URL, rename, move, trash, restore, and permanent deletion. |
| `/api/folders` | Create, list, look up, rename, move, trash, restore, and permanent deletion. |
| `/api/trash` | List trash and empty trash. |
| `/api/shares` | Create, list, access, and revoke share links. |
| `/health` | Basic API liveness response. |

Account, file, folder, trash, and share-management endpoints require authentication. Public share access uses the share token.

## Validation

Run the web lint and production build from `web/`:

```bash
npm run lint
npm run build
```

The server package does not currently define an automated test suite.
