import { stPlcSig, TASK_TIME_MAX, TASK_TIME_MIN, taskTimeFromSpeed } from '../engine/carouselLogic';
import type { DerivedState, SimState } from '../types/sim';

export type LadderElementKind = 'NO' | 'NC' | 'P' | 'PN' | 'COIL' | 'BLOCK';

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
  /** True if this branch splits from the left power rail (col 0) or from a split column */
  splitFromCol?: number;
  /** Elements on this branch */
  elements: LadderCellElement[];
  /** Whether the horizontal wire after the last element to merge/coil is energized */
  tailEnergized: boolean;
}

export interface LadderRung {
  num: string; // '001'..'014'
  section: string;
  titleAr: string;
  comment: string;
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
  direction: 'HMI → PLC' | 'PLC → HMI' | 'ثنائي الاتجاه';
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
    subtitleAr: 'لوجو قوشة وأيقونة الباور وزراير الدخول لشاشة التارجت (أزرق) والإعدادات Settings (سماوي)',
    triggerAr: 'الشاشة الافتراضية عند تشغيل اللوحة (أو الضغط على F1 أو لوجو KOOSHA)',
    controlsAr: [
      'زر التارجت الأزرق: يفتح شاشة 02_Target لعرض وتعديل Target / Actul / Diffrence',
      'زر Settings السماوي: يفتح شاشة 03_Admin_Login بكلمة السر (1234)',
      'أيقونة الباور ومؤشر اتصال PROFINET (يظهر NO PLC عند فصل الشبكة)',
    ],
  },
  {
    id: 'tgt',
    code: '02_Target',
    titleAr: 'شاشة التارجت والإنتاج — Target / Actul / Diffrence',
    subtitleAr: 'عرض العدد الفعلي والهدف والفرق مع إمكانية تعديل Target مباشرة',
    triggerAr: 'بالضغط على الزر الأزرق من الشاشة الرئيسية 01_Home',
    controlsAr: [
      'Target (DB1.Target): قابل للتعديل المباشر من المشغّل عبر لوحة الأرقام',
      'Actul (DB1.Actual): العدد الفعلي القادم من ليميت سويتش العدّاد I0.2',
      'Diffrence (DB1.Difference): الفرق الفوري المحسوب في Network 009 (Actul − Target)',
    ],
  },
  {
    id: 'login',
    code: '03_Admin_Login',
    titleAr: 'دخول المشرف — Admin Login',
    subtitleAr: 'حماية شاشة ضبط زمن اللفة Task time وتصفير التارجت بكلمة مرور المشرف (1234)',
    triggerAr: 'بالضغط على زر Settings السماوي من 01_Home',
    controlsAr: [
      'اسم المستخدم الثابت: Admin',
      'كلمة المرور المعتمدة: 1234 (محلية داخل شاشة KTP400)',
      'فتح شاشة 04_TaskTime_Settings فور التحقق الصحيح',
    ],
  },
  {
    id: 'settings',
    code: '04_TaskTime_Settings',
    titleAr: 'ضبط زمن اللفة والتصفير — Task time & Reset Target',
    subtitleAr: 'ضبط زمن الدورة Task time (علاقة عكسية: تقليل الوقت يسرّع السير ويرفع جهد QW80) وتصفير العدّاد',
    triggerAr: 'بعد تسجيل الدخول في 03_Admin_Login أو مباشرة بمفتاح F2',
    controlsAr: [
      'Task time (0.50–5.00 MIN): تقليل الزمن يرفع خرج QW80 (0.50 MIN = 10V / 50Hz · 5.00 MIN = 1V / 5Hz)',
      'حقل Target لتعديل الهدف اليومي من نفس شاشة المشرف',
      'زر Reset Target الأخضر يرسل نبضة M3.0 لتصفير العدّاد C1 وسجل وقوف الستيشنات',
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
  for (let i = 0; i < 8; i++) {
    if (stPlcSig(s, i).any) leftActiveStations.push(i + 1);
    if (stPlcSig(s, i + 8).any) rightActiveStations.push(i + 9);
  }
  const activeStationCount = leftActiveStations.length + rightActiveStations.length;
  const taskMin = taskTimeFromSpeed(s.spd);
  const normVal = d.qs[1]
    ? Math.max(0, Math.min(1, (taskMin - TASK_TIME_MIN) / (TASK_TIME_MAX - TASK_TIME_MIN)))
    : 0;

  // Rung 001: PC Power Relay Q0.0 (AlwaysTRUE M1.2 -> Q0.0)
  const r1_p1 = rail;
  const r1_out = d.qs[0];

  // Rung 002: Emergency / Fault Aggregate M10.0 (NOT I0.0 OR I0.1 OR I0.5 OR I1.0)
  const r2_b0 = rail && k1Off;
  const r2_b1 = rail && motorHot;
  const r2_b2 = rail && d.ins[5];
  const r2_b3 = rail && d.ins[8];
  const r2_out = rail && emgPlc;

  // Rung 003: Any HELP Aggregate M10.1
  const r3_b0 = rail && d.ins[3];
  const r3_b1 = rail && d.ins[6];
  const r3_out = rail && helpAny;

  // Rung 004: HELP 5s Delay Timer TON -> M10.2
  const r4_in = r3_out;
  const r4_out = rail && d.hs;

  // Rung 005: Run Inhibit M10.3
  const r5_b0 = rail && motorHot;
  const r5_b1 = rail && d.ins[4];
  const r5_b2 = rail && d.ins[7];
  const r5_b3 = rail && d.hs;
  const r5_out = rail && runInhibit;

  // Rung 006: V20 Run Relay Q0.1 (Hardware-latched 2K1 -> I0.0 + NC M10.3)
  const r6_p1 = rail && d.ins[0];
  const r6_p2 = r6_p1 && !runInhibit;
  const r6_out = d.qs[1];

  // Rung 007: Analog Speed Output QW80 (SB 1232 AQ X19)
  const r7_en = rail && d.qs[1];
  const r7_out = r7_en && d.aqVolts > 0;

  // Rung 008: Production Counter CTU C1
  const r8_cu = rail && d.ins[2];

  // Rung 009: Difference Calculation SUB
  const r9_en = rail;

  // Rung 010: 1Hz Blinker M0.5 (Clock_1Hz) -> M10.5
  const r10_out = rail && pulse;

  // Rung 011: Signal Tower Q0.2 RED / Q0.3 GRN / Q0.4 YEL
  const r11_red_p1 = rail && emgPlc;
  const r11_red_p2 = r11_red_p1 && pulse;
  const r11_grn_p1 = rail && d.qs[1];
  const r11_grn_p2 = r11_grn_p1 && !helpAny;
  const r11_yel_p1 = rail && yelWarn;
  const r11_yel_p2 = r11_yel_p1 && !emgPlc;
  const r11_yel_en = r11_yel_p2 && pulse;

  // Rung 012: Side Warning Relays Q0.5 R3_RIGHT (I0.6|I0.7|I1.0) & Q0.6 R4_LEFT (I0.3|I0.4|I0.5)
  const r12_r_b0 = rail && d.ins[6];
  const r12_r_b1 = rail && d.ins[7];
  const r12_r_b2 = rail && d.ins[8];
  const r12_r_any = r12_r_b0 || r12_r_b1 || r12_r_b2;
  const r12_r_out = r12_r_any && pulse;

  const r12_l_b0 = rail && d.ins[3];
  const r12_l_b1 = rail && d.ins[4];
  const r12_l_b2 = rail && d.ins[5];
  const r12_l_any = r12_l_b0 || r12_l_b1 || r12_l_b2;
  const r12_l_out = r12_l_any && pulse;

  // Rung 013: Start/Stop Bell Pulse TP 3.0s -> Q0.7
  const r13_in = rail && s.bell > 0;

  // Rung 014: Expansion SM 1221 Station Scanner FB1 (IB2/IB3 -> DB2)
  const r14_en = rail && activeStationCount > 0;

  return [
    {
      num: '001',
      section: 'SYSTEM',
      titleAr: 'تشغيل ريلاي كمبيوتر الخط R1',
      comment: 'CPU in RUN mode (System Memory MB1: M1.2 AlwaysTRUE) energizes PC power relay Q0.0',
      railLive: rail,
      outputEnergized: r1_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: r1_p1,
          elements: [
            {
              id: 'r1-plc-run',
              col: 1,
              kind: 'NO',
              address: 'M1.2',
              symbol: 'AlwaysTRUE',
              subLabel: 'System MB1',
              active: rail,
              powerIn: rail,
              powerOut: r1_p1,
              wireRef: 'System Memory Byte MB1 (بت M1.2 = AlwaysTRUE) مفعّل في CPU 1215C DC/DC/RLY',
              description: 'بت النظام القياسي في S7-1200؛ يكون TRUE دائماً طالما المعالج في وضع RUN.',
              liveValueText: rail ? 'TRUE' : 'FALSE',
            },
            {
              id: 'r1-q0',
              col: 6,
              kind: 'COIL',
              address: 'Q0.0',
              symbol: 'R1_PC_RUN',
              subLabel: 'Relay R1 (شيت 5)',
              active: r1_out,
              powerIn: r1_p1,
              powerOut: r1_out,
              wireRef: 'شيت 5: مخرج Q0.0 (مشترك هاردوير 1L) → ملف ريلاي R1 (A1) → بريزة الكمبيوتر SK-1',
              description: 'يشغّل ملف ريلاي R1 لتمرير تغذية 220V إلى بريزة شاحن كمبيوتر العرض PC1.',
              liveValueText: r1_out ? 'ON (24V)' : 'OFF (0V)',
            },
          ],
        },
      ],
    },
    {
      num: '002',
      section: 'SAFETY',
      titleAr: 'تجميع أعطال الطوارئ والأمان والحرارة (I0.0 / I0.1 / I0.5 / I1.0)',
      comment: 'NC I0.0 (2K1/Safety Chain/Rope/Door E-Stop) OR I0.1 (Motor Hot) OR I0.5/I1.0 (Station E-Stop) set M10.0',
      railLive: rail,
      outputEnergized: r2_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: r2_out,
          elements: [
            {
              id: 'r2-i00',
              col: 1,
              kind: 'NC',
              address: 'I0.0',
              symbol: '2K1_SAFETY_OK',
              subLabel: 'فصل K1 / حبل / طوارئ باب',
              active: k1Off,
              powerIn: rail,
              powerOut: r2_b0,
              wireRef: 'شيت 2 و 4: قطب K1.T2 → PLC I0.0 — يفصل فوراً عند شد الحبل أو طوارئ الباب أو قطع سلسلة الأمان أو قبل الستارت',
              description: 'ملامس مقفول NC يمرّر إشارة العطل/التوقف الأحمر فور فصل كونتاكتور الأمان 2K1 (I0.0 = 0).',
              liveValueText: k1Off ? 'CLOSED (K1 فاصل)' : 'OPEN (K1 ساحب)',
            },
            {
              id: 'r2-m10',
              col: 6,
              kind: 'COIL',
              address: 'M10.0',
              symbol: 'EMG_ACTIVE',
              subLabel: 'طوارئ / عطل أحمر',
              active: r2_out,
              powerIn: r2_out,
              powerOut: r2_out,
              wireRef: 'ذاكرة داخلية M10.0 تفعّل فلاش اللمبة الحمراء Q0.2 وتمنع الصفراء Q0.4 في Network 011',
              description: 'تجمع فصل سلسلة الأمان/الحبل (NC I0.0) وحرارة الموتور (I0.1) وطوارئ الستيشنات (I0.5 / I1.0) لتشغيل الأحمر.',
              liveValueText: r2_out ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 1,
          splitFromCol: 0,
          mergeAtCol: 2,
          tailEnergized: r2_b1,
          elements: [
            {
              id: 'r2-i01',
              col: 1,
              kind: 'NO',
              address: 'I0.1',
              symbol: 'MOT_HOT',
              subLabel: 'سخونية الموتور',
              active: motorHot,
              powerIn: rail,
              powerOut: r2_b1,
              wireRef: 'شيت 4: حساس حرارة الموتور NO عبر جلاند #6 → X1.I0.1 → PLC I0.1',
              description: 'يرتفع +24V عند سخونية الموتور ليوقف التشغيل ويشغّل فلاش اللمبة الحمراء Q0.2 فوراً.',
              liveValueText: motorHot ? 'TRUE (سخونة)' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 2,
          splitFromCol: 0,
          mergeAtCol: 2,
          tailEnergized: r2_b2,
          elements: [
            {
              id: 'r2-i05',
              col: 1,
              kind: 'NO',
              address: 'I0.5',
              symbol: 'ES_LEFT',
              subLabel: 'شيت 8 · طرف 5 (1–8)',
              active: d.ins[5],
              powerIn: rail,
              powerOut: r2_b2,
              wireRef: 'شيت 4 و 8: كابل الشمال طرف 5 (عبر جلاند #10 → X1.I0.5) — طوارئ ستيشنات 1–8',
              description: 'يرتفع +24V عند الضغط على أي زر طوارئ في علب الجانب الأيسر (والنقطة NC الثانية تقطع 2K1 هاردوير).',
              liveValueText: d.ins[5] ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 3,
          splitFromCol: 0,
          mergeAtCol: 2,
          tailEnergized: r2_b3,
          elements: [
            {
              id: 'r2-i10',
              col: 1,
              kind: 'NO',
              address: 'I1.0',
              symbol: 'ES_RIGHT',
              subLabel: 'شيت 9 · طرف 5 (9–16)',
              active: d.ins[8],
              powerIn: rail,
              powerOut: r2_b3,
              wireRef: 'شيت 4 و 9: كابل اليمين طرف 5 (عبر جلاند #11 → X1.I1.0) — طوارئ ستيشنات 9–16',
              description: 'يرتفع +24V عند الضغط على أي زر طوارئ في علب الجانب الأيمن (والنقطة NC الثانية تقطع 2K1 هاردوير).',
              liveValueText: d.ins[8] ? 'TRUE' : 'FALSE',
            },
          ],
        },
      ],
    },
    {
      num: '003',
      section: 'HELP',
      titleAr: 'طلب المساعدة من أي ستيشن (HELP)',
      comment: 'HELP selector on Left (I0.3 pin 3) OR Right (I0.6 pin 3) triggers M10.1 HELP_ANY',
      railLive: rail,
      outputEnergized: r3_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: r3_out,
          elements: [
            {
              id: 'r3-i03',
              col: 1,
              kind: 'NO',
              address: 'I0.3',
              symbol: 'HELP_LEFT',
              subLabel: 'شيت 8 · طرف 3 (1–8)',
              active: d.ins[3],
              powerIn: rail,
              powerOut: r3_b0,
              wireRef: 'شيت 4 و 8: كابل الشمال طرف 3 عبر دايود → جلاند #10 → X1.I0.3 → PLC I0.3',
              description: 'يأتي +24V عند تحويل سلكتور أي ستيشن (1–8) إلى وضع HELP.',
              liveValueText: d.ins[3] ? 'TRUE' : 'FALSE',
            },
            {
              id: 'r3-m101',
              col: 6,
              kind: 'COIL',
              address: 'M10.1',
              symbol: 'HELP_ANY',
              subLabel: 'بدء تايمر 5s',
              active: r3_out,
              powerIn: r3_out,
              powerOut: r3_out,
              wireRef: 'ذاكرة داخلية M10.1 تشغّل تايمر T1 (TON 5s) وفلاش اللمبة الصفراء Q0.4',
              description: 'يشير إلى أن عاملاً على الأقل طلب مساعدة ويبدأ عدّ مهلة الـ 5 ثواني.',
              liveValueText: r3_out ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 1,
          splitFromCol: 0,
          mergeAtCol: 2,
          tailEnergized: r3_b1,
          elements: [
            {
              id: 'r3-i06',
              col: 1,
              kind: 'NO',
              address: 'I0.6',
              symbol: 'HELP_RIGHT',
              subLabel: 'شيت 9 · طرف 3 (9–16)',
              active: d.ins[6],
              powerIn: rail,
              powerOut: r3_b1,
              wireRef: 'شيت 4 و 9: كابل اليمين طرف 3 عبر دايود → جلاند #11 → X1.I0.6 → PLC I0.6',
              description: 'يأتي +24V عند تحويل سلكتور أي ستيشن (9–16) إلى وضع HELP.',
              liveValueText: d.ins[6] ? 'TRUE' : 'FALSE',
            },
          ],
        },
      ],
    },
    {
      num: '004',
      section: 'TIMER',
      titleAr: 'تايمر تأخير التوقف عند HELP (5 ثواني)',
      comment: 'TON T1 delays conveyor stop for 5.0 seconds while HELP is active',
      railLive: rail,
      outputEnergized: r4_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: r4_out,
          elements: [
            {
              id: 'r4-m101',
              col: 1,
              kind: 'NO',
              address: 'M10.1',
              symbol: 'HELP_ANY',
              subLabel: 'Timer Enable',
              active: r4_in,
              powerIn: rail,
              powerOut: r4_in,
              wireRef: 'من Network 003 — إشارة طلب المساعدة المجمّعة',
              description: 'طالما M10.1 = TRUE يستمر التايمر T1 في العد حتى 5.0 ثانية.',
              liveValueText: r4_in ? 'TRUE' : 'FALSE',
            },
            {
              id: 'r4-ton',
              col: 2,
              colSpan: 2,
              kind: 'BLOCK',
              blockType: 'TON · T1 (IEC_TIMER)',
              address: 'T1 / DB_TON_HELP',
              symbol: 'TON_HELP_5S',
              active: r4_out,
              powerIn: r4_in,
              powerOut: r4_out,
              wireRef: 'تايمر برمجي داخلي داخل OB1 — زمن الضبط PT = T#5s',
              description: 'تأخير إيقاف السير لمدة 5 ثواني عند تفعيل HELP قبل فصل التشغيل.',
              liveValueText: `ET=${helpEtSec.toFixed(1)}s / PT=5.0s · Q=${r4_out ? 'TRUE' : 'FALSE'}`,
              blockRows: [
                { label: 'IN', value: r4_in ? 'TRUE' : 'FALSE', highlight: r4_in },
                { label: 'PT', value: 'T#5.0s' },
                { label: 'ET', value: `${helpEtSec.toFixed(1)}s`, highlight: r4_in && !r4_out },
                { label: 'Q', value: r4_out ? 'TRUE' : 'FALSE', highlight: r4_out },
              ],
            },
            {
              id: 'r4-m102',
              col: 6,
              kind: 'COIL',
              address: 'M10.2',
              symbol: 'HELP_STOP',
              subLabel: 'Elapsed ≥ 5s',
              active: r4_out,
              powerIn: r4_out,
              powerOut: r4_out,
              wireRef: 'ذاكرة داخلية M10.2 تدخل على مانع التشغيل في Network 005',
              description: 'بعد مرور 5 ثواني كاملة على HELP يتفعل M10.2 لإيقاف السير.',
              liveValueText: r4_out ? 'TRUE' : 'FALSE',
            },
          ],
        },
      ],
    },
    {
      num: '005',
      section: 'INTERLOCK',
      titleAr: 'تجميع شروط منع التشغيل (Interlocks)',
      comment: 'Motor overtemp, any station STOP, or 5s HELP timeout inhibits conveyor run',
      railLive: rail,
      outputEnergized: r5_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: r5_out,
          elements: [
            {
              id: 'r5-i01',
              col: 1,
              kind: 'NO',
              address: 'I0.1',
              symbol: 'MOT_HOT',
              subLabel: 'حرارة الموتور',
              active: motorHot,
              powerIn: rail,
              powerOut: r5_b0,
              wireRef: 'مدخل PLC I0.1 — حساس الثيرموستور / الأوفرلود الحراري للموتور',
              description: 'يفصل التشغيل فوراً لحماية الموتور عند ارتفاع درجة الحرارة.',
              liveValueText: motorHot ? 'TRUE (سخونة)' : 'FALSE (طبيعي)',
            },
            {
              id: 'r5-m103',
              col: 6,
              kind: 'COIL',
              address: 'M10.3',
              symbol: 'RUN_INHIBIT',
              subLabel: 'Block V20 Run',
              active: r5_out,
              powerIn: r5_out,
              powerOut: r5_out,
              wireRef: 'ذاكرة داخلية M10.3 تفتح كونتاكت NC في Network 006 لإيقاف Q0.1',
              description: 'عندما تكون TRUE تمنع تفعيل ريلاي تشغيل الإنفرتر Q0.1.',
              liveValueText: r5_out ? 'TRUE (منع)' : 'FALSE (مسموح)',
            },
          ],
        },
        {
          rowIndex: 1,
          splitFromCol: 0,
          mergeAtCol: 2,
          tailEnergized: r5_b1,
          elements: [
            {
              id: 'r5-i04',
              col: 1,
              kind: 'NO',
              address: 'I0.4',
              symbol: 'STOP_LEFT',
              subLabel: 'شيت 8 · طرف 4 (1–8)',
              active: d.ins[4],
              powerIn: rail,
              powerOut: r5_b1,
              wireRef: 'شيت 4 و 8: كابل الشمال طرف 4 → جلاند #10 → X1.I0.4 → PLC I0.4',
              description: 'إيقاف فوري للخط عند تحويل سلكتور أي ستيشن أيسر لوضع STOP.',
              liveValueText: d.ins[4] ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 2,
          splitFromCol: 0,
          mergeAtCol: 2,
          tailEnergized: r5_b2,
          elements: [
            {
              id: 'r5-i07',
              col: 1,
              kind: 'NO',
              address: 'I0.7',
              symbol: 'STOP_RIGHT',
              subLabel: 'شيت 9 · طرف 4 (9–16)',
              active: d.ins[7],
              powerIn: rail,
              powerOut: r5_b2,
              wireRef: 'شيت 4 و 9: كابل اليمين طرف 4 → جلاند #11 → X1.I0.7 → PLC I0.7',
              description: 'إيقاف فوري للخط عند تحويل سلكتور أي ستيشن أيمن لوضع STOP.',
              liveValueText: d.ins[7] ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 3,
          splitFromCol: 0,
          mergeAtCol: 2,
          tailEnergized: r5_b3,
          elements: [
            {
              id: 'r5-m102',
              col: 1,
              kind: 'NO',
              address: 'M10.2',
              symbol: 'HELP_STOP',
              subLabel: 'انتهاء مهلة 5s',
              active: d.hs,
              powerIn: rail,
              powerOut: r5_b3,
              wireRef: 'خرج تايمر T1 في Network 004',
              description: 'يوقف الخط بعد استمرار طلب المساعدة 5 ثواني متواصلة.',
              liveValueText: d.hs ? 'TRUE' : 'FALSE',
            },
          ],
        },
      ],
    },
    {
      num: '006',
      section: 'RUN',
      titleAr: 'أمر تشغيل ريلاي الإنفرتر R2 (SINAMICS V20)',
      comment: 'Hardware-latched 2K1 (2S1.3 + K1.13-14, Sheet 2) feeds I0.0 + NC M10.3 → Q0.1 (R2 → V20 8↔13)',
      railLive: rail,
      outputEnergized: r6_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: r6_p2,
          elements: [
            {
              id: 'r6-i00',
              col: 1,
              kind: 'NO',
              address: 'I0.0',
              symbol: '2K1_MOTOR_RUN',
              subLabel: 'شيت 4 · K1.T2→I0.0',
              active: d.ins[0],
              powerIn: rail,
              powerOut: r6_p1,
              wireRef: 'شيت 2 و 4: تثبيت 2K1 هاردوير عبر 2S1.3 و K1(13-14)، وقطب K1(L2→T2) يبعث +24V إلى PLC I0.0',
              description: 'يؤكد للـ PLC أن سلسلة الأمان مغلقة وكونتاكتور 2K1 لاقط ومثبّت هاردوير وموصل 220V للإنفرتر.',
              liveValueText: d.ins[0] ? 'TRUE' : 'FALSE',
            },
            {
              id: 'r6-inh',
              col: 2,
              kind: 'NC',
              address: 'M10.3',
              symbol: 'RUN_INHIBIT',
              subLabel: 'بدون مانع تشغيل',
              active: !runInhibit,
              powerIn: r6_p1,
              powerOut: r6_p2,
              wireRef: 'كونتاكت مغلق NC من Network 005 — يفتح عند الحرارة I0.1 أو STOP أو HELP 5s',
              description: 'يسمح بمرور الإشارة فقط في غياب أي مانع تشغيل.',
              liveValueText: runInhibit ? 'OPEN (مانع نشط)' : 'CLOSED (سليم)',
            },
            {
              id: 'r6-q01',
              col: 6,
              kind: 'COIL',
              address: 'Q0.1',
              symbol: 'R2_DRIVE_RUN',
              subLabel: 'R2 (أطراف 8↔13)',
              active: r6_out,
              powerIn: r6_p2,
              powerOut: r6_out,
              wireRef: 'شيت 1 و 5: مخرج Q0.1 (مشترك هاردوير 1L) → ملف R2 (A1) → تلامس R2 (11-14) يقفل 8↔13 في V20',
              description: 'يشغّل ريلاي R2 الذي يغلق أمر التشغيل DI1 على إنفرتر SINAMICS V20 (مع كوبري 14↔12).',
              liveValueText: r6_out ? 'ON (24V)' : 'OFF (0V)',
            },
          ],
        },
      ],
    },
    {
      num: '007',
      section: 'ANALOG',
      titleAr: 'تحويل زمن الدورة Task time عكسياً إلى 0–10V (SB 1232 AQ)',
      comment: 'NORM_X (0.50..5.00 MIN) + Inverse SCALE_X (27648..2765) → QW80 (lower Task time = faster V20)',
      railLive: rail,
      outputEnergized: r7_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: r7_en,
          elements: [
            {
              id: 'r7-q01',
              col: 1,
              kind: 'NO',
              address: 'Q0.1',
              symbol: 'R2_V20_RUN',
              subLabel: 'Enable Analog',
              active: d.qs[1],
              powerIn: rail,
              powerOut: r7_en,
              wireRef: 'يخرج الجهد الأنالوج فقط أثناء تفعيل أمر التشغيل Q0.1',
              description: 'عند توقف Q0.1 يتم تصفير خرج الأنالوج QW80 إلى 0V.',
              liveValueText: d.qs[1] ? 'TRUE' : 'FALSE',
            },
            {
              id: 'r7-norm',
              col: 2,
              colSpan: 2,
              kind: 'BLOCK',
              blockType: 'NORM_X (Real)',
              address: 'DB1.Task_Time',
              symbol: '0.50..5.00 MIN → 0..1',
              active: r7_en,
              powerIn: r7_en,
              powerOut: r7_en,
              wireRef: 'قيمة Task time (بالدقائق) القادمة من شاشة KTP400 عبر PROFINET',
              description: 'يحوّل زمن الدورة (0.50 إلى 5.00 دقائق) إلى نسبة معيارية بين 0.0 و 1.0.',
              liveValueText: `VAL=${taskMin.toFixed(2)} MIN → OUT=${normVal.toFixed(2)}`,
              blockRows: [
                { label: 'MIN / MAX', value: '0.50 / 5.00m' },
                { label: 'VALUE', value: `${taskMin.toFixed(2)} MIN`, highlight: r7_en },
                { label: 'OUT', value: normVal.toFixed(2), highlight: r7_en },
              ],
            },
            {
              id: 'r7-scale',
              col: 4,
              colSpan: 2,
              kind: 'BLOCK',
              blockType: 'SCALE_X (عكسي) → QW80',
              address: 'QW80 (SB 1232 AQ · X19)',
              symbol: '27648..2765 → 10..1V',
              active: r7_out,
              powerIn: r7_en,
              powerOut: r7_out,
              wireRef: 'شيت 1 و 5: كارت SB 1232 AQ روزتة X19 — طرف AQ0 (سلك 2 → V20 AI1) وطرف 0M (سلك 5 → V20 0V)',
              description: 'تحويل عكسي: MIN=27648 (10V عند 0.50 MIN) و MAX=2765 (1V عند 5.00 MIN) — كلما قلّ الوقت زادت السرعة.',
              liveValueText: `${d.aqRaw} (${d.aqVolts.toFixed(2)}V · ${s.iv.hz.toFixed(1)}Hz)`,
              blockRows: [
                { label: 'MIN / MAX', value: '27648 / 2765' },
                { label: 'RAW / V', value: `${d.aqRaw} · ${d.aqVolts.toFixed(1)}V`, highlight: r7_out },
                { label: 'V20', value: `${s.iv.hz.toFixed(1)} Hz`, highlight: s.iv.hz > 0.3 },
              ],
            },
            {
              id: 'r7-qw80',
              col: 6,
              kind: 'COIL',
              address: 'QW80',
              symbol: 'SB1232_AQ0_SPD',
              subLabel: `${d.aqVolts.toFixed(1)}V (X19 · 2/5)`,
              active: r7_out,
              powerIn: r7_out,
              powerOut: r7_out,
              wireRef: 'شيت 1 و 5: كارت SB 1232 AQ (6ES7 232-4HA30-0XB0) روزتة X19 → طرف 2 و 5 في الإنفرتر V20',
              description: 'الخرج التناظري الفعلي 0–10V على كارت SB 1232 AQ المتصل بالإنفرتر SINAMICS V20.',
              liveValueText: `${d.aqVolts.toFixed(2)}V (${d.aqRaw})`,
            },
          ],
        },
      ],
    },
    {
      num: '008',
      section: 'COUNTER',
      titleAr: 'عدّاد الإنتاج الصاعد CTU (ليميت سويتش I0.2)',
      comment: 'Roller limit switch I0.2 feeds CTU CU directly (IEC CTU detects rising edge internally)',
      railLive: rail,
      outputEnergized: rail && s.count >= s.tgt,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: rail && s.count >= s.tgt,
          elements: [
            {
              id: 'r8-i02',
              col: 1,
              kind: 'NO',
              address: 'I0.2',
              symbol: 'CNT_LIMIT_SW',
              subLabel: 'ليميت سويتش العدّاد',
              active: d.ins[2],
              powerIn: rail,
              powerOut: r8_cu,
              wireRef: 'شيت 4: ليميت سويتش أفقي بذراع وعجلة عبر جلاند #7 → X1.I0.2 → PLC I0.2',
              description: 'يدخل مباشرة على مدخل CU في عدّاد CTU (العدّاد يكتشف الحافة الصاعدة داخلياً في سيمنز).',
              liveValueText: d.ins[2] ? 'TRUE (نبضة)' : 'FALSE',
            },
            {
              id: 'r8-ctu',
              col: 2,
              colSpan: 2,
              kind: 'BLOCK',
              blockType: 'CTU · C1 (IEC_COUNTER)',
              address: 'C1 / DB1.Actual',
              symbol: 'PROD_COUNTER',
              active: rail && s.count >= s.tgt,
              powerIn: r8_cu,
              powerOut: rail && s.count >= s.tgt,
              wireRef: 'عدّاد الإنتاج المعروض في شاشة 02_Target بحقل Actul على شاشة KTP400',
              description: 'يعدّ القطع المنتجة مقارنة بالتارجت PV، ويُصفّر عبر زر Reset Target (M3.0) في شاشة المشرف.',
              liveValueText: `CV=${s.count} / PV=${s.tgt}`,
              blockRows: [
                { label: 'CU', value: d.ins[2] ? '↑ PULSE' : 'FALSE', highlight: d.ins[2] },
                { label: 'R (M3.0)', value: 'Reset Target' },
                { label: 'PV (Tgt)', value: `${s.tgt}` },
                { label: 'CV (Act)', value: `${s.count}`, highlight: s.count > 0 },
              ],
            },
            {
              id: 'r8-done',
              col: 6,
              kind: 'COIL',
              address: 'M10.4',
              symbol: 'TARGET_REACHED',
              subLabel: `CV ≥ ${s.tgt}`,
              active: rail && s.count >= s.tgt,
              powerIn: rail && s.count >= s.tgt,
              powerOut: rail && s.count >= s.tgt,
              wireRef: 'علم داخلي يرتفع عند وصول الإنتاج الفعلي للهدف المطلوب',
              description: 'يصبح TRUE عندما يبلغ العدد الفعلي التارجت المحدد في الشاشة.',
              liveValueText: s.count >= s.tgt ? 'TRUE (اكتمل)' : `FALSE (${s.count}/${s.tgt})`,
            },
          ],
        },
      ],
    },
    {
      num: '009',
      section: 'MATH',
      titleAr: 'حساب الفرق عن التارجت (Actual − Target)',
      comment: 'Continuous subtraction (M1.2 AlwaysTRUE) updates DB1.Difference on HMI 02_Target',
      railLive: rail,
      outputEnergized: r9_en,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: r9_en,
          elements: [
            {
              id: 'r9-en',
              col: 1,
              kind: 'NO',
              address: 'M1.2',
              symbol: 'AlwaysTRUE',
              subLabel: 'System MB1',
              active: rail,
              powerIn: rail,
              powerOut: r9_en,
              wireRef: 'System Memory Bit M1.2 (AlwaysTRUE) — تنفيذ مستمر كل دورة Scan في OB1',
              description: 'حساب مستمر للفرق بين الفعلي والتارجت وتحديث DB1.Difference.',
              liveValueText: rail ? 'TRUE' : 'FALSE',
            },
            {
              id: 'r9-sub',
              col: 2,
              colSpan: 2,
              kind: 'BLOCK',
              blockType: 'SUB (Int)',
              address: 'DB1.Difference',
              symbol: 'Actual − Target',
              active: r9_en,
              powerIn: r9_en,
              powerOut: r9_en,
              wireRef: 'يُرسل عبر PROFINET إلى حقل Diffrence في شاشة 02_Target (KTP400)',
              description: 'ناتج طرح التارجت من الإنتاج الفعلي (سالب: المتبقي، موجب: الفائض).',
              liveValueText: `${s.count} - ${s.tgt} = ${diff >= 0 ? `+${diff}` : diff}`,
              blockRows: [
                { label: 'IN1 (Act)', value: `${s.count}` },
                { label: 'IN2 (Tgt)', value: `${s.tgt}` },
                { label: 'OUT', value: diff >= 0 ? `+${diff}` : `${diff}`, highlight: true },
              ],
            },
            {
              id: 'r9-out',
              col: 6,
              kind: 'COIL',
              address: 'DB1.Diff',
              symbol: 'HMI_DIFF_OUT',
              subLabel: diff >= 0 ? `+${diff}` : `${diff}`,
              active: r9_en,
              powerIn: r9_en,
              powerOut: r9_en,
              wireRef: 'متغير DB1.Difference المرتبط بحقل Diffrence في شاشة 02_Target',
              description: 'قيمة الفرق المحسوبة (Actul − Target) على شاشة KTP400.',
              liveValueText: diff >= 0 ? `+${diff}` : `${diff}`,
            },
          ],
        },
      ],
    },
    {
      num: '010',
      section: 'CLOCK',
      titleAr: 'نبضة الفلاش الدورية 1Hz (Clock MB0: M0.5)',
      comment: 'Clock Memory Byte MB0 bit M0.5 (Clock_1Hz · 500ms) drives shared flasher M10.5',
      railLive: rail,
      outputEnergized: r10_out,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: r10_out,
          elements: [
            {
              id: 'r10-clk',
              col: 1,
              kind: 'NO',
              address: 'M0.5',
              symbol: 'Clock_1Hz',
              subLabel: 'Clock MB0 · 500ms',
              active: pulse,
              powerIn: rail,
              powerOut: r10_out,
              wireRef: 'Clock Memory Byte MB0 (بت M0.5 = 1Hz) مفعّل في CPU 1215C Hardware Config',
              description: 'بت الساعة القياسي 1Hz في S7-1200 (نصف ثانية ON ونصف ثانية OFF).',
              liveValueText: pulse ? 'HIGH (1)' : 'LOW (0)',
            },
            {
              id: 'r10-m105',
              col: 6,
              kind: 'COIL',
              address: 'M10.5',
              symbol: 'BLINK_1HZ',
              subLabel: 'Flasher Pulse',
              active: r10_out,
              powerIn: r10_out,
              powerOut: r10_out,
              wireRef: 'نبضة الفلاش الموحدة المستخدمة في Networks 011 و 012',
              description: 'نبضة الفلاش المشتركة لعمود الإشارة ولمبات الجانبين.',
              liveValueText: r10_out ? 'ON' : 'OFF',
            },
          ],
        },
      ],
    },
    {
      num: '011',
      section: 'TOWER',
      titleAr: 'عمود الإشارة الضوئي (أحمر / أخضر / أصفر)',
      comment: 'Q0.2 RED flashes on M10.0 (NC I0.0 | I0.1 | I0.5 | I1.0) · Q0.3 GRN steady on Q0.1 & NC HELP · Q0.4 YEL flashes on HELP/STOP & NC M10.0',
      railLive: rail,
      outputEnergized: d.qs[2] || d.qs[3] || d.qs[4],
      branches: [
        {
          rowIndex: 0,
          tailEnergized: r11_red_p2,
          elements: [
            {
              id: 'r11-emg',
              col: 1,
              kind: 'NO',
              address: 'M10.0',
              symbol: 'EMG_ACTIVE',
              subLabel: 'حبل/طوارئ/سخونة',
              active: emgPlc,
              powerIn: rail,
              powerOut: r11_red_p1,
              wireRef: 'فرع اللمبة الحمراء — يتفعل عند M10.0 (NC I0.0 أو I0.1 أو I0.5 أو I1.0)',
              description: 'يشغّل اللمبة الحمراء بشكل متقطع مع نبضة M10.5 عند أي طوارئ أو حبل أو فصل سلسلة الأمان أو سخونية موتور.',
              liveValueText: emgPlc ? 'TRUE' : 'FALSE',
            },
            {
              id: 'r11-blk1',
              col: 2,
              kind: 'NO',
              address: 'M10.5',
              symbol: 'BLINK_1HZ',
              subLabel: 'فلاش 1Hz (M0.5)',
              active: pulse,
              powerIn: r11_red_p1,
              powerOut: r11_red_p2,
              wireRef: 'نبضة 500ms من Network 010',
              description: 'يجعل اللمبة الحمراء تومض للفت الانتباه الفوري.',
              liveValueText: pulse ? 'HIGH' : 'LOW',
            },
            {
              id: 'r11-q02',
              col: 6,
              kind: 'COIL',
              address: 'Q0.2',
              symbol: 'LAMP_RED',
              subLabel: '5H3 طرف 19 (مباشر)',
              active: d.qs[2],
              powerIn: r11_red_p2,
              powerOut: d.qs[2],
              wireRef: 'شيت 5: مخرج PLC Q0.2 مباشر بدون ريليه → X1.Q0.2 → جلاند #9 → لمبة البرج الحمراء 5H3 (طرف 19)',
              description: 'تومض أحمر عند فصل سلسلة الأمان/الحبل (I0.0=0) أو سخونية الموتور (I0.1) أو طوارئ الستيشنات (I0.5/I1.0).',
              liveValueText: d.qs[2] ? 'ON' : 'OFF',
            },
          ],
        },
        {
          rowIndex: 1,
          splitFromCol: 0,
          tailEnergized: r11_grn_p2,
          elements: [
            {
              id: 'r11-run',
              col: 1,
              kind: 'NO',
              address: 'Q0.1',
              symbol: 'R2_V20_RUN',
              subLabel: 'الخط شغّال',
              active: d.qs[1],
              powerIn: rail,
              powerOut: r11_grn_p1,
              wireRef: 'مخرج أمر تشغيل الإنفرتر Q0.1 من Network 006',
              description: 'يضيء الأخضر ثابتاً عند تشغيل الخط بدون أي طلب مساعدة.',
              liveValueText: d.qs[1] ? 'TRUE' : 'FALSE',
            },
            {
              id: 'r11-nowarn',
              col: 2,
              kind: 'NC',
              address: 'M10.1',
              symbol: 'NO_HELP',
              subLabel: 'بدون HELP',
              active: !helpAny,
              powerIn: r11_grn_p1,
              powerOut: r11_grn_p2,
              wireRef: 'يطفئ الأخضر فور ظهور طلب مساعدة HELP (I0.3 أو I0.6)',
              description: 'يضمن ألا يضيء الأخضر أثناء طلب المساعدة.',
              liveValueText: !helpAny ? 'CLOSED' : 'OPEN',
            },
            {
              id: 'r11-q03',
              col: 6,
              kind: 'COIL',
              address: 'Q0.3',
              symbol: 'LAMP_GRN',
              subLabel: '5H4.1 طرف 20 (مباشر)',
              active: d.qs[3],
              powerIn: r11_grn_p2,
              powerOut: d.qs[3],
              wireRef: 'شيت 5: مخرج PLC Q0.3 مباشر بدون ريليه → X1.Q0.3 → جلاند #9 → لمبة البرج الخضراء 5H4.1 (طرف 20)',
              description: 'إضاءة خضراء ثابتة أثناء التشغيل الطبيعي للكاروسيل.',
              liveValueText: d.qs[3] ? 'ON' : 'OFF',
            },
          ],
        },
        {
          rowIndex: 2,
          splitFromCol: 0,
          tailEnergized: r11_yel_en,
          elements: [
            {
              id: 'r11-yel-warn',
              col: 1,
              kind: 'NO',
              address: 'HELP/STOP',
              symbol: 'I0.3|6|4|7',
              subLabel: 'تحذير ستيشن',
              active: yelWarn,
              powerIn: rail,
              powerOut: r11_yel_p1,
              wireRef: 'توازي مداخل التحذير HELP (I0.3/I0.6) و STOP (I0.4/I0.7)',
              description: 'حالة واحدة واضحة للمبة الصفراء: طلب مساعدة HELP أو إيقاف STOP من أي ستيشن.',
              liveValueText: yelWarn ? 'TRUE' : 'FALSE',
            },
            {
              id: 'r11-yel-noemg',
              col: 2,
              kind: 'NC',
              address: 'M10.0',
              symbol: 'NO_RED_FLT',
              subLabel: 'بدون عطل أحمر',
              active: !emgPlc,
              powerIn: r11_yel_p1,
              powerOut: r11_yel_p2,
              wireRef: 'يعطي الأولوية للمبة الحمراء Q0.2 عند أي طوارئ أو فصل K1 أو سخونية موتور',
              description: 'يمنع تداخل الصفراء مع الحمراء أثناء الطوارئ أو سخونية الموتور.',
              liveValueText: !emgPlc ? 'CLOSED' : 'OPEN',
            },
            {
              id: 'r11-yel-blk',
              col: 3,
              kind: 'NO',
              address: 'M10.5',
              symbol: 'BLINK_1HZ',
              subLabel: 'فلاش 1Hz (M0.5)',
              active: pulse,
              powerIn: r11_yel_p2,
              powerOut: r11_yel_en,
              wireRef: 'نبضة 500ms من Network 010',
              description: 'يجعل اللمبة الصفراء تومض 1Hz عند HELP أو STOP.',
              liveValueText: pulse ? 'HIGH' : 'LOW',
            },
            {
              id: 'r11-q04',
              col: 6,
              kind: 'COIL',
              address: 'Q0.4',
              symbol: 'LAMP_YEL',
              subLabel: '5H4.2 طرف 22 (مباشر)',
              active: d.qs[4],
              powerIn: r11_yel_en,
              powerOut: d.qs[4],
              wireRef: 'شيت 5: مخرج PLC Q0.4 مباشر بدون ريليه → X1.Q0.4 → جلاند #9 → لمبة البرج الصفراء 5H4.2 (طرف 22)',
              description: 'تومض أصفر 1Hz عند طلب مساعدة HELP أو STOP من أي ستيشن (بشرط عدم وجود عطل أحمر).',
              liveValueText: d.qs[4] ? 'ON' : 'OFF',
            },
          ],
        },
      ],
    },
    {
      num: '012',
      section: 'SIDES',
      titleAr: 'ريليهات تنبيه الجانبين (يمين Q0.5 · شمال Q0.6)',
      comment: 'Right (I0.6|I0.7|I1.0)+M10.5 → Q0.5 (R3 wire 23) · Left (I0.3|I0.4|I0.5)+M10.5 → Q0.6 (R4 wire 24)',
      railLive: rail,
      outputEnergized: d.qs[5] || d.qs[6],
      branches: [
        // Right Side (rows 0..2 -> Q0.5)
        {
          rowIndex: 0,
          tailEnergized: r12_r_out,
          elements: [
            {
              id: 'r12-i06',
              col: 1,
              kind: 'NO',
              address: 'I0.6',
              symbol: 'HELP_RIGHT',
              subLabel: 'شيت 9 · طرف 3 (9–16)',
              active: d.ins[6],
              powerIn: rail,
              powerOut: r12_r_b0,
              wireRef: 'شيت 4 و 9: كابل اليمين طرف 3 → X1.I0.6 (مساعدة الجانب الأيمن)',
              description: 'يفعّل فلاش ريلاي R3 للجانب الأيمن عند طلب مساعدة من ستيشن 9–16.',
              liveValueText: d.ins[6] ? 'TRUE' : 'FALSE',
            },
            {
              id: 'r12-blk-r',
              col: 2,
              kind: 'NO',
              address: 'M10.5',
              symbol: 'BLINK_1HZ',
              subLabel: 'فلاش 1Hz (M0.5)',
              active: pulse,
              powerIn: r12_r_any,
              powerOut: r12_r_out,
              wireRef: 'نبضة الفلاش 1Hz من Network 010',
              description: 'تفعيل فلاش تنبيه الجانب الأيمن.',
              liveValueText: pulse ? 'HIGH' : 'LOW',
            },
            {
              id: 'r12-q05',
              col: 6,
              kind: 'COIL',
              address: 'Q0.5',
              symbol: 'R3_RIGHT',
              subLabel: 'R3 → سلك 23 (024V)',
              active: d.qs[5],
              powerIn: r12_r_out,
              powerOut: d.qs[5],
              wireRef: 'شيت 2 و 5 و 9: Q0.5 (مشترك هاردوير 2L) → ملف R3 → يقطع/يوصل 024V على سلك 23 للمبة البرج اليمين 2H6 ولمبات 9H6',
              description: 'يشغّل فلاش لمبة البرج اليمين ولمبة الستيشن المطلوب بالجانب الأيمن.',
              liveValueText: d.qs[5] ? 'ON' : 'OFF',
            },
          ],
        },
        {
          rowIndex: 1,
          splitFromCol: 0,
          mergeAtCol: 2,
          mergeToRowIndex: 0,
          tailEnergized: r12_r_b1,
          elements: [
            {
              id: 'r12-i07',
              col: 1,
              kind: 'NO',
              address: 'I0.7',
              symbol: 'STOP_RIGHT',
              subLabel: 'شيت 9 · طرف 4 (9–16)',
              active: d.ins[7],
              powerIn: rail,
              powerOut: r12_r_b1,
              wireRef: 'شيت 4 و 9: كابل اليمين طرف 4 → X1.I0.7 (إيقاف الجانب الأيمن)',
              description: 'يفعّل فلاش ريلاي R3 للجانب الأيمن عند تفعيل STOP من ستيشن 9–16.',
              liveValueText: d.ins[7] ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 2,
          splitFromCol: 0,
          mergeAtCol: 2,
          mergeToRowIndex: 0,
          tailEnergized: r12_r_b2,
          elements: [
            {
              id: 'r12-i10',
              col: 1,
              kind: 'NO',
              address: 'I1.0',
              symbol: 'ES_RIGHT',
              subLabel: 'شيت 9 · طرف 5 (9–16)',
              active: d.ins[8],
              powerIn: rail,
              powerOut: r12_r_b2,
              wireRef: 'شيت 4 و 9: كابل اليمين طرف 5 → X1.I1.0 (طوارئ الجانب الأيمن)',
              description: 'يفعّل فلاش ريلاي R3 للجانب الأيمن عند الضغط على طوارئ ستيشن 9–16.',
              liveValueText: d.ins[8] ? 'TRUE' : 'FALSE',
            },
          ],
        },
        // Left Side (rows 3..5 -> Q0.6)
        {
          rowIndex: 3,
          splitFromCol: 0,
          tailEnergized: r12_l_out,
          elements: [
            {
              id: 'r12-i03',
              col: 1,
              kind: 'NO',
              address: 'I0.3',
              symbol: 'HELP_LEFT',
              subLabel: 'شيت 8 · طرف 3 (1–8)',
              active: d.ins[3],
              powerIn: rail,
              powerOut: r12_l_b0,
              wireRef: 'شيت 4 و 8: كابل الشمال طرف 3 → X1.I0.3 (مساعدة الجانب الأيسر)',
              description: 'يفعّل فلاش ريلاي R4 للجانب الأيسر عند طلب مساعدة من ستيشن 1–8.',
              liveValueText: d.ins[3] ? 'TRUE' : 'FALSE',
            },
            {
              id: 'r12-blk-l',
              col: 2,
              kind: 'NO',
              address: 'M10.5',
              symbol: 'BLINK_1HZ',
              subLabel: 'فلاش 1Hz (M0.5)',
              active: pulse,
              powerIn: r12_l_any,
              powerOut: r12_l_out,
              wireRef: 'نبضة الفلاش 1Hz من Network 010',
              description: 'تفعيل فلاش تنبيه الجانب الأيسر.',
              liveValueText: pulse ? 'HIGH' : 'LOW',
            },
            {
              id: 'r12-q06',
              col: 6,
              kind: 'COIL',
              address: 'Q0.6',
              symbol: 'R4_LEFT',
              subLabel: 'R4 → سلك 24 (024V)',
              active: d.qs[6],
              powerIn: r12_l_out,
              powerOut: d.qs[6],
              wireRef: 'شيت 2 و 5 و 8: Q0.6 (مشترك هاردوير 2L) → ملف R4 → يقطع/يوصل 024V على سلك 24 للمبة البرج الشمال 2H7 ولمبات 8H6',
              description: 'يشغّل فلاش لمبة البرج الشمال ولمبة الستيشن المطلوب بالجانب الأيسر.',
              liveValueText: d.qs[6] ? 'ON' : 'OFF',
            },
          ],
        },
        {
          rowIndex: 4,
          splitFromCol: 0,
          mergeAtCol: 2,
          mergeToRowIndex: 3,
          tailEnergized: r12_l_b1,
          elements: [
            {
              id: 'r12-i04',
              col: 1,
              kind: 'NO',
              address: 'I0.4',
              symbol: 'STOP_LEFT',
              subLabel: 'شيت 8 · طرف 4 (1–8)',
              active: d.ins[4],
              powerIn: rail,
              powerOut: r12_l_b1,
              wireRef: 'شيت 4 و 8: كابل الشمال طرف 4 → X1.I0.4 (إيقاف الجانب الأيسر)',
              description: 'يفعّل فلاش ريلاي R4 للجانب الأيسر عند تفعيل STOP من ستيشن 1–8.',
              liveValueText: d.ins[4] ? 'TRUE' : 'FALSE',
            },
          ],
        },
        {
          rowIndex: 5,
          splitFromCol: 0,
          mergeAtCol: 2,
          mergeToRowIndex: 3,
          tailEnergized: r12_l_b2,
          elements: [
            {
              id: 'r12-i05',
              col: 1,
              kind: 'NO',
              address: 'I0.5',
              symbol: 'ES_LEFT',
              subLabel: 'شيت 8 · طرف 5 (1–8)',
              active: d.ins[5],
              powerIn: rail,
              powerOut: r12_l_b2,
              wireRef: 'شيت 4 و 8: كابل الشمال طرف 5 → X1.I0.5 (طوارئ الجانب الأيسر)',
              description: 'يفعّل فلاش ريلاي R4 للجانب الأيسر عند الضغط على طوارئ ستيشن 1–8.',
              liveValueText: d.ins[5] ? 'TRUE' : 'FALSE',
            },
          ],
        },
      ],
    },
    {
      num: '013',
      section: 'ALARM',
      titleAr: 'سارينة / جرس التنبيه عند بدء أو توقف الخط (3 ثواني)',
      comment: 'TP T2 generates a 3.0s audible pulse on Q0.7 whenever conveyor RUN state toggles',
      railLive: rail,
      outputEnergized: d.qs[7],
      branches: [
        {
          rowIndex: 0,
          tailEnergized: d.qs[7],
          elements: [
            {
              id: 'r13-edge',
              col: 1,
              kind: 'PN',
              address: 'Q0.1',
              symbol: 'RUN_EDGE',
              subLabel: 'تغيّر التشغيل ↑↓',
              active: s.bell > 0,
              powerIn: rail,
              powerOut: r13_in,
              wireRef: 'كاشف جبهة صاعدة/هابطة (P_TRIG || N_TRIG) على حالة تشغيل Q0.1',
              description: 'يعطي نبضة تشغيل للتايمر TP في كل مرة يبدأ فيها الخط أو يتوقف لتنبيه العمال.',
              liveValueText: s.bell > 0 ? 'TRIGGERED' : 'IDLE',
            },
            {
              id: 'r13-tp',
              col: 2,
              colSpan: 2,
              kind: 'BLOCK',
              blockType: 'TP · T2 (PULSE_TIMER)',
              address: 'T2 / DB_TP_BELL',
              symbol: 'TP_BELL_3S',
              active: d.qs[7],
              powerIn: r13_in,
              powerOut: d.qs[7],
              wireRef: 'تايمر نبضة 3.0 ثانية داخل OB1',
              description: 'يبقي جرس التنبيه Q0.7 مفعّلاً لمدة 3 ثواني بالضبط ثم يفصله تلقائياً.',
              liveValueText: s.bell > 0 ? `ET=${bellEtSec.toFixed(1)}s / PT=3.0s` : 'IDLE (PT=3.0s)',
              blockRows: [
                { label: 'PT', value: 'T#3.0s' },
                { label: 'ET', value: `${bellEtSec.toFixed(1)}s`, highlight: s.bell > 0 },
                { label: 'Q', value: d.qs[7] ? 'TRUE' : 'FALSE', highlight: d.qs[7] },
              ],
            },
            {
              id: 'r13-q07',
              col: 6,
              kind: 'COIL',
              address: 'Q0.7',
              symbol: 'BELL_5H7',
              subLabel: '5H7 طرف 21 (مباشر)',
              active: d.qs[7],
              powerIn: d.qs[7],
              powerOut: d.qs[7],
              wireRef: 'شيت 5: مخرج PLC Q0.7 (مشترك هاردوير 2L) → X1.Q0.7 → جلاند #9 → جرس البرج 5H7 (طرف 21)',
              description: 'يصدر صوت تنبيه 3 ثواني عند بداية حركة الكاروسيل أو توقفه.',
              liveValueText: d.qs[7] ? 'ON (رنين)' : 'OFF',
            },
          ],
        },
      ],
    },
    {
      num: '014',
      section: 'FB1 · SM 1221',
      titleAr: 'بلوك فحص كارت التوسعة للستيشنات الـ 16 (I2.0–I3.7)',
      comment: 'User FB1 (DB2) scans SM 1221 IB2/IB3 to log active station ID & downtime seconds',
      railLive: rail,
      outputEnergized: r14_en,
      branches: [
        {
          rowIndex: 0,
          tailEnergized: r14_en,
          elements: [
            {
              id: 'r14-sm',
              col: 1,
              colSpan: 3,
              kind: 'BLOCK',
              blockType: 'FB1 · STATION_SCANNER (DB2)',
              address: 'FB1 / IB2 (I2.0..7) · IB3 (I3.0..7)',
              symbol: 'FB1_STATION_SCANNER',
              active: r14_en,
              powerIn: rail,
              powerOut: r14_en,
              wireRef: 'بلوك مستخدم FB1 يقرأ كارت التوسعة الرقمي SM 1221 (شيت 6 و 7 — سلك مستقل لكل ستيشن)',
              description: 'يحدد رقم الستيشن بالضبط (1–8 على IB2، و 9–16 على IB3) ويعدّ زمن التوقف بالثواني داخل DB2.',
              liveValueText:
                activeStationCount > 0
                  ? `نشط: ${[...leftActiveStations, ...rightActiveStations].map((n) => `ST${n}`).join(', ')}`
                  : 'كل الستيشنات RUN (0 أعطال)',
              blockRows: [
                {
                  label: 'IB2 (1–8)',
                  value: leftActiveStations.length ? leftActiveStations.map((n) => `ST${n}`).join(',') : '0x00 (OK)',
                  highlight: leftActiveStations.length > 0,
                },
                {
                  label: 'IB3 (9–16)',
                  value: rightActiveStations.length ? rightActiveStations.map((n) => `ST${n}`).join(',') : '0x00 (OK)',
                  highlight: rightActiveStations.length > 0,
                },
              ],
            },
            {
              id: 'r14-db2',
              col: 6,
              kind: 'COIL',
              address: 'DB2.ST_LOG',
              symbol: 'PC_ANDON_DB2',
              subLabel: activeStationCount > 0 ? `${activeStationCount} ستيشن` : 'الكل سليم',
              active: r14_en,
              powerIn: r14_en,
              powerOut: r14_en,
              wireRef: 'Instance DB2 تُعرض على شاشة الكمبيوتر عبر Ethernet Switch SW-1',
              description: 'تسجيل زمن توقف كل ستيشن بالثواني وإرساله لشاشة الكمبيوتر.',
              liveValueText: activeStationCount > 0 ? `ACTIVE (${activeStationCount})` : 'IDLE',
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

  const leftBits = Array.from({ length: 8 }, (_, i) => (stPlcSig(s, i).any ? `ST${i + 1}` : null)).filter(Boolean);
  const rightBits = Array.from({ length: 8 }, (_, i) => (stPlcSig(s, i + 8).any ? `ST${i + 9}` : null)).filter(Boolean);

  return [
    // Digital Inputs (I)
    { id: 'i00', address: 'I0.0', symbol: '2K1_MOTOR_RUN', dataType: 'Bool', category: 'I', nameAr: 'حالة تشغيل الموتور / كونتاكتور الطوارئ 2K1', wireRef: 'شيت 2 و 4: قطب K1.T2 (+24V) → PLC I0.0', liveText: d.ins[0] ? 'TRUE' : 'FALSE', isTrue: d.ins[0], rungRefs: ['002', '006'] },
    { id: 'i01', address: 'I0.1', symbol: 'MOT_HOT', dataType: 'Bool', category: 'I', nameAr: 'حرارة الموتور عالية (سويتش حراري NO)', wireRef: 'شيت 4: سويتش حرارة الموتور عبر جلاند #6 → X1.I0.1 → I0.1', liveText: d.ins[1] ? 'TRUE (سخونة)' : 'FALSE', isTrue: d.ins[1], rungRefs: ['002', '005'] },
    { id: 'i02', address: 'I0.2', symbol: 'CNT_LIMIT_SW', dataType: 'Bool', category: 'I', nameAr: 'ليميت سويتش العدّاد (ذراع وعجلة)', wireRef: 'شيت 4: ليميت سويتش العدّاد عبر جلاند #7 → X1.I0.2 → I0.2', liveText: d.ins[2] ? 'TRUE (نبضة)' : 'FALSE', isTrue: d.ins[2], rungRefs: ['008'] },
    { id: 'i03', address: 'I0.3', symbol: 'HELP_LEFT', dataType: 'Bool', category: 'I', nameAr: 'سلكتور مساعدة HELP — ستيشنات الشمال (1–8)', wireRef: 'شيت 4 و 8: كابل الشمال طرف 3 → جلاند #10 → X1.I0.3', liveText: d.ins[3] ? 'TRUE' : 'FALSE', isTrue: d.ins[3], rungRefs: ['003', '011', '012'] },
    { id: 'i04', address: 'I0.4', symbol: 'STOP_LEFT', dataType: 'Bool', category: 'I', nameAr: 'سلكتور وقف STOP — ستيشنات الشمال (1–8)', wireRef: 'شيت 4 و 8: كابل الشمال طرف 4 → جلاند #10 → X1.I0.4', liveText: d.ins[4] ? 'TRUE' : 'FALSE', isTrue: d.ins[4], rungRefs: ['005', '011', '012'] },
    { id: 'i05', address: 'I0.5', symbol: 'ES_LEFT', dataType: 'Bool', category: 'I', nameAr: 'طوارئ ES.Stop — ستيشنات الشمال (1–8)', wireRef: 'شيت 4 و 8: كابل الشمال طرف 5 → جلاند #10 → X1.I0.5', liveText: d.ins[5] ? 'TRUE' : 'FALSE', isTrue: d.ins[5], rungRefs: ['002', '012'] },
    { id: 'i06', address: 'I0.6', symbol: 'HELP_RIGHT', dataType: 'Bool', category: 'I', nameAr: 'سلكتور مساعدة HELP — ستيشنات اليمين (9–16)', wireRef: 'شيت 4 و 9: كابل اليمين طرف 3 → جلاند #11 → X1.I0.6', liveText: d.ins[6] ? 'TRUE' : 'FALSE', isTrue: d.ins[6], rungRefs: ['003', '011', '012'] },
    { id: 'i07', address: 'I0.7', symbol: 'STOP_RIGHT', dataType: 'Bool', category: 'I', nameAr: 'سلكتور وقف STOP — ستيشنات اليمين (9–16)', wireRef: 'شيت 4 و 9: كابل اليمين طرف 4 → جلاند #11 → X1.I0.7', liveText: d.ins[7] ? 'TRUE' : 'FALSE', isTrue: d.ins[7], rungRefs: ['005', '011', '012'] },
    { id: 'i10', address: 'I1.0', symbol: 'ES_RIGHT', dataType: 'Bool', category: 'I', nameAr: 'طوارئ ES.Stop — ستيشنات اليمين (9–16)', wireRef: 'شيت 4 و 9: كابل اليمين طرف 5 → جلاند #11 → X1.I1.0', liveText: d.ins[8] ? 'TRUE' : 'FALSE', isTrue: d.ins[8], rungRefs: ['002', '012'] },
    { id: 'ib2', address: 'I2.0–I2.7', symbol: 'SM1221_ST1_8', dataType: 'Byte', category: 'I', nameAr: 'وحدة التوسعة SM 1221 — ستيشنات الشمال 1 إلى 8', wireRef: 'شيت 6 و 8: كابل الشمال أطراف 8–15 → SM 1221 DIa', liveText: leftBits.length ? leftBits.join(', ') : '0x00 (الكل RUN)', isTrue: leftBits.length > 0, rungRefs: ['014'] },
    { id: 'ib3', address: 'I3.0–I3.7', symbol: 'SM1221_ST9_16', dataType: 'Byte', category: 'I', nameAr: 'وحدة التوسعة SM 1221 — ستيشنات اليمين 9 إلى 16', wireRef: 'شيت 7 و 9: كابل اليمين أطراف 8–15 → SM 1221 DIb', liveText: rightBits.length ? rightBits.join(', ') : '0x00 (الكل RUN)', isTrue: rightBits.length > 0, rungRefs: ['014'] },

    // Digital Outputs (Q)
    { id: 'q00', address: 'Q0.0', symbol: 'R1_PC_RUN', dataType: 'Bool', category: 'Q', nameAr: 'ريلاي R1 تشغيل الكمبيوتر (PC RUN)', wireRef: 'شيت 5: Q0.0 (1L) → ملف R1 → بريزة SK-1', liveText: d.qs[0] ? 'ON (24V)' : 'OFF (0V)', isTrue: d.qs[0], rungRefs: ['001'] },
    { id: 'q01', address: 'Q0.1', symbol: 'R2_DRIVE_RUN', dataType: 'Bool', category: 'Q', nameAr: 'ريلاي R2 أمر تشغيل الإنفرتر (Drive RUN)', wireRef: 'شيت 1 و 5: Q0.1 (1L) → ملف R2 → تلامس (8↔13) بإنفرتر V20', liveText: d.qs[1] ? 'ON (24V)' : 'OFF (0V)', isTrue: d.qs[1], rungRefs: ['006', '007', '011', '013'] },
    { id: 'q02', address: 'Q0.2', symbol: 'LAMP_RED', dataType: 'Bool', category: 'Q', nameAr: 'لمبة البرج الحمراء 5H3 (مباشر بدون ريليه)', wireRef: 'شيت 5: Q0.2 (1L) → X1.Q0.2 → جلاند #9 (طرف 19)', liveText: d.qs[2] ? 'ON (فلاش)' : 'OFF', isTrue: d.qs[2], rungRefs: ['011'] },
    { id: 'q03', address: 'Q0.3', symbol: 'LAMP_GRN', dataType: 'Bool', category: 'Q', nameAr: 'لمبة البرج الخضراء 5H4.1 (مباشر بدون ريليه)', wireRef: 'شيت 5: Q0.3 (1L) → X1.Q0.3 → جلاند #9 (طرف 20)', liveText: d.qs[3] ? 'ON (ثابت)' : 'OFF', isTrue: d.qs[3], rungRefs: ['011'] },
    { id: 'q04', address: 'Q0.4', symbol: 'LAMP_YEL', dataType: 'Bool', category: 'Q', nameAr: 'لمبة البرج الصفراء 5H4.2 (مباشر بدون ريليه)', wireRef: 'شيت 5: Q0.4 (1L) → X1.Q0.4 → جلاند #9 (طرف 22)', liveText: d.qs[4] ? 'ON (فلاش)' : 'OFF', isTrue: d.qs[4], rungRefs: ['011'] },
    { id: 'q05', address: 'Q0.5', symbol: 'R3_RIGHT', dataType: 'Bool', category: 'Q', nameAr: 'ريلاي R3 لمبة البرج اليمين 2H6 ولمبات 9H6', wireRef: 'شيت 2 و 5: Q0.5 (2L) → ملف R3 → يقطع 024V على سلك 23', liveText: d.qs[5] ? 'ON (فلاش)' : 'OFF', isTrue: d.qs[5], rungRefs: ['012'] },
    { id: 'q06', address: 'Q0.6', symbol: 'R4_LEFT', dataType: 'Bool', category: 'Q', nameAr: 'ريلاي R4 لمبة البرج الشمال 2H7 ولمبات 8H6', wireRef: 'شيت 2 و 5: Q0.6 (2L) → ملف R4 → يقطع 024V على سلك 24', liveText: d.qs[6] ? 'ON (فلاش)' : 'OFF', isTrue: d.qs[6], rungRefs: ['012'] },
    { id: 'q07', address: 'Q0.7', symbol: 'BELL_5H7', dataType: 'Bool', category: 'Q', nameAr: 'جرس البرج 5H7 (مباشر بدون ريليه — 3 ثواني)', wireRef: 'شيت 5: Q0.7 (2L) → X1.Q0.7 → جلاند #9 (طرف 21)', liveText: d.qs[7] ? 'ON (رنين)' : 'OFF', isTrue: d.qs[7], rungRefs: ['013'] },

    // Analog Output (AQ)
    { id: 'qw80', address: 'QW80', symbol: 'SB1232_AQ0_SPD', dataType: 'Int', category: 'AQ', nameAr: 'خرج تناظري 0–10V عبر كارت الإشارة SB 1232 AQ', wireRef: 'شيت 1 و 5: كارت SB 1232 AQ روزتة X19 (سلك 2 → AI1، سلك 5 → 0V)', liveText: `${d.aqRaw} (${d.aqVolts.toFixed(2)}V · ${s.iv.hz.toFixed(1)}Hz)`, isTrue: d.aqVolts > 0, rungRefs: ['007'] },

    // Memory & DB
    { id: 'm12', address: 'M1.2', symbol: 'AlwaysTRUE', dataType: 'Bool', category: 'M_DB', nameAr: 'حالة تشغيل المعالج (System Memory MB1)', wireRef: 'System Memory Byte MB1 داخل CPU 1215C', liveText: d.plcRun ? 'TRUE' : 'FALSE', isTrue: d.plcRun, rungRefs: ['001', '009'] },
    { id: 'm05', address: 'M0.5', symbol: 'Clock_1Hz', dataType: 'Bool', category: 'M_DB', nameAr: 'نبضة الساعة 1Hz (Clock Memory MB0)', wireRef: 'Clock Memory Byte MB0 داخل CPU 1215C (500ms)', liveText: d.plcRun && pulse ? 'HIGH' : 'LOW', isTrue: d.plcRun && pulse, rungRefs: ['010'] },
    { id: 'm105', address: 'M10.5', symbol: 'BLINK_1HZ', dataType: 'Bool', category: 'M_DB', nameAr: 'نبضة الفلاش الموحدة 1Hz (ناتج M0.5)', wireRef: 'داخلي — ناتج Network 010', liveText: d.plcRun && pulse ? 'HIGH' : 'LOW', isTrue: d.plcRun && pulse, rungRefs: ['010', '011', '012'] },
    { id: 'm100', address: 'M10.0', symbol: 'EMG_ACTIVE', dataType: 'Bool', category: 'M_DB', nameAr: 'تجميع الطوارئ والأمان والحرارة (NC I0.0 / I0.1 / I0.5 / I1.0)', wireRef: 'داخلي — ناتج Network 002', liveText: d.plcRun && emgPlc ? 'TRUE' : 'FALSE', isTrue: d.plcRun && emgPlc, rungRefs: ['002', '011'] },
    { id: 'm101', address: 'M10.1', symbol: 'HELP_ANY', dataType: 'Bool', category: 'M_DB', nameAr: 'وجود طلب مساعدة HELP نشط', wireRef: 'داخلي — ناتج Network 003', liveText: d.plcRun && helpAny ? 'TRUE' : 'FALSE', isTrue: d.plcRun && helpAny, rungRefs: ['003', '004'] },
    { id: 'm102', address: 'M10.2', symbol: 'HELP_STOP', dataType: 'Bool', category: 'M_DB', nameAr: 'إيقاف بسبب استمرار HELP لمدة 5 ثواني', wireRef: 'داخلي — خرج T1 (Network 004)', liveText: d.plcRun && d.hs ? 'TRUE' : 'FALSE', isTrue: d.plcRun && d.hs, rungRefs: ['004', '005'] },
    { id: 'm103', address: 'M10.3', symbol: 'RUN_INHIBIT', dataType: 'Bool', category: 'M_DB', nameAr: 'مانع التشغيل المجمّع (حرارة / STOP / HELP)', wireRef: 'داخلي — ناتج Network 005', liveText: d.plcRun && runInhibit ? 'TRUE (مانع)' : 'FALSE', isTrue: d.plcRun && runInhibit, rungRefs: ['005', '006'] },
    { id: 'db1act', address: 'DB1.DBW0', symbol: 'DB1.Actual', dataType: 'Int', category: 'M_DB', nameAr: 'عدد الإنتاج الفعلي (Actual)', wireRef: 'مشترك مع شاشة KTP400 عبر PROFINET', liveText: `${s.count}`, isTrue: s.count > 0, rungRefs: ['008', '009'] },
    { id: 'db1tgt', address: 'DB1.DBW2', symbol: 'DB1.Target', dataType: 'Int', category: 'M_DB', nameAr: 'التارجت اليومي المطلوب (Target)', wireRef: 'يُكتب من شاشة KTP400 (02_Target)', liveText: `${s.tgt}`, isTrue: true, rungRefs: ['008', '009'] },
    { id: 'db1dif', address: 'DB1.DBW4', symbol: 'DB1.Difference', dataType: 'Int', category: 'M_DB', nameAr: 'الفرق عن التارجت (Actual − Target)', wireRef: 'يُعرض على شاشة KTP400 (02_Target)', liveText: diff >= 0 ? `+${diff}` : `${diff}`, isTrue: diff >= 0, rungRefs: ['009'] },
    { id: 'db1spd', address: 'DB1.DBD6', symbol: 'DB1.Task_Time', dataType: 'Real', category: 'M_DB', nameAr: 'زمن الدورة Task time (0.50–5.00 MIN · عكسي مع السرعة)', wireRef: 'يُكتب من شاشة KTP400 (04_TaskTime_Settings)', liveText: `${taskTimeFromSpeed(s.spd).toFixed(2)} MIN`, isTrue: s.spd > 0, rungRefs: ['007'] },

    // Timers & Counters
    { id: 't1', address: 'T1 (TON)', symbol: 'TON_HELP_5S', dataType: 'Time', category: 'TC', nameAr: 'تايمر تأخير إيقاف HELP (5.0 ثواني)', wireRef: 'IEC_TIMER داخل OB1 Network 004', liveText: `${Math.min(5, (s.hlp || 0) / 1000).toFixed(1)}s / 5.0s`, isTrue: d.hs, rungRefs: ['004'] },
    { id: 't2', address: 'T2 (TP)', symbol: 'TP_BELL_3S', dataType: 'Time', category: 'TC', nameAr: 'تايمر نبضة جرس التنبيه (3.0 ثواني)', wireRef: 'IEC_TIMER داخل OB1 Network 013', liveText: s.bell > 0 ? `${Math.max(0, (3000 - s.bell) / 1000).toFixed(1)}s / 3.0s` : '0.0s / 3.0s', isTrue: d.qs[7], rungRefs: ['013'] },
    { id: 'c1', address: 'C1 (CTU)', symbol: 'PROD_COUNTER', dataType: 'Int', category: 'TC', nameAr: 'عدّاد الإنتاج الصاعد', wireRef: 'IEC_COUNTER داخل OB1 Network 008', liveText: `CV=${s.count} / PV=${s.tgt}`, isTrue: s.count >= s.tgt, rungRefs: ['008'] },
  ];
}

export function buildHmiTagTable(s: SimState, d: DerivedState): HmiTagEntry[] {
  const linked = d.hmiLink && d.plcLink && d.plcRun;
  const diff = s.count - s.tgt;
  const taskMin = taskTimeFromSpeed(s.spd).toFixed(2);
  const statusText = !linked
    ? 'NO PLC'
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
      plcAddress: 'DB1.DBW2 (C1.PV)',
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
      liveValue: linked ? (diff >= 0 ? `+${diff}` : `${diff}`) : '####',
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
      liveValue: 'PULSE BTN',
      linked,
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
      direction: 'HMI → PLC',
      screens: ['login', 'settings'],
      descriptionAr: 'صلاحية دخول المشرف Admin داخل شاشة KTP400 (كلمة السر 1234)',
      liveValue: s.adm ? 'UNLOCKED' : 'LOCKED',
      linked: true,
    },
  ];
}
