import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  KOOSHA_SYSTEM_KNOWLEDGE,
  sanitizeFocusTarget,
  sanitizeSimFault,
} from './src/data/kooshaFaultKnowledge.ts';
import type {
  AdvisorCause,
  AdvisorFollowUp,
  AdvisorHistoryItem,
  AdvisorReply,
  AdvisorSimSnapshot,
} from './src/types/faultAdvisor.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQ = 30;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_MAX_REQ) return false;
  bucket.count += 1;
  return true;
}

const ADVISOR_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    causes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          likelihood: { type: 'string', enum: ['high', 'medium', 'low'] },
          checks: {
            type: 'array',
            items: { type: 'string' },
          },
          fix: { type: 'string' },
          focusTarget: {
            type: 'object',
            properties: {
              view: { type: 'string', enum: ['line', 'station', 'door', 'panel'] },
              part: { type: 'string' },
              label: { type: 'string' },
            },
            required: ['view', 'part'],
          },
          simFault: {
            type: 'object',
            properties: {
              kind: { type: 'string', enum: ['fault', 'action'] },
              code: { type: 'string' },
              action: { type: 'string' },
              stationIdx: { type: 'integer' },
              label: { type: 'string' },
            },
            required: ['kind'],
          },
        },
        required: ['title', 'likelihood', 'checks', 'fix'],
      },
    },
    followUp: {
      type: 'object',
      properties: {
        question: { type: 'string' },
        yesReply: { type: 'string' },
        noReply: { type: 'string' },
      },
      required: ['question', 'yesReply', 'noReply'],
    },
  },
  required: ['summary', 'causes'],
};

function formatSnapshotForPrompt(raw: unknown): string {
  if (!raw || typeof raw !== 'object') return '';
  const s = raw as Partial<AdvisorSimSnapshot>;
  const ins = Array.isArray(s.ins)
    ? s.ins
        .slice(0, 9)
        .map((v, i) => (v ? (i === 8 ? 'I1.0' : `I0.${i}`) : null))
        .filter(Boolean)
    : [];
  const qs = Array.isArray(s.qs)
    ? s.qs
        .slice(0, 8)
        .map((v, i) => (v ? `Q0.${i}` : null))
        .filter(Boolean)
    : [];

  const diagClean = typeof s.activeDiag === 'string' ? s.activeDiag.slice(0, 220) : '';
  const activeFault = typeof s.activeFault === 'string' ? s.activeFault.slice(0, 24) : '';
  const psuV = typeof s.psuVolts === 'number' && Number.isFinite(s.psuVolts) ? s.psuVolts.toFixed(1) : '24.0';
  const hz = typeof s.invHz === 'number' && Number.isFinite(s.invHz) ? s.invHz.toFixed(1) : '0.0';
  const aqV = typeof s.aqVolts === 'number' && Number.isFinite(s.aqVolts) ? s.aqVolts.toFixed(1) : '0.0';

  return [
    '[حالة المحاكي الحالية — مرجع إضافي لو الفني بيسأل عن الوضع الحالي]',
    `- المفتاح الرئيسي: ${s.main ? 'ON' : 'OFF'} | F1: ${s.f1 ? 'سليم' : 'فاصل'} | F2: ${s.f2 ? 'سليم' : 'فاصل'} | PSU 24V: ${s.psuOk ? `${psuV}V` : '0V'}`,
    `- PLC: ${s.plcPow ? (s.plcFault ? 'ERROR' : s.plcRun ? 'RUN' : 'STOP') : 'OFF'} | مداخل منورة: ${ins.length ? ins.join(', ') : 'لا يوجد'} | مخارج منورة: ${qs.length ? qs.join(', ') : 'لا يوجد'}`,
    `- سلسلة الأمان: ${s.chainOk ? 'مقفولة' : 'مفتوحة'} | K1: ${s.k1On ? 'شادد' : 'فاصل'} | طوارئ الباب: ${s.doorEs ? 'مضغوط' : 'سليم'} | حبل شمال: ${s.ropeLeft ? 'مسحوب' : 'سليم'} | حبل يمين: ${s.ropeRight ? 'مسحوب' : 'سليم'} | حرارة موتور: ${s.motorHot ? 'سخن' : 'طبيعي'}`,
    `- الإنفرتر V20: ${s.invPowered ? (s.invOk ? `${hz}Hz` : 'FAULT') : 'OFF'} | Hand: ${s.invHand ? 'نعم' : 'لا'} | P0700=${Number(s.invP0700) || 2} | P1000=${Number(s.invP1000) || 2} | AQ0=${aqV}V | الموتور متحرك: ${s.motorMoving ? 'نعم' : 'لا'} | قطع فازة موتور: ${s.motorPhaseCut ? 'نعم' : 'لا'}`,
    `- الريليهات: R1=${s.r1 ? 1 : 0} R2=${s.r2 ? 1 : 0} R3=${s.r3 ? 1 : 0} R4=${s.r4 ? 1 : 0} | عامود الإشارة: أحمر=${s.redLamp ? 1 : 0} أخضر=${s.grnLamp ? 1 : 0} أصفر=${s.yelLamp ? 1 : 0} جرس=${s.bellOn ? 1 : 0}`,
    `- الشبكة: SW-1=${s.swPow ? 'ON' : 'OFF'} | HMI Link=${s.hmiLink ? 'متصل' : 'مفصول'} | PLC Link=${s.plcLink ? 'متصل' : 'مفصول'} | PC1=${s.pcPow ? 'ON' : 'OFF'}`,
    `- عطل مفعّل: ${activeFault || 'لا يوجد'} | أسلاك مقطوعة: ${Number(s.cutWiresCount) || 0}`,
    diagClean ? `- رسالة التشخيص الحالية: ${diagClean}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function sanitizeReplyPayload(raw: unknown): AdvisorReply | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const summary = typeof obj.summary === 'string' ? obj.summary.trim().slice(0, 500) : '';
  if (!summary) return null;

  const rawCauses = Array.isArray(obj.causes) ? obj.causes.slice(0, 3) : [];
  const causes: AdvisorCause[] = [];

  for (const item of rawCauses) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;
    const title = typeof c.title === 'string' ? c.title.trim().slice(0, 180) : '';
    const fix = typeof c.fix === 'string' ? c.fix.trim().slice(0, 420) : '';
    const checks = Array.isArray(c.checks)
      ? c.checks
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .slice(0, 5)
          .map((x) => x.trim().slice(0, 260))
      : [];
    const likelihood =
      c.likelihood === 'high' || c.likelihood === 'medium' || c.likelihood === 'low'
        ? c.likelihood
        : 'medium';

    if (!title || !fix) continue;

    const focusTarget = sanitizeFocusTarget(c.focusTarget);
    const simFault = sanitizeSimFault(c.simFault);
    causes.push({
      title,
      likelihood,
      checks: checks.length > 0 ? checks : ['افحص التغذية والأسلاك المرتبطة بالجزء المذكور.'],
      fix,
      ...(focusTarget ? { focusTarget } : {}),
      ...(simFault ? { simFault } : {}),
    });
  }

  if (causes.length === 0) return null;

  let followUp: AdvisorFollowUp | undefined;
  if (obj.followUp && typeof obj.followUp === 'object') {
    const fu = obj.followUp as Record<string, unknown>;
    const q = typeof fu.question === 'string' ? fu.question.trim().slice(0, 200) : '';
    const y = typeof fu.yesReply === 'string' ? fu.yesReply.trim().slice(0, 120) : '';
    const n = typeof fu.noReply === 'string' ? fu.noReply.trim().slice(0, 120) : '';
    if (q && y && n) {
      followUp = { question: q, yesReply: y, noReply: n };
    }
  }

  return {
    summary,
    causes,
    ...(followUp ? { followUp } : {}),
    mode: 'ai',
  };
}

function parseJsonResponse(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error('INVALID_JSON');
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/fault-chat', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'RATE_LIMITED',
        message: 'تم إرسال رسائل كثيرة في دقيقة واحدة، استنى لحظة وجرب تاني.',
      });
      return;
    }

    const body = req.body as { messages?: unknown; snapshot?: unknown } | undefined;
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 14) {
      res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'اكتب وصف العطل بشكل واضح الأول.',
      });
      return;
    }

    const messages: AdvisorHistoryItem[] = [];
    for (const m of body.messages) {
      if (!m || typeof m !== 'object') {
        res.status(400).json({ error: 'INVALID_MESSAGE', message: 'صيغة الرسالة غير صالحة.' });
        return;
      }
      const item = m as Record<string, unknown>;
      const role = item.role === 'user' || item.role === 'assistant' ? item.role : null;
      const text = typeof item.text === 'string' ? item.text.trim() : '';
      if (!role || !text || text.length > 1200) {
        res.status(400).json({ error: 'INVALID_MESSAGE', message: 'نص الرسالة فارغ أو طويل زيادة.' });
        return;
      }
      messages.push({ role, text });
    }

    if (messages[messages.length - 1]?.role !== 'user') {
      res.status(400).json({ error: 'INVALID_REQUEST', message: 'آخر رسالة لازم تكون من المستخدم.' });
      return;
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'API_KEY_MISSING',
        message: 'خدمة الذكاء الاصطناعي غير مفعلة حالياً على السيرفر.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });

      const snapshotBlock = formatSnapshotForPrompt(body.snapshot);
      const conversationText = messages
        .map((m) => `${m.role === 'user' ? 'الفني' : 'مساعد الصيانة'}: ${m.text}`)
        .join('\n');

      const promptInput = snapshotBlock
        ? `${snapshotBlock}\n\n[المحادثة]\n${conversationText}`
        : `[المحادثة]\n${conversationText}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: promptInput,
        system_instruction: KOOSHA_SYSTEM_KNOWLEDGE,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ADVISOR_RESPONSE_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text || '';
      const parsed = parseJsonResponse(rawText);
      const reply = sanitizeReplyPayload(parsed);

      if (!reply) {
        res.status(502).json({
          error: 'INVALID_MODEL_OUTPUT',
          message: 'تعذر تنسيق رد التشخيص الذكي، يمكنك استخدام التشخيص المحلي.',
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const status =
        typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 502;

      if (status === 401 || status === 403) {
        res.status(status).json({
          error: 'UPSTREAM_AUTH_ERROR',
          message: 'تعذر الاتصال بخدمة الذكاء الاصطناعي بسبب صلاحية المفتاح.',
        });
        return;
      }

      if (status === 429) {
        res.status(429).json({
          error: 'UPSTREAM_QUOTA',
          message: 'تم الوصول للحد المسموح لخدمة الذكاء الاصطناعي مؤقتاً، جرب بعد قليل أو استخدم التشخيص المحلي.',
        });
        return;
      }

      console.error('[fault-chat] Gemini request failed:', err instanceof Error ? err.message : 'unknown error');
      res.status(502).json({
        error: 'UPSTREAM_ERROR',
        message: 'حصلت مشكلة مؤقتة في الاتصال بخدمة الذكاء الاصطناعي.',
      });
    }
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
