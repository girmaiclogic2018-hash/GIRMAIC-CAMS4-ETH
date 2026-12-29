export type Locale = 'en' | 'am';

export type NavSection =
  | 'overview'
  | 'checkin'
  | 'mesh'
  | 'security'
  | 'ai'
  | 'pricing';

export type DepartmentId =
  | 'flight_ops'
  | 'cabin_crew'
  | 'mro_eng'
  | 'ground_ops'
  | 'cargo'
  | 'hub_security';

export type VerificationMethod = 'fayda_id' | 'passport';

export type ShiftCode = 'SHIFT-A (05:00-13:00)' | 'SHIFT-B (13:00-21:00)' | 'SHIFT-C (21:00-05:00)';

export type MeshTransport = 'BLE' | 'WIFI_DIRECT' | 'CLOUD_TLS';

export type SyncStatus = 'synced' | 'queued' | 'relaying' | 'conflict';

export type ExceptionSeverity = 'high' | 'medium' | 'low';

export type ResolutionPolicy = 'last_write_wins' | 'authority_node' | 'manual_review';

export type CurrencyCode = 'USD' | 'ETB';

export type PricingTierId = 'standard' | 'enterprise' | 'sovereign';

export interface DepartmentSummary {
  id: DepartmentId;
  nameEn: string;
  nameAm: string;
  hubZone: string;
  baseHeadcount: number; // Sums to exactly 863 baseline employees
  presentRatio: number;
  onTimeRatio: number;
  pendingSyncRatio: number;
  exceptionCountBase: number;
  leadNodeId: string;
}

export interface ZeroPIIEmployee {
  badgeId: string; // e.g., ET-G0142 (pseudonymous, no legal name stored in Zero-PII vault)
  roleCode: string;
  departmentId: DepartmentId;
  shift: ShiftCode;
  preferredMethod: VerificationMethod;
  vectorHashPrefix: string; // Truncated AES-256 salted vector digest
  lastNodeId: string;
  livenessBaseline: number; // 0..1 calibrated template confidence
}

export interface NodeIdentity {
  nodeId: string;
  labelEn: string;
  labelAm: string;
  zone: string;
  deviceModel: string; // Existing commodity smartphone/tablet
  role: 'edge_phone' | 'relay_tablet' | 'gateway_tablet';
  algorithm: string; // "Ed25519" or "ECDSA-P256" fallback depending on browser SubtleCrypto
  publicKeyFingerprint: string;
  online: boolean;
  lastHeartbeatIso: string;
  batteryPct: number;
  coords: { x: number; y: number }; // SVG topology coordinates (0..640, 0..300)
  neighbors: string[];
  queuedCount: number;
}

/**
 * Local Encrypted Vault Record (SQLite AES-256-GCM equivalent schema)
 * Stores ZERO raw images, video frames, audio, or unhashed national ID numbers.
 */
export interface VaultCheckInPayload {
  recordId: string;
  badgeId: string;
  departmentId: DepartmentId;
  shift: ShiftCode;
  verificationMethod: VerificationMethod;
  docReferenceDigest: string; // SHA-256 digest of Fayda FAN or Passport MRZ (never plaintext ID)
  vectorHash: string; // AES-256 derived identity vector digest
  rawMediaBytesStored: 0; // Hard architectural invariant: always 0
  action: 'check_in' | 'check_out';
  timestampIso: string;
  vectorClock: Record<string, number>;
  originNodeId: string;
  relayPath: string[];
  transport: MeshTransport;
  nodeSignature: string;
  signatureAlgorithm: string;
  livenessScore: number;
  geoZoneVerified: boolean;
}

export interface EncryptedVaultRow {
  rowId: string;
  tableName: 'attendance_events_enc' | 'conflict_queue_enc';
  createdAtIso: string;
  syncStatus: SyncStatus;
  hopCount: number;
  transport: MeshTransport;
  cipherAlgorithm: 'AES-256-GCM';
  ivBase64: string;
  ciphertextBase64: string;
  payloadBytes: number;
  conflictReason?: string;
  conflictPairId?: string;
  // Decrypted preview held strictly in JS runtime memory for demo inspection
  decryptedPreview: VaultCheckInPayload;
}

export interface AuditLogBlock {
  index: number;
  blockId: string;
  timestampIso: string;
  eventType:
    | 'CHECK_IN_COMMITTED'
    | 'CHECK_OUT_COMMITTED'
    | 'MESH_BATCH_SYNC'
    | 'CONFLICT_RESOLVED'
    | 'NODE_ATTESTED'
    | 'AI_TRIAGE_RUN'
    | 'POLICY_SNAPSHOT';
  actorNodeId: string;
  summary: string;
  badgeId?: string;
  vectorHashPrefix?: string;
  verificationMethod?: VerificationMethod;
  complianceRef: string; // e.g., "ISO 27001 A.12.4 / Proc. 1321/2024 Art. 14"
  prevHash: string;
  currentHash: string;
  nodeSignature: string;
  signatureAlgorithm: string;
  /** DER/SPKI public key used to verify the node signature; never a private key. */
  nodePublicKeySpkiBase64?: string;
  tampered?: boolean;
}

export interface AttendanceException {
  id: string;
  badgeId: string;
  departmentId: DepartmentId;
  shift: ShiftCode;
  type: 'late_arrival' | 'missed_checkout' | 'duplicate_mesh_scan' | 'clock_skew' | 'turnaround_risk';
  severity: ExceptionSeverity;
  detectedAtIso: string;
  nodeId: string;
  detailEn: string;
  detailAm: string;
  resolved: boolean;
  resolutionNote?: string;
}

export interface MeshLinkEvent {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  transport: MeshTransport;
  packetCount: number;
  timestampIso: string;
}

export interface AITriageItem {
  exceptionId: string;
  priority: 'critical' | 'elevated' | 'routine';
  rootCause: string;
  recommendedAction: string;
  complianceNote: string;
}

export interface AITriageResponse {
  generatedAtIso: string;
  model: string;
  overallRiskLevel: 'low' | 'moderate' | 'high';
  executiveNote: string;
  items: AITriageItem[];
}

export interface AIReconciliationResponse {
  generatedAtIso: string;
  model: string;
  headcountEvaluated: number;
  reconciliationScorePct: number;
  summary: string;
  departmentFindings: Array<{
    department: string;
    varianceNote: string;
    action: string;
  }>;
  meshClearanceForecast: string;
}

export interface AIExecutiveSummaryResponse {
  generatedAtIso: string;
  model: string;
  language: Locale;
  headline: string;
  summaryParagraphs: string[];
  keyPriorities: string[];
  compliancePosture: string;
}

export interface VerificationResult {
  valid: boolean;
  checkedBlocks: number;
  brokenIndex: number | null;
  verifiedAtIso: string;
}
