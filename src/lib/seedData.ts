import type {
  AttendanceException,
  AuditLogBlock,
  DepartmentSummary,
  NodeIdentity,
  PricingTierId,
  ZeroPIIEmployee,
} from '../types/cams';
import { buildSignedAuditBlock, getOrCreateNodeKeyPair } from './crypto';

export const BASELINE_HEADCOUNT = 863;
export const MAX_HEADCOUNT = 5000;

/**
 * 6 core Bole Hub operational divisions totaling exactly 863 baseline employees.
 */
export const DEPARTMENTS: DepartmentSummary[] = [
  {
    id: 'flight_ops',
    nameEn: 'Flight Operations',
    nameAm: 'የበረራ ስራዎች',
    hubZone: 'Terminal 2 · Crew Ops',
    baseHeadcount: 142,
    presentRatio: 0.96,
    onTimeRatio: 0.94,
    pendingSyncRatio: 0.03,
    exceptionCountBase: 2,
    leadNodeId: 'ADD-NODE-04',
  },
  {
    id: 'cabin_crew',
    nameEn: 'Cabin Crew',
    nameAm: 'የካቢን ሰራተኞች',
    hubZone: 'Crew Briefing Center',
    baseHeadcount: 238,
    presentRatio: 0.94,
    onTimeRatio: 0.91,
    pendingSyncRatio: 0.04,
    exceptionCountBase: 3,
    leadNodeId: 'ADD-NODE-04',
  },
  {
    id: 'mro_eng',
    nameEn: 'MRO Engineering',
    nameAm: 'የአውሮፕላን ጥገና ምህንድስና',
    hubZone: 'Hangar 1–3 · Tech Base',
    baseHeadcount: 184,
    presentRatio: 0.95,
    onTimeRatio: 0.92,
    pendingSyncRatio: 0.06,
    exceptionCountBase: 2,
    leadNodeId: 'ADD-NODE-03',
  },
  {
    id: 'ground_ops',
    nameEn: 'Ground Handling',
    nameAm: 'የመሬት ላይ አገልግሎት',
    hubZone: 'Apron Stand A1–A18',
    baseHeadcount: 151,
    presentRatio: 0.92,
    onTimeRatio: 0.87,
    pendingSyncRatio: 0.08,
    exceptionCountBase: 4,
    leadNodeId: 'ADD-NODE-05',
  },
  {
    id: 'cargo',
    nameEn: 'Cargo Logistics',
    nameAm: 'የካርጎ ሎጅስቲክስ',
    hubZone: 'Cargo Terminal · Bay 3',
    baseHeadcount: 89,
    presentRatio: 0.94,
    onTimeRatio: 0.9,
    pendingSyncRatio: 0.07,
    exceptionCountBase: 2,
    leadNodeId: 'ADD-NODE-02',
  },
  {
    id: 'hub_security',
    nameEn: 'Hub Security & Ramp Control',
    nameAm: 'የአውሮፕላን ማረፊያ ደህንነት',
    hubZone: 'Perimeter & Gate Control',
    baseHeadcount: 59,
    presentRatio: 0.98,
    onTimeRatio: 0.97,
    pendingSyncRatio: 0.02,
    exceptionCountBase: 1,
    leadNodeId: 'ADD-NODE-01',
  },
];

export const SAMPLE_EMPLOYEES: ZeroPIIEmployee[] = [
  {
    badgeId: 'ET-G0142',
    roleCode: 'MRO-AVN',
    departmentId: 'mro_eng',
    shift: 'SHIFT-A (05:00-13:00)',
    preferredMethod: 'fayda_id',
    vectorHashPrefix: 'aes256v_7f2b…9c1a',
    lastNodeId: 'ADD-NODE-03',
    livenessBaseline: 0.982,
  },
  {
    badgeId: 'ET-G0287',
    roleCode: 'CAB-SR',
    departmentId: 'cabin_crew',
    shift: 'SHIFT-B (13:00-21:00)',
    preferredMethod: 'passport',
    vectorHashPrefix: 'aes256v_3e4d…a82c',
    lastNodeId: 'ADD-NODE-04',
    livenessBaseline: 0.974,
  },
  {
    badgeId: 'ET-G0391',
    roleCode: 'GND-LD',
    departmentId: 'ground_ops',
    shift: 'SHIFT-A (05:00-13:00)',
    preferredMethod: 'fayda_id',
    vectorHashPrefix: 'aes256v_b1c9…44fe',
    lastNodeId: 'ADD-NODE-05',
    livenessBaseline: 0.961,
  },
  {
    badgeId: 'ET-G0415',
    roleCode: 'FLT-CPT',
    departmentId: 'flight_ops',
    shift: 'SHIFT-C (21:00-05:00)',
    preferredMethod: 'passport',
    vectorHashPrefix: 'aes256v_90a2…e113',
    lastNodeId: 'ADD-NODE-04',
    livenessBaseline: 0.988,
  },
  {
    badgeId: 'ET-G0528',
    roleCode: 'CRG-OP',
    departmentId: 'cargo',
    shift: 'SHIFT-B (13:00-21:00)',
    preferredMethod: 'fayda_id',
    vectorHashPrefix: 'aes256v_c771…2d90',
    lastNodeId: 'ADD-NODE-02',
    livenessBaseline: 0.969,
  },
  {
    badgeId: 'ET-G0644',
    roleCode: 'SEC-SP',
    departmentId: 'hub_security',
    shift: 'SHIFT-A (05:00-13:00)',
    preferredMethod: 'fayda_id',
    vectorHashPrefix: 'aes256v_19fe…884b',
    lastNodeId: 'ADD-NODE-01',
    livenessBaseline: 0.991,
  },
];

export const INITIAL_NODES_BLUEPRINT: Array<Omit<NodeIdentity, 'algorithm' | 'publicKeyFingerprint'>> = [
  {
    nodeId: 'ADD-NODE-01',
    labelEn: 'Terminal 2 Gate Gateway',
    labelAm: 'ተርሚናል 2 መግቢያ ጌትዌይ',
    zone: 'Terminal 2 Main',
    deviceModel: 'Samsung Galaxy Tab A9+ (Existing)',
    role: 'gateway_tablet',
    online: true,
    lastHeartbeatIso: new Date(Date.now() - 45 * 1000).toISOString(),
    batteryPct: 92,
    coords: { x: 320, y: 66 },
    neighbors: ['ADD-NODE-02', 'ADD-NODE-03', 'ADD-NODE-04'],
    queuedCount: 0,
  },
  {
    nodeId: 'ADD-NODE-02',
    labelEn: 'Cargo Hangar 3 Relay',
    labelAm: 'ካርጎ ሃንጋር 3 ሪሌይ',
    zone: 'Cargo Bay 3',
    deviceModel: 'iPad 10th Gen (Existing)',
    role: 'relay_tablet',
    online: true,
    lastHeartbeatIso: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    batteryPct: 78,
    coords: { x: 118, y: 158 },
    neighbors: ['ADD-NODE-01', 'ADD-NODE-05'],
    queuedCount: 0,
  },
  {
    nodeId: 'ADD-NODE-03',
    labelEn: 'MRO Bay 1 Relay',
    labelAm: 'MRO ቤይ 1 ሪሌይ',
    zone: 'Tech Base Hangar',
    deviceModel: 'Galaxy Tab Active4 (Existing)',
    role: 'relay_tablet',
    online: true,
    lastHeartbeatIso: new Date(Date.now() - 90 * 1000).toISOString(),
    batteryPct: 84,
    coords: { x: 522, y: 158 },
    neighbors: ['ADD-NODE-01', 'ADD-NODE-05'],
    queuedCount: 0,
  },
  {
    nodeId: 'ADD-NODE-04',
    labelEn: 'Crew Briefing Desk',
    labelAm: 'የበረራ ቡድን መገኛ ዴስክ',
    zone: 'Flight Crew Center',
    deviceModel: 'iPad Air M2 (Existing)',
    role: 'gateway_tablet',
    online: true,
    lastHeartbeatIso: new Date(Date.now() - 30 * 1000).toISOString(),
    batteryPct: 96,
    coords: { x: 215, y: 248 },
    neighbors: ['ADD-NODE-01', 'ADD-NODE-05'],
    queuedCount: 0,
  },
  {
    nodeId: 'ADD-NODE-05',
    labelEn: 'Apron Bus Mobile Edge',
    labelAm: 'አፕሮን አውቶቡስ ሞባይል ኖድ',
    zone: 'Apron Stands A1–A18',
    deviceModel: 'Pixel 8 / Android 14 (BYOD)',
    role: 'edge_phone',
    online: true,
    lastHeartbeatIso: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
    batteryPct: 67,
    coords: { x: 432, y: 248 },
    neighbors: ['ADD-NODE-02', 'ADD-NODE-03', 'ADD-NODE-04'],
    queuedCount: 0,
  },
];

export async function createSignedNodes(): Promise<NodeIdentity[]> {
  const nodes: NodeIdentity[] = [];
  for (const bp of INITIAL_NODES_BLUEPRINT) {
    const kp = await getOrCreateNodeKeyPair(bp.nodeId);
    nodes.push({
      ...bp,
      algorithm: kp.algorithm,
      publicKeyFingerprint: kp.publicKeyFingerprint,
    });
  }
  return nodes;
}

export const INITIAL_EXCEPTIONS: AttendanceException[] = [
  {
    id: 'EXC-2041',
    badgeId: 'ET-G0391',
    departmentId: 'ground_ops',
    shift: 'SHIFT-A (05:00-13:00)',
    type: 'late_arrival',
    severity: 'medium',
    detectedAtIso: new Date(Date.now() - 72 * 60 * 1000).toISOString(),
    nodeId: 'ADD-NODE-05',
    detailEn: 'Apron stand arrival recorded 26 min past Shift A cutoff during ramp congestion.',
    detailAm: 'በአፕሮን መጨናነቅ ምክንያት ከሺፍት A ሰዓት 26 ደቂቃ ዘግይቶ ተመዝግቧል።',
    resolved: false,
  },
  {
    id: 'EXC-2042',
    badgeId: 'ET-G0142',
    departmentId: 'mro_eng',
    shift: 'SHIFT-A (05:00-13:00)',
    type: 'duplicate_mesh_scan',
    severity: 'low',
    detectedAtIso: new Date(Date.now() - 48 * 60 * 1000).toISOString(),
    nodeId: 'ADD-NODE-03',
    detailEn: 'Two BLE relay scans captured 14s apart while moving from Hangar 1 to Apron Stand A4.',
    detailAm: 'ከሃንጋር 1 ወደ አፕሮን A4 ሲንቀሳቀስ በ14 ሰከንድ ልዩነት ሁለት BLE ምዝገባዎች ተገኝተዋል።',
    resolved: false,
  },
  {
    id: 'EXC-2043',
    badgeId: 'ET-G0287',
    departmentId: 'cabin_crew',
    shift: 'SHIFT-B (13:00-21:00)',
    type: 'turnaround_risk',
    severity: 'high',
    detectedAtIso: new Date(Date.now() - 34 * 60 * 1000).toISOString(),
    nodeId: 'ADD-NODE-04',
    detailEn: 'Rest interval between prior inbound flight and Shift B report falls 42 min below policy.',
    detailAm: 'በቀድሞው በረራ እና በሺፍት B መካከል ያለው የእረፍት ጊዜ ከመመሪያው በ42 ደቂቃ ያነሰ ነው።',
    resolved: false,
  },
  {
    id: 'EXC-2044',
    badgeId: 'ET-G0528',
    departmentId: 'cargo',
    shift: 'SHIFT-B (13:00-21:00)',
    type: 'clock_skew',
    severity: 'medium',
    detectedAtIso: new Date(Date.now() - 19 * 60 * 1000).toISOString(),
    nodeId: 'ADD-NODE-02',
    detailEn: 'Offline tablet clock drifted +98s relative to Terminal 2 gateway NTP reference.',
    detailAm: 'የኦፍላይን ታብሌት ሰዓት ከተርሚናል 2 NTP ዋቢ ጋር በ +98 ሰከንድ ልዩነት አሳይቷል።',
    resolved: false,
  },
  {
    id: 'EXC-2045',
    badgeId: 'ET-G0644',
    departmentId: 'hub_security',
    shift: 'SHIFT-A (05:00-13:00)',
    type: 'missed_checkout',
    severity: 'high',
    detectedAtIso: new Date(Date.now() - 115 * 60 * 1000).toISOString(),
    nodeId: 'ADD-NODE-01',
    detailEn: 'Prior shift exit punch missing after Gate 7 perimeter handoff.',
    detailAm: 'ከጌት 7 የጥበቃ ርክክብ በኋላ የቀድሞ ሺፍት መውጫ ምዝገባ አልተገኘም።',
    resolved: false,
  },
];

export async function createGenesisAuditChain(): Promise<AuditLogBlock[]> {
  const genesisPrev = '0'.repeat(64);
  const now = Date.now();

  const b0 = await buildSignedAuditBlock({
    index: 0,
    blockId: 'BLK-0000',
    timestampIso: new Date(now - 240 * 60 * 1000).toISOString(),
    eventType: 'POLICY_SNAPSHOT',
    actorNodeId: 'ADD-NODE-01',
    summary: 'Zero-PII policy initialized: raw biometric media retention locked to 0 bytes.',
    complianceRef: 'ISO 27001 A.18.1 · Proc. 1321/2024 Art. 9',
    prevHash: genesisPrev,
  });

  const b1 = await buildSignedAuditBlock({
    index: 1,
    blockId: 'BLK-0001',
    timestampIso: new Date(now - 180 * 60 * 1000).toISOString(),
    eventType: 'NODE_ATTESTED',
    actorNodeId: 'ADD-NODE-01',
    summary: '5 existing commodity mobile/tablet nodes attested for Bole Hub mesh relay.',
    complianceRef: 'ISO 27001 A.13.1 · Zero-Trust Edge',
    prevHash: b0.currentHash,
  });

  const b2 = await buildSignedAuditBlock({
    index: 2,
    blockId: 'BLK-0002',
    timestampIso: new Date(now - 95 * 60 * 1000).toISOString(),
    eventType: 'CHECK_IN_COMMITTED',
    actorNodeId: 'ADD-NODE-03',
    badgeId: 'ET-G0142',
    vectorHashPrefix: 'aes256v_7f2b…9c1a',
    verificationMethod: 'fayda_id',
    summary: 'Fayda Digital ID verified via AES-256 vector hash; raw camera buffer zeroed.',
    complianceRef: 'Proc. 1321/2024 Art. 14 · Data Minimization',
    prevHash: b1.currentHash,
  });

  const b3 = await buildSignedAuditBlock({
    index: 3,
    blockId: 'BLK-0003',
    timestampIso: new Date(now - 62 * 60 * 1000).toISOString(),
    eventType: 'CHECK_IN_COMMITTED',
    actorNodeId: 'ADD-NODE-04',
    badgeId: 'ET-G0415',
    vectorHashPrefix: 'aes256v_90a2…e113',
    verificationMethod: 'passport',
    summary: 'ICAO Passport MRZ verified offline; Ed25519/ECDSA node signature committed.',
    complianceRef: 'ISO 27001 A.12.4 · Immutable Log',
    prevHash: b2.currentHash,
  });

  return [b0, b1, b2, b3];
}

export function scaleDepartments(targetHeadcount: number): Array<
  DepartmentSummary & {
    scaledHeadcount: number;
    presentCount: number;
    onTimeCount: number;
    pendingSyncCount: number;
    exceptionCount: number;
  }
> {
  const factor = targetHeadcount / BASELINE_HEADCOUNT;
  let runningTotal = 0;

  return DEPARTMENTS.map((dept, idx) => {
    const isLast = idx === DEPARTMENTS.length - 1;
    const scaledHeadcount = isLast
      ? Math.max(1, targetHeadcount - runningTotal)
      : Math.round(dept.baseHeadcount * factor);
    runningTotal += scaledHeadcount;

    const presentCount = Math.min(scaledHeadcount, Math.round(scaledHeadcount * dept.presentRatio));
    const onTimeCount = Math.min(presentCount, Math.round(presentCount * dept.onTimeRatio));
    const pendingSyncCount = Math.max(0, Math.round(scaledHeadcount * dept.pendingSyncRatio));
    const exceptionCount = Math.max(1, Math.round(dept.exceptionCountBase * Math.sqrt(factor)));

    return {
      ...dept,
      scaledHeadcount,
      presentCount,
      onTimeCount,
      pendingSyncCount,
      exceptionCount,
    };
  });
}

export interface PricingTier {
  id: PricingTierId;
  nameEn: string;
  nameAm: string;
  audienceEn: string;
  audienceAm: string;
  pricePerSeatMonthlyUsd: number;
  minSeats: number;
  sla: string;
  retentionDays: number;
  meshNodesIncluded: string;
  aiQuotaLabel: string;
  sovereignHosting: boolean;
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'standard',
    nameEn: 'Standard Operations',
    nameAm: 'መደበኛ ስራዎች',
    audienceEn: 'For single-hub teams adopting Zero-Hardware check-ins',
    audienceAm: 'ያለተጨማሪ ሃርድዌር ለአንድ ማዕከል ቡድኖች',
    pricePerSeatMonthlyUsd: 2.8,
    minSeats: 250,
    sla: '99.5% uptime',
    retentionDays: 180,
    meshNodesIncluded: 'Up to 15 devices',
    aiQuotaLabel: 'Daily shift briefing',
    sovereignHosting: false,
  },
  {
    id: 'enterprise',
    nameEn: 'Aviation Enterprise',
    nameAm: 'አቪዬሽን ኢንተርፕራይዝ',
    audienceEn: 'For multi-terminal hub operations & P2P offline continuity',
    audienceAm: 'ለብዙ ተርሚናል ማዕከሎች እና ኦፍላይን ኔትወርክ',
    pricePerSeatMonthlyUsd: 4.5,
    minSeats: 500,
    sla: '99.9% uptime',
    retentionDays: 365,
    meshNodesIncluded: 'Unlimited BYOD nodes',
    aiQuotaLabel: 'Real-time exception triage',
    sovereignHosting: true,
  },
  {
    id: 'sovereign',
    nameEn: 'Sovereign Cloud',
    nameAm: 'ብሄራዊ ሉዓላዊ ክላውድ',
    audienceEn: 'For national carriers requiring in-country HSM & dedicated SLA',
    audienceAm: 'በሀገር ውስጥ ደህንነቱ የተጠበቀ መረጃ ማከማቻ ለሚፈልጉ',
    pricePerSeatMonthlyUsd: 6.2,
    minSeats: 1000,
    sla: '99.99% uptime',
    retentionDays: 1825,
    meshNodesIncluded: 'Unlimited + Air-gapped relay',
    aiQuotaLabel: 'Unlimited bilingual executive reports',
    sovereignHosting: true,
  },
];

export const USD_TO_ETB_RATE = 128.5;
export const LEGACY_BIOMETRIC_TERMINAL_COST_USD = 1450; // Per scanner avoided via Zero-Hardware
export const EMPLOYEES_PER_LEGACY_TERMINAL = 85;
