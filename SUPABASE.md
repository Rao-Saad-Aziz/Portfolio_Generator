# Deploy on Vercel with Supabase PostgreSQL

This project is a single Next.js full-stack app. The frontend, API routes, and admin backend all run on Vercel; Supabase provides the PostgreSQL database. Media files must live in a private S3-compatible bucket because Vercel's filesystem is ephemeral.

> Free limits are not unlimited. Supabase Free gives roughly 500 MB database storage and 5 GB egress, and pauses a project after about a week of inactivity. Vercel Hobby gives 100 GB transfer, 1M function invocations, 4 CPU-hours/month, 100 deployments/day, and is for non-commercial use. A portfolio comfortably fits, but read the providers' current pricing before launch.

## Current deployment

| Item | Value |
|---|---|
| App | <https://portfoliogenerator-lime.vercel.app> |
| Vercel project | `portfoliogenerator` (Git: `Rao-Saad-Aziz/Portfolio_Generator`, branch `main`) |
| Database | Supabase PostgreSQL 17, region `ap-southeast-2` |
| Database schema | `migrations/001_initial.sql` applied |
| Owner account | `moinashfaq18@gmail.com` (password must be changed after first sign-in) |
| Media storage | Supabase Storage, private bucket `Portfolio`, S3 endpoint `https://urfpeiijvupczrlmignx.storage.supabase.co/storage/v1/s3`, region `ap-southeast-2`, `S3_FORCE_PATH_STYLE=true` |
| Health check | `GET /api/health` returns `{"status":"ok","database":"ok"}` |

Media upload, delete, and the CV download are verified in production. Supabase Storage is used instead of R2/S3 because it needs no payment card: the free plan includes about 1 GB.

The remaining sections are the full from-scratch procedure, kept for rebuilding or moving to another account.

## 1. Create the Supabase project

1. Sign in at <https://supabase.com> and create a project.
2. Choose a region close to your Vercel function region (for example, both in Mumbai or both in Virginia).
3. Save the database password. It is shown once.

## 2. Copy both connection strings

Open **Project Settings → Database → Connection string**.

| Purpose | Pooler | Port | Used by |
|---|---|---|---|
| App runtime on Vercel | **Transaction pooler** | `6543` | `DATABASE_URL` in Vercel |
| Migrations / admin CLI | **Session pooler** (or direct) | `5432` | local `.env` and CLI commands |

Add `?sslmode=require` if the copied string does not already include it. Use the pooler hostname, not the direct IPv6 host: Vercel functions cannot reach the IPv6-only direct endpoint reliably.

Example runtime URL:

```text
postgresql://postgres.abcdefghijklmno:YOUR_PASSWORD@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?sslmode=require
```

URL-encode special characters in the password (`@` → `%40`, `#` → `%23`, etc.).

## 3. Create the schema and owner (once)

Run these from the project folder on your computer. Use the **Session pooler** string here so the migration advisory lock works.

```powershell
$env:DATABASE_URL="postgresql://postgres.abcdefghijklmno:YOUR_PASSWORD@aws-0-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=require"
$env:DATABASE_SSL="true"
node scripts/migrate.mjs
```

Create the owner account (non-interactive example):

```powershell
$env:ADMIN_EMAIL="you@example.com"
$env:ADMIN_PASSWORD="a-strong-password-at-least-12-chars"
node scripts/admin.mjs create
Remove-Item Env:ADMIN_PASSWORD
```

Optional draft examples:

```powershell
node scripts/seed.mjs
```

If you prefer `.env`, place the **Session pooler** URL in `DATABASE_URL` and run `npm run db:migrate` and `npm run admin:create`.

## 4. Prepare private media storage

Vercel cannot persist uploads to `storage/`, and the app intentionally refuses the local driver in production.

### Option A — Supabase Storage (no payment card needed)

Supabase Storage speaks the S3 protocol, so it plugs into the existing driver. It is included in the free plan with about 1 GB of storage and a separate free egress allowance, and it needs no card because the Supabase project already exists.

1. Supabase dashboard → **Storage** → **New bucket**. Name it `media`, keep it **private**.
2. **Project Settings → Storage → S3 access keys → New access key**. Copy the key ID and secret once; the secret is not shown again.
3. Copy the endpoint and region from **Project Settings → Storage → S3 configuration**:

```text
STORAGE_DRIVER=s3
S3_ENDPOINT=https://<project-ref>.storage.supabase.co/storage/v1/s3
S3_REGION=<project region, e.g. ap-southeast-2>
S3_BUCKET=media
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_FORCE_PATH_STYLE=true
```

`S3_FORCE_PATH_STYLE=true` is required: Supabase Storage rejects virtual-host style requests. The bucket stays private and files are streamed to visitors through `/api/media/:id`.

### Option B — Cloudflare R2 or AWS S3

Both need a payment card on file, even when staying inside the free allowance.

1. Create a private bucket at Cloudflare R2 or AWS S3.
2. Create an access key limited to object read/write/delete in that bucket.
3. Keep the bucket private; the app streams files through `/api/media/:id`.

```text
STORAGE_DRIVER=s3
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com   # omit for AWS S3
S3_REGION=auto                                              # e.g. us-east-1 for AWS
S3_BUCKET=your-private-bucket
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_FORCE_PATH_STYLE=
```

## 5. Import the GitHub repo into Vercel

1. Vercel → **Add New → Project** → import `Rao-Saad-Aziz/Portfolio_Generator`.
2. Framework preset: **Next.js**. Root directory: repository root. Build command and output stay default.
3. Do **not** set `NEXT_BUILD_DIR`.
4. Choose a function region near the Supabase region.

Add these environment variables for **Production** (and Preview if needed):

```text
DATABASE_URL=postgresql://...pooler.supabase.com:6543/postgres?sslmode=require
DATABASE_SSL=true
DATABASE_SSL_REJECT_UNAUTHORIZED=false
DATABASE_CONNECTION_LIMIT=2
SESSION_SECRET=<48+ random bytes, stable across deploys>
APP_URL=https://your-project.vercel.app
ALLOWED_ORIGINS=
STORAGE_DRIVER=s3
S3_ENDPOINT=...
S3_REGION=...
S3_BUCKET=...
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_FORCE_PATH_STYLE=true
CRON_SECRET=<random secret>
MAX_UPLOAD_MB=4
TRUSTED_IP_HEADER=none
```

Generate secrets with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

`APP_URL` must exactly match the origin visitors use, including `https://` and `www` if applicable. Vercel preview URLs are different origins; add them comma-separated to `ALLOWED_ORIGINS` while testing, and remove them afterwards.

## 6. Deploy and verify

1. Deploy.
2. Open `https://your-domain/api/health`; expect:

```json
{ "status": "ok", "database": "ok" }
```

3. Open `https://your-domain/admin/login` and sign in with the owner created in step 3.
4. Complete onboarding, upload a small test image, publish one item, and submit a test contact message.
5. Confirm the contact message appears in the dashboard inbox.
6. Replace `APP_URL` with your custom domain after attaching it.

## 7. Cleanup cron

`vercel.json` schedules `/api/cron/cleanup` daily at 03:00 UTC. Vercel sends:

```text
Authorization: Bearer <CRON_SECRET>
```

The route returns `503` if `CRON_SECRET` is missing and `401` if the header is wrong. No database credentials are exposed.

## Upload limit on Vercel

Vercel caps request bodies at **4.5 MB**. The app defaults to a **4 MB** file limit on Vercel (`MAX_UPLOAD_MB=4`) and rejects larger files with a clear `413` message. For larger uploads, switch to presigned direct-to-S3 uploads.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `received invalid response: 4a` | `DATABASE_URL` still points at MySQL. Replace it with the Supabase PostgreSQL URL. |
| `password authentication failed` | Wrong password or unencoded special characters. Re-copy the connection string. |
| `self-signed certificate in certificate chain` | Supabase's pooler chain is not trusted by Node's default CA. Set `DATABASE_SSL_REJECT_UNAUTHORIZED=false` (traffic is still encrypted), or download the CA from **Database → SSL Configuration** and put its PEM in `DATABASE_SSL_CA_PEM`. |
| `ENOTFOUND` / connection timeout | Using the direct host instead of the pooler, or the wrong region. Use the pooler hostname and port `6543`. |
| `remaining connection slots are reserved` | Lower `DATABASE_CONNECTION_LIMIT` to `2` and use the Transaction pooler. |
| Login redirects back / 403 origin error | `APP_URL` does not match the browser origin. Fix it, or add the exact preview URL to `ALLOWED_ORIGINS`. |
| Login lost after each deploy | `SESSION_SECRET` changed. Keep one stable value. |
| Supabase project paused | Open the Supabase dashboard and restore it; free projects pause after inactivity. |
| Uploads fail in production | `STORAGE_DRIVER` is not `s3`, bucket keys are wrong, or the file exceeds 4 MB. |
| Health check returns 503 | Database URL/TLS is wrong, or migrations were not run. Check Vercel function logs. |

## Migrating existing local MySQL data

The local MySQL data from before this migration is not transferred automatically. If you need the existing profile, projects, messages, or media records, export them first; the media files themselves also need re-uploading to S3. Ask for a one-off export/import script before deleting the local database.
