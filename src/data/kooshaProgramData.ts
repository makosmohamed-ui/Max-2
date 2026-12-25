import { TASK_TIME_MAX, TASK_TIME_MIN, taskTimeFromSpeed } from '../engine/carouselLogic';
import type { DerivedState, SimState } from '../types/sim';

export type LadderElementKind = 'NO' | 'NC' | 'P' | 'N' | 'COIL' | 'BLOCK';

export interface LadderCellElement {
  id: string;
  col: number; // 1..5 for contacts/blocks, 6 for coil/output
  colSpan?: number; // e.g. 2 for wide function blocks
  kind: LadderElementKind;
  address: string;
  symbol: string;
  subLabel?: string;
  active: boolean;
  /** True when power reaches the input pin of this element */
  powerIn: boolean;
  /** True when power leaves the output pin of this element */
  powerOut: boolean;
  wireRef: string;
  description: string;
  blockType?: string;
  blockRows?: Array<{ label: string; value: string; highlight?: boolean }>;
  liveValueText: string;
}

export interface LadderBranch {
  /** Sub-row index inside the rung (0 = main rail, 1+ = parallel OR/branch rows) */
  rowIndex: number;
  /** Column where parallel branch starts merging back (e.g. 2..5) */
  mergeAtCol?: number;
  /** Target branch rowIndex that this parallel branch merges into (defaults to 0) */
  mergeToRowIndex?: number;
  /** Column where this branch splits from (defaults to 0 = left power rail) */
  splitFromCol?: number;
  /** Elements on this branch */
  elements: LadderCellElement[];
  /** Whether the horizontal wire after the last element to merge/coil is energized */
  tailEnergized: boolean;
}

export interface LadderRung {
  num: string; // '01'..'17'
  section: string;
  titleAr: string;
  explanationAr: string;
  wiringNoteAr: string;
  railLive: boolean;
  outputEnergized: boolean;
  branches: LadderBranch[];
}

export type PlcTagCategory = 'I' | 'Q' | 'M_DB' | 'TC' | 'AQ';

export interface PlcTagEntry {
  id: string;
  address: string;
  symbol: string;
  dataType: 'Bool' | 'Int' | 'Real' | 'Time' | 'Byte';
  category: PlcTagCategory;
  nameAr: string;
  wireRef: string;
  liveText: string;
  isTrue?: boolean;
  rungRefs: string[];
}

export type HmiProgramScreenId = 'home' | 'tgt' | 'login' | 'settings';

export interface HmiScreenDoc {
  id: HmiProgramScreenId;
  code: string;
  titleAr: string;
  subtitleAr: string;
  triggerAr: string;
  controlsAr: string[];
}

export interface HmiTagEntry {
  id: string;
  hmiName: string;
  plcAddress: string;
  dataType: 'Bool' | 'Int' | 'Real' | 'String';
  direction: 'HMI → PLC' | 'PLC → HMI' | 'ثنائي الاتجاه' | 'داخلي بالشاشة';
  screens: HmiProgramScreenId[];
  descriptionAr: string;
  liveValue: string;
  linked: boolean;
}

export const HMI_PROGRAM_SCREENS: HmiScreenDoc[] = [
  {
    id: 'home',
    code: '01_Home',
    titleAr: 'الشاشة الرئيسية — KOOSHA Home',
    subtitleAr: 'لوجو قوشة وأيقونة الباور وزراير الدخول لشاشة التارجت (أزرق) وSettings (سماوي) مع مفاتيح F1/F2',
    triggerAr: 'الشاشة الافتراضية عند تشغيل اللوحة (أو بالضغط على زر F1 من أي شاشة)',
    controlsAr: [
      'زر التارجت الأزرق: يفتح شاشة 02_Target مباشرة بدون أدمن لعرض وتعديل Target / Actul / Diffrence',
      'زر F2: يفتح شاشة السرعة وضبط زمن الدورة 04_TaskTime_Settings مباشرة بدون أدمن، وزر F1 يرجّع للرئيسية',
      'زر Settings السماوي: يفتح شاشة دخول الصيانة والهندسية 03_Admin_Login (لتعديل الإعدادات الداخلية للشاشة)',
      'أيقونة الباور ومؤشر اتصال PROFINET (يظهر NO PLC عند فصل الشبكة)',
    ],
  },
  {
    id: 'tgt',
    code: '02_Target',
    titleAr: 'شاشة التارجت والإنتاج — Target / Actul / Diffrence',
    subtitleAr: 'عرض العدد الفعلي والهدف والفرق مع إمكانية تعديل Target مباشرة بدون أدمن',
    triggerAr: 'مباشرة بالضغط على الزر الأزرق من الشاشة الرئيسية 01_Home بدون أدمن (والرجوع بزر F1)',
    controlsAr: [
      'Target (DB1.Target): قابل للتعديل المباشر من المشغّل عبر لوحة الأرقام في أي وقت',
      'Actul (DB1.Actual): العدد الفعلي القادم من ليميت سويتش العدّاد I0.2',
      'Diffrence (DB1.Difference): الفرق الفوري المحسوب في Network 09 (Actul − Target)',
    ],
  },
  {
    id: 'login',
    code: '03_Admin_Login',
    titleAr: 'دخول الصيانة والهندسية — Admin Login',
    subtitleAr: 'تسجيل دخول الصيانة والهندسية (Admin) بكلمة المرور (1234) لتعديل الإعدادات الداخلية في الشاشة',
    triggerAr: 'بالضغط على زر Settings السماوي من 01_Home',
    controlsAr: [
      'إدخال كلمة المرور 1234 لتفعيل صلاحيات الصيانة والهندسية (Admin_Login) لتعديل إعدادات الشاشة الداخلية',
      'لا يُشترط لتشغيل شاشة التارجت أو شاشة السرعة F2',
    ],
  },
  {
    id: 'settings',
    code: '04_TaskTime_Settings',
    titleAr: 'ضبط السرعة وزمن الدورة وتصفير التارجت — Task Time',
    subtitleAr: 'تحديد زمن اللفة Task time (0.50–5.00 دقيقة) وتصفير العدّاد Reset Target',
    triggerAr: 'مباشرة بالضغط على زر F2 بدون أدمن (والرجوع للشاشة الرئيسية بزر F1)',
    controlsAr: [
      'Task time (DB1.Task_Time): علاقة عكسية مع السرعة (0.50 MIN = 10V أسرع · 5.00 MIN = 1V أبطأ)',
      'زر Reset Target (M3.0): يصفر عدّاد الإنتاج C1 وأزمنة توقف الستيشنات',
    ],
  },
];

export function evaluateKooshaLadder(s: SimState, d: DerivedState): LadderRung[] {
  const rail = d.plcRun;
  const pulse = Math.floor(s.t / 500) % 2 === 0;
  const motorHot = d.ins[1];
  const k1Off = !d.ins[0];
  const emgPlc = k1Off || motorHot || d.ins[5] || d.ins[8];
  const helpAny = d.ins[3] || d.ins[6];
  const helpEtSec = Math.min(5, (s.hlp || 0) / 1000);
  const runInhibit = motorHot || d.ins[4] || d.ins[7] || d.hs;
  const diff = s.count - s.tgt;
  const yelWarn = d.ins[3] || d.ins[6] || d.ins[4] || d.ins[7];
  const bellEtSec = s.bell > 0 ? Math.max(0, (3000 - s.bell) / 1000) : 0;

  const leftActiveStations: number[] = [];
  const rightActiveStations: number[] = [];
  let ib2Byte = 0;
  let ib3Byte = 0;
  for (let i = 0; i < 8; i++) {
    if (d.smIns[i]) {
      leftActiveStations.push(i + 1);
      ib2Byte |= 1 << i;
    }
    if (d.smIns[i + 8]) {
      rightActiveStations.push(i + 9);
      ib3Byte |= 1 << i;
    }
  }
  const ib2Hex = `0x${ib2Byte.toString(16).toUpperCase().padStart(2, '0')}`;
  const ib3Hex = `0x${ib3Byte.toString(16).toUpperCase().padStart(2, '0')}`;
  const taskMin = taskTimeFromSpeed(s.spd);
  const normVal = rail
    ? Math.max(0, Math.min(1, (taskMin - TASK_TIME_MIN) / (TASK_TIME_MAX - TASK_TIME_MIN)))
    : 0;

  // NW 01: PC Power Relay Q0.0
  const nw1_out = d.qs[0];

  // NW 02: Emergency / Fault Aggregate M10.0
  const nw2_b0 = rail && k1Off;
  const nw2_b1 = rail && motorHot;
  const nw2_b2 = rail && d.ins[5];
  const nw2_b3 = rail && d.ins[8];
  const nw2_out = rail && emgPlc;

  // NW 03: Any HELP Aggregate M10.1
  const nw3_b0 = rail && d.ins[3];
  const nw3_b1 = rail && d.ins[6];
  const nw3_out = rail && helpAny;

  // NW 04: HELP 5s Delay Timer TON -> M10.2
  const nw4_in = nw3_out;
  const nw4_out = rail && d.hs;

  // NW 05: Run Inhibit M10.3
  const nw5_b0 = rail && motorHot;
  const nw5_b1 = rail && d.ins[4];
  const nw5_b2 = rail && d.ins[7];
  const nw5_b3 = rail && d.hs;
  const nw5_out = rail && runInhibit;

  // NW 06: V20 Run Relay Q0.1
  const nw6_p1 = rail && d.ins[0];
  const nw6_p2 = nw6_p1 && !runInhibit;
  const nw6_out = d.qs[1];

  // NW 07: Analog Speed Output %QW80 — runs continuously on AlwaysTRUE (%M1.2), independent of Q0.1 run state
  const nw7_en = rail;

  // NW 08: Production Counter CTU C1 (counts continuously past Target; manual unconditional Reset %M3.0 only)
  const nw8_cu = rail && d.ins[2];

  // NW 09: Difference Calculation SUB
  const nw9_en = rail;

  // NW 10: 1Hz Blinker M0.5 -> M10.5
  const nw10_out = rail && pulse;

  // NW 11: Tower Red Lamp Q0.2
  const nw11_p1 = rail && emgPlc;
  const nw11_p2 = nw11_p1 && pulse;
  const nw11_out = d.qs[2];

  // NW 12: Tower Green Lamp Q0.3
  const nw12_p1 = rail && d.qs[1];
  const nw12_p2 = nw12_p1 && !helpAny;
  const nw12_out = d.qs[3];

  // NW 13: Tower Yellow Lamp Q0.4 (4 real parallel OR branches)
  const nw13_b0 = rail && d.ins[3];
  const nw13_b1 = rail && d.ins[6];
  const nw13_b2 = rail && d.ins[4];
  const nw13_b3 = rail && d.ins[7];
  const nw13_or = rail && yelWarn;
  const nw13_p2 = nw13_or && !emgPlc;
  const nw13_p3 = nw13_p2 && pulse;
  const nw13_out = d.qs[4];

  // NW 14: Right Side Relay R3 (Q0.5)
  const nw14_b0 = rail && d.ins[6];
  const nw14_b1 = rail && d.ins[7];
  const nw14_b2 = rail && d.ins[8];
  const nw14_or = nw14_b0 || nw14_b1 || nw14_b2;
  const nw14_p2 = nw14_or && pulse;
  const nw14_out = d.qs[5];

  // NW 15: Left Side Relay R4 (Q0.6)
  const nw15_b0 = rail && d.ins[3];
  const nw15_b1 = rail && d.ins[4];
  const nw15_b2 = rail && d.ins[5];
  const nw15_or = nw15_b0 || nw15_b1 || nw15_b2;
  const nw15_p2 = nw15_or && pulse;
  const nw15_out = d.qs[6];

  // NW 16: Bell 3s Pulse TP (Q0.7) — 2 real parallel edge branches |P| and |N|
  const nw16_bellOn = d.qs[7];
  const nw16_edgeP = rail && nw16_bellOn && d.qs[1];
  const nw16_edgeN = rail && nw16_bellOn && !d.qs[1];
  const nw16_trig = nw16_edgeP || nw16_edgeN;

  // NW 17: SM 1221 16-Station Scanner FB1 (DB2)
  const nw17_en = rail;

  return [
    // ==================== NETWORK 01 ====================
    {
      num: '01',
      section: 'تشغيل النظام',
      titleAr: 'تشغيل ريليه كمبيوتر العرض R1',
      explanationAr:
        'طول ما الـ PLC في وضع التشغيل (RUN)، بيت النظام AlwaysTRUE (%M1.2) بتكون مفعّلة دائماً وتلقط المخرج %Q0.0 علشان يشغّل ريليه R1 ويوصل 220V لبريزة شاحن الكمبيوتر SK-1.',
      wiringNoteAr: 'المخرج %Q0.0 (مجموعة 1L) ← ملف ريليه R1 ← تلامس 220V لبريزة SK-1.',
      railLive: rail,
      outputEnergized: nw1_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: rail,
          elements: [
            {
              id: 'nw1-m12',
              col: 1,
              kind: 'NO',
              address: '%M1.2',
              symbol: 'AlwaysTRUE',
              active: rail,
              powerIn: rail,
              powerOut: rail,
              wireRef: 'System Memory Byte MB1 داخل المعالج',
              description: 'بيت نظام داخل S7-1200 تكون TRUE دائماً في وضع RUN.',
              liveValueText: rail ? 'TRUE' : 'FALSE',
            },
            {
              id: 'nw1-q00',
              col: 6,
              kind: 'COIL',
              address: '%Q0.0',
              symbol: 'R1_PC_RUN',
              active: nw1_out,
              powerIn: rail,
              powerOut: nw1_out,
              wireRef: 'PLC Q0.0 → ملف ريليه R1 → بريزة الكمبيوتر SK-1',
              description: 'خرج رقمي يشغّل ريليه R1 لتغذية كمبيوتر العرض بالـ 220V.',
              liveValueText: nw1_out ? 'ON (24V)' : 'OFF (0V)',
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 02 ====================
    {
      num: '02',
      section: 'دائرة الأمان',
      titleAr: 'تجميع إشارات الطوارئ والأمان والحرارة',
      explanationAr:
        'السطر ده بيجمّع كل حالات الطوارئ في بيت واحد (%M10.0): لو كونتاكتور الأمان K1 فصل (%I0.0 بقى صفر)، أو حساس حرارة الموتور قفل (%I0.1)، أو حد ضغط زرار طوارئ في أي ستيشن شمال (%I0.5) أو يمين (%I1.0).',
      wiringNoteAr: 'المداخل %I0.0 (من K1.T2) و %I0.1 (ثرموستات الموتور) و %I0.5 / %I1.0 (خط الطوارئ من الستيشنات).',
      railLive: rail,
      outputEnergized: nw2_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw2_out,
          elements: [
            {
              id: 'nw2-i00',
              col: 1,
              kind: 'NC',
              address: '%I0.0',
              symbol: '2K1_RUN',
              active: k1Off,
              powerIn: rail,
              powerOut: nw2_b0,
              wireRef: 'قطب K1.T2 (+24V) → مدخل PLC I0.0',
              description: 'نقطة مغلقة NC: تمرر الإشارة لو الكونتاكتور K1 فاصل بسبب سلسلة الأمان أو الإيقاف.',
              liveValueText: d.ins[0] ? 'I0.0=1 (K1 ساحب)' : 'I0.0=0 (K1 فاصل)',
            },
            {
              id: 'nw2-m100',
              col: 6,
              kind: 'COIL',
              address: '%M10.0',
              symbol: 'EMG_ACTIVE',
              active: nw2_out,
              powerIn: nw2_out,
              powerOut: nw2_out,
              wireRef: 'بيت ذاكرة داخلي — يغذي اللمبة الحمراء ويمنع الصفراء',
              description: 'حالة طوارئ أو عطل أمان نشطة على اللوحة.',
              liveValueText: nw2_out ? 'TRUE (طوارئ)' : 'FALSE (طبيعي)',
            },
          ],
        },
        {
          rowIndex: 1,
          mergeAtCol: 2,
          tailEnergized: nw2_b1,
          elements: [
            {
              id: 'nw2-i01',
              col: 1,
              kind: 'NO',
              address: '%I0.1',
              symbol: 'MOT_HOT',
              active: motorHot,
              powerIn: rail,
              powerOut: nw2_b1,
              wireRef: 'حساس حرارة الموتور (ثرموستات NO) → X1.I0.1 → I0.1',
              description: 'يقفل عند ارتفاع حرارة ملفات موتور الكاروسيل.',
              liveValueText: motorHot ? 'TRUE (سخونة)' : 'FALSE (سليم)',
            },
          ],
        },
        {
          rowIndex: 2,
          mergeAtCol: 2,
          tailEnergized: nw2_b2,
          elements: [
            {
              id: 'nw2-i05',
              col: 1,
              kind: 'NO',
              address: '%I0.5',
              symbol: 'ES_LEFT',
              active: d.ins[5],
              powerIn: rail,
              powerOut: nw2_b2,
              wireRef: 'خط طوارئ ستيشنات الشمال (1–8) → X1.I0.5 → I0.5',
              description: 'إشارة ضغط طوارئ من أي ستيشن في الجنب الشمال.',
              liveValueText: d.ins[5] ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 3,
          mergeAtCol: 2,
          tailEnergized: nw2_b3,
          elements: [
            {
              id: 'nw2-i10',
              col: 1,
              kind: 'NO',
              address: '%I1.0',
              symbol: 'ES_RIGHT',
              active: d.ins[8],
              powerIn: rail,
              powerOut: nw2_b3,
              wireRef: 'خط طوارئ ستيشنات اليمين (9–16) → X1.I1.0 → I1.0',
              description: 'إشارة ضغط طوارئ من أي ستيشن في الجنب اليمين.',
              liveValueText: d.ins[8] ? 'TRUE' : 'FALSE',
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 03 ====================
    {
      num: '03',
      section: 'طلبات الستيشنات',
      titleAr: 'تجميع طلبات المساعدة (HELP)',
      explanationAr:
        'لو أي عامل في الجنب الشمال (ستيشن 1–8) أو الجنب اليمين (ستيشن 9–16) لف السلكتور على وضع المساعدة HELP، البيت %M10.1 بيلقط فوراً علشان يشغّل تايمر مهلة الـ 5 ثواني ويطفي اللمبة الخضراء.',
      wiringNoteAr: 'خط HELP الشمال ← مدخل %I0.3 · خط HELP اليمين ← مدخل %I0.6.',
      railLive: rail,
      outputEnergized: nw3_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw3_out,
          elements: [
            {
              id: 'nw3-i03',
              col: 1,
              kind: 'NO',
              address: '%I0.3',
              symbol: 'HELP_LEFT',
              active: d.ins[3],
              powerIn: rail,
              powerOut: nw3_b0,
              wireRef: 'خط HELP ستيشنات الشمال (1–8) → X1.I0.3 → I0.3',
              description: 'طلب مساعدة من الجنب الشمال.',
              liveValueText: d.ins[3] ? 'TRUE' : 'FALSE',
            },
            {
              id: 'nw3-m101',
              col: 6,
              kind: 'COIL',
              address: '%M10.1',
              symbol: 'HELP_ANY',
              active: nw3_out,
              powerIn: nw3_out,
              powerOut: nw3_out,
              wireRef: 'بيت ذاكرة داخلي — يشغّل تايمر T1 ويوقف اللمبة الخضراء',
              description: 'وجود طلب مساعدة HELP نشط على أحد الجانبين.',
              liveValueText: nw3_out ? 'TRUE (طلب مساعدة)' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 1,
          mergeAtCol: 2,
          tailEnergized: nw3_b1,
          elements: [
            {
              id: 'nw3-i06',
              col: 1,
              kind: 'NO',
              address: '%I0.6',
              symbol: 'HELP_RIGHT',
              active: d.ins[6],
              powerIn: rail,
              powerOut: nw3_b1,
              wireRef: 'خط HELP ستيشنات اليمين (9–16) → X1.I0.6 → I0.6',
              description: 'طلب مساعدة من الجنب اليمين.',
              liveValueText: d.ins[6] ? 'TRUE' : 'FALSE',
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 04 ====================
    {
      num: '04',
      section: 'طلبات الستيشنات',
      titleAr: 'تايمر مهلة المساعدة 5 ثواني قبل الإيقاف (TON)',
      explanationAr:
        'تايمر تأخير التشغيل (TON) بيدي المشرف مهلة 5 ثواني أول ما ييجي طلب مساعدة (%M10.1). لو العامل رجّع السلكتور لـ RUN قبل الـ 5 ثواني التايمر بيصفر والكاروسيل يكمل، ولو عدّت الـ 5 ثواني بيلقط %M10.2 لإيقاف السير.',
      wiringNoteAr: 'تايمر IEC داخلي T1 (TON_HELP_5S) — زمن الضبط PT = T#5.0s.',
      railLive: rail,
      outputEnergized: nw4_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw4_out,
          elements: [
            {
              id: 'nw4-m101',
              col: 1,
              kind: 'NO',
              address: '%M10.1',
              symbol: 'HELP_ANY',
              active: nw4_in,
              powerIn: rail,
              powerOut: nw4_in,
              wireRef: 'ناتج Network 03',
              description: 'مدخل تفعيل تايمر مهلة المساعدة.',
              liveValueText: nw4_in ? 'TRUE' : 'FALSE',
            },
            {
              id: 'nw4-ton',
              col: 2,
              colSpan: 2,
              kind: 'BLOCK',
              address: 'T1_HELP',
              symbol: 'TON',
              blockType: 'TON · IEC_TIMER',
              active: nw4_out,
              powerIn: nw4_in,
              powerOut: nw4_out,
              wireRef: 'Instance DB: T1_HELP (Time)',
              description: 'تايمر تأخير تشغيل لمدة 5 ثواني قبل إيقاف الكاروسيل بسبب HELP.',
              blockRows: [
                { label: 'PT', value: 'T#5.0s' },
                { label: 'ET', value: `${helpEtSec.toFixed(1)}s`, highlight: nw4_in },
                { label: 'Q', value: nw4_out ? 'TRUE' : 'FALSE', highlight: nw4_out },
              ],
              liveValueText: `ET=${helpEtSec.toFixed(1)}s / 5.0s`,
            },
            {
              id: 'nw4-m102',
              col: 6,
              kind: 'COIL',
              address: '%M10.2',
              symbol: 'HELP_STOP',
              active: nw4_out,
              powerIn: nw4_out,
              powerOut: nw4_out,
              wireRef: 'بيت ذاكرة داخلي — يدخل في موانع التشغيل Network 05',
              description: 'أمر إيقاف الكاروسيل بعد انتهاء مهلة الـ 5 ثواني.',
              liveValueText: nw4_out ? 'TRUE (إيقاف)' : 'FALSE',
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 05 ====================
    {
      num: '05',
      section: 'تشغيل الإنفرتر',
      titleAr: 'تجميع موانع التشغيل (Run Inhibit)',
      explanationAr:
        'أي سبب يمنع الكاروسيل إنه يلف بيتجمع في %M10.3: ارتفاع حرارة الموتور (%I0.1)، أو سلكتور STOP من الشمال (%I0.4) أو اليمين (%I0.7)، أو انتهاء مهلة الـ 5 ثواني لطلب المساعدة (%M10.2).',
      wiringNoteAr: 'المداخل %I0.1 و %I0.4 و %I0.7 + خرج تايمر المهلة %M10.2.',
      railLive: rail,
      outputEnergized: nw5_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw5_out,
          elements: [
            {
              id: 'nw5-i01',
              col: 1,
              kind: 'NO',
              address: '%I0.1',
              symbol: 'MOT_HOT',
              active: motorHot,
              powerIn: rail,
              powerOut: nw5_b0,
              wireRef: 'سويتش حرارة الموتور → I0.1',
              description: 'منع التشغيل عند سخونة الموتور.',
              liveValueText: motorHot ? 'TRUE (سخونة)' : 'FALSE',
            },
            {
              id: 'nw5-m103',
              col: 6,
              kind: 'COIL',
              address: '%M10.3',
              symbol: 'RUN_INHIBIT',
              active: nw5_out,
              powerIn: nw5_out,
              powerOut: nw5_out,
              wireRef: 'بيت ذاكرة داخلي — يفصل المخرج Q0.1 في Network 06',
              description: 'مانع التشغيل المجمّع للكاروسيل.',
              liveValueText: nw5_out ? 'TRUE (ممنوع)' : 'FALSE (مسموح)',
            },
          ],
        },
        {
          rowIndex: 1,
          mergeAtCol: 2,
          tailEnergized: nw5_b1,
          elements: [
            {
              id: 'nw5-i04',
              col: 1,
              kind: 'NO',
              address: '%I0.4',
              symbol: 'STOP_LEFT',
              active: d.ins[4],
              powerIn: rail,
              powerOut: nw5_b1,
              wireRef: 'خط STOP ستيشنات الشمال (1–8) → X1.I0.4 → I0.4',
              description: 'سلكتور وقف من الجنب الشمال.',
              liveValueText: d.ins[4] ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 2,
          mergeAtCol: 2,
          tailEnergized: nw5_b2,
          elements: [
            {
              id: 'nw5-i07',
              col: 1,
              kind: 'NO',
              address: '%I0.7',
              symbol: 'STOP_RIGHT',
              active: d.ins[7],
              powerIn: rail,
              powerOut: nw5_b2,
              wireRef: 'خط STOP ستيشنات اليمين (9–16) → X1.I0.7 → I0.7',
              description: 'سلكتور وقف من الجنب اليمين.',
              liveValueText: d.ins[7] ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 3,
          mergeAtCol: 2,
          tailEnergized: nw5_b3,
          elements: [
            {
              id: 'nw5-m102',
              col: 1,
              kind: 'NO',
              address: '%M10.2',
              symbol: 'HELP_STOP',
              active: d.hs,
              powerIn: rail,
              powerOut: nw5_b3,
              wireRef: 'خرج تايمر T1 من Network 04',
              description: 'انتهاء مهلة الـ 5 ثواني لطلب المساعدة.',
              liveValueText: d.hs ? 'TRUE' : 'FALSE',
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 06 ====================
    {
      num: '06',
      section: 'تشغيل الإنفرتر',
      titleAr: 'أمر تشغيل الإنفرتر عبر ريليه R2',
      explanationAr:
        'المخرج %Q0.1 بيلقط ريليه R2 علشان يدي أمر التشغيل للإنفرتر بشرطين توالي: إن كونتاكتور الأمان K1 يكون ساحب (%I0.0 = 1) ومافيش أي مانع تشغيل (%M10.3 = 0). لو أي شرط وقع، R2 بيفصل والإنفرتر يقف فوراً.',
      wiringNoteAr: 'المخرج %Q0.1 (مجموعة 1L) ← ملف ريليه R2 ← تلامس NO (طرف 8 و 13 على الإنفرتر V20).',
      railLive: rail,
      outputEnergized: nw6_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw6_p2,
          elements: [
            {
              id: 'nw6-i00',
              col: 1,
              kind: 'NO',
              address: '%I0.0',
              symbol: '2K1_RUN',
              active: d.ins[0],
              powerIn: rail,
              powerOut: nw6_p1,
              wireRef: 'قطب K1.T2 (+24V) → مدخل PLC I0.0',
              description: 'إثبات إن دائرة الأمان مقفولة وكونتاكتور K1 ساحب.',
              liveValueText: d.ins[0] ? 'TRUE (K1 ساحب)' : 'FALSE (K1 فاصل)',
            },
            {
              id: 'nw6-m103',
              col: 2,
              kind: 'NC',
              address: '%M10.3',
              symbol: 'RUN_INHIBIT',
              active: !runInhibit,
              powerIn: nw6_p1,
              powerOut: nw6_p2,
              wireRef: 'ناتج Network 05 (نقطة مغلقة NC)',
              description: 'يسمح بالتشغيل فقط في حالة عدم وجود أي مانع.',
              liveValueText: runInhibit ? 'مانع نشط (مفتوحة)' : 'لا مانع (مغلقة)',
            },
            {
              id: 'nw6-q01',
              col: 6,
              kind: 'COIL',
              address: '%Q0.1',
              symbol: 'R2_V20_RUN',
              active: nw6_out,
              powerIn: nw6_p2,
              powerOut: nw6_out,
              wireRef: 'PLC Q0.1 → ملف ريليه R2 → أطراف (8 و 13) بالإنفرتر',
              description: 'أمر تشغيل الإنفرتر SINAMICS V20 في وضع AUTO.',
              liveValueText: nw6_out ? 'ON (24V)' : 'OFF (0V)',
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 07 ====================
    {
      num: '07',
      section: 'تشغيل الإنفرتر',
      titleAr: 'تحويل زمن اللفة إلى سرعة تناظرية 0–10V (%QW80)',
      explanationAr:
        'تحويل زمن اللفة المضبوط من الشاشة (0.50 إلى 5.00 دقيقة) عكسياً عبر NORM_X و SCALE_X إلى خرج تناظري من 10V إلى 1V على %QW80 بشكل مستمر أثناء تشغيل المعالج.',
      wiringNoteAr: 'كارت الإشارة SB 1232 AQ (روزتة X19) ← طرف 2 (AI1) وطرف 5 (0V) على الإنفرتر V20.',
      railLive: rail,
      outputEnergized: nw7_en && d.aqVolts > 0,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw7_en,
          elements: [
            {
              id: 'nw7-m12',
              col: 1,
              kind: 'NO',
              address: '%M1.2',
              symbol: 'AlwaysTRUE',
              active: rail,
              powerIn: rail,
              powerOut: nw7_en,
              wireRef: 'System Memory MB1',
              description: 'تحديث خرج السرعة التناظري %QW80 مع أي تعديل من شاشة KTP400.',
              liveValueText: rail ? 'TRUE' : 'FALSE',
            },
            {
              id: 'nw7-norm',
              col: 2,
              colSpan: 2,
              kind: 'BLOCK',
              address: 'NORM_X',
              symbol: 'Real → Real',
              blockType: 'NORM_X (Real)',
              active: nw7_en,
              powerIn: nw7_en,
              powerOut: nw7_en,
              wireRef: 'قراءة DB1.Task_Time من شاشة KTP400',
              description: 'تطبيع زمن اللفة (0.50..5.00 MIN) إلى نسبة (0.0..1.0) بشكل مستمر.',
              blockRows: [
                { label: 'MIN', value: `${TASK_TIME_MIN.toFixed(2)}m` },
                { label: 'VAL', value: `${taskMin.toFixed(2)}m`, highlight: nw7_en },
                { label: 'MAX', value: `${TASK_TIME_MAX.toFixed(2)}m` },
                { label: 'OUT', value: normVal.toFixed(2), highlight: nw7_en },
              ],
              liveValueText: `NORM=${normVal.toFixed(2)}`,
            },
            {
              id: 'nw7-scale',
              col: 4,
              colSpan: 2,
              kind: 'BLOCK',
              address: 'SCALE_X',
              symbol: '→ %QW80',
              blockType: 'SCALE_X (Int)',
              active: nw7_en && d.aqVolts > 0,
              powerIn: nw7_en,
              powerOut: nw7_en,
              wireRef: 'كارت SB 1232 AQ X19 → طرف 2 (AI1) و 5 (0V) بالإنفرتر',
              description: 'تحويل عكسي إلى 27648..2765 وكتابته مباشرة في عنوان الخرج التناظري %QW80 (10V–1V).',
              blockRows: [
                { label: 'MIN', value: '27648 (10V)' },
                { label: 'MAX', value: '2765 (1V)' },
                { label: 'OUT', value: `%QW80=${d.aqRaw}`, highlight: nw7_en },
                { label: 'AQ0', value: `${d.aqVolts.toFixed(2)}V`, highlight: nw7_en },
              ],
              liveValueText: `%QW80=${d.aqRaw} (${d.aqVolts.toFixed(2)}V)`,
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 08 ====================
    {
      num: '08',
      section: 'العدّاد والإنتاج',
      titleAr: 'عدّاد الإنتاج الصاعد بالذاكرة المحتفظة Retain (CTU)',
      explanationAr:
        'مع كل نبضة من ليميت سويتش العدّاد (%I0.2)، يزيد العدّاد الصاعد CTU قيمة الإنتاج الفعلي (DB1.Actual) بشكل مستمر. خاصية Retain (الذاكرة المحتفظة) مفعّلة على العدّاد وبيانات DB1 ليظل العدد محفوظاً عند انقطاع الكهرباء وعودتها، ولا يُصفّر إلا يدوياً عبر زر Reset Target (%M3.0).',
      wiringNoteAr: 'ليميت سويتش العدّاد ← مدخل %I0.2 · زر Reset Target من شاشة KTP400 ← %M3.0 · حفظ Retain في ذاكرة S7-1200.',
      railLive: rail,
      outputEnergized: nw8_cu,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw8_cu,
          elements: [
            {
              id: 'nw8-i02',
              col: 1,
              kind: 'NO',
              address: '%I0.2',
              symbol: 'CNT_LIMIT',
              active: d.ins[2],
              powerIn: rail,
              powerOut: nw8_cu,
              wireRef: 'ليميت سويتش العدّاد → X1.I0.2 → I0.2',
              description: 'نبضة عدّ كل دورة أو قطعة على خط الكاروسيل.',
              liveValueText: d.ins[2] ? 'TRUE (نبضة)' : 'FALSE',
            },
            {
              id: 'nw8-ctu',
              col: 2,
              colSpan: 3,
              kind: 'BLOCK',
              address: 'C1_PROD [Retain]',
              symbol: 'CTU',
              blockType: 'CTU · IEC_COUNTER (Retain)',
              active: nw8_cu,
              powerIn: nw8_cu,
              powerOut: nw8_cu,
              wireRef: 'CU: %I0.2 · R: %M3.0 · CV → DB1.Actual (Retain ON)',
              description: 'عدّاد صاعد مستمر بالذاكرة المحتفظة Retain يحفظ العدد عند فصل الكهرباء ولا يُصفّر إلا يدوياً عبر %M3.0.',
              blockRows: [
                { label: 'R', value: '%M3.0 (Reset Target)' },
                { label: 'PV', value: '32767' },
                { label: 'CV', value: `DB1.Actual = ${s.count}`, highlight: nw8_cu || s.count > 0 },
              ],
              liveValueText: `CV=${s.count} (Retain · Target=${s.tgt})`,
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 09 ====================
    {
      num: '09',
      section: 'العدّاد والإنتاج',
      titleAr: 'حساب الفرق بين الإنتاج الفعلي والتارجت (SUB)',
      explanationAr:
        'حساب الفرق بين الإنتاج الفعلي والتارجت (DB1.Actual − DB1.Target) عبر تعليمة الطرح SUB وتخزين الناتج في DB1.Difference لعرضه على شاشة KTP400 وشاشة العرض.',
      wiringNoteAr: 'عملية حسابية داخل Data Block DB1 تُعرض على شاشة KTP400 وشاشة العرض (TV) عبر الشبكة.',
      railLive: rail,
      outputEnergized: nw9_en,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw9_en,
          elements: [
            {
              id: 'nw9-m12',
              col: 1,
              kind: 'NO',
              address: '%M1.2',
              symbol: 'AlwaysTRUE',
              active: rail,
              powerIn: rail,
              powerOut: nw9_en,
              wireRef: 'System Memory MB1',
              description: 'تحديث قيمة الفرق في كل دورة مسح Scan Cycle.',
              liveValueText: rail ? 'TRUE' : 'FALSE',
            },
            {
              id: 'nw9-sub',
              col: 2,
              colSpan: 3,
              kind: 'BLOCK',
              address: 'SUB',
              symbol: 'Actual − Target',
              blockType: 'SUB (Int)',
              active: nw9_en,
              powerIn: nw9_en,
              powerOut: nw9_en,
              wireRef: 'DB1.DBW0 − DB1.DBW2 → DB1.DBW4 (DB1.Difference)',
              description: 'طرح التارجت من الإنتاج الفعلي وكتابة الناتج مباشرة في DB1.Difference.',
              blockRows: [
                { label: 'IN1', value: `DB1.Actual = ${s.count}` },
                { label: 'IN2', value: `DB1.Target = ${s.tgt}` },
                {
                  label: 'OUT',
                  value: `DB1.Diff = ${diff > 0 ? `+${diff}` : `${diff}`}`,
                  highlight: nw9_en,
                },
              ],
              liveValueText: `Diff = ${diff >= 0 ? `+${diff}` : `${diff}`}`,
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 10 ====================
    {
      num: '10',
      section: 'النبضات والمؤشرات',
      titleAr: 'نبضة الفلاش الموحدة 1Hz (Clock Memory)',
      explanationAr:
        'السطر ده بياخد نبضة الساعة الداخلية (%M0.5) اللي بتفتح نص ثانية وتقفل نص ثانية (تردد 1 هرتز) ويطلعها على %M10.5 علشان كل لمبات البرج ولمبات الستيشنات تومض بنفس الإيقاع المنتظم.',
      wiringNoteAr: 'Clock Memory Byte MB0 داخل معالج S7-1200 CPU 1215C.',
      railLive: rail,
      outputEnergized: nw10_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw10_out,
          elements: [
            {
              id: 'nw10-m05',
              col: 1,
              kind: 'NO',
              address: '%M0.5',
              symbol: 'Clock_1Hz',
              active: nw10_out,
              powerIn: rail,
              powerOut: nw10_out,
              wireRef: 'Clock Memory MB0.5 (500ms ON / 500ms OFF)',
              description: 'نبضة ساعة داخلية جاهزة من المعالج بتردد 1Hz.',
              liveValueText: nw10_out ? 'HIGH (1)' : 'LOW (0)',
            },
            {
              id: 'nw10-m105',
              col: 6,
              kind: 'COIL',
              address: '%M10.5',
              symbol: 'BLINK_1HZ',
              active: nw10_out,
              powerIn: nw10_out,
              powerOut: nw10_out,
              wireRef: 'بيت نبضة موحد لـ Q0.2 و Q0.4 و Q0.5 و Q0.6',
              description: 'خرج نبضة الفلاش الموحدة للمبات التحذير والستيشنات.',
              liveValueText: nw10_out ? 'HIGH (1)' : 'LOW (0)',
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 11 ====================
    {
      num: '11',
      section: 'برج الإشارة',
      titleAr: 'لمبة البرج الحمراء — فلاش طوارئ (Q0.2)',
      explanationAr:
        'أول ما تحصل أي حالة طوارئ أو فصل أمان أو سخونة موتور (%M10.0)، بتضرب مع نبضة الفلاش (%M10.5) علشان تنوّر اللمبة الحمراء (%Q0.2) في برج الإشارة بشكل متقطع واضح لكل الصالة.',
      wiringNoteAr: 'المخرج %Q0.2 ← مباشر للمبة البرج الحمراء 5H3 (طرف 19، بدون ريليه وسيط).',
      railLive: rail,
      outputEnergized: nw11_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw11_p2,
          elements: [
            {
              id: 'nw11-m100',
              col: 1,
              kind: 'NO',
              address: '%M10.0',
              symbol: 'EMG_ACTIVE',
              active: emgPlc,
              powerIn: rail,
              powerOut: nw11_p1,
              wireRef: 'ناتج Network 02',
              description: 'حالة الطوارئ أو فصل الأمان أو السخونة.',
              liveValueText: emgPlc ? 'TRUE' : 'FALSE',
            },
            {
              id: 'nw11-m105',
              col: 2,
              kind: 'NO',
              address: '%M10.5',
              symbol: 'BLINK_1HZ',
              active: pulse,
              powerIn: nw11_p1,
              powerOut: nw11_p2,
              wireRef: 'نبضة الفلاش من Network 10',
              description: 'تقطيع الإشارة لعمل فلاش منتظم كل ثانية.',
              liveValueText: pulse ? 'HIGH' : 'LOW',
            },
            {
              id: 'nw11-q02',
              col: 6,
              kind: 'COIL',
              address: '%Q0.2',
              symbol: 'LAMP_RED',
              active: nw11_out,
              powerIn: nw11_p2,
              powerOut: nw11_out,
              wireRef: 'PLC Q0.2 → X1.Q0.2 → لمبة البرج الحمراء 5H3',
              description: 'مخرج اللمبة الحمراء في برج الإشارة.',
              liveValueText: nw11_out ? 'ON (فلاش)' : 'OFF',
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 12 ====================
    {
      num: '12',
      section: 'برج الإشارة',
      titleAr: 'لمبة البرج الخضراء — تشغيل سليم (Q0.3)',
      explanationAr:
        'اللمبة الخضراء (%Q0.3) بتنور ثابت طول ما الكاروسيل شغال (%Q0.1 = 1) ومافيش أي طلب مساعدة شغال (%M10.1 = 0). لو عامل طلب مساعدة، الخضراء بتطفي فوراً علشان الصفراء تنبّه المشرف.',
      wiringNoteAr: 'المخرج %Q0.3 ← مباشر للمبة البرج الخضراء 5H4.1 (طرف 20، بدون ريليه وسيط).',
      railLive: rail,
      outputEnergized: nw12_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw12_p2,
          elements: [
            {
              id: 'nw12-q01',
              col: 1,
              kind: 'NO',
              address: '%Q0.1',
              symbol: 'R2_V20_RUN',
              active: d.qs[1],
              powerIn: rail,
              powerOut: nw12_p1,
              wireRef: 'أمر تشغيل الإنفرتر من Network 06',
              description: 'إثبات إن الكاروسيل في حالة دوران فعلي.',
              liveValueText: d.qs[1] ? 'TRUE' : 'FALSE',
            },
            {
              id: 'nw12-m101',
              col: 2,
              kind: 'NC',
              address: '%M10.1',
              symbol: 'HELP_ANY',
              active: !helpAny,
              powerIn: nw12_p1,
              powerOut: nw12_p2,
              wireRef: 'ناتج Network 03 (نقطة مغلقة NC)',
              description: 'تطفي اللمبة الخضراء عند وجود أي طلب مساعدة HELP.',
              liveValueText: helpAny ? 'HELP نشط (مفتوحة)' : 'لا مساعدة (مغلقة)',
            },
            {
              id: 'nw12-q03',
              col: 6,
              kind: 'COIL',
              address: '%Q0.3',
              symbol: 'LAMP_GRN',
              active: nw12_out,
              powerIn: nw12_p2,
              powerOut: nw12_out,
              wireRef: 'PLC Q0.3 → X1.Q0.3 → لمبة البرج الخضراء 5H4.1',
              description: 'مخرج اللمبة الخضراء الثابتة في برج الإشارة.',
              liveValueText: nw12_out ? 'ON (ثابت)' : 'OFF',
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 13 ====================
    {
      num: '13',
      section: 'برج الإشارة',
      titleAr: 'لمبة البرج الصفراء — فلاش مساعدة أو وقف (Q0.4)',
      explanationAr:
        'لو أي ستيشن عملت طلب مساعدة (%I0.3 شمال أو %I0.6 يمين) أو إيقاف (%I0.4 شمال أو %I0.7 يمين) — بشرط إن مفيش طوارئ (%M10.0 = 0) — اللمبة الصفراء (%Q0.4) بتومض بنبضة 1Hz لتنبيه المشرف.',
      wiringNoteAr: 'المخرج %Q0.4 ← مباشر للمبة البرج الصفراء 5H4.2 (طرف 22، بدون ريليه وسيط).',
      railLive: rail,
      outputEnergized: nw13_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw13_p3,
          elements: [
            {
              id: 'nw13-i03',
              col: 1,
              kind: 'NO',
              address: '%I0.3',
              symbol: 'HELP_LEFT',
              active: d.ins[3],
              powerIn: rail,
              powerOut: nw13_b0,
              wireRef: 'خط HELP الشمال → I0.3',
              description: 'طلب مساعدة من الجنب الشمال.',
              liveValueText: d.ins[3] ? 'TRUE' : 'FALSE',
            },
            {
              id: 'nw13-m100',
              col: 2,
              kind: 'NC',
              address: '%M10.0',
              symbol: 'EMG_ACTIVE',
              active: !emgPlc,
              powerIn: nw13_or,
              powerOut: nw13_p2,
              wireRef: 'أولوية الطوارئ (NC): تمنع الصفراء لو الحمراء شغالة',
              description: 'تُغلق فقط عند عدم وجود حالة طوارئ.',
              liveValueText: emgPlc ? 'طوارئ نشطة (مفتوحة)' : 'طبيعي (مغلقة)',
            },
            {
              id: 'nw13-m105',
              col: 3,
              kind: 'NO',
              address: '%M10.5',
              symbol: 'BLINK_1HZ',
              active: pulse,
              powerIn: nw13_p2,
              powerOut: nw13_p3,
              wireRef: 'نبضة الفلاش 1Hz من Network 10',
              description: 'تقطيع إشارة اللمبة الصفراء بتردد 1Hz.',
              liveValueText: pulse ? 'HIGH' : 'LOW',
            },
            {
              id: 'nw13-q04',
              col: 6,
              kind: 'COIL',
              address: '%Q0.4',
              symbol: 'LAMP_YEL',
              active: nw13_out,
              powerIn: nw13_p3,
              powerOut: nw13_out,
              wireRef: 'PLC Q0.4 → X1.Q0.4 → لمبة البرج الصفراء 5H4.2',
              description: 'مخرج اللمبة الصفراء التحذيرية في برج الإشارة.',
              liveValueText: nw13_out ? 'ON (فلاش)' : 'OFF',
            },
          ],
        },
        {
          rowIndex: 1,
          mergeAtCol: 2,
          tailEnergized: nw13_b1,
          elements: [
            {
              id: 'nw13-i06',
              col: 1,
              kind: 'NO',
              address: '%I0.6',
              symbol: 'HELP_RIGHT',
              active: d.ins[6],
              powerIn: rail,
              powerOut: nw13_b1,
              wireRef: 'خط HELP اليمين → I0.6',
              description: 'طلب مساعدة من الجنب اليمين.',
              liveValueText: d.ins[6] ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 2,
          mergeAtCol: 2,
          tailEnergized: nw13_b2,
          elements: [
            {
              id: 'nw13-i04',
              col: 1,
              kind: 'NO',
              address: '%I0.4',
              symbol: 'STOP_LEFT',
              active: d.ins[4],
              powerIn: rail,
              powerOut: nw13_b2,
              wireRef: 'خط STOP الشمال → I0.4',
              description: 'سلكتور وقف من الجنب الشمال.',
              liveValueText: d.ins[4] ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 3,
          mergeAtCol: 2,
          tailEnergized: nw13_b3,
          elements: [
            {
              id: 'nw13-i07',
              col: 1,
              kind: 'NO',
              address: '%I0.7',
              symbol: 'STOP_RIGHT',
              active: d.ins[7],
              powerIn: rail,
              powerOut: nw13_b3,
              wireRef: 'خط STOP اليمين → I0.7',
              description: 'سلكتور وقف من الجنب اليمين.',
              liveValueText: d.ins[7] ? 'TRUE' : 'FALSE',
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 14 ====================
    {
      num: '14',
      section: 'لمبات الجنبين',
      titleAr: 'ريليه لمبات الجنب اليمين R3 (Q0.5)',
      explanationAr:
        'لو أي ستيشن في الجنب اليمين (9 إلى 16) طلبت مساعدة (%I0.6) أو وقف (%I0.7) أو طوارئ (%I1.0)، المخرج %Q0.5 بيومض بنبضة 1Hz ويلقط ريليه R3 لتقطيع خط الزيرو فولت (024V) للمبة الجنب اليمين ولمبة الستيشن المطلوبة.',
      wiringNoteAr: 'المخرج %Q0.5 (مجموعة 2L) ← ملف ريليه R3 ← تقطيع خط 024V (طرف 23) للجنب اليمين.',
      railLive: rail,
      outputEnergized: nw14_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw14_p2,
          elements: [
            {
              id: 'nw14-i06',
              col: 1,
              kind: 'NO',
              address: '%I0.6',
              symbol: 'HELP_RIGHT',
              active: d.ins[6],
              powerIn: rail,
              powerOut: nw14_b0,
              wireRef: 'خط HELP اليمين → I0.6',
              description: 'طلب مساعدة في الجنب اليمين.',
              liveValueText: d.ins[6] ? 'TRUE' : 'FALSE',
            },
            {
              id: 'nw14-m105',
              col: 2,
              kind: 'NO',
              address: '%M10.5',
              symbol: 'BLINK_1HZ',
              active: pulse,
              powerIn: nw14_or,
              powerOut: nw14_p2,
              wireRef: 'نبضة الفلاش 1Hz من Network 10',
              description: 'تشغيل وفصل ريليه R3 كل نصف ثانية لوميض اللمبات.',
              liveValueText: pulse ? 'HIGH' : 'LOW',
            },
            {
              id: 'nw14-q05',
              col: 6,
              kind: 'COIL',
              address: '%Q0.5',
              symbol: 'R3_RIGHT',
              active: nw14_out,
              powerIn: nw14_p2,
              powerOut: nw14_out,
              wireRef: 'PLC Q0.5 → ملف ريليه R3 → خط 024V للجنب اليمين (طرف 23)',
              description: 'مخرج ريليه وميض لمبات الجنب اليمين.',
              liveValueText: nw14_out ? 'ON (فلاش)' : 'OFF',
            },
          ],
        },
        {
          rowIndex: 1,
          mergeAtCol: 2,
          tailEnergized: nw14_b1,
          elements: [
            {
              id: 'nw14-i07',
              col: 1,
              kind: 'NO',
              address: '%I0.7',
              symbol: 'STOP_RIGHT',
              active: d.ins[7],
              powerIn: rail,
              powerOut: nw14_b1,
              wireRef: 'خط STOP اليمين → I0.7',
              description: 'إيقاف في الجنب اليمين.',
              liveValueText: d.ins[7] ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 2,
          mergeAtCol: 2,
          tailEnergized: nw14_b2,
          elements: [
            {
              id: 'nw14-i10',
              col: 1,
              kind: 'NO',
              address: '%I1.0',
              symbol: 'ES_RIGHT',
              active: d.ins[8],
              powerIn: rail,
              powerOut: nw14_b2,
              wireRef: 'خط طوارئ اليمين → I1.0',
              description: 'طوارئ في الجنب اليمين.',
              liveValueText: d.ins[8] ? 'TRUE' : 'FALSE',
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 15 ====================
    {
      num: '15',
      section: 'لمبات الجنبين',
      titleAr: 'ريليه لمبات الجنب الشمال R4 (Q0.6)',
      explanationAr:
        'لو أي ستيشن في الجنب الشمال (1 إلى 8) طلبت مساعدة (%I0.3) أو وقف (%I0.4) أو طوارئ (%I0.5)، المخرج %Q0.6 بيومض بنبضة 1Hz ويلقط ريليه R4 لتقطيع خط الزيرو فولت (024V) للمبة الجنب الشمال ولمبة الستيشن المطلوبة.',
      wiringNoteAr: 'المخرج %Q0.6 (مجموعة 2L) ← ملف ريليه R4 ← تقطيع خط 024V (طرف 24) للجنب الشمال.',
      railLive: rail,
      outputEnergized: nw15_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw15_p2,
          elements: [
            {
              id: 'nw15-i03',
              col: 1,
              kind: 'NO',
              address: '%I0.3',
              symbol: 'HELP_LEFT',
              active: d.ins[3],
              powerIn: rail,
              powerOut: nw15_b0,
              wireRef: 'خط HELP الشمال → I0.3',
              description: 'طلب مساعدة في الجنب الشمال.',
              liveValueText: d.ins[3] ? 'TRUE' : 'FALSE',
            },
            {
              id: 'nw15-m105',
              col: 2,
              kind: 'NO',
              address: '%M10.5',
              symbol: 'BLINK_1HZ',
              active: pulse,
              powerIn: nw15_or,
              powerOut: nw15_p2,
              wireRef: 'نبضة الفلاش 1Hz من Network 10',
              description: 'تشغيل وفصل ريليه R4 كل نصف ثانية لوميض اللمبات.',
              liveValueText: pulse ? 'HIGH' : 'LOW',
            },
            {
              id: 'nw15-q06',
              col: 6,
              kind: 'COIL',
              address: '%Q0.6',
              symbol: 'R4_LEFT',
              active: nw15_out,
              powerIn: nw15_p2,
              powerOut: nw15_out,
              wireRef: 'PLC Q0.6 → ملف ريليه R4 → خط 024V للجنب الشمال (طرف 24)',
              description: 'مخرج ريليه وميض لمبات الجنب الشمال.',
              liveValueText: nw15_out ? 'ON (فلاش)' : 'OFF',
            },
          ],
        },
        {
          rowIndex: 1,
          mergeAtCol: 2,
          tailEnergized: nw15_b1,
          elements: [
            {
              id: 'nw15-i04',
              col: 1,
              kind: 'NO',
              address: '%I0.4',
              symbol: 'STOP_LEFT',
              active: d.ins[4],
              powerIn: rail,
              powerOut: nw15_b1,
              wireRef: 'خط STOP الشمال → I0.4',
              description: 'إيقاف في الجنب الشمال.',
              liveValueText: d.ins[4] ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 2,
          mergeAtCol: 2,
          tailEnergized: nw15_b2,
          elements: [
            {
              id: 'nw15-i05',
              col: 1,
              kind: 'NO',
              address: '%I0.5',
              symbol: 'ES_LEFT',
              active: d.ins[5],
              powerIn: rail,
              powerOut: nw15_b2,
              wireRef: 'خط طوارئ الشمال → I0.5',
              description: 'طوارئ في الجنب الشمال.',
              liveValueText: d.ins[5] ? 'TRUE' : 'FALSE',
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 16 ====================
    {
      num: '16',
      section: 'التنبيه الصوتي',
      titleAr: 'جرس التنبيه 3 ثواني عند بدء الحركة أو التوقف (TP)',
      explanationAr:
        'الفرع الأول يلقط لحظة بداية تشغيل الكاروسيل (حافة صاعدة |P| على %Q0.1) والفرع الثاني يلقط لحظة التوقف (حافة هابطة |N| على %Q0.1). أي نبضة منهم تشغّل تايمر النبضة TP لمدة 3 ثواني بالظبط على الجرس %Q0.7 لتنبيه العمال.',
      wiringNoteAr: 'المخرج %Q0.7 (مجموعة 2L) ← مباشر لجرس البرج 5H7 (طرف 21، بدون ريليه وسيط).',
      railLive: rail,
      outputEnergized: nw16_bellOn,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw16_bellOn,
          elements: [
            {
              id: 'nw16-p',
              col: 1,
              kind: 'P',
              address: '%Q0.1',
              symbol: 'R2_RUN |P|',
              subLabel: 'M11.0',
              active: nw16_edgeP,
              powerIn: rail,
              powerOut: nw16_edgeP,
              wireRef: 'حافة صاعدة (0 → 1) على Q0.1 لحظة التشغيل',
              description: 'تولّد نبضة واحدة عند تحوّل Q0.1 من OFF إلى ON.',
              liveValueText: nw16_edgeP ? 'PULSE ↑' : 'WAIT',
            },
            {
              id: 'nw16-tp',
              col: 2,
              colSpan: 2,
              kind: 'BLOCK',
              address: 'T2_BELL',
              symbol: 'TP',
              blockType: 'TP · IEC_TIMER',
              active: nw16_bellOn,
              powerIn: nw16_trig,
              powerOut: nw16_bellOn,
              wireRef: 'Instance DB: T2_BELL (Time)',
              description: 'تايمر نبضة ثابتة 3 ثواني يضمن رنين الجرس بالمدة المضبوطة.',
              blockRows: [
                { label: 'PT', value: 'T#3.0s' },
                { label: 'ET', value: `${bellEtSec.toFixed(1)}s`, highlight: nw16_bellOn },
                { label: 'Q', value: nw16_bellOn ? 'TRUE' : 'FALSE', highlight: nw16_bellOn },
              ],
              liveValueText: nw16_bellOn ? `RINGING (${bellEtSec.toFixed(1)}s)` : '0.0s / 3.0s',
            },
            {
              id: 'nw16-q07',
              col: 6,
              kind: 'COIL',
              address: '%Q0.7',
              symbol: 'BELL_5H7',
              active: nw16_bellOn,
              powerIn: nw16_bellOn,
              powerOut: nw16_bellOn,
              wireRef: 'PLC Q0.7 → X1.Q0.7 → جرس البرج 5H7 (طرف 21)',
              description: 'مخرج جرس التنبيه الصوتي 24V.',
              liveValueText: nw16_bellOn ? 'ON (رنين)' : 'OFF',
            },
          ],
        },
        {
          rowIndex: 1,
          mergeAtCol: 2,
          tailEnergized: nw16_edgeN,
          elements: [
            {
              id: 'nw16-n',
              col: 1,
              kind: 'N',
              address: '%Q0.1',
              symbol: 'R2_RUN |N|',
              subLabel: 'M11.1',
              active: nw16_edgeN,
              powerIn: rail,
              powerOut: nw16_edgeN,
              wireRef: 'حافة هابطة (1 → 0) على Q0.1 لحظة الإيقاف',
              description: 'تولّد نبضة واحدة عند تحوّل Q0.1 من ON إلى OFF.',
              liveValueText: nw16_edgeN ? 'PULSE ↓' : 'WAIT',
            },
          ],
        },
      ],
    },

    // ==================== NETWORK 17 ====================
    {
      num: '17',
      section: 'وحدة التوسعة SM 1221',
      titleAr: 'نقل بايتات مداخل الستيشنات (%IB2 و %IB3) عبر MOVE',
      explanationAr:
        'نقل بايت مداخل وحدة التوسعة %IB2 (ستيشنات الشمال 1–8) إلى DB2.DBB0، وبايت %IB3 (ستيشنات اليمين 9–16) إلى DB2.DBB1 عبر تعليمة MOVE ليقرأها برنامج شاشة العرض عبر الشبكة.',
      wiringNoteAr: 'وحدة التوسعة SM 1221 (%IB2 = I2.0–I2.7 و %IB3 = I3.0–I3.7) ← DB2 عبر MOVE ← كمبيوتر العرض عبر سويتش SW-1.',
      railLive: rail,
      outputEnergized: nw17_en,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: nw17_en,
          elements: [
            {
              id: 'nw17-m12',
              col: 1,
              kind: 'NO',
              address: '%M1.2',
              symbol: 'AlwaysTRUE',
              active: rail,
              powerIn: rail,
              powerOut: nw17_en,
              wireRef: 'System Memory MB1',
              description: 'تحديث مستمر لبايتات مداخل وحدة التوسعة SM 1221 في كل دورة.',
              liveValueText: rail ? 'TRUE' : 'FALSE',
            },
            {
              id: 'nw17-mov-l',
              col: 2,
              colSpan: 3,
              kind: 'BLOCK',
              address: 'MOVE',
              symbol: '%IB2 → DB2.DBB0',
              blockType: 'MOVE (Byte)',
              active: nw17_en,
              powerIn: nw17_en,
              powerOut: nw17_en,
              wireRef: 'SM 1221 DIa (%IB2: I2.0–I2.7) → DB2.DBB0 (ST_LEFT)',
              description: 'نقل حالة الـ 8 ستيشنات الشمال كبايت واحد إلى ذاكرة الشبكة.',
              blockRows: [
                {
                  label: 'IN',
                  value: `%IB2 = ${ib2Hex}${leftActiveStations.length ? ` (ST${leftActiveStations.join(',')})` : ''}`,
                  highlight: leftActiveStations.length > 0,
                },
                {
                  label: 'OUT1',
                  value: `DB2.DBB0 (${ib2Byte})`,
                  highlight: leftActiveStations.length > 0,
                },
              ],
              liveValueText: `IB2=${ib2Hex} (${ib2Byte})`,
            },
          ],
        },
        {
          rowIndex: 1,
          splitFromCol: 2,
          tailEnergized: nw17_en,
          elements: [
            {
              id: 'nw17-mov-r',
              col: 2,
              colSpan: 3,
              kind: 'BLOCK',
              address: 'MOVE',
              symbol: '%IB3 → DB2.DBB1',
              blockType: 'MOVE (Byte)',
              active: nw17_en,
              powerIn: nw17_en,
              powerOut: nw17_en,
              wireRef: 'SM 1221 DIb (%IB3: I3.0–I3.7) → DB2.DBB1 (ST_RIGHT)',
              description: 'نقل حالة الـ 8 ستيشنات اليمين كبايت واحد إلى ذاكرة الشبكة.',
              blockRows: [
                {
                  label: 'IN',
                  value: `%IB3 = ${ib3Hex}${rightActiveStations.length ? ` (ST${rightActiveStations.join(',')})` : ''}`,
                  highlight: rightActiveStations.length > 0,
                },
                {
                  label: 'OUT1',
                  value: `DB2.DBB1 (${ib3Byte})`,
                  highlight: rightActiveStations.length > 0,
                },
              ],
              liveValueText: `IB3=${ib3Hex} (${ib3Byte})`,
            },
          ],
        },
      ],
    },
  ];
}

export function buildPlcTagTable(s: SimState, d: DerivedState): PlcTagEntry[] {
  const pulse = Math.floor(s.t / 500) % 2 === 0;
  const emgPlc = !d.ins[0] || d.ins[1] || d.ins[5] || d.ins[8];
  const helpAny = d.ins[3] || d.ins[6];
  const runInhibit = d.ins[1] || d.ins[4] || d.ins[7] || d.hs;
  const diff = s.count - s.tgt;

  const leftBits = Array.from({ length: 8 }, (_, i) => (d.smIns[i] ? `ST${i + 1}` : null)).filter(Boolean);
  const rightBits = Array.from({ length: 8 }, (_, i) => (d.smIns[i + 8] ? `ST${i + 9}` : null)).filter(Boolean);

  return [
    // Digital Inputs (I)
    { id: 'i00', address: 'I0.0', symbol: '2K1_RUN', dataType: 'Bool', category: 'I', nameAr: 'حالة كونتاكتور الأمان 2K1', wireRef: 'قطب K1.T2 (+24V) → PLC I0.0', liveText: d.ins[0] ? 'TRUE' : 'FALSE', isTrue: d.ins[0], rungRefs: ['02', '06'] },
    { id: 'i01', address: 'I0.1', symbol: 'MOT_HOT', dataType: 'Bool', category: 'I', nameAr: 'حرارة الموتور عالية (ثرموستات NO)', wireRef: 'سويتش حرارة الموتور → X1.I0.1 → I0.1', liveText: d.ins[1] ? 'TRUE (سخونة)' : 'FALSE', isTrue: d.ins[1], rungRefs: ['02', '05'] },
    { id: 'i02', address: 'I0.2', symbol: 'CNT_LIMIT', dataType: 'Bool', category: 'I', nameAr: 'ليميت سويتش العدّاد', wireRef: 'ليميت سويتش العدّاد → X1.I0.2 → I0.2', liveText: d.ins[2] ? 'TRUE (نبضة)' : 'FALSE', isTrue: d.ins[2], rungRefs: ['08'] },
    { id: 'i03', address: 'I0.3', symbol: 'HELP_LEFT', dataType: 'Bool', category: 'I', nameAr: 'سلكتور مساعدة HELP — الشمال (1–8)', wireRef: 'كابل الشمال طرف 3 → X1.I0.3', liveText: d.ins[3] ? 'TRUE' : 'FALSE', isTrue: d.ins[3], rungRefs: ['03', '13', '15'] },
    { id: 'i04', address: 'I0.4', symbol: 'STOP_LEFT', dataType: 'Bool', category: 'I', nameAr: 'سلكتور وقف STOP — الشمال (1–8)', wireRef: 'كابل الشمال طرف 4 → X1.I0.4', liveText: d.ins[4] ? 'TRUE' : 'FALSE', isTrue: d.ins[4], rungRefs: ['05', '13', '15'] },
    { id: 'i05', address: 'I0.5', symbol: 'ES_LEFT', dataType: 'Bool', category: 'I', nameAr: 'طوارئ E-STOP — الشمال (1–8)', wireRef: 'كابل الشمال طرف 5 → X1.I0.5', liveText: d.ins[5] ? 'TRUE' : 'FALSE', isTrue: d.ins[5], rungRefs: ['02', '15'] },
    { id: 'i06', address: 'I0.6', symbol: 'HELP_RIGHT', dataType: 'Bool', category: 'I', nameAr: 'سلكتور مساعدة HELP — اليمين (9–16)', wireRef: 'كابل اليمين طرف 3 → X1.I0.6', liveText: d.ins[6] ? 'TRUE' : 'FALSE', isTrue: d.ins[6], rungRefs: ['03', '13', '14'] },
    { id: 'i07', address: 'I0.7', symbol: 'STOP_RIGHT', dataType: 'Bool', category: 'I', nameAr: 'سلكتور وقف STOP — اليمين (9–16)', wireRef: 'كابل اليمين طرف 4 → X1.I0.7', liveText: d.ins[7] ? 'TRUE' : 'FALSE', isTrue: d.ins[7], rungRefs: ['05', '13', '14'] },
    { id: 'i10', address: 'I1.0', symbol: 'ES_RIGHT', dataType: 'Bool', category: 'I', nameAr: 'طوارئ E-STOP — اليمين (9–16)', wireRef: 'كابل اليمين طرف 5 → X1.I1.0', liveText: d.ins[8] ? 'TRUE' : 'FALSE', isTrue: d.ins[8], rungRefs: ['02', '14'] },
    { id: 'ib2', address: 'IB2', symbol: 'SM1221_ST1_8', dataType: 'Byte', category: 'I', nameAr: 'توسعة SM 1221 — ستيشنات الشمال 1–8', wireRef: 'SM 1221 DIa (I2.0–I2.7)', liveText: leftBits.length ? leftBits.join(', ') : '0x00', isTrue: leftBits.length > 0, rungRefs: ['17'] },
    { id: 'ib3', address: 'IB3', symbol: 'SM1221_ST9_16', dataType: 'Byte', category: 'I', nameAr: 'توسعة SM 1221 — ستيشنات اليمين 9–16', wireRef: 'SM 1221 DIb (I3.0–I3.7)', liveText: rightBits.length ? rightBits.join(', ') : '0x00', isTrue: rightBits.length > 0, rungRefs: ['17'] },

    // Digital Outputs (Q)
    { id: 'q00', address: 'Q0.0', symbol: 'R1_PC_RUN', dataType: 'Bool', category: 'Q', nameAr: 'ريليه R1 تشغيل الكمبيوتر', wireRef: 'Q0.0 (1L) → ملف R1 → بريزة SK-1', liveText: d.qs[0] ? 'ON (24V)' : 'OFF (0V)', isTrue: d.qs[0], rungRefs: ['01'] },
    { id: 'q01', address: 'Q0.1', symbol: 'R2_V20_RUN', dataType: 'Bool', category: 'Q', nameAr: 'ريليه R2 أمر تشغيل الإنفرتر', wireRef: 'Q0.1 (1L) → ملف R2 → أطراف (8↔13) V20', liveText: d.qs[1] ? 'ON (24V)' : 'OFF (0V)', isTrue: d.qs[1], rungRefs: ['06', '12', '16'] },
    { id: 'q02', address: 'Q0.2', symbol: 'LAMP_RED', dataType: 'Bool', category: 'Q', nameAr: 'لمبة البرج الحمراء 5H3', wireRef: 'Q0.2 (1L) → X1.Q0.2 → طرف 19', liveText: d.qs[2] ? 'ON (فلاش)' : 'OFF', isTrue: d.qs[2], rungRefs: ['11'] },
    { id: 'q03', address: 'Q0.3', symbol: 'LAMP_GRN', dataType: 'Bool', category: 'Q', nameAr: 'لمبة البرج الخضراء 5H4.1', wireRef: 'Q0.3 (1L) → X1.Q0.3 → طرف 20', liveText: d.qs[3] ? 'ON (ثابت)' : 'OFF', isTrue: d.qs[3], rungRefs: ['12'] },
    { id: 'q04', address: 'Q0.4', symbol: 'LAMP_YEL', dataType: 'Bool', category: 'Q', nameAr: 'لمبة البرج الصفراء 5H4.2', wireRef: 'Q0.4 (1L) → X1.Q0.4 → طرف 22', liveText: d.qs[4] ? 'ON (فلاش)' : 'OFF', isTrue: d.qs[4], rungRefs: ['13'] },
    { id: 'q05', address: 'Q0.5', symbol: 'R3_RIGHT', dataType: 'Bool', category: 'Q', nameAr: 'ريليه R3 لمبات الجنب اليمين', wireRef: 'Q0.5 (2L) → ملف R3 → طرف 23', liveText: d.qs[5] ? 'ON (فلاش)' : 'OFF', isTrue: d.qs[5], rungRefs: ['14'] },
    { id: 'q06', address: 'Q0.6', symbol: 'R4_LEFT', dataType: 'Bool', category: 'Q', nameAr: 'ريليه R4 لمبات الجنب الشمال', wireRef: 'Q0.6 (2L) → ملف R4 → طرف 24', liveText: d.qs[6] ? 'ON (فلاش)' : 'OFF', isTrue: d.qs[6], rungRefs: ['15'] },
    { id: 'q07', address: 'Q0.7', symbol: 'BELL_5H7', dataType: 'Bool', category: 'Q', nameAr: 'جرس البرج 5H7 (3 ثواني)', wireRef: 'Q0.7 (2L) → X1.Q0.7 → طرف 21', liveText: d.qs[7] ? 'ON (رنين)' : 'OFF', isTrue: d.qs[7], rungRefs: ['16'] },

    // Analog Output (AQ)
    { id: 'qw80', address: 'QW80', symbol: 'SB1232_AQ0', dataType: 'Int', category: 'AQ', nameAr: 'خرج تناظري 0–10V عبر SB 1232 AQ', wireRef: 'SB 1232 AQ X19 (سلك 2 → AI1، سلك 5 → 0V)', liveText: `${d.aqRaw} (${d.aqVolts.toFixed(2)}V · ${s.iv.hz.toFixed(1)}Hz)`, isTrue: d.aqVolts > 0, rungRefs: ['07'] },

    // Memory & DB
    { id: 'm12', address: 'M1.2', symbol: 'AlwaysTRUE', dataType: 'Bool', category: 'M_DB', nameAr: 'بيت تشغيل المعالج دائماً', wireRef: 'System Memory MB1', liveText: d.plcRun ? 'TRUE' : 'FALSE', isTrue: d.plcRun, rungRefs: ['01', '07', '09', '17'] },
    { id: 'm05', address: 'M0.5', symbol: 'Clock_1Hz', dataType: 'Bool', category: 'M_DB', nameAr: 'نبضة الساعة 1Hz', wireRef: 'Clock Memory MB0', liveText: d.plcRun && pulse ? 'HIGH' : 'LOW', isTrue: d.plcRun && pulse, rungRefs: ['10'] },
    { id: 'm105', address: 'M10.5', symbol: 'BLINK_1HZ', dataType: 'Bool', category: 'M_DB', nameAr: 'نبضة الفلاش الموحدة 1Hz', wireRef: 'ناتج Network 10', liveText: d.plcRun && pulse ? 'HIGH' : 'LOW', isTrue: d.plcRun && pulse, rungRefs: ['10', '11', '13', '14', '15'] },
    { id: 'm100', address: 'M10.0', symbol: 'EMG_ACTIVE', dataType: 'Bool', category: 'M_DB', nameAr: 'تجميع الطوارئ والأمان والحرارة', wireRef: 'ناتج Network 02', liveText: d.plcRun && emgPlc ? 'TRUE' : 'FALSE', isTrue: d.plcRun && emgPlc, rungRefs: ['02', '11', '13'] },
    { id: 'm101', address: 'M10.1', symbol: 'HELP_ANY', dataType: 'Bool', category: 'M_DB', nameAr: 'وجود طلب مساعدة HELP نشط', wireRef: 'ناتج Network 03', liveText: d.plcRun && helpAny ? 'TRUE' : 'FALSE', isTrue: d.plcRun && helpAny, rungRefs: ['03', '04', '12'] },
    { id: 'm102', address: 'M10.2', symbol: 'HELP_STOP', dataType: 'Bool', category: 'M_DB', nameAr: 'إيقاف بسبب استمرار HELP 5 ثواني', wireRef: 'ناتج Network 04', liveText: d.plcRun && d.hs ? 'TRUE' : 'FALSE', isTrue: d.plcRun && d.hs, rungRefs: ['04', '05'] },
    { id: 'm103', address: 'M10.3', symbol: 'RUN_INHIBIT', dataType: 'Bool', category: 'M_DB', nameAr: 'مانع التشغيل المجمّع', wireRef: 'ناتج Network 05', liveText: d.plcRun && runInhibit ? 'TRUE' : 'FALSE', isTrue: d.plcRun && runInhibit, rungRefs: ['05', '06'] },
    { id: 'db1act', address: 'DB1.DBW0', symbol: 'DB1.Actual', dataType: 'Int', category: 'M_DB', nameAr: 'عدد الإنتاج الفعلي', wireRef: 'مشترك مع KTP400', liveText: `${s.count}`, isTrue: s.count > 0, rungRefs: ['08', '09'] },
    { id: 'db1tgt', address: 'DB1.DBW2', symbol: 'DB1.Target', dataType: 'Int', category: 'M_DB', nameAr: 'التارجت اليومي المطلوب', wireRef: 'من KTP400', liveText: `${s.tgt}`, isTrue: true, rungRefs: ['09'] },
    { id: 'db1dif', address: 'DB1.DBW4', symbol: 'DB1.Difference', dataType: 'Int', category: 'M_DB', nameAr: 'الفرق عن التارجت', wireRef: 'يُعرض على KTP400', liveText: diff > 0 ? `+${diff}` : `${diff}`, isTrue: diff >= 0, rungRefs: ['09'] },
    { id: 'db1spd', address: 'DB1.DBD6', symbol: 'DB1.Task_Time', dataType: 'Real', category: 'M_DB', nameAr: 'زمن اللفة (0.50–5.00 دقيقة)', wireRef: 'من KTP400', liveText: `${taskTimeFromSpeed(s.spd).toFixed(2)} MIN`, isTrue: s.spd > 0, rungRefs: ['07'] },

    // Timers & Counters
    { id: 't1', address: 'T1 (TON)', symbol: 'T1_HELP', dataType: 'Time', category: 'TC', nameAr: 'تايمر مهلة HELP (5 ثواني)', wireRef: 'OB1 Network 04', liveText: `${Math.min(5, (s.hlp || 0) / 1000).toFixed(1)}s / 5.0s`, isTrue: d.hs, rungRefs: ['04'] },
    { id: 't2', address: 'T2 (TP)', symbol: 'T2_BELL', dataType: 'Time', category: 'TC', nameAr: 'تايمر نبضة الجرس (3 ثواني)', wireRef: 'OB1 Network 16', liveText: s.bell > 0 ? `${Math.max(0, (3000 - s.bell) / 1000).toFixed(1)}s / 3.0s` : '0.0s / 3.0s', isTrue: d.qs[7], rungRefs: ['16'] },
    { id: 'c1', address: 'C1 (CTU)', symbol: 'C1_PROD', dataType: 'Int', category: 'TC', nameAr: 'عدّاد الإنتاج الصاعد (Retain)', wireRef: 'OB1 Network 08', liveText: `CV=${s.count} (Retain · PV=32767)`, isTrue: s.count > 0, rungRefs: ['08'] },
  ];
}

export function buildHmiTagTable(s: SimState, d: DerivedState): HmiTagEntry[] {
  const linked = d.hmiLink && d.plcLink && d.plcPow;
  const diff = s.count - s.tgt;
  const taskMin = taskTimeFromSpeed(s.spd).toFixed(2);
  const statusText = !linked
    ? 'NO PLC'
    : !d.plcRun
      ? 'PLC STOP'
      : d.esl || d.esr || s.es || d.lim
        ? 'EMERGENCY STOP'
        : d.hs
          ? 'HELP STOP (5s)'
          : d.help
            ? `HELP (${d.cd}s)`
            : d.run
              ? 'RUNNING'
              : 'STANDBY';

  return [
    {
      id: 'hmi-actual',
      hmiName: 'Actul',
      plcAddress: 'DB1.DBW0 (C1.CV)',
      dataType: 'Int',
      direction: 'PLC → HMI',
      screens: ['tgt'],
      descriptionAr: 'عدد الإنتاج الفعلي القادم من ليميت سويتش العدّاد I0.2 (شاشة 02_Target)',
      liveValue: linked ? `${s.count}` : '####',
      linked,
    },
    {
      id: 'hmi-target',
      hmiName: 'Target',
      plcAddress: 'DB1.DBW2 (DB1.Target)',
      dataType: 'Int',
      direction: 'ثنائي الاتجاه',
      screens: ['tgt', 'settings'],
      descriptionAr: 'التارجت اليومي المطلوب (قابل للتعديل من شاشة 02_Target أو 04_TaskTime_Settings)',
      liveValue: linked ? `${s.tgt}` : '####',
      linked,
    },
    {
      id: 'hmi-diff',
      hmiName: 'Diffrence',
      plcAddress: 'DB1.DBW4 (SUB)',
      dataType: 'Int',
      direction: 'PLC → HMI',
      screens: ['tgt'],
      descriptionAr: 'الفرق الفوري بين الإنتاج الفعلي والتارجت (Actul − Target)',
      liveValue: linked ? (diff > 0 ? `+${diff}` : `${diff}`) : '####',
      linked,
    },
    {
      id: 'hmi-task',
      hmiName: 'Task_time',
      plcAddress: 'DB1.DBD6 → QW80',
      dataType: 'Real',
      direction: 'ثنائي الاتجاه',
      screens: ['settings'],
      descriptionAr: 'زمن الدورة (0.50–5.00 MIN · عكسي مع السرعة: تقليل الزمن يرفع خرج QW80 0–10V)',
      liveValue: linked ? `${taskMin} MIN (${d.aqVolts.toFixed(1)}V)` : '####',
      linked,
    },
    {
      id: 'hmi-reset',
      hmiName: 'Reset_Target',
      plcAddress: 'M3.0 (C1.R)',
      dataType: 'Bool',
      direction: 'HMI → PLC',
      screens: ['settings'],
      descriptionAr: 'نبضة تصفير عدّاد الإنتاج وأزمنة توقف الستيشنات الـ 16',
      liveValue: !linked ? 'NO PLC' : d.plcRun ? 'PULSE BTN' : 'PLC STOP',
      linked: linked && d.plcRun,
    },
    {
      id: 'hmi-status',
      hmiName: 'PROFINET_Link',
      plcAddress: 'CPU 1215C ↔ KTP400',
      dataType: 'String',
      direction: 'PLC → HMI',
      screens: ['home', 'tgt', 'settings'],
      descriptionAr: 'حالة الاتصال عبر سويتش الإيثرنت SW-1 (يظهر NO PLC عند الانقطاع)',
      liveValue: statusText,
      linked,
    },
    {
      id: 'hmi-admin',
      hmiName: 'Admin_Login',
      plcAddress: 'Local Internal Tag',
      dataType: 'Bool',
      direction: 'داخلي بالشاشة',
      screens: ['login'],
      descriptionAr: 'دخول الصيانة والهندسية (Admin) لتعديل الإعدادات الداخلية داخل شاشة KTP400 (كلمة السر 1234)',
      liveValue: s.adm ? 'UNLOCKED' : 'LOCKED',
      linked: true,
    },
  ];
}
