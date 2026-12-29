# GIRMAIC CAMS — KAMA Ethiopia Venture Blueprint (Draft)

**Recommended pathway:** Track 2 — National Innovation & Venture Building  
**Working venture:** GIRMAIC AI TECHNOLOGY AND TRADING ONE MEMBER PLC (currently on the establishment process; do not represent as fully incorporated until official registration is complete).  
**Product:** GIRMAIC CAMS — Modular Case, Administration & Management System (two separate modules: Customs Workflow and Workforce Operations)  
**Founder:** Girma Haile Bunaro  
**Base:** Dire Dawa, Ethiopia  
**Status:** Early-stage prototype; not a deployed or institutionally approved customs system.

## 1. Executive summary
GIRMAIC CAMS is a proposed modular platform with two distinct product modules: (1) Customs Workflow for case, document, approval and status tracking; and (2) Workforce Operations for staff attendance, shift management and operational reporting. The modules will have separate role permissions, data boundaries and deployment configurations, while sharing a secure platform foundation only after that foundation is independently validated. English and Amharic support is planned. The initial delivery will be staged; neither module is approved for live institutional use.

The current repository is an early workforce attendance / shift-operations prototype with security-remediation work. It does not yet contain a verified customs workflow module. Neither module is validated for live institutional operations. No partnership, procurement approval, Fayda integration, biometric capability or government endorsement is claimed.

## 2. Problem hypothesis
Customs and trade workflows can involve multiple hand-offs, documents, approvals and status updates. Where records are fragmented or manual, users may face slow status visibility, repeated data entry, weak traceability and difficulty producing consistent operational reports.

**Evidence required before final submission:** interview notes from customs officers, brokers, importers/exporters and logistics providers; baseline workflow map; observed processing times; error/rework frequency; and written permission for any institutional data collection. Do not present this hypothesis as a proven national statistic.

## 3. Proposed solution
A modular workflow and accountability platform, delivered in controlled stages:

**Module A — Customs Workflow (new module to design and build):**
- customs case and document status tracking;
- approval routing and status history;

**Module B — Workforce Operations (current prototype direction):**
- staff check-in/check-out and shift records;
- workforce exception and operational reporting;

**Shared platform capabilities (not yet production complete):**
- role-based permissions and least-privilege access;
- tamper-evident audit events with verifiable signatures;
- dashboards and exportable operational reports;
- bilingual English/Amharic user experience;
- controlled integrations through documented, authorized APIs.

The first pilot should avoid sensitive biometric processing and avoid storing unnecessary personal data.

## 4. Target users and customers
Initial discovery segments are separate by module: customs offices, trade facilitation teams, licensed customs brokers, importers/exporters and logistics operators for Customs Workflow; and authorized workforce/operations teams for Workforce Operations. The first paying customer and procurement route are not yet validated. The first paying customer and procurement route are not yet validated.

## 5. Value proposition
For operational teams: clearer case status, accountable hand-offs and faster reporting.  
For managers: auditable activity records and more consistent performance visibility.  
For service users: clearer progress updates and fewer avoidable follow-ups.

These are intended outcomes, not measured results. Validate them through a pilot.

## 6. Differentiation and innovation
The intended differentiation is a locally adaptable, bilingual, modular workflow platform that emphasizes accountable operations, offline-tolerant field workflows where feasible, and verifiable audit records. Competitor comparison and defensible novelty claims must be supported by customer discovery and market research before final submission.

## 7. Business model hypotheses
Potential models to test:
- annual institutional software licence;
- implementation and workflow configuration fees;
- support, training and maintenance agreements;
- optional modules and integrations.

Do not assume public procurement approval, customer willingness to pay or revenue until verified through interviews, letters of interest or a paid pilot.

## 8. KAMA pathway and programme fit
Track 2 is the recommended pathway because the current proposal addresses a broader national/market need rather than responding to one named enterprise challenge. The official KAMA portal describes Track 2 as national innovation and venture building, with possible enterprise connections beyond the current cohort. If the applicant later chooses a specific published enterprise challenge, reassess whether Track 1A or 1B is a better fit before submission.

KAMA's current portal states:
- Round 1 closes **7 January 2027**.
- The programme journey includes a **four-week in-person immersion in Addis Ababa**, followed by a **12-week pilot** and a **three-month commercialisation** phase.
- Applicants should plan for a **minimum 20 hours per week** commitment during the programme; at least one founder must commit full-time for the 12-week pilot phase if selected.
- Ideas at different development stages are welcome; an individual or innovation team does not need a registered company to apply.
- Only one application per team is allowed per cycle.

Confirm the live portal immediately before submission in case programme details change.

## 9. Go-to-market and pilot
1. Conduct 15–20 structured discovery interviews across relevant stakeholder groups.
2. Secure written permission and a named institutional pilot sponsor.
3. Select one low-risk workflow and define baseline metrics.
4. Prepare a 12-week pilot plan aligned to KAMA's programme; use a sandbox and synthetic or approved de-identified data unless the institution formally authorizes otherwise.
5. Measure task completion time, missing-document rate, rework, user adoption and report preparation time.
6. Produce a pilot report and a commercialisation recommendation.

## 10. Security, privacy and governance
Before any live pilot: implement server-side authentication, authorization and tenant isolation; secure secrets; threat-model the system; test cryptographic operations; establish key rotation and recovery; implement backups and incident response; conduct independent security testing; define retention and deletion rules; complete a privacy impact assessment; and obtain institutional/legal approvals. IndexedDB-stored non-extractable browser keys are not hardware-backed and do not mitigate XSS.

No real identity or biometric decisions should be made by the current demo. Fayda, biometric, document authenticity and external system integrations must remain labelled as unconnected unless officially integrated and independently tested.

## 11. Four-week immersion plan
- **Week 1 — Discover:** stakeholder interviews, process observation with permission, workflow map, baseline definition.
- **Week 2 — Define:** select one pilot workflow, user journeys, data minimization, threat model, acceptance criteria.
- **Week 3 — Prototype:** implement and test the minimum workflow in a sandbox using synthetic data; conduct usability sessions.
- **Week 4 — Pilot readiness:** review with stakeholders, finalize 12-week pilot protocol, risks, metrics, resourcing and written approvals.

## 12. Twelve-week pilot outline
- **Weeks 1–2:** supervised setup and user onboarding; baseline measurements.
- **Weeks 3–4:** controlled use of one workflow; resolve critical usability and reliability defects.
- **Weeks 5–8:** expand only if security and operational gates pass; collect agreed metrics.
- **Weeks 9–10:** evaluate outcomes, adoption, support burden and willingness to pay.
- **Weeks 11–12:** independent review, pilot report, go/no-go decision and commercialisation plan.

## 13. Impact measurement
Track only measured indicators: median task completion time, percentage of cases with complete audit trails, rework rate, report preparation time, active weekly users, and user satisfaction. Establish baseline and target with the pilot partner before making impact claims.

## 14. Key risks and mitigations
- **Institutional access:** secure a written sponsor and permission before pilot.
- **Cybersecurity:** independent review, access controls, tests and incident response.
- **Privacy:** data minimization, synthetic data during development, retention policy.
- **Integration dependency:** staged API integrations only after written authorization.
- **Adoption:** co-design with frontline users and provide bilingual training.
- **Funding/procurement:** validate budget owner, procurement route and willingness to pay.
- **Founder capacity:** confirm ability to meet immersion, weekly and pilot commitments before applying.

## 15. Current evidence and honest status
Evidence currently available: source-code repositories and an early workforce operations prototype. A separate customs workflow module remains to be designed and implemented. Not yet evidenced: paying customers, formal pilot partner, measured operational improvements, completed penetration test, independent security certification, live Fayda connection, production deployment or government endorsement.

## 16. Immediate founder actions before submission
- Confirm legal entity status and use the exact legal name from official documents.
- Complete KAMA founder/team profile, sector, stage and one-track selection.
- Conduct discovery interviews and retain dated notes with consent.
- Seek a pilot letter of interest; do not imply an agreement exists.
- Complete automated tests and independent security review before any real-data trial.
- Verify all founder, team, traction, financial and programme-commitment statements.
- Review the entire application carefully before final submit; the portal says a submitted application cannot be edited or withdrawn.
