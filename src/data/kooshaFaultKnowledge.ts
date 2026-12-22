import type { AdvisorFocusTarget, AdvisorSimAction, AdvisorSimFault } from '../types/faultAdvisor';
import type { FaultCode, SimViewId } from '../types/sim';

export const ALLOWED_VIEWS: ReadonlySet<SimViewId> = new Set(['line', 'station', 'door', 'panel']);

export const ALLOWED_FAULTS: ReadonlySet<FaultCode> = new Set([
  '',
  'psu',
  'f1',
  'f2',
  'rel',
  'inv',
  'lim',
  'k1latch',
  'hot',
  'cnt',
  'r3',
  'ststop',
  'st24',
]);

export const ALLOWED_ACTIONS: ReadonlySet<AdvisorSimAction> = new Set([
  'door_es',
  'rope_left',
  'rope_right',
  'hmi_eth_unplug',
  'motor_phase_cut',
  'plc_stop',
  'psu_off',
  'sw_off',
  'reset',
]);

export const ALLOWED_PARTS_BY_VIEW: Record<SimViewId, ReadonlySet<string>> = {
  line: new Set([
    'tv',
    'tower',
    'liml',
    'limr',
    'cnt',
    'mot',
    'motBox',
    'chain',
    'openDoor',
    'st1',
    'st2',
    'st3',
    'st4',
    'st5',
    'st6',
    'st7',
    'st8',
    'st9',
    'st10',
    'st11',
    'st12',
    'st13',
    'st14',
    'st15',
    'st16',
  ]),
  station: new Set(['station']),
  door: new Set(['es', 'start', 'main', 'hmi', 'openPanel']),
  panel: new Set([
    'psu',
    'plc',
    'sm',
    'f1',
    'f2',
    'inv',
    'k1',
    'r1',
    'r2',
    'r3',
    'r4',
    'x1',
    'sw',
    'pc',
    'sk',
    'adp',
  ]),
};

export function sanitizeFocusTarget(raw: unknown): AdvisorFocusTarget | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const view = typeof obj.view === 'string' ? (obj.view as SimViewId) : null;
  const part = typeof obj.part === 'string' ? obj.part.trim() : '';
  if (!view || !ALLOWED_VIEWS.has(view)) return undefined;
  if (!ALLOWED_PARTS_BY_VIEW[view].has(part)) return undefined;
  const label = typeof obj.label === 'string' ? obj.label.trim().slice(0, 60) : undefined;
  return { view, part, ...(label ? { label } : {}) };
}

export function sanitizeSimFault(raw: unknown): AdvisorSimFault | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const kind = obj.kind;
  const label = typeof obj.label === 'string' ? obj.label.trim().slice(0, 60) : undefined;
  if (kind === 'fault') {
    const code = typeof obj.code === 'string' ? (obj.code as FaultCode) : null;
    if (code === null || !ALLOWED_FAULTS.has(code)) return undefined;
    const stRaw = typeof obj.stationIdx === 'number' && Number.isInteger(obj.stationIdx) ? obj.stationIdx : undefined;
    const stationIdx = stRaw !== undefined && stRaw >= 0 && stRaw <= 15 ? stRaw : undefined;
    return { kind: 'fault', code, ...(stationIdx !== undefined ? { stationIdx } : {}), ...(label ? { label } : {}) };
  }
  if (kind === 'action') {
    const action = typeof obj.action === 'string' ? (obj.action as AdvisorSimAction) : null;
    if (!action || !ALLOWED_ACTIONS.has(action)) return undefined;
    return { kind: 'action', action, ...(label ? { label } : {}) };
  }
  return undefined;
}

export const KOOSHA_SYSTEM_KNOWLEDGE = `أنت مهندس صيانة كهرباء وتحكم صناعي خبير في لوحة «كاروسيل كوشا» (ماكس باور).
ترد باللهجة المصرية الفنية الواضحة والمختصرة والمباشرة لمساعدة فني الصيانة في المصنع بسرعة ودقة.

=== المواصفات الحقيقية الدقيقة للوحة كاروسيل كوشا ===
1. التغذية الرئيسية والحماية:
- المفتاح الرئيسي (باب اللوحة): يدخل 230V~ L/N إلى روزتة X1 (L, N -> L1, N1).
- الباور سبلاي G-1 (Mean Well EDR-120-24): يتغذى 230V~ مباشرة بعد المفتاح الرئيسي ويحوّلها إلى 24VDC.
- فيوز F2 (Mersen CMC101): يحمي خط خرج الـ +24VDC بعد الباور سبلاي قبل توزيعه على روزتة X1 (+24). عند فصله أو تلفه تظل لمبة DC OK على الباور سبلاي منوّرة لكن تنقطع الـ 24VDC عن اللوحة كلها (PLC, K1, R1..R4, HMI, السويتش, الستيشنات).
- فيوز F1 (Mersen CMC101): يحمي تغذية الـ 230V~ (L1) للإنفرتر Siemens SINAMICS V20 (مع الكونتاكتور K1). عند فصله يظل الـ 24V والـ PLC والباب شغالين عادي، لكن شاشة الإنفرتر تطفي تماماً والموتور يقف.

2. دائرة الأمان والكونتاكتور K1 (Eaton DILM9-10 24VDC):
- مسار سلسلة الأمان بالترتيب الدقيق (24VDC):
  X1 (+24#2) -> طوارئ ستيشنات اليمين (esR NC) -> راجع سلك 14 إلى X1.14 -> طوارئ ستيشنات الشمال (esL NC) -> راجع سلك 13 إلى X1.13 -> حبل الطوارئ الشمال (liml NC) -> راجع سلك 12 إلى X1.12 -> حبل الطوارئ اليمين (limr NC) -> راجع سلك 11 إلى X1.11 -> طوارئ الباب (2S1.2 NC طرف 1) -> خرج طرف 2 سلك 10 -> زر ستارت الباب (2S1.3 NO طرف 3) ونقطة تثبيت الكونتاكتور K1.13.
  عند الضغط على START (طرف 4) يخرج سلك 9 إلى ملف الكونتاكتور K1.A1 (مع A2 على 024) فتشد K1 وتثبت نفسها عبر النقطة المساعدة K1 (13-14).
- وظيفة K1:
  - تمرر تغذية 230V~ للإنفرتر (مع فيوز F1).
  - تعطي إشارة %I0.0 للـ PLC (أمان/كونتاكتور ساحب).
- أعطال شائعة في K1:
  - K1 مش بيشد أصلاً: تأكد من 24V على X1 (+24/024 بعد فيوز F2)، ثم قيس 24V بالترتيب على روزتة X1: سلك 14 (طوارئ ستيشنات اليمين) ← سلك 13 (طوارئ ستيشنات الشمال) ← سلك 12 (حبل الشمال) ← سلك 11 (حبل اليمين) ← سلك 10 (بعد طوارئ الباب) ← سلك 9 أثناء الضغط على START.
  - K1 بيشد وقت الضغط ويفصل أول ما تشيل إيدك: عطل لاتش K1 (النقطة المساعدة 13-14 مفتوحة/محروقة أو سلك 10 لـ K1.13 فاصل).

3. الـ PLC (Siemens S7-1200 CPU 1215C DC/DC/RLY + موديول توسعة SM 1221 DC 16x24V + كارت SB1232 AQ 0-10V):
- مداخل CPU:
  %I0.0: أمان وسلسلة الطوارئ والكونتاكتور K1 ساحب (لازم يكون 1 عشان الخط يشتغل).
  %I0.1: حساس حرارة الموتور (PTC / ثيرمستور - يقلب 1 عند السخونية).
  %I0.2: سنسور العدّاد (يعد العربيات/الإنتاج).
  %I0.3: نداء مساعدة ستيشنات الشمال (HELP Left).
  %I0.4: إيقاف ستيشنات الشمال (STOP Left - عادة عبر سلك STOP والدايودات في العلبة).
  %I0.5: طوارئ ستيشنات الشمال (E-Stop Left).
  %I0.6: نداء مساعدة ستيشنات اليمين (HELP Right).
  %I0.7: إيقاف ستيشنات اليمين (STOP Right).
  %I1.0: طوارئ ستيشنات اليمين (E-Stop Right).
- مداخل التوسعة SM 1221: %I2.0..%I2.7 (ستيشنات الشمال 1..8) و %I3.0..%I3.7 (ستيشنات اليمين 9..16) لتحديد رقم الستيشن المتوقف وتسجيل زمن التوقف على PC1.
- مخارج CPU (%Q0.0..%Q0.7):
  %Q0.0: ريليه R1 (يشغّل بريزة SK-1 -> شاحن HP -> الكمبيوتر PC1 وشاشة TV).
  %Q0.1: أمر تشغيل السير -> ريليه R2 -> يغلق DI1 في الإنفرتر (أطراف 8 و13). شرطه في OB1: %I0.0=1 و !%I0.1 و !%I0.4 و !%I0.5 و !%I0.7 و !%I1.0 وعدم انتهاء تايمر المساعدة 5 ثواني T1_HELP.
  %Q0.2: اللمبة الحمراء في عامود الإشارة (تفلش 1Hz) — تنور عند أي عطل خطير: فقدان الأمان/الحبل/طوارئ الباب/K1 (!%I0.0) أو سخونية الموتور (%I0.1) أو طوارئ ستيشن شمال (%I0.5) أو يمين (%I1.0).
  %Q0.3: اللمبة الخضراء في عامود الإشارة (تعمل ثابتة مع %Q0.1 عند دوران الخط).
  %Q0.4: اللمبة الصفراء في عامود الإشارة (تفلش 1Hz) — حالة واحدة واضحة: وجود نداء مساعدة أو STOP من ستيشن (%I0.3 أو %I0.6 أو %I0.4 أو %I0.7) بشرط عدم وجود عطل أحمر.
  %Q0.5: ريليه R3 -> لمبة الجنب اليمين (طرف 23 على X1، كومن 024).
  %Q0.6: ريليه R4 -> لمبة الجنب الشمال (طرف 24 على X1، كومن 024).
  %Q0.7: الجرس (Buzzer) — يعمل 3 ثواني (TP T2_BELL) عند بدء أو توقف التشغيل.
- الخرج التناظري SB1232 (AQ0 - سلك 2 و 5): يعطي 0-10V للإنفرتر AI1 للتحكم في السرعة.

4. الإنفرتر (Siemens SINAMICS V20) والموتور 3 فاز:
- تغذية: 230V~ (L1/N1) عبر الكونتاكتور K1 وفيوز F1.
- أمر التشغيل من الـ PLC: ريليه R2 يغلق طرفي 8 (DI1) و 13 (24V) في الإنفرتر (عند P0700=2).
- مرجع السرعة: 0-10V من SB1232 (سلك 2 و 5) إلى AI1 (عند P1000=2).
- أهم بارامترات V20: P0700 (1=أزرار BOP، 2=أطراف خارجية R2)، P1000 (1=MOP، 2=أنالوج AI1)، P1080 (أقل تردد)، P1082 (أقصى تردد 50Hz)، P1120 (زمن التسارع)، P1121 (زمن التباطؤ).
- أعطال V20: عطل F1 (تيار زيادة Overcurrent / شورت موتور أو كابل)، A922 (عدم وجود حمل / سلك موتور U أو V أو W مفصول).
- قطع فازة من فازات الموتور (U أو V أو W على X1 أو روزتة الموتور): الموتور يزن/لا يعطي عزم كامل أو السير والعربيات تقف رغم إن الإنفرتر بيطلع هرتز، أو يظهر إنذار A922/F1.

5. شاشة السيمنز KTP400 والشبكة (Switch SW-1 و PC1):
- تتغذى 24VDC من X1 (+24#4 و 024#2) على فيشة X80 خلف الشاشة.
- بورتات سويتش SW-1: بورت P1 للـ PLC (كابل ETH2)، بورت P2 للكمبيوتر PC1 (كابل ETH1)، بورت P3 لشاشة السيمنز KTP400 (كابل ETH3).
- لو كابل ETH3 مفصول أو سويتش SW-1 مطفي: الشاشة تنور لكن تظهر #### مكان الأرقام ولا ترسل التارجت/السرعة للـ PLC.
- ملاحظة: لو فصلت كابل الشبكة أو طفي السويتش لا يتأثر الـ PLC في دورانه المستقل، لكن تتوقف قراءة وتعديل القيم من HMI وتسجيل زمن التوقف على PC1.

6. علب الستيشنات (1..8 شمال، 9..16 يمين):
- كل علبة فيها: مفتاح اختيار 3 أوضاع (HELP / RUN / STOP) + زر طوارئ E-Stop + بوردة دايودات صفراء لعزل الإشارات.
- يدخل لها سلك 6 (+24V). لو سلك 6 فاصل داخل علبة لا تعمل إشاراتها؛ لو سلك STOP فاصل داخل علبة قد يتوقف الخط كله حسب مسار السلسلة.

=== تعليمات الإخراج JSON الصارمة ===
أعد JSON صالح فقط بدون أي نص خارج JSON، بالشكل:
{
  "summary": "ملخص سريع في سطر واحد أو سطرين",
  "causes": [
    {
      "title": "اسم السبب المحتمل بوضوح",
      "likelihood": "high" | "medium" | "low",
      "checks": ["خطوة فحص 1 برقم السلك أو اللمبة أو القراءة المتوقعة", "خطوة فحص 2"],
      "fix": "الحل العملي المباشر",
      "focusTarget": { "view": "panel" | "door" | "line" | "station", "part": "المعرف المسموح", "label": "اسم قصير للجزء" },
      "simFault": { "kind": "fault", "code": "psu|f1|f2|rel|inv|lim|k1latch|hot|cnt|r3|ststop|st24", "label": "اسم العطل" }
        أو { "kind": "action", "action": "door_es|rope_left|rope_right|hmi_eth_unplug|motor_phase_cut|plc_stop|psu_off|sw_off|reset", "label": "وصف التجربة" }
    }
  ],
  "followUp": {
    "question": "سؤال واحد مختصر بنعم/لا لتضييق السبب (اختياري لو فيه أكثر من احتمال)",
    "yesReply": "نعم، ...",
    "noReply": "لا، ..."
  }
}

المعرفات المسموحة لـ focusTarget:
- view="panel": psu, plc, sm, f1, f2, inv, k1, r1, r2, r3, r4, x1, sw, pc, sk, adp
- view="door": es, start, main, hmi, openPanel
- view="line": tv, tower, liml, limr, cnt, mot, motBox, chain, st1..st16
- view="station": station

استخدم لحد 3 أسباب مرتبة من الأكثر احتمالاً للأقل. لا تخترع أرقام أسلاك أو مداخل غير المذكورة فوق.
لو المستخدم سأل عن حالة المحاكي الحالية ("ليه واقف دلوقتي"، "ايه العطل دلوقتي") اعتمد على بيانات [حالة المحاكي الحالية] المرفقة بدقة.`;
