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
  // Never return provider messages, request metadata, or configuration details to clients.
  return {
    status: 502,
    message: 'The AI service could not complete the request. Please try again later.',
  };
}

function asCleanText(value: unknown, maxLen = 400): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

const app = express();
// Baseline browser/API hardening. A hosting proxy should add its own TLS and network controls.
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store');
  next();
});
app.use(express.json({ limit: '1mb' }));

// Simple health probe
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'girmaic-cams-api' });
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
        : 'Write all human-readable narrative fields in clear operational English for a workforce demonstration.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: [
        'You are an assistant for a GIRMAIC CAMS workforce-operations demonstration using user-supplied sample data.',
        'Do not imply affiliation with any airline, airport, government body, or institution. Do not invent employee identities or claim that identity or biometric checks occurred.',
        'Do not provide legal or compliance certification. State when legal, privacy, or security review is required.',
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
        : 'Write concise operational English referencing only values supplied in the payload. Do not imply aviation or institutional deployment.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: [
        'You are a shift reconciliation assistant for a GIRMAIC CAMS workforce-operations demonstration using user-supplied sample data.',
        'Evaluate only the numeric and textual values supplied. Do not claim that BLE, Wi-Fi Direct, or live synchronization occurred.',
        'Do not imply affiliation with any airline, airport, government body, or institution. Never invent employee identities.',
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
        : 'Write clear professional English for a general operations audience. Do not imply an institutional customer or deployment.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: [
        'You are generating an executive briefing for a GIRMAIC CAMS workforce-operations demonstration using only the supplied sample metrics.',
        'Do not claim zero biometric data, verified privacy compliance, zero-trust certification, hardware savings, or live offline networking unless independently established by evidence supplied in the request. Do not imply institutional deployment or endorsement.',
        outputLangInstruction,
      ].join(' '),
      input: JSON.stringify({
        modeledHeadcount: headcount,
        attendanceRatePct,
            meshPacketsQueued: meshQueued,
        unresolvedConflicts: conflictCount,
        auditChainValid: chainValid,
        auditBlockCount: auditBlocks,
        unresolvedExceptions,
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

  const host = isProduction ? '0.0.0.0' : '127.0.0.1';
  app.listen(PORT, host, () => {
    console.log(`GIRMAIC CAMS server listening on ${host}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
