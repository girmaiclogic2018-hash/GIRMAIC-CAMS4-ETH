# GIRMAIC CAMS — Release Readiness Audit

**Audit date:** 2026-12-29  
**Scope:** Source inspection of `main` and `security/remediation-2026-12-29`, plus the recorded GitHub Actions run for the current development commit. This is not a penetration test, privacy assessment, legal opinion, or independent certification.

## Executive decision

**Status: development validation passed; not approved for production or real institutional use.**

The current repository implements an early-stage workforce attendance / shift-operations demonstration oriented around airport workforce. It is not currently a customs case-management product. The proposed product direction is two distinct modules—Customs Workflow and Workforce Operations—sharing a secure foundation, but the Customs module and that foundation are not yet implemented to production standards.

## Current development verification

For head commit `6a4f5a8453af54c6cebe021f6bb70c132e2ec2ca`, GitHub Actions pull-request run **52413164385** completed with conclusion **success** on 2026-12-29. The workflow runs dependency installation, TypeScript type-check, unit tests, and the Vite production build.

This confirms those automated checks passed on that exact development commit. It does not establish deployment readiness, security assurance, functional acceptance of all user workflows, or successful operation against a production database.

## Verified from source

- The UI and seeded data describe airport workforce operations: flight operations, cabin crew, MRO engineering, ground handling, cargo, and hub security.
- Sample staff, node topology, baseline headcount, exception records, and operating metrics are demonstration data, not evidence of an institutional deployment.
- The check-in flow accepts a typed reference and derives a digest. It does not call Fayda or a passport issuer, validate a national identity credential, or perform a real biometric/liveness check.
- The vector derivation creates random transient bytes for demonstration; it is not a captured or calibrated face/voice biometric embedding.
- The mesh relay engine is a simulation. The topology and link events do not establish that BLE, Wi-Fi Direct, or real network packet exchange occurred.
- The encrypted vault is browser-local persistence using encrypted envelopes and a browser CryptoKey in IndexedDB on the remediation branch. It is not a shared database, managed key vault, or hardware-backed keystore.
- Audit keys are generated in browser memory. A public key included in the same audit record can verify a signature, but without a separately trusted node-key registry it does not establish the real-world identity of the signer.
- The inspected source does not evidence production server-side login, role/tenant authorization, durable multi-user database, backup/restore service, or production audit service.
- The remediation branch intentionally blocks production AI routes with HTTP 503 until server-side authentication and authorization exist.

## Changes on the remediation branch

- Added baseline response headers (`nosniff`, frame denial, restrictive permissions policy, no-referrer, and no-store) and disabled Express `X-Powered-By`.
- Removed the health endpoint's disclosure of whether the Gemini API key is configured.
- Changed non-production binding to loopback (`127.0.0.1`) rather than all network interfaces.
- Removed unsupported institutional customer/airport affiliation and unverified legal/compliance claims from AI system instructions.
- Changed generic AI failure responses so provider error details are not returned to clients.

- Replaced the exportable localStorage AES key with a non-extractable browser CryptoKey in IndexedDB (not hardware-backed and not XSS-resistant).
- Changed AES-GCM encryption to use a fresh random 96-bit IV.
- Added signature verification and sequence/hash-chain checks to the local audit-chain verifier.
- Added a production fail-closed gate for AI endpoints.
- Added CI validation and product/competition documentation.
- Corrected the declared esbuild version for the Vite 8 peer dependency and fixed the signing function's TypeScript return type.
- Corrected audit signature decoding to match the stored hexadecimal signature representation.

## Supabase foundation added on the remediation branch

A first versioned Supabase migration and setup guide have now been added:
- `supabase/migrations/202612290001_secure_foundation.sql`
- `docs/SUPABASE_FOUNDATION_SETUP.md`

The migration defines tenant membership, separate Customs and Workforce tables, role-aware row-level security, user profile provisioning, and append-only audit-event permissions for ordinary authenticated clients. Tenant creation and membership assignment are intentionally reserved for a trusted provisioning workflow. The migration has been source-reviewed but has **not** been applied to a Supabase project or executed against a live PostgreSQL instance. The application does not yet use Supabase Auth or the database; server-side token verification, API authorization, client integration, and integration tests remain outstanding.

## Release blockers

1. Confirm and enforce the product boundary: Customs Workflow and Workforce Operations must be distinct modules with separate schemas, permissions, audit events, retention rules and acceptance tests.
2. Implement server-side authentication, session lifecycle, MFA for privileged roles, server-enforced RBAC, tenant/module isolation, rate limiting, request validation and appropriate CSRF/origin protections.
3. Implement durable database persistence, migrations, constraints, transaction handling and tested backup/restore.
4. Implement access-controlled file storage, upload validation, malware scanning and retention/deletion controls.
5. Replace seeded data with clearly separated synthetic fixtures and build end-to-end workflows for both modules.
6. Remove simulated biometric, liveness, location, offline mesh and sync success indicators or replace them with real, permissioned integrations and end-to-end tests.
7. Implement trusted node-key enrollment, key rotation/revocation, recovery, audit export and independent verification.
8. Add integration, browser end-to-end, accessibility, authorization, tenant-isolation, tamper, recovery and operational monitoring tests.
9. Complete threat modelling, privacy impact assessment, legal review, incident response and independent security assessment before personal or employee data is processed.
10. Verify a green CI run on the exact release candidate, then deploy only to a non-production staging environment for acceptance testing and obtain explicit release approval.

## Non-negotiable demonstration disclosure

"This is an early-stage demonstration using synthetic data. It is not connected to a government identity provider, a real biometric service, airport/customs production systems, or live peer-to-peer networking. No institutional deployment, partnership, endorsement, or measured operational impact is claimed."

## Release recommendation

Keep the pull request unmerged and production unchanged. The current milestone is a **CI-validated development branch**, not a production-ready release. Next work must implement the server-side identity/authorization and durable data foundation, then complete and test the two module workflows. Do not use real employee, customs, passenger, passport or Fayda data until the relevant security, privacy, legal and institutional approvals are complete.
