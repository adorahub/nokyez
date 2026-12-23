# NOKYEZ Supabase migration draft

This directory is an isolated candidate for a static storefront and a Supabase backend. Main still serves the current application. The root Vercel configuration disables automatic deployment for this branch. Do not merge as a cutover. The deployment templates and Edge Function are deliberately outside the active deployment paths.

## What is already in the database

The connected NOKYEZ database recorded migration 20261223005310 (edge_accounts). The matching SQL file here is a record of that additive change. Do not run it again there. It added account links, a staff session cutoff, a recipient-scoped notification table with row-level security, an insert trigger and a Realtime publication entry. Existing sign-in still uses the original staff credentials. The trigger ignores simulated orders. No Auth identity has been linked by this migration.

## Local checks

Use Node 24 from the repository root with a clean static-site directory.

    node migration/frontend/build.mjs --assemble-only
    node --experimental-vm-modules migration/check.mjs

The first command assembles the frontend without calling Supabase. The second checks the route files, imports, client isolation and request rejection paths with mock dependencies. It does not run the real gateway or a sign-in. For the full static export, install the frontend dependencies as specified in migration/vercel.json, then run node migration/frontend/build.mjs. Only static-site/out is intended for hosting. The ui directory contains overrides of the current store components. Reconcile changes from main before a future cutover.

## Isolated test plan

1. Use a fresh nonproduction project with the original private innernokyes schema and the account migration. Use synthetic products and users. Do not copy any production credentials or private customer data.
2. Check the project supports gateway verification with its signing keys. Keep verify_jwt enabled. The guest path currently expects the legacy public anon JWT. Test that the gateway accepts both guest and authenticated requests before relying on the application. Restrict NK_ALLOWED_ORIGINS to exact test origins. No fallback wildcard is accepted.
3. Provision an isolated test owner in Supabase Auth. Verify their email and identity independently. Bind the reviewed Auth UUID to a test owner row in innernokyes.staff. Never assign a role from browser metadata or an email match alone. Existing staff hashes are not imported into Auth. Test recovery, forced password change, disabled accounts, role removal and expired sessions.
4. Review database and server key privileges before any deployment. The candidate still uses the Supabase database URL and server-only admin client for privileged operations. Split or reduce permissions before production. Review request throttling, image validation, untrusted uploads, admin account lifecycle and notification retention. Use a public nk-public-images bucket only for published store images. Verify storage policies. Migrate any legacy media and reconcile product URLs before switching.
5. Only public client settings belong in the static build. Use NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from the isolated project. Never use a service credential. Test checkout, account confirmation, all admin tabs, image uploads, links, banner schedules, deep links, metadata and staff-specific Realtime delivery. Payment and email providers remain unconnected. Checkout is simulated.
6. A future production switch needs separate approval and a tested rollback. Verify owner sign-in and data access before retiring the old API. Only after the switch, remove old Vercel secrets, revoke the old credentials and protect or retire previous deployments. The old Vercel settings have not been edited.
