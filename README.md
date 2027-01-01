# ShaDrive

ShaDrive is a cloud-drive application for organizing files and folders, previewing common media types, and managing shared links and deleted items. The repository contains a React/Vite web client and a separate Express API backed by Neon Postgres and S3-compatible object storage.

> **Current integration status:** The web client currently uses a built-in, in-memory mock API with sample data. It does not send its `/api/...` requests to the Express server. The server is a separate backend implementation; connecting the two requires aligning their API paths and response contracts.

## Contents

- [Features](#features)
- [Application flows](#application-flows)
- [Technology](#technology)
- [Repository layout](#repository-layout)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Run and validate](#run-and-validate)
- [Backend API overview](#backend-api-overview)
- [Integration notes](#integration-notes)

## Features

The web demo includes:

- Sign-in and registration screens with a sample user session.
- A drive view with nested folders, breadcrumbs, search, and file sorting.
- Multi-file upload interactions, storage usage display, and file previews for images, video, audio, and PDF.
- Folder and file actions for creating, renaming, moving, and sending items to Trash.
- Restore and permanent-delete actions, plus an Empty Trash flow.
- Share-link creation, copying, revocation, a list of links, and a public share page.
- Responsive navigation and protected dashboard routes.

The server source includes account authentication, folder and file controllers, storage-quota bookkeeping, trash operations, and S3 object helpers. The web demo's behavior and the server's implementation are not yet connected; see [Integration notes](#integration-notes).

## Application flows

### Web demo

```text
Browser
  -> React routes and components
  -> Redux session/drive state
  -> Axios client with in-memory mock adapter
  -> Sample data held in browser-process memory
```

The app checks the mock session on startup. Authenticated users can browse the drive, search and sort files, manage folders and files, and use Trash or sharing views. Mock changes are lost when the page is reloaded.

### Intended server-side storage flow

```text
HTTP request
  -> Express middleware and /api/v1 routes
  -> authentication and controller logic
  -> Neon Postgres for users, folders, files, and share-link metadata
  -> S3-compatible storage for file objects
```

The server initializes its database schema before listening. File uploads pass through temporary disk storage before objects are sent to S3-compatible storage.

## Technology

| Area | Technologies |
| --- | --- |
| Web | React 19, Vite, React Router, Redux Toolkit, Axios, Tailwind CSS |
| API | Node.js, Express 5, express-validator, JWT, bcrypt |
| Persistence | Neon serverless Postgres and S3-compatible object storage |

## Repository layout

```text
.
├── README.md
├── server/
│   ├── package.json
│   └── src/
│       ├── app.js, server.js
│       ├── configs/          # Database and object-storage clients
│       ├── controllers/      # Auth, file, folder, and trash handlers
│       ├── middlewares/      # Auth, upload, validation, rate limits, errors
│       ├── routes/           # Express route definitions
│       ├── services/         # Storage quota and hierarchy operations
│       └── utils/            # Password, token, and S3 helpers
└── web/
    ├── package.json
    ├── index.html
    └── src/
        ├── App.jsx            # Route tree
        ├── components/        # Auth, drive UI, layout, and reusable controls
        ├── config/            # Axios client and mock API
        ├── hooks/             # Drive actions
        ├── pages/             # Login, Drive, sharing, Trash, and 404
        └── store/             # Redux store and slices
```

## Getting started

### Requirements

- Node.js and npm.
- For the standalone server: a Neon-compatible Postgres connection and an S3-compatible bucket with credentials.

### Web demo

```bash
cd web
npm install
npm run dev
```

Open the local URL printed by Vite. The demo is backed by sample data and does not require server credentials.

### Standalone server

Configure the server environment variables described below, then run:

```bash
cd server
npm install
npm run dev
```

The API listens on port `4000` unless `PORT` is set. The `/health` endpoint is available as a basic server check. Database initialization runs during server startup.

## Configuration

Create a `server/.env` file for the backend. Do not commit secrets.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon/Postgres connection string used to initialize and query the database. |
| `JWT_SECRET` | Secret used to sign and verify authentication tokens. |
| `JWT_EXPIRE` | Token lifetime; the code falls back to `7d`. |
| `PORT` | HTTP port; the code falls back to `4000`. |
| `CORS_ORIGIN` | Allowed browser origin; the code falls back to `*`. |
| `AWS_ACCESS_KEY_ID` | Object-storage access key ID. |
| `AWS_SECRET_ACCESS_KEY` | Object-storage secret access key. |
| `AWS_REGION` | Object-storage region. |
| `AWS_S3_BUCKET` | Bucket name; the code falls back to `s3_bucket`. |
| `MAX_FILE_SIZE` | Maximum uploaded file size in bytes. |
| `MAX_STORAGE_PER_USER` | New-user storage quota in bytes. |

The web client also reads `VITE_BASE_URL` as its Axios base URL. The current mock adapter still intercepts requests, so setting this variable alone does **not** connect the UI to the server.

## Run and validate

From `web/`:

```bash
npm run lint
npm run build
npm run preview
```

From `server/`:

```bash
npm run dev
```

There is no configured automated test suite in either package at this time.

## Backend API overview

The Express app mounts its route groups under `/api/v1`:

| Route group | Implemented areas |
| --- | --- |
| `/api/v1/auth` | Registration, login, logout, and authenticated profile |
| `/api/v1/folder` | Folder creation, listing, lookup, rename, move, trash, and restore |
| `/api/v1/file` | Upload, listing, preview URL, rename, move, trash, restore, and permanent deletion |
| `/api/v1/trash` | List trash and empty trash |

Most account, file, folder, and trash operations require authentication. The database schema includes a `share_links` table, but the Express app currently has no share routes.

## Integration notes

- The web client's mock adapter in `web/src/config/api.js` handles its `/api/...` requests in memory and seeds sample users, files, folders, and share links. Its mutations are temporary and reset on reload.
- The server mounts routes at `/api/v1/...`, while the web client calls `/api/...`; their expected request and response shapes also differ. The mock adapter means changing `VITE_BASE_URL` does not bypass this behavior.
- Sharing is implemented in the web mock, but no corresponding Express share endpoints are currently registered.
- Before using the server with a real S3-compatible provider, review `server/src/configs/s3.config.js`: its S3 client currently assigns the endpoint from `AWS_ACCESS_KEY_ID`, rather than from a dedicated endpoint setting.