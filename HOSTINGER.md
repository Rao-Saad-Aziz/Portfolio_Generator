# Deploy to Hostinger Node.js Web Apps

This archive has `package.json`, `package-lock.json`, `next.config.mjs`, and `app/` at its **root**. Upload it directly. Next.js requires Node.js hosting; a static-file or WordPress upload will not run the admin backend.

## 1. Prepare services

1. Use a Hostinger plan with **Node.js Web Apps**, or a configured Node.js VPS.
2. Create a PostgreSQL 15+ database (Supabase's free plan works; Hostinger Node hosting only provides MySQL, so use an external PostgreSQL database). Use the exact host, database name, and username shown by the provider.
3. Create a private S3-compatible bucket, e.g. Cloudflare R2 or Amazon S3. Give its application credential only the object read/write/delete permissions needed for that bucket. Do not make the bucket public.
4. Generate a random session secret locally with the command in README.

## 2. Upload and configure

In hPanel, add a **Node.js Web App** and choose the ZIP/file upload route. Upload the supplied ZIP unchanged. Set/check:

| Setting | Value |
|---|---|
| Framework | Next.js |
| Project root | Archive root (`.`) |
| Node.js | 22.13+ or 24 LTS |
| Install | `npm ci` (or provider automatic dependency installation) |
| Build | `npm run build` |
| Start | `npm start` |
| Build output | Next.js default `.next` where the panel requests it |

Do not select a static `out/` output or `index.html`. Do not upload only `.next` or only `app`. Hostinger's managed process should supply `PORT`; the app uses it automatically.

Add environment variables using `.env.example` as your checklist:

- `DATABASE_URL`: actual PostgreSQL connection string.
- `DATABASE_SSL=true` when required by your database; provide its CA through `DATABASE_SSL_CA` or `DATABASE_SSL_CA_PEM` when needed. Supabase requires TLS.
- `DATABASE_CONNECTION_LIMIT`: `2` on serverless platforms, `5` on a long-running Node host.
- `SESSION_SECRET`: at least 32 random characters, stable across deployments.
- `APP_URL`: the exact final HTTPS origin, e.g. `https://portfolio.example.com`.
- `STORAGE_DRIVER=s3`.
- `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`.
- `S3_ENDPOINT`: the endpoint for R2 or another S3-compatible provider; leave unset for standard AWS S3.
- Optional SMTP variables for notifications.
- Keep `TRUSTED_IP_HEADER=none` unless you confirm which IP header Hostinger overwrites securely.

Environment variables are secrets; do not paste them into source files or the ZIP.

## 3. Initialize the database and owner

Run once from a terminal that can reach the production database. If your hosting account provides a terminal, use the deployed project directory with the configured environment. Otherwise initialize from your own computer with a temporary IP-restricted database connection, following the database provider's remote-access instructions.

```text
node scripts/migrate.mjs
node scripts/admin.mjs create
```

Those direct commands use platform environment variables. On your computer with a local `.env`, use `npm run db:migrate` and `npm run admin:create` instead. If the host only allows scripted initialization, temporarily set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the private host environment and run the CLI there; remove both afterward. Do not create a public setup route.

Seeding is optional. If desired, run `node scripts/seed.mjs`; examples remain drafts.

## 4. Deploy and hand over

Deploy/build, enable the domain's TLS certificate, and open `/admin/login` over HTTPS. Complete onboarding, upload your assets, and publish real content. Redirect alternate hostnames to your configured `APP_URL`.

Use `https://your-domain.example/api/health` as a deployment check. A healthy response is HTTP `200` with `status: "ok"` and `database: "ok"`. A `503` response means the Node.js process is reachable but the database configuration or service needs attention.

Verify login/logout, public content, draft privacy, file uploads/downloads, contact-message storage, and a restart. These provider-specific checks require your actual account and credentials and were not performed as part of source packaging.

If Hostinger reports **Unsupported project structure**, inspect the ZIP: the first level must contain `package.json`. If it reports a **build failure**, use the build log to distinguish a Node version, dependency, missing file, or environment problem. Do not rename the project as Vite or remove its backend to work around detection.

## Official references checked during implementation

- https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/
- https://www.hostinger.com/support/fix-failed-to-build-application-error-hostinger-node-js/
- https://www.hostinger.com/support/how-to-deploy-apps-built-with-codex-on-hostinger/
- https://nextjs.org/docs/app/getting-started/deploying

Panel labels and plan availability can change. Follow the supported Node.js deployment workflow in your account.
