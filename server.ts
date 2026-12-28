import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini client per @google/genai guidelines
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 503,
      message: 'Gemini API key is not configured yet. Set GEMINI_API_KEY in Settings > Secrets to run live AI analysis.',
    };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please verify the API key in Settings > Secrets.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Gemini API quota reached. Please wait briefly or select a higher-quota key in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: `Gemini AI request failed: ${raw.slice(0, 220)}`,
  };
}

function asCleanText(value: unknown, maxLen = 400): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// Simple health probe
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'girmaic-cams-api',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// Production safety gate: this prototype has no authenticated session provider yet.
// Do not expose AI endpoints to the public internet until a verified server-side
// identity middleware and role/tenant authorization layer are integrated.
if (isProduction) {
  app.use('/api/ai', (_req, res) => {
    res.status(503).json({
      error: 'AI endpoints are disabled in production until server-side authentication and authorization are configured.',
      code: 'AUTHENTICATION_NOT_CONFIGURED',
    });
  });
}

// 1. Attendance Exception Triage
app.post('/api/ai/triage', async (req, res) => {
  try {
    const ai = getGeminiClient();
    const language = req.body?.language === 'am' ? 'am' : 'en';
    const exceptions = Array.isArray(req.body?.exceptions) ? req.body.exceptions.slice(0, 20) : [];
    const headcount = Math.min(5000, Math.max(1, Number(req.body?.headcount) || 863));
    const meshQueued = Math.max(0, Number(req.body?.meshQueued) || 0);

    if (exceptions.length === 0) {
      res.status(400).json({ error: 'No attendance exceptions provided for triage.' });
      return;
    }

    const sanitized = exceptions.map((e: Record<string, unknown>) => ({
      id: asCleanText(e.id, 32),
      badgeId: asCleanText(e.badgeId, 24),
      departmentId: asCleanText(e.departmentId, 32),
      shift: asCleanText(e.shift, 40),
      type: asCleanText(e.type, 32),
      severity: asCleanText(e.severity, 16),
      nodeId: asCleanText(e.nodeId, 24),
      detail: asCleanText(e.detailEn, 240),
    }));

    const outputLangInstruction =
      language === 'am'
        ? 'Write all human-readable narrative fields (executiveNote, rootCause, recommendedAction, complianceNote) in clear, professional Amharic (አማርኛ). Keep exceptionId and enum values in English.'
        : 'Write all human-readable narrative fields in crisp, operational English suitable for aviation hub shift leads.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: [
        'You are the GIRMAIC CAMS operations analyst for Ethiopian Airlines Group at Addis Ababa Bole Hub.',
        'Enforce Zero-PII framing: refer to staff strictly by pseudonymous badge IDs and never invent names or biometric media.',
        'Ground compliance notes in ISO 27001 and Ethiopia Personal Data Protection Proclamation 1321/2024.',
        outputLangInstruction,
      ].join(' '),
      input: JSON.stringify({
        task: 'Triage these active attendance exceptions and prioritize remediation.',
        modeledHeadcount: headcount,
        offlineMeshQueued: meshQueued,
        exceptions: sanitized,
      }),
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            overallRiskLevel: { type: 'string', enum: ['low', 'moderate', 'high'] },
            executiveNote: { type: 'string' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  exceptionId: { type: 'string' },
                  priority: { type: 'string', enum: ['critical', 'elevated', 'routine'] },
                  rootCause: { type: 'string' },
                  recommendedAction: { type: 'string' },
                  complianceNote: { type: 'string' },
                },
                required: ['exceptionId', 'priority', 'rootCause', 'recommendedAction', 'complianceNote'],
              },
            },
          },
          required: ['overallRiskLevel', 'executiveNote', 'items'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      res.status(502).json({ error: 'Gemini returned an empty triage response.' });
      return;
    }

    const parsed = JSON.parse(rawJson);
    res.json({
      generatedAtIso: new Date().toISOString(),
      model: 'gemini-helium',
      ...parsed,
    });
  } catch (err) {
    const mapped = formatGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 2. Shift Reconciliation
app.post('/api/ai/reconcile', async (req, res) => {
  try {
    const ai = getGeminiClient();
    const language = req.body?.language === 'am' ? 'am' : 'en';
    const headcount = Math.min(5000, Math.max(1, Number(req.body?.headcount) || 863));
    const offlineMode = Boolean(req.body?.offlineMode);
    const meshQueued = Math.max(0, Number(req.body?.meshQueued) || 0);
    const conflictCount = Math.max(0, Number(req.body?.conflictCount) || 0);
    const departments = Array.isArray(req.body?.departments) ? req.body.departments.slice(0, 12) : [];

    const sanitizedDepts = departments.map((d: Record<string, unknown>) => ({
      name: asCleanText(language === 'am' ? d.nameAm : d.nameEn, 60),
      scaledHeadcount: Number(d.scaledHeadcount) || 0,
      presentCount: Number(d.presentCount) || 0,
      onTimeCount: Number(d.onTimeCount) || 0,
      pendingSyncCount: Number(d.pendingSyncCount) || 0,
      exceptionCount: Number(d.exceptionCount) || 0,
    }));

    const outputLangInstruction =
      language === 'am'
        ? 'Write summary, varianceNote, action, and meshClearanceForecast in clear, executive Amharic (አማርኛ).'
        : 'Write concise, quantitative aviation operations English referencing actual numbers from the payload.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: [
        'You are the shift reconciliation planner for GIRMAIC CAMS at Ethiopian Airlines Group.',
        'Evaluate headcount variance, on-time arrival ratios, and offline BLE/Wi-Fi Direct mesh sync backlog.',
        'Never invent PII or unprovided employee names.',
        outputLangInstruction,
      ].join(' '),
      input: JSON.stringify({
        task: 'Perform shift reconciliation across Bole Hub departments.',
        modeledHeadcount: headcount,
        offlineMode,
        vaultPacketsPending: meshQueued,
        unresolvedConflicts: conflictCount,
        departments: sanitizedDepts,
      }),
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headcountEvaluated: { type: 'integer' },
            reconciliationScorePct: { type: 'number' },
            summary: { type: 'string' },
            departmentFindings: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  department: { type: 'string' },
                  varianceNote: { type: 'string' },
                  action: { type: 'string' },
                },
                required: ['department', 'varianceNote', 'action'],
              },
            },
            meshClearanceForecast: { type: 'string' },
          },
          required: [
            'headcountEvaluated',
            'reconciliationScorePct',
            'summary',
            'departmentFindings',
            'meshClearanceForecast',
          ],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      res.status(502).json({ error: 'Gemini returned an empty reconciliation response.' });
      return;
    }

    const parsed = JSON.parse(rawJson);
    res.json({
      generatedAtIso: new Date().toISOString(),
      model: 'gemini-helium',
      ...parsed,
    });
  } catch (err) {
    const mapped = formatGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 3. Bilingual Executive Summary
app.post('/api/ai/executive-summary', async (req, res) => {
  try {
    const ai = getGeminiClient();
    const language = req.body?.language === 'am' ? 'am' : 'en';
    const headcount = Math.min(5000, Math.max(1, Number(req.body?.headcount) || 863));
    const attendanceRatePct = Number(req.body?.attendanceRatePct) || 94.1;
    const meshQueued = Math.max(0, Number(req.body?.meshQueued) || 0);
    const conflictCount = Math.max(0, Number(req.body?.conflictCount) || 0);
    const chainValid = Boolean(req.body?.chainValid);
    const auditBlocks = Math.max(0, Number(req.body?.auditBlocks) || 0);
    const unresolvedExceptions = Math.max(0, Number(req.body?.unresolvedExceptions) || 0);
    const annualSavingsUsd = Math.max(0, Number(req.body?.annualSavingsUsd) || 0);

    const outputLangInstruction =
      language === 'am'
        ? 'Write headline, summaryParagraphs, keyPriorities, and compliancePosture in natural, executive Amharic (አማርኛ).'
        : 'Write crisp, board-ready English suitable for an Ethiopian Airlines Group VP of Operations.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: [
        'You are generating an executive briefing for Ethiopian Airlines Group leadership regarding the GIRMAIC CAMS Zero-Trust Digital Employee Monitoring system.',
        'Highlight the Zero-Hardware CapEx posture, Zero-PII storage invariant (0 bytes raw biometric media), offline BLE/Wi-Fi Direct continuity, and ISO 27001 / Ethiopia Proclamation 1321/2024 compliance.',
        outputLangInstruction,
      ].join(' '),
      input: JSON.stringify({
        modeledHeadcount: headcount,
        attendanceRatePct,
        rawBiometricMediaBytesStored: 0,
        meshPacketsQueued: meshQueued,
        unresolvedConflicts: conflictCount,
        auditChainValid: chainValid,
        auditBlockCount: auditBlocks,
        unresolvedExceptions,
        estimatedHardwareCapexAvoidedUsd: annualSavingsUsd,
      }),
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            summaryParagraphs: {
              type: 'array',
              items: { type: 'string' },
            },
            keyPriorities: {
              type: 'array',
              items: { type: 'string' },
            },
            compliancePosture: { type: 'string' },
          },
          required: ['headline', 'summaryParagraphs', 'keyPriorities', 'compliancePosture'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      res.status(502).json({ error: 'Gemini returned an empty executive summary.' });
      return;
    }

    const parsed = JSON.parse(rawJson);
    res.json({
      generatedAtIso: new Date().toISOString(),
      model: 'gemini-helium',
      language,
      ...parsed,
    });
  } catch (err) {
    const mapped = formatGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GIRMAIC CAMS server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
