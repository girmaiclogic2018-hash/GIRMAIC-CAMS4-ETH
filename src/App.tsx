import {
  Calculator,
  LayoutGrid,
  Menu,
  Network,
  ScanFace,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AITriageView } from './components/AITriageView';
import { CheckInView } from './components/CheckInView';
import { MeshSyncView } from './components/MeshSyncView';
import { OverviewView } from './components/OverviewView';
import { PricingEstimatorView } from './components/PricingEstimatorView';
import { SecurityAuditView } from './components/SecurityAuditView';
import {
  requestAIExecutiveSummary,
  requestAIReconciliation,
  requestAITriage,
} from './lib/api';
import {
  buildSignedAuditBlock,
  truncateHash,
  verifyAuditChain,
} from './lib/crypto';
import { TRANSLATIONS } from './lib/i18n';
import {
  createEncryptedCheckInRow,
  propagateMeshHop,
  resolveConflictRows,
  saveEncryptedVault,
} from './lib/meshEngine';
import {
  BASELINE_HEADCOUNT,
  createGenesisAuditChain,
  createSignedNodes,
  EMPLOYEES_PER_LEGACY_TERMINAL,
  INITIAL_EXCEPTIONS,
  LEGACY_BIOMETRIC_TERMINAL_COST_USD,
  SAMPLE_EMPLOYEES,
  scaleDepartments,
} from './lib/seedData';
import type {
  AIExecutiveSummaryResponse,
  AIReconciliationResponse,
  AITriageResponse,
  AttendanceException,
  AuditLogBlock,
  EncryptedVaultRow,
  Locale,
  MeshLinkEvent,
  MeshTransport,
  NavSection,
  NodeIdentity,
  ResolutionPolicy,
  VerificationMethod,
  VerificationResult,
} from './types/cams';

const NAV_ITEMS: Array<{ id: NavSection; icon: typeof LayoutGrid }> = [
  { id: 'overview', icon: LayoutGrid },
  { id: 'checkin', icon: ScanFace },
  { id: 'mesh', icon: Network },
  { id: 'security', icon: ShieldCheck },
  { id: 'ai', icon: Sparkles },
  { id: 'pricing', icon: Calculator },
];

export default function App() {
  const [locale, setLocale] = useState<Locale>('en');
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Workforce scaling state (863 baseline -> 5,000 max)
  const [headcount, setHeadcount] = useState(BASELINE_HEADCOUNT);

  // Network & Mesh sync state
  const [offlineMode, setOfflineMode] = useState(false);
  const [transport, setTransport] = useState<MeshTransport>('BLE');
  const [policy, setPolicy] = useState<ResolutionPolicy>('last_write_wins');
  const [vectorClock, setVectorClock] = useState<Record<string, number>>({
    'ADD-NODE-01': 4,
    'ADD-NODE-02': 2,
    'ADD-NODE-03': 3,
    'ADD-NODE-04': 5,
    'ADD-NODE-05': 2,
  });

  // Security & Vault state
  const [nodes, setNodes] = useState<NodeIdentity[]>([]);
  const [vaultRows, setVaultRows] = useState<EncryptedVaultRow[]>([]);
  const [linkEvents, setLinkEvents] = useState<MeshLinkEvent[]>([]);
  const [auditChain, setAuditChain] = useState<AuditLogBlock[]>([]);
  const auditChainRef = useRef<AuditLogBlock[]>([]);
  const backupChainRef = useRef<AuditLogBlock[] | null>(null);
  const [verification, setVerification] = useState<VerificationResult | null>(null);

  useEffect(() => {
    auditChainRef.current = auditChain;
  }, [auditChain]);

  // Exceptions & AI state
  const [exceptions, setExceptions] = useState<AttendanceException[]>(INITIAL_EXCEPTIONS);
  const [triage, setTriage] = useState<AITriageResponse | null>(null);
  const [reconciliation, setReconciliation] = useState<AIReconciliationResponse | null>(null);
  const [summary, setSummary] = useState<AIExecutiveSummaryResponse | null>(null);
  const [aiLoading, setAiLoading] = useState<'triage' | 'reconcile' | 'summary' | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Non-blocking feedback notice
  const [notice, setNotice] = useState<{ text: string; tone: 'success' | 'warn' | 'error' } | null>(null);
  const noticeTimer = useRef<number | null>(null);

  const showNotice = (text: string, tone: 'success' | 'warn' | 'error' = 'success') => {
    setNotice({ text, tone });
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 4200);
  };

  const t = TRANSLATIONS[locale];

  // Boot cryptographic nodes, genesis SHA-256 chain, and initial seeded encrypted vault entry
  useEffect(() => {
    let active = true;
    (async () => {
      const [signedNodes, genesis] = await Promise.all([
        createSignedNodes(),
        createGenesisAuditChain(),
      ]);
      const seedPacket = await createEncryptedCheckInRow({
        badgeId: 'ET-G0391',
        departmentId: 'ground_ops',
        shift: 'SHIFT-A (05:00-13:00)',
        verificationMethod: 'fayda_id',
        docReference: '5190-2841-6620',
        action: 'check_in',
        originNodeId: 'ADD-NODE-05',
        livenessScore: 0.978,
        isOffline: true,
        transport: 'BLE',
        vectorClock: { 'ADD-NODE-05': 2 },
      });
      if (!active) return;
      setNodes(signedNodes);
      setAuditChain(genesis);
      const validRes = await verifyAuditChain(genesis);
      if (active) setVerification(validRes);
      setVaultRows([seedPacket.row]);
      saveEncryptedVault([seedPacket.row]);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Recompute node queue badges whenever vaultRows change
  const nodesWithQueues = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of vaultRows) {
      if (row.syncStatus === 'queued' || row.syncStatus === 'relaying' || row.syncStatus === 'conflict') {
        const path = row.decryptedPreview.relayPath;
        const head = path[path.length - 1];
        counts.set(head, (counts.get(head) ?? 0) + 1);
      }
    }
    return nodes.map((n) => ({
      ...n,
      online: !offlineMode || n.role === 'gateway_tablet',
      queuedCount: counts.get(n.nodeId) ?? 0,
    }));
  }, [nodes, vaultRows, offlineMode]);

  const scaledDepartments = useMemo(() => scaleDepartments(headcount), [headcount]);

  const vaultPendingCount = useMemo(
    () =>
      vaultRows.filter(
        (r) => r.syncStatus === 'queued' || r.syncStatus === 'relaying' || r.syncStatus === 'conflict'
      ).length,
    [vaultRows]
  );

  // Append a signed SHA-256 block to the immutable audit chain
  const appendAuditBlock = async (
    params: Omit<
      AuditLogBlock,
      'index' | 'blockId' | 'timestampIso' | 'prevHash' | 'currentHash' | 'nodeSignature' | 'signatureAlgorithm'
    >
  ) => {
    const current = auditChainRef.current;
    const prevHash = current.length > 0 ? current[current.length - 1].currentHash : '0'.repeat(64);
    const nextIndex = current.length;
    const block = await buildSignedAuditBlock({
      ...params,
      index: nextIndex,
      blockId: `BLK-${String(nextIndex).padStart(4, '0')}`,
      timestampIso: new Date().toISOString(),
      prevHash,
    });
    const nextChain = [...current, block];
    auditChainRef.current = nextChain;
    setAuditChain(nextChain);
    backupChainRef.current = null;
    const res = await verifyAuditChain(nextChain);
    setVerification(res);
    return block;
  };

  // Phase 4: Check-In Flow Handler
  const handlePerformCheckIn = async (params: {
    badgeId: string;
    method: VerificationMethod;
    docReference: string;
    action: 'check_in' | 'check_out';
    nodeId: string;
  }) => {
    const emp = SAMPLE_EMPLOYEES.find((e) => e.badgeId === params.badgeId) ?? SAMPLE_EMPLOYEES[0];
    const result = await createEncryptedCheckInRow({
      badgeId: params.badgeId,
      departmentId: emp.departmentId,
      shift: emp.shift,
      verificationMethod: params.method,
      docReference: params.docReference,
      action: params.action,
      originNodeId: params.nodeId,
      livenessScore: emp.livenessBaseline,
      isOffline: offlineMode,
      transport,
      vectorClock,
    });

    setVectorClock(result.nextClock);
    const nextRows = [result.row, ...vaultRows];
    setVaultRows(nextRows);
    saveEncryptedVault(nextRows);

    if (!offlineMode) {
      await appendAuditBlock({
        eventType: params.action === 'check_in' ? 'CHECK_IN_COMMITTED' : 'CHECK_OUT_COMMITTED',
        actorNodeId: params.nodeId,
        badgeId: params.badgeId,
        vectorHashPrefix: truncateHash(result.row.decryptedPreview.vectorHash, 14, 4),
        verificationMethod: params.method,
        summary: `${params.method === 'fayda_id' ? 'Fayda Digital ID' : 'ICAO Passport'} verified; raw media zeroed (0 bytes stored).`,
        complianceRef: 'ISO 27001 A.12.4 · Proc. 1321/2024 Art. 14',
      });
      showNotice(
        locale === 'am'
          ? 'ዜሮ-PII ምዝገባ ወደ SHA-256 ኦዲት ሰንሰለት ተመዝግቧል።'
          : `Zero-PII ${params.action.replace('_', ' ')} committed directly to audit ledger.`
      );
    } else {
      showNotice(
        locale === 'am'
          ? 'ኦፍላይን፡ ምዝገባው በAES-256-GCM ቮልት ውስጥ ተቀምጧል።'
          : 'Offline mode: packet sealed inside local AES-256-GCM vault awaiting mesh relay.',
        'warn'
      );
    }

    return result;
  };

  // Mesh Relay Actions
  const handlePropagateHop = () => {
    const { updatedRows, linkEvents: newLinks, relayedCount } = propagateMeshHop(
      vaultRows,
      nodes,
      transport
    );
    if (relayedCount === 0) {
      showNotice(
        locale === 'am' ? 'የሚተላለፍ ፓኬት የለም።' : 'No pending packets need another mesh relay hop.',
        'warn'
      );
      return;
    }
    setVaultRows(updatedRows);
    saveEncryptedVault(updatedRows);
    setLinkEvents((prev) => [...newLinks, ...prev].slice(0, 20));
    showNotice(
      locale === 'am'
        ? `${relayedCount} ፓኬት በ${transport === 'WIFI_DIRECT' ? 'Wi-Fi Direct' : 'BLE'} ተላልፏል።`
        : `Relayed ${relayedCount} encrypted packet(s) across hub peers via ${transport === 'WIFI_DIRECT' ? 'Wi-Fi Direct' : 'BLE 5.3'}.`
    );
  };

  const handleInjectConflict = async () => {
    const pairId = `CNF-${Date.now().toString(36).toUpperCase()}`;
    const conflictPacket = await createEncryptedCheckInRow({
      badgeId: 'ET-G0142',
      departmentId: 'mro_eng',
      shift: 'SHIFT-A (05:00-13:00)',
      verificationMethod: 'fayda_id',
      docReference: '4829-1904-7731',
      action: 'check_in',
      originNodeId: 'ADD-NODE-03',
      livenessScore: 0.971,
      isOffline: true,
      transport: 'BLE',
      vectorClock,
      timestampIso: new Date(Date.now() - 8000).toISOString(),
      conflictReason: 'Concurrent BLE scan received from Hangar 1 and Apron Stand A4',
      conflictPairId: pairId,
    });
    const duplicatePacket = await createEncryptedCheckInRow({
      badgeId: 'ET-G0142',
      departmentId: 'mro_eng',
      shift: 'SHIFT-A (05:00-13:00)',
      verificationMethod: 'fayda_id',
      docReference: '4829-1904-7731',
      action: 'check_in',
      originNodeId: 'ADD-NODE-01',
      livenessScore: 0.985,
      isOffline: true,
      transport: 'WIFI_DIRECT',
      vectorClock: conflictPacket.nextClock,
      timestampIso: new Date().toISOString(),
      conflictReason: 'Clock-skew duplicate check-in at Terminal 2 Gateway',
      conflictPairId: pairId,
    });

    setVectorClock(duplicatePacket.nextClock);
    const nextRows = [duplicatePacket.row, conflictPacket.row, ...vaultRows];
    setVaultRows(nextRows);
    saveEncryptedVault(nextRows);
    showNotice(
      locale === 'am'
        ? 'ድግግሞሽ የሜሽ ግጭት ተፈጥሯል።'
        : 'Injected 2 conflicting encrypted scan packets into conflict_queue_enc.',
      'warn'
    );
  };

  const handleResolveConflicts = async () => {
    const { updatedRows, resolvedCount, winningRowId } = resolveConflictRows(
      vaultRows,
      policy,
      nodes
    );
    if (resolvedCount === 0) return;
    setVaultRows(updatedRows);
    saveEncryptedVault(updatedRows);
    await appendAuditBlock({
      eventType: 'CONFLICT_RESOLVED',
      actorNodeId: 'ADD-NODE-01',
      summary: `Resolved ${resolvedCount} mesh conflict(s) via ${policy}; winning packet ${winningRowId}.`,
      complianceRef: 'ISO 27001 A.12.4 · Deterministic Sync',
    });
    showNotice(
      locale === 'am'
        ? `${resolvedCount} ግጭቶች በ${policy} ተፈተዋል።`
        : `Resolved ${resolvedCount} conflict(s) using ${policy.replace(/_/g, ' ')}.`
    );
  };

  const handleFlushSync = async () => {
    const pending = vaultRows.filter(
      (r) => r.syncStatus === 'queued' || r.syncStatus === 'relaying'
    );
    if (pending.length === 0) {
      showNotice('Queue is already empty.', 'warn');
      return;
    }
    const nextRows = vaultRows.map((r) =>
      r.syncStatus === 'queued' || r.syncStatus === 'relaying'
        ? { ...r, syncStatus: 'synced' as const, transport: 'CLOUD_TLS' as const }
        : r
    );
    setVaultRows(nextRows);
    saveEncryptedVault(nextRows);
    setOfflineMode(false);
    await appendAuditBlock({
      eventType: 'MESH_BATCH_SYNC',
      actorNodeId: 'ADD-NODE-01',
      summary: `Synchronized ${pending.length} encrypted vault packet(s) from P2P mesh into immutable ledger.`,
      complianceRef: 'ISO 27001 A.13.1 · Proc. 1321/2024',
    });
    showNotice(
      locale === 'am'
        ? `${pending.length} ፓኬቶች ወደ ኦዲት ሰንሰለት ተመሳስለዋል።`
        : `Synchronized ${pending.length} queued packet(s) to immutable SHA-256 ledger.`
    );
  };

  const handleToggleOffline = async () => {
    if (offlineMode) {
      setOfflineMode(false);
      const pendingCount = vaultRows.filter(
        (r) => r.syncStatus === 'queued' || r.syncStatus === 'relaying'
      ).length;
      if (pendingCount > 0) {
        await handleFlushSync();
      } else {
        showNotice(locale === 'am' ? 'ክላውድ ተገናኝቷል።' : 'Cloud uplink reconnected.');
      }
    } else {
      setOfflineMode(true);
      showNotice(
        locale === 'am'
          ? 'ኦፍላይን ሜሽ ሁኔታ ነቅቷል።'
          : 'Offline Mesh Mode active. New check-ins seal into the local encrypted vault.',
        'warn'
      );
    }
  };

  // Security & Audit Actions
  const handleVerifyChain = async () => {
    const res = await verifyAuditChain(auditChain);
    setVerification(res);
    showNotice(
      res.valid
        ? `Chain verified: ${res.checkedBlocks} SHA-256 blocks intact.`
        : `Tamper detected at block #${res.brokenIndex}!`,
      res.valid ? 'success' : 'error'
    );
  };

  const handleSimulateTamper = async () => {
    if (auditChain.length < 2) return;
    backupChainRef.current = auditChain.map((b) => ({ ...b }));
    const targetIdx = Math.min(2, auditChain.length - 1);
    const modified = auditChain.map((b, i) =>
      i === targetIdx
        ? {
            ...b,
            summary: '[TAMPERED] Attendance timestamp altered outside signed edge node.',
            tampered: true,
          }
        : b
    );
    setAuditChain(modified);
    const res = await verifyAuditChain(modified);
    setVerification(res);
    showNotice(
      `Simulated alteration on ${modified[targetIdx].blockId}. Verification caught the broken hash!`,
      'error'
    );
  };

  const handleRestoreChain = async () => {
    if (!backupChainRef.current) return;
    const restored = backupChainRef.current;
    backupChainRef.current = null;
    setAuditChain(restored);
    const res = await verifyAuditChain(restored);
    setVerification(res);
    showNotice('Verified immutable audit chain restored.');
  };

  const handleExportAuditJson = () => {
    const payload = {
      exportedAtIso: new Date().toISOString(),
      system: 'GIRMAIC CAMS',
      rawBiometricMediaBytes: 0,
      compliance: ['ISO 27001', 'Ethiopia Proclamation 1321/2024'],
      chainVerification: verification,
      blocks: auditChain,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `girmaic-cams-audit-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('Audit ledger exported as JSON.');
  };

  // Gemini AI Handlers
  const handleRunTriage = async () => {
    setAiError(null);
    setAiLoading('triage');
    try {
      const open = exceptions.filter((e) => !e.resolved);
      const data = await requestAITriage({
        language: locale,
        headcount,
        meshQueued: vaultPendingCount,
        exceptions: open.length > 0 ? open : exceptions,
      });
      setTriage(data);
      await appendAuditBlock({
        eventType: 'AI_TRIAGE_RUN',
        actorNodeId: 'ADD-NODE-01',
        summary: `Gemini AI triaged ${(open.length > 0 ? open : exceptions).length} attendance exceptions (risk: ${data.overallRiskLevel}).`,
        complianceRef: 'ISO 27001 A.12.4 · AI Decision Support',
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach Gemini AI service.');
    } finally {
      setAiLoading(null);
    }
  };

  const handleRunReconcile = async () => {
    setAiError(null);
    setAiLoading('reconcile');
    try {
      const conflictCount = vaultRows.filter((r) => r.syncStatus === 'conflict').length;
      const data = await requestAIReconciliation({
        language: locale,
        headcount,
        offlineMode,
        meshQueued: vaultPendingCount,
        conflictCount,
        departments: scaledDepartments.map((d) => ({
          nameEn: d.nameEn,
          nameAm: d.nameAm,
          scaledHeadcount: d.scaledHeadcount,
          presentCount: d.presentCount,
          onTimeCount: d.onTimeCount,
          pendingSyncCount: d.pendingSyncCount,
          exceptionCount: d.exceptionCount,
        })),
      });
      setReconciliation(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach Gemini AI service.');
    } finally {
      setAiLoading(null);
    }
  };

  const handleRunSummary = async () => {
    setAiError(null);
    setAiLoading('summary');
    try {
      const totalPresent = scaledDepartments.reduce((s, d) => s + d.presentCount, 0);
      const attendanceRatePct = Number(((totalPresent / headcount) * 100).toFixed(1));
      const conflictCount = vaultRows.filter((r) => r.syncStatus === 'conflict').length;
      const annualSavingsUsd =
        Math.ceil(headcount / EMPLOYEES_PER_LEGACY_TERMINAL) * LEGACY_BIOMETRIC_TERMINAL_COST_USD;

      const data = await requestAIExecutiveSummary({
        language: locale,
        headcount,
        attendanceRatePct,
        meshQueued: vaultPendingCount,
        conflictCount,
        chainValid: verification?.valid ?? true,
        auditBlocks: auditChain.length,
        unresolvedExceptions: exceptions.filter((e) => !e.resolved).length,
        annualSavingsUsd,
      });
      setSummary(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach Gemini AI service.');
    } finally {
      setAiLoading(null);
    }
  };

  const handleToggleResolveException = (id: string) => {
    setExceptions((prev) =>
      prev.map((e) => (e.id === id ? { ...e, resolved: !e.resolved } : e))
    );
  };

  const activeNavLabel = t.nav[activeNav];

  return (
    <div className="min-h-screen flex bg-[#F6F7F5] text-[#111C18]">
      {/* Subtle Habesha tibeb top edge across viewport */}
      <div className="fixed top-0 inset-x-0 z-50 tibeb-rule" />

      {/* Mobile Drawer Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#111C18]/35 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation (248px) */}
      <aside
        className={`fixed lg:sticky top-[3px] left-0 z-40 h-[calc(100vh-3px)] w-[248px] bg-white border-r border-[#E0E4DD] flex flex-col justify-between transition-transform duration-200 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 space-y-7">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-display text-base font-bold tracking-[-0.02em] text-[#111C18]">
                {t.brandTitle}
              </p>
              <p className="text-[11px] text-[#65736C] mt-0.5 leading-snug">
                {t.brandSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1 text-[#65736C] hover:text-[#111C18]"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ id, icon: Icon }) => {
              const isActive = activeNav === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveNav(id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#EBF4EE] text-[#0E5A36]'
                      : 'text-[#415049] hover:bg-[#F6F7F5] hover:text-[#111C18]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{t.nav[id]}</span>
                  </span>
                  {id === 'mesh' && vaultPendingCount > 0 && (
                    <span className="text-[11px] font-mono tabular-nums text-[#7C5A0B]">
                      {vaultPendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Bottom Compact Operational Summary */}
        <div className="p-5 border-t border-[#E0E4DD] space-y-3 text-xs">
          <div className="flex items-center justify-between text-[#415049]">
            <span>{offlineMode ? t.common.offline : t.common.online}</span>
            <button
              type="button"
              onClick={handleToggleOffline}
              className="text-[#0E5A36] font-medium hover:underline cursor-pointer whitespace-nowrap"
            >
              {offlineMode ? 'Online' : 'Offline'}
            </button>
          </div>
          <p className="text-[11px] text-[#65736C] font-mono tabular-nums">
            {headcount.toLocaleString()} {t.common.employees} · 0 B PII
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pt-[3px]">
        {/* Top Bar Contract (single clean row) */}
        <header className="sticky top-[3px] z-30 h-14 bg-white/95 backdrop-blur-xs border-b border-[#E0E4DD] px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-[#415049] hover:text-[#111C18]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="font-medium text-[#65736C] hidden sm:inline">
                {t.brandTitle}
              </span>
              <span className="text-[#C6CEC2] hidden sm:inline">/</span>
              <span className="font-semibold text-[#111C18] truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Language Switcher EN / አማ */}
            <div className="flex items-center gap-0.5 p-0.5 bg-[#EFF1ED] rounded-lg">
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  locale === 'en' ? 'bg-white text-[#111C18] shadow-xs' : 'text-[#65736C]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale('am')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  locale === 'am' ? 'bg-white text-[#111C18] shadow-xs' : 'text-[#65736C]'
                }`}
              >
                አማ
              </button>
            </div>

            {activeNav !== 'checkin' && (
              <button
                type="button"
                onClick={() => setActiveNav('checkin')}
                className="px-3.5 py-1.5 bg-[#0E5A36] hover:bg-[#0A4328] text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer hidden sm:inline-flex"
              >
                {t.common.checkInCta}
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-5 sm:px-8 py-7">
          {notice && (
            <div
              role="status"
              className={`mb-5 px-4 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-4 ${
                notice.tone === 'error'
                  ? 'bg-[#FDF2F1] border-[#F0B4AE] text-[#B42318]'
                  : notice.tone === 'warn'
                  ? 'bg-[#FBF4E2] border-[#E8D08F] text-[#7C5A0B]'
                  : 'bg-[#EBF4EE] border-[#BDD9C6] text-[#0E5A36]'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="opacity-70 hover:opacity-100 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeNav === 'overview' && (
            <OverviewView
              locale={locale}
              t={t}
              headcount={headcount}
              onChangeHeadcount={setHeadcount}
              departments={scaledDepartments}
              vaultPendingCount={vaultPendingCount}
              offlineMode={offlineMode}
              onNavigate={setActiveNav}
            />
          )}

          {activeNav === 'checkin' && (
            <CheckInView
              locale={locale}
              t={t}
              nodes={nodesWithQueues}
              offlineMode={offlineMode}
              onPerformCheckIn={handlePerformCheckIn}
            />
          )}

          {activeNav === 'mesh' && (
            <MeshSyncView
              locale={locale}
              t={t}
              nodes={nodesWithQueues}
              vaultRows={vaultRows}
              linkEvents={linkEvents}
              offlineMode={offlineMode}
              transport={transport}
              policy={policy}
              onToggleOffline={handleToggleOffline}
              onChangeTransport={setTransport}
              onChangePolicy={setPolicy}
              onPropagateHop={handlePropagateHop}
              onInjectConflict={handleInjectConflict}
              onResolveConflicts={handleResolveConflicts}
              onFlushSync={handleFlushSync}
            />
          )}

          {activeNav === 'security' && (
            <SecurityAuditView
              locale={locale}
              t={t}
              auditChain={auditChain}
              nodes={nodesWithQueues}
              verification={verification}
              onVerifyChain={handleVerifyChain}
              onSimulateTamper={handleSimulateTamper}
              onRestoreChain={handleRestoreChain}
              onExportJson={handleExportAuditJson}
            />
          )}

          {activeNav === 'ai' && (
            <AITriageView
              locale={locale}
              t={t}
              exceptions={exceptions}
              triage={triage}
              reconciliation={reconciliation}
              summary={summary}
              loadingAction={aiLoading}
              error={aiError}
              onRunTriage={handleRunTriage}
              onRunReconcile={handleRunReconcile}
              onRunSummary={handleRunSummary}
              onToggleResolveException={handleToggleResolveException}
            />
          )}

          {activeNav === 'pricing' && (
            <PricingEstimatorView
              locale={locale}
              t={t}
              headcount={headcount}
              onChangeHeadcount={setHeadcount}
            />
          )}
        </main>
      </div>
    </div>
  );
}
