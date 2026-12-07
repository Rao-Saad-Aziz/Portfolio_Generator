# AI Engineer Portfolio

A three-page Next.js portfolio with a private owner dashboard, PostgreSQL persistence (Supabase-ready), project case studies, profile onboarding, media uploads, and a contact inbox. JavaScript only; no Docker required.

## Start here on Windows

Install Node.js **22.13+ (22 or 24 LTS)** and PostgreSQL **15+**, or create a free **Supabase** project ([SUPABASE.md](SUPABASE.md)). Extract the ZIP into a folder such as `C:\Projects\AI-Portfolio`. Open PowerShell in that folder. `package.json` must be in the current folder.

```powershell
npm.cmd ci
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
notepad .env
```

Paste the generated value into `SESSION_SECRET`. Set `DATABASE_URL` to a PostgreSQL connection string and leave `APP_URL=http://localhost:3000` for local use. URL-encode special characters in the password. Never share `.env`.

**Supabase (recommended, free):** create a project, open **Project Settings → Database → Connection string**, and use the **Session pooler** string (port `5432`) for migrations and the **Transaction pooler** string (port `6543`) for the deployed app. Add `?sslmode=require` if it is not already present. See [SUPABASE.md](SUPABASE.md) for the exact Vercel setup.

**Local PostgreSQL:** create a database, then set the connection string:

```sql
CREATE DATABASE ai_portfolio;
```

```text
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@127.0.0.1:5432/ai_portfolio
DATABASE_SSL=false
```

Use your database's actual host. On managed hosting, create the database/user in the provider panel.

Back in PowerShell:

```powershell
npm.cmd run db:migrate
npm.cmd run admin:create
npm.cmd run dev
```

Enter your admin email and a password of at least 12 characters when prompted. Password input is hidden. Open `http://localhost:3000/admin/login`, sign in, and complete the three-step setup. The public portfolio is `http://localhost:3000`.

Optional draft examples:

```powershell
npm.cmd run db:seed
```

Examples remain private until explicitly published and retain a visible demo label. Remove them through **Pages & SEO → Remove demo entries**. Seeding never replaces existing content. Create new records for real projects.

## Client handover

- **Profile & setup:** identity, introduction, biography, contact links, photo, CV, accent preset.
- **Projects:** problem, solution, contribution, technologies, outcomes, screenshots, links, featured status, and publishing.
- **Services / Skills / Experience / Education / Achievements:** add, edit, publish, reorder, and delete.
- **Media & CV:** upload PNG/JPEG/WebP or plain PDF (8 MB maximum). Select uploaded assets in the corresponding forms.
- **Messages:** read and delete enquiries; newest 500 are shown. Delete resolved messages to access older ones.
- **Pages & SEO:** edit major headings and buttons, control optional sections, change metadata.
- **Security:** update password; this signs out all sessions.

Lower display-order numbers appear first; titles break ties. Arrow buttons adjust the number by one. Use distinct order values (e.g. 10, 20, 30) when exact order matters. Empty optional sections are hidden. Project details use native accessible expand/collapse controls, not modals.

The admin login email is private and separate from the public contact email. Administrative email changes require a database administrator; the dashboard changes only the public email.

## Production

Read **[HOSTINGER.md](HOSTINGER.md)** for Node hosting, or **[SUPABASE.md](SUPABASE.md)** for Vercel + Supabase. This is a Node.js application, not a static HTML ZIP. It needs a running PostgreSQL database and an S3-compatible private media bucket. Set the final HTTPS `APP_URL`, generate a unique session secret, configure storage, apply migrations, create your admin, then build/start:

```text
npm ci
npm run build
npm start
```

The server honors the hosting provider's `PORT`. Production cookies require HTTPS. `npm start` is not intended for insecure HTTP admin access. For local development use `npm run dev`.

After deployment, `GET /api/health` returns `200` with `{ "status": "ok", "database": "ok" }` when the app can reach PostgreSQL. A `503` response means the application is running but its database configuration or service is unavailable; the response does not expose connection details.

Scripts use `.env` locally. With platform-provided environment variables and no `.env` file, invoke scripts directly, e.g. `node scripts/migrate.mjs` and `node scripts/admin.mjs create`.

## Authentication and recovery

Iron Session seals an HTTP-only cookie; the random session token is also checked against a hashed server-side record. Sessions expire after eight hours. Logout revokes that session; password change/recovery revokes all sessions. Passwords use bcrypt with cost 12 and are limited to 72 UTF-8 bytes to prevent truncation.

```powershell
npm.cmd run admin:reset
```

Provide the existing admin email and a new password. Alternatively, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` temporarily in `.env` for the CLI, run the command, and immediately remove those variables. Never commit or package these values.

## Configuration

Every variable is explained in `.env.example`. Optional SMTP sends a notification after successful message storage. Failed notifications do not lose messages. Use a verified `SMTP_FROM`; user input is never used as the sender. The dashboard is the authoritative inbox.

Set `TRUSTED_IP_HEADER` only when your reverse proxy overwrites that header. Otherwise keep `none`; this uses conservative shared buckets, plus per-email login throttling. Do not blindly trust client-supplied `x-forwarded-for`; Vercel is detected automatically and its `x-forwarded-for` is used. Rate limits are stored in PostgreSQL and therefore shared by app instances. Check your host's documented proxy behavior before changing this setting.

Images are decoded, resized, stripped of metadata, and re-encoded as WebP. PDFs are checked for a PDF header, EOF, and common active-content markers, and served as downloads; this is not an antivirus guarantee. Only the trusted owner can upload. Keep production buckets private. Public media is served only when referenced by the public profile or a published item; other media requires login. A file still referenced by any item, including a draft, cannot be deleted. Replacing a file leaves the old file in the library until you explicitly delete it.

Public pages read current data on every request, so publishing changes does not require redeploying. Source-code changes do require a build/deploy. Cached social previews in third-party apps may refresh later.

## Maintenance and backups

Run `npm run cleanup` periodically (e.g. daily) to purge expired sessions and rate-limit rows. Contact messages are kept until the owner deletes them; define your own retention policy and add any locally required privacy notice before collecting public enquiries.

Back up the PostgreSQL database and private object bucket together. A shell-independent dump example:

```text
pg_dump "postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require" --no-owner --no-privileges --file=portfolio-backup.sql
```

Restore into an empty database using `psql "postgresql://..." --file=portfolio-backup.sql`, or use Supabase's dashboard backup/restore. Restore the corresponding bucket objects with the same keys, set the storage environment variables, then run migrations and verify the site. Never restore sensitive production data into a publicly accessible test environment. Use the provider's bucket versioning/backup facility; the database alone does not include image/PDF bytes. Local development uploads are in `storage/` and require a separate backup.

Migrations run in filename order under a database advisory lock and record checksums. The initial migration is idempotent; run it against a fresh Supabase database with the Session pooler (or direct) connection string. Never edit applied migrations. For later schema changes add a new migration and back up first.

## Tests

```text
npm test
npm run lint
npm run build
```

Integration tests require the running app and a dedicated test database/admin. Set `TEST_ADMIN_EMAIL` and `TEST_ADMIN_PASSWORD` in your local test environment (never production), then run `npm run test:integration`. They create/delete temporary projects and messages and exercise real HTTP auth and visibility. Without those credentials the integration test is explicitly skipped.

Browser checks: `npx playwright install chromium`, start the app, then `npm run test:ui`. See `VERIFICATION.md` for what was actually run in the delivery environment.

## Troubleshooting

- **ENOENT package.json:** open the extracted project folder itself in your terminal.
- **Database access denied or TLS errors:** confirm host, password, URL encoding, `DATABASE_SSL`, and `DATABASE_SSL_REJECT_UNAUTHORIZED`. Supabase requires TLS; use the pooler hostname (not the direct IPv6 host) from Vercel.
- **Page temporarily unavailable:** inspect server logs and verify database setup/migrations.
- **403 origin error:** `APP_URL` must exactly match the origin visitors use, including HTTPS and `www` if applicable. Redirect alternate domains to that origin.
- **Login returns to sign-in:** production requires HTTPS; verify `SESSION_SECRET` is stable across restarts/instances.
- **Uploads fail in production:** configure the private S3 bucket; local disk uploads are intentionally development-only.
- **429 too many attempts:** wait for the bucket to expire (login 15 minutes; contact/upload 1 hour). Review trusted proxy configuration before launch.
- **Hostinger cannot detect the app:** upload this ZIP directly; do not wrap it in another folder or select only the `app/` directory.

No paid AI API is needed. All names, project content, credentials, and real achievements are supplied by the owner.
