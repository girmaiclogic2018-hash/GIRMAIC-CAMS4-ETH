# Supabase foundation setup — GIRMAIC CAMS

## Scope
This migration establishes tenant-aware tables and row-level security for the planned Customs Workflow and Workforce Operations modules. It is a foundation, not a complete application integration or a production approval.

## Before applying
1. Create a Supabase project owned by GIRMAIC.
2. Keep project region, recovery email, MFA, billing and organization ownership under the founder's control.
3. Do not paste service-role keys, database passwords or access tokens into chat, GitHub source files, screenshots or client-side code.
4. Use Supabase SQL Editor or Supabase CLI to apply migrations. Prefer the CLI and version-controlled migration workflow for repeatable environments.
5. Apply this migration first to a development project, never directly to a live production database.

## Migration
Apply `supabase/migrations/202612290001_secure_foundation.sql`.

The schema creates:
- tenants, user profiles and tenant memberships;
- Customs cases with a constrained workflow status;
- Workforce shifts and manual check-in/out events;
- append-only audit event records;
- row-level security policies that separate tenants and module roles.

## Important security boundaries
- Tenant creation and membership assignment are intentionally not available to browser clients. A trusted server-side provisioning workflow is still required.
- The service-role key must remain server-only. It bypasses RLS and must never be included in Vite variables or browser bundles.
- RLS is defense in depth; the Express API must still verify the Supabase access token and enforce module/role permissions before any privileged action.
- MFA, session lifecycle, rate limiting, CSRF/origin protection, file scanning, backup/restore, monitoring and incident response remain to be configured and tested.
- Audit events are append-only for authenticated clients, but a privileged service-role operator can still alter database state. External immutable export/WORM retention is a separate requirement.
- The initial Workforce schema stores manual staff references only. It does not enable biometrics, Fayda, payroll or live offline mesh.
- The Customs schema is workflow tracking only. It does not make legal, tariff, valuation or clearance decisions.

## Required environment values
Configure these in the hosting provider's secret manager, not in source control:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` (public client key; still protected by RLS)
- `SUPABASE_SERVICE_ROLE_KEY` (server only; never expose to browser)
- `GEMINI_API_KEY` (server only, if AI is enabled)

The client-side app should receive only the project URL and anon/publishable key. The Express server must validate user access tokens and enforce authorization. Until that middleware is implemented and tested, keep production API routes fail-closed.

## Acceptance checks before moving beyond development
- Two test tenants cannot read or mutate each other's rows.
- A Customs-only user cannot access Workforce data and vice versa.
- Read-only roles cannot insert or update module records.
- Unauthenticated requests are denied.
- Membership and tenant provisioning are only possible through a trusted operator workflow.
- Audit rows cannot be updated or deleted by ordinary authenticated users.
- Backup restoration is demonstrated in a separate project.
- Automated integration and browser tests pass on the exact candidate commit.
