# GIRMAIC CAMS — Modular Product Architecture (Decision Record)
**Decision:** Build both Customs Workflow and Workforce Operations as separate modules on a shared platform foundation, delivered in stages.

## Product boundary
GIRMAIC CAMS is a product family, not one undifferentiated workflow. Each module has separate navigation, permissions, data schemas, audit events, retention rules, tenant configuration and acceptance tests. No customer or institution may see another module's records by default.

### Module A — Customs Workflow
Purpose: digitize controlled case and document workflows.
Initial MVP:
1. Case registration with generated internal reference.
2. Document checklist and upload metadata (synthetic files during development).
3. Status lifecycle: Draft → Submitted → Under Review → Action Required → Approved / Rejected / Closed.
4. Assigned officer/team and timestamped hand-off history.
5. Role-limited comments and decision reasons.
6. Search, filters and CSV/PDF operational reports.
7. Append-only audit events with actor, timestamp, action and record reference.

Not in MVP: customs valuation decisions, tariff classification advice, payment collection, customs clearance, integration with government systems, Fayda, passport verification, biometrics or automated legal decisions.

### Module B — Workforce Operations
Purpose: manage staff attendance and shift records.
Initial MVP:
1. Staff directory using synthetic identities in development.
2. Shift schedules and manual check-in/check-out.
3. Exception review and supervisor correction with reason.
4. Attendance summaries and exports.
5. Audit trail for every edit and approval.

Not in MVP: biometric/liveness claims, Fayda identity verification, payroll calculation, disciplinary decisions, emergency muster or live BLE/Wi-Fi Direct mesh sync unless separately engineered, authorized and tested.

## Shared platform foundation — required before production
- Server-side identity and session management; MFA for privileged roles.
- RBAC enforced on the server for every request, not merely hidden UI controls.
- Tenant and module isolation, least privilege and audit of admin actions.
- PostgreSQL (or another explicitly selected durable database) with migrations, constraints and backups.
- File storage with malware scanning, content limits and access-controlled signed URLs.
- Secret management outside source control and browser bundles.
- Rate limiting, request validation, secure headers, CORS/origin policy and CSRF controls where applicable.
- Structured logs, monitoring, alerting, backup restore drills and incident response.
- Data minimization, retention/deletion controls and privacy impact assessment.
- Independent security review and documented disaster recovery.

## Suggested roles
- Platform Owner: platform configuration; no routine access to tenant business data without audited support workflow.
- Tenant Administrator: manages users and module configuration within one tenant.
- Customs Supervisor / Customs Officer / Customs Read-only: Customs module only.
- Workforce Supervisor / Workforce Officer / Workforce Read-only: Workforce module only.
- Auditor: read-only access to explicitly authorized audit scopes.

A role name in the frontend is not a security control. The backend must authorize every operation and resource.

## Delivery sequence and acceptance gates
### Stage 0 — Stabilize existing prototype
- Green CI on exact commit (type-check + production build).
- Separate synthetic data from any real data.
- Remove misleading claims for Fayda, biometrics, mesh, AI and operational verification.
- Resolve old encrypted-vault migration/recovery behavior.
- Add tests for encryption, audit tampering, invalid signatures and malformed records.

### Stage 1 — Secure platform foundation
- Database, migrations, authentication, sessions, MFA, RBAC, tenant isolation.
- API validation, audit logging, secure secrets and backups.
- Automated unit/integration/browser tests.
Acceptance: unauthorized access denied by API tests; tenant-isolation tests pass; restore drill succeeds.

### Stage 2 — Workforce Operations MVP
- Implement attendance/shift features on the secure backend.
- Supervisor review, audit and reports.
Acceptance: full browser tests for create/edit/review/export; audit history complete; no demo-only biometric claim.

### Stage 3 — Customs Workflow MVP
- Implement case, document checklist, approval and hand-off lifecycle.
- Separate data model, permissions and reports.
Acceptance: end-to-end lifecycle tests; immutable audit history; module/tenant isolation tests.

### Stage 4 — Controlled pilot and integrations
- Written institutional sponsor and data-processing authorization.
- Sandbox first; integrate external identity or government APIs only under written authority.
- Independent security/privacy review and operational acceptance.
Acceptance: signed pilot protocol, test evidence, rollback plan and named operational owner.

## Evidence and release policy
- A feature is “working” only when implemented end-to-end and supported by automated tests plus a reproducible manual acceptance test.
- A feature is “integrated” only when the real external service is connected with authorized credentials and successful sandbox/production validation.
- A feature is “production-ready” only after all security, privacy, reliability, backup, monitoring, accessibility and operational gates pass.
- The current repository is an early workforce prototype. The Customs Workflow module is not yet implemented. The shared platform foundation is not production-complete.
- No deployment or publication is authorized by this decision record.
