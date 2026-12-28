# GIRMAIC CAMS — KAMA Ethiopia Venture Blueprint (Draft)

**Track recommendation:** Track 2 — National Innovation & Venture Building  
**Working venture:** GIRMAIC AI TECHNOLOGY AND TRADING ONE MEMBER PLC (establishment process; do not represent as fully incorporated until official registration is complete).  
**Product:** GIRMAIC CAMS — Customs Administration & Management System  
**Founder:** Girma Haile Bunaro  
**Base:** Dire Dawa, Ethiopia  
**Status:** Early-stage prototype; not a deployed or institutionally approved customs system.

## 1. Executive summary
GIRMAIC CAMS is a proposed modular digital platform to help customs and trade-related institutions make workflows more traceable, measurable and accessible. The initial product direction is workflow digitisation, document and case tracking, role-based access, audit trails and operational reporting, with English and Amharic support. It is designed for a carefully governed pilot with a willing institutional partner.

The current repository contains an early software prototype and security-remediation work. It is not yet validated for live customs operations. No partnership, procurement approval, Fayda integration, biometric capability or government endorsement is claimed.

## 2. Problem hypothesis
Customs and trade workflows can involve multiple hand-offs, documents, approvals and status updates. Where records are fragmented or manual, users may face slow status visibility, repeated data entry, weak traceability and difficulty producing consistent operational reports.

**Evidence required before submission:** interview notes from customs officers, brokers, importers/exporters and logistics providers; baseline workflow map; observed processing times; error/rework frequency; and written permission for any institutional data collection. Do not present this hypothesis as a proven national statistic.

## 3. Proposed solution
A configurable workflow and accountability layer with:
- case and document status tracking;
- role-based permissions and least-privilege access;
- tamper-evident audit events with verifiable signatures;
- dashboards and exportable operational reports;
- bilingual English/Amharic user experience;
- controlled integrations through documented, authorized APIs.

The first pilot should avoid sensitive biometric processing and avoid storing unnecessary personal data.

## 4. Target users and customers
Initial discovery segments: customs offices, trade facilitation teams, licensed customs brokers, importers/exporters and logistics operators. The first paying customer and procurement route are not yet validated.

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

## 8. Go-to-market and pilot
1. Conduct 15–20 structured discovery interviews across relevant stakeholder groups.
2. Secure written permission and a named institutional pilot sponsor.
3. Select one low-risk workflow and define baseline metrics.
4. Run a 6–8 week sandbox pilot using synthetic or approved de-identified data.
5. Measure task completion time, missing-document rate, rework, user adoption and report preparation time.
6. Produce a pilot report and decide whether to expand.

## 9. Security, privacy and governance
Before any live pilot: implement server-side authentication, authorization and tenant isolation; secure secrets; threat-model the system; test cryptographic operations; establish key rotation and recovery; implement backups and incident response; conduct independent security testing; define retention and deletion rules; complete a privacy impact assessment; and obtain institutional/legal approvals. IndexedDB-stored non-extractable browser keys are not hardware-backed and do not mitigate XSS.

No real identity or biometric decisions should be made by the current demo. Fayda, biometric, document authenticity and external system integrations must remain labelled as unconnected unless officially integrated and independently tested.

## 10. Validation milestones
- **Weeks 1–2:** stakeholder discovery, workflow map, problem validation.
- **Weeks 3–4:** secure architecture, threat model, acceptance criteria.
- **Weeks 5–6:** working prototype for one workflow, automated tests.
- **Weeks 7–8:** supervised sandbox pilot, usability and performance measures.
- **Weeks 9–10:** pilot report, pricing tests, partner feedback.
- **Weeks 11–12:** investment/readiness review and scale plan.

## 11. Impact measurement
Track only measured indicators: median task completion time, percentage of cases with complete audit trails, rework rate, report preparation time, active weekly users, and user satisfaction. Establish baseline and target with the pilot partner before making impact claims.

## 12. Key risks and mitigations
- **Institutional access:** secure a written sponsor and permission before pilot.
- **Cybersecurity:** independent review, access controls, tests and incident response.
- **Privacy:** data minimization, synthetic data during development, retention policy.
- **Integration dependency:** staged API integrations only after written authorization.
- **Adoption:** co-design with frontline users and provide bilingual training.
- **Funding/procurement:** validate budget owner, procurement route and willingness to pay.

## 13. Current evidence and honest status
Evidence currently available: source-code repositories and an early prototype. Not yet evidenced: paying customers, formal pilot partner, measured operational improvements, completed penetration test, independent security certification, live Fayda connection, production deployment or government endorsement.

## 14. Immediate founder actions
- Confirm legal entity status and use the exact legal name from official documents.
- Obtain KAMA track confirmation from the programme team if the portal's track definitions are ambiguous.
- Conduct discovery interviews and retain dated notes with consent.
- Seek a pilot letter of interest; do not imply an agreement exists.
- Complete automated tests and independent security review before any real-data trial.
- Finalize the application only with verified founder, team, traction and financial information.
