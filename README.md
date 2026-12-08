# IDIAONE · OCAI Awards 2026

A full-stack MERN application for **One Creators Asia Impact Awards 2026** — featuring award discovery, creator nominations, guardian consent handling, jury review, and administrator management. Built with React, TypeScript, Express, Mongoose, and MongoDB multi-document transactions, styled with OCAI burgundy-and-gold glassmorphism and official OCAI campaign imagery.

**Live Deployment:** https://ocai-awards.vercel.app  
**Repository:** https://github.com/Darshan101005/IDIAONE

## Setup and Run

Requires Node.js 22.12+ (Node 24 recommended) and a MongoDB replica set / MongoDB Atlas cluster.

1. Install dependencies:

```sh
npm ci
```

2. Create a local `.env` file (ignored by Git) with the following environment variables:

```ini
NODE_ENV=development
PORT=4000
APP_ORIGIN=http://127.0.0.1:5173
MONGODB_URI=<your-mongodb-connection-uri>
JWT_SECRET=<at-least-48-random-hex-characters>
TRUST_PROXY_HOPS=0
```

Generate a strong `JWT_SECRET`:

```sh
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

3. Verify database connectivity, seed initial categories & primary administrator, and start the development servers:

```sh
npm run db:check
npm run seed
npm run dev
```

Open **http://127.0.0.1:5173**. API: `http://127.0.0.1:4000/api`.

Always use `http://127.0.0.1:5173` when `APP_ORIGIN=http://127.0.0.1:5173`; `localhost` is treated as a different origin by the CSRF origin check. Creators sign up directly via `/register`, and administrators can create additional administrator accounts inside **Admin console → Registered users → Add administrator**.

### Non-SRV connection fallback

`npm run db:check -- --save-fallback` first attempts the configured URI. If an `mongodb+srv://` URI fails due to local DNS restrictions on SRV lookups, a standard multi-host `mongodb://host1:27017,host2:27017,host3:27017/idiaone?tls=true&authSource=admin&replicaSet=...` connection string can be used directly while preserving TLS and replica-set transactions.

## Core features

- **Authentication & RBAC:** Registration, login/logout, bcrypt password hashing, revocable HttpOnly JWT session cookies, strict origin enforcement, and protected creator/administrator routes.
- **Award Discovery:** Database-driven award categories, descriptions, expandable eligibility criteria, discipline filters (`Digital`, `Lifestyle`, `Arts`, `Impact`, `Junior`), debounced search, and server-side pagination.
- **Transaction-Safe Nominations:** Self/someone nominations, conditional parent/guardian details and consent for ages `8–17`, three-step review-before-submit workflow, unique `OCAI-2026-...` reference IDs, and live status/remarks tracking.
- **Concurrency & Quota Integrity:** Maximum two distinct categories per user account enforced atomically inside MongoDB snapshot transactions with unique compound indexes (`{ user: 1, award: 1 }`) so simultaneous requests cannot bypass quotas or create duplicates.
- **Administrator Workspace:** Real-time metrics dashboard, paginated nomination inbox with search/status filters, full nominee inspection modal, accept/reject/pending review with remarks and optimistic concurrency (`revision`), full award category CRUD & activation toggling, registered creator inspection, and creating additional administrators (`POST /api/admin/admins`).
- **Editorial UI & Accessibility:** Official OCAI 2026 posters and stage photography, burgundy/gold glassmorphism, hidden browser scrollbars with full native scrolling, local DM Sans & Cormorant Garamond fonts, keyboard-accessible dialogs, and responsive desktop/mobile layouts.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run Express API and Vite frontend concurrently |
| `npm run build` | TypeScript type checks and production Vite bundle |
| `npm start` | Serve built production frontend (`dist`) and `/api` from Express |
| `npm run db:check` | Safe MongoDB connection & ping verification |
| `npm run seed` | Seed award categories and primary administrator (idempotent) |
| `npm run format` | Format source and documentation with Prettier |

## Documentation

- [API documentation](docs/API.md)
- [Postman collection](docs/OCAI.postman_collection.json)
- [Database schema, transaction design, and scaling limits](docs/ARCHITECTURE.md)
- [Award category sample data](docs/sample-data/awards.json)

## Production deployment

```sh
npm ci
npm run build
npm start
```

Configure `NODE_ENV=production`, a 48+ byte `JWT_SECRET`, an HTTPS `APP_ORIGIN`, and your MongoDB Atlas `MONGODB_URI`. Place a TLS reverse proxy in front of the server and set `TRUST_PROXY_HOPS` to the exact trusted proxy count.
