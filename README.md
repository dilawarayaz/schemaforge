# SchemaForge — Visual Database Schema Designer

Design your database visually — tables, columns, relations — and get ready-to-run
**PostgreSQL, MySQL or SQLite**, a **Prisma schema**, and **TypeScript types** instantly.
Free, no sign-up, 100% client-side: your design never leaves your browser.

## 🔗 Live demo

**https://schemaforge-dilawars-projects-825d5766.vercel.app/**

## Features

- **Visual table editor** — add/duplicate/delete tables, add/reorder/delete columns,
  13 column types (ID, string, text, int, bigint, float, decimal, boolean, datetime,
  date, JSON, UUID, enum)
- **Real relations** — pick a foreign-key target from primary/unique columns and choose
  `ON DELETE CASCADE / SET NULL / RESTRICT / NO ACTION`
- **4 starter templates** — Blog, E-commerce, SaaS App, Blank starter
- **Smart validation** — duplicate names, broken references, missing primary keys,
  reserved SQL words, plain-text password warnings, money-in-float warnings
- **5 exports, copy or download** — PostgreSQL (with enum types + FK indexes), MySQL
  (InnoDB, inline ENUMs), SQLite (foreign-key pragma, AUTOINCREMENT), Prisma schema
  (models, relations, `@map`, composite `@@id`), TypeScript interfaces
- **Auto-save + backup** — design persists in `localStorage`; export/import JSON backups

## Tech stack

- Next.js 14 (App Router) + React 18
- TypeScript
- Tailwind CSS
- Zero backend, zero API keys — the schema engine (`lib/schema.ts`) is pure TypeScript
  with unit tests in `test-lib.mts`

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Build

```bash
npm run build
npm start
```
