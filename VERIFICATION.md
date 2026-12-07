# Delivery verification

Checked on 24 September 2026. This report records observed results, not a blanket security or accessibility certification.

> **PostgreSQL/Supabase migration:** the database rows below describe the earlier MySQL build. The data layer has since been ported to PostgreSQL (`pg` + Drizzle pg-core). After the port, `npm test`, `npm run lint`, and `npm run build` passed again. Database integration tests and the live Supabase deployment still need to be run against the configured Supabase project; see [SUPABASE.md](SUPABASE.md).

## Passed

| Check | Result |
|---|---|
| Dependency installation | `npm install` completed; exact dependency versions and lockfile included |
| Production compilation | `npm run build` succeeded with Next.js 16.3.6 |
| Lint | `npm run lint` completed with no errors or warnings in the final source |
| Validation unit tests | 6 passed: unsafe URLs, private defaults, schema limits/file IDs, bcrypt byte limits, contact validation, media references |
| Database | Real MySQL 8.0.46: initial migration, repeat migration, admin creation, password recovery, draft seeding and repeat seeding |
| Public routes | Home, About, Contact and admin sign-in returned HTTP 200 |
| Deployment health | `/api/health` returned HTTP 200 with `status: "ok"` and `database: "ok"` during the isolated MySQL run |
| Authentication | Incorrect password rejected; correct credentials created a usable session |
| Authorization | Unauthenticated admin read/write rejected with 401 |
| CSRF boundary | Login request from an incorrect origin rejected with 403 |
| Projects | Create draft, publish, unpublish, and delete succeeded; draft title absent from public HTML and published title present |
| Contact | Submission saved to MySQL, appeared in the inbox, was marked read, and was deleted |
| Profile | Name changed through the protected endpoint and appeared on the public page; original profile restored |
| Image uploads | Valid PNG decoded/re-encoded and saved; malformed PNG rejected |
| Media privacy | Unreferenced file returned 404 to an anonymous request; profile-referenced image was accessible |
| Media deletion | Referenced image deletion rejected with 409; deletion succeeded after removing its reference |
| Sessions | Logout revoked the old token; password change revoked the old token; new credentials worked |
| Dependency audit | `npm audit --omit=dev` reported zero known production dependency vulnerabilities at delivery time |

The integration checks exercised actual HTTP endpoints against MySQL in development mode. The production bundle was compiled separately. Validation tests are in `tests/unit.test.mjs`; reproducible HTTP checks are in `tests/integration.test.mjs` and `tests/media.integration.test.mjs`.

## Not verified in this environment

- **Browser visual/interaction checks:** Chromium downloads returned invalid archives. Desktop/mobile CSS and browser tests are included, but no visual or keyboard test pass is claimed. Run `npx playwright install chromium` and `npm run test:ui` locally with the application running.
- **Hostinger deployment:** no account/deployment credentials were supplied. Archive structure is prepared for Next.js detection; follow `HOSTINGER.md` and verify in your account.
- **Production S3 and SMTP:** implemented but not tested against paid/remote service credentials. Local image storage was tested. Verify the configured bucket and notifications before launch.
- **PDF uploads, long-running load, production HTTPS cookie handling, rate-limit exhaustion, complete browser-driven onboarding and every admin form interaction:** code paths are implemented but these specific checks were not run.
- **Content persistence across a formal application restart:** real persistent MySQL was used and reused across runs, but a dedicated restart assertion for edited content was not run.
- No measured Lighthouse score, full WCAG audit, penetration-test certification, or production uptime claim.

## Recommended first launch check

Create the owner, complete setup, upload the client's real CV/photo, add and publish a project, check the three pages on an actual phone, submit a contact enquiry, confirm it in Messages, change the password, and repeat a login after restarting the app. Delete fictional examples before using the portfolio professionally.

No real credentials, database files, uploaded client data, `node_modules`, or build output are included in the ZIP.
