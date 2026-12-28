import type {
  AIExecutiveSummaryResponse,
  AIReconciliationResponse,
  AITriageResponse,
  AttendanceException,
  Locale,
} from '../types/cams';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data;
}

export function requestAITriage(params: {
  language: Locale;
  headcount: number;
  meshQueued: number;
  exceptions: AttendanceException[];
}): Promise<AITriageResponse> {
  return postJson<AITriageResponse>('/api/ai/triage', params);
}

export function requestAIReconciliation(params: {
  language: Locale;
  headcount: number;
  offlineMode: boolean;
  meshQueued: number;
  conflictCount: number;
  departments: Array<{
    nameEn: string;
    nameAm: string;
    scaledHeadcount: number;
    presentCount: number;
    onTimeCount: number;
    pendingSyncCount: number;
    exceptionCount: number;
  }>;
}): Promise<AIReconciliationResponse> {
  return postJson<AIReconciliationResponse>('/api/ai/reconcile', params);
}

export function requestAIExecutiveSummary(params: {
  language: Locale;
  headcount: number;
  attendanceRatePct: number;
  meshQueued: number;
  conflictCount: number;
  chainValid: boolean;
  auditBlocks: number;
  unresolvedExceptions: number;
  annualSavingsUsd: number;
}): Promise<AIExecutiveSummaryResponse> {
  return postJson<AIExecutiveSummaryResponse>('/api/ai/executive-summary', params);
}
