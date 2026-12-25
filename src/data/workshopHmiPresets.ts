import type {
  WorkshopDeviceState,
  WorkshopHmiColor,
  WorkshopHmiFKeyConfig,
  WorkshopHmiFKeyKey,
  WorkshopHmiIconId,
  WorkshopHmiProject,
  WorkshopHmiScreen,
  WorkshopOutputState,
} from '../types/workshop';

export const HMI_FKEY_ORDER: WorkshopHmiFKeyKey[] = [
  'F1',
  'F2',
  'F3',
  'F4',
  'F5',
  'F6',
  'F7',
  'F8',
];

export interface SiemensIconMeta {
  id: WorkshopHmiIconId;
  labelAr: string;
  labelEn: string;
}

export const SIEMENS_HMI_ICONS: SiemensIconMeta[] = [
  { id: 'none', labelAr: 'بدون أيقونة', labelEn: 'None' },
  { id: 'home', labelAr: 'الرئيسية', labelEn: 'Home' },
  { id: 'power', labelAr: 'تشغيل / إيقاف', labelEn: 'Power' },
  { id: 'target_bars', labelAr: 'التارجت والإنتاج', labelEn: 'Target' },
  { id: 'settings', labelAr: 'إعدادات', labelEn: 'Settings' },
  { id: 'play', labelAr: 'بدء تشغيل', labelEn: 'Start' },
  { id: 'stop', labelAr: 'إيقاف', labelEn: 'Stop' },
  { id: 'reset', labelAr: 'تصفير / ريسيت', labelEn: 'Reset' },
  { id: 'motor', labelAr: 'موتور 3 فاز', labelEn: 'Motor M3~' },
  { id: 'conveyor', labelAr: 'سير حركة', labelEn: 'Conveyor' },
  { id: 'pump', labelAr: 'طلمبة', labelEn: 'Pump' },
  { id: 'lamp', labelAr: 'لمبة بيان', labelEn: 'Pilot Lamp' },
  { id: 'estop', labelAr: 'طوارئ E-Stop', labelEn: 'E-Stop' },
  { id: 'alarm', labelAr: 'إنذار / عطل', labelEn: 'Alarm' },
  { id: 'wrench', labelAr: 'صيانة هندسية', labelEn: 'Maintenance' },
  { id: 'lock', labelAr: 'أدمن / قفل', labelEn: 'Lock' },
  { id: 'bolt', labelAr: 'تغذية كهرباء', labelEn: 'Power Bolt' },
  { id: 'up', labelAr: 'أعلى / زيادة', labelEn: 'Up' },
  { id: 'down', labelAr: 'أسفل / تقليل', labelEn: 'Down' },
];

export interface HmiBitTagOption {
  tag: string;
  group: string;
  desc: string;
  writable: boolean;
}

export interface HmiNumTagOption {
  tag: string;
  desc: string;
  writable: boolean;
}

export const HMI_BIT_TAG_OPTIONS: HmiBitTagOption[] = [
  // HMI virtual command bits (Writable — matches all 8 KTP700 function keys / touch commands)
  { tag: 'HMI_1', group: 'أزرار الشاشة (HMI)', desc: 'أمر شاشة 1', writable: true },
  { tag: 'HMI_2', group: 'أزرار الشاشة (HMI)', desc: 'أمر شاشة 2', writable: true },
  { tag: 'HMI_3', group: 'أزرار الشاشة (HMI)', desc: 'أمر شاشة 3', writable: true },
  { tag: 'HMI_4', group: 'أزرار الشاشة (HMI)', desc: 'أمر شاشة 4', writable: true },
  { tag: 'HMI_5', group: 'أزرار الشاشة (HMI)', desc: 'أمر شاشة 5', writable: true },
  { tag: 'HMI_6', group: 'أزرار الشاشة (HMI)', desc: 'أمر شاشة 6', writable: true },
  { tag: 'HMI_7', group: 'أزرار الشاشة (HMI)', desc: 'أمر شاشة 7', writable: true },
  { tag: 'HMI_8', group: 'أزرار الشاشة (HMI)', desc: 'أمر شاشة 8', writable: true },
  // PLC Internal Memory Markers (Writable)
  { tag: 'M0.0', group: 'ذاكرة PLC (M)', desc: 'ماركر M0.0', writable: true },
  { tag: 'M0.1', group: 'ذاكرة PLC (M)', desc: 'ماركر M0.1', writable: true },
  { tag: 'M0.2', group: 'ذاكرة PLC (M)', desc: 'ماركر M0.2', writable: true },
  { tag: 'M0.3', group: 'ذاكرة PLC (M)', desc: 'ماركر M0.3', writable: true },
  { tag: 'M0.4', group: 'ذاكرة PLC (M)', desc: 'ماركر M0.4', writable: true },
  { tag: 'M0.5', group: 'ذاكرة PLC (M)', desc: 'ماركر M0.5', writable: true },
  { tag: 'M0.6', group: 'ذاكرة PLC (M)', desc: 'ماركر M0.6', writable: true },
  { tag: 'M0.7', group: 'ذاكرة PLC (M)', desc: 'ماركر M0.7', writable: true },
  { tag: 'M1.0', group: 'ذاكرة PLC (M)', desc: 'ماركر M1.0', writable: true },
  { tag: 'M1.1', group: 'ذاكرة PLC (M)', desc: 'ماركر M1.1', writable: true },
  { tag: 'M1.2', group: 'ذاكرة PLC (M)', desc: 'ماركر M1.2', writable: true },
  { tag: 'M1.3', group: 'ذاكرة PLC (M)', desc: 'ماركر M1.3', writable: true },
  { tag: 'M1.4', group: 'ذاكرة PLC (M)', desc: 'ماركر M1.4', writable: true },
  { tag: 'M1.5', group: 'ذاكرة PLC (M)', desc: 'ماركر M1.5', writable: true },
  { tag: 'M1.6', group: 'ذاكرة PLC (M)', desc: 'ماركر M1.6', writable: true },
  { tag: 'M1.7', group: 'ذاكرة PLC (M)', desc: 'ماركر M1.7', writable: true },
  // PLC Digital Outputs (Read-Only from HMI — driven by Ladder)
  { tag: 'Q0.0', group: 'مخارج PLC (Q)', desc: 'مخرج Q0.0', writable: false },
  { tag: 'Q0.1', group: 'مخارج PLC (Q)', desc: 'مخرج Q0.1', writable: false },
  { tag: 'Q0.2', group: 'مخارج PLC (Q)', desc: 'مخرج Q0.2', writable: false },
  { tag: 'Q0.3', group: 'مخارج PLC (Q)', desc: 'مخرج Q0.3', writable: false },
  { tag: 'Q0.4', group: 'مخارج PLC (Q)', desc: 'مخرج Q0.4', writable: false },
  { tag: 'Q0.5', group: 'مخارج PLC (Q)', desc: 'مخرج Q0.5', writable: false },
  { tag: 'Q0.6', group: 'مخارج PLC (Q)', desc: 'مخرج Q0.6', writable: false },
  { tag: 'Q0.7', group: 'مخارج PLC (Q)', desc: 'مخرج Q0.7', writable: false },
  { tag: 'Q1.0', group: 'مخارج PLC (Q)', desc: 'مخرج Q1.0', writable: false },
  { tag: 'Q1.1', group: 'مخارج PLC (Q)', desc: 'مخرج Q1.1', writable: false },
  { tag: 'Q1.2', group: 'مخارج PLC (Q)', desc: 'مخرج Q1.2', writable: false },
  // PLC CPU Digital Inputs (Read-Only)
  { tag: 'I0.0', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I0.0', writable: false },
  { tag: 'I0.1', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I0.1', writable: false },
  { tag: 'I0.2', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I0.2', writable: false },
  { tag: 'I0.3', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I0.3', writable: false },
  { tag: 'I0.4', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I0.4', writable: false },
  { tag: 'I0.5', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I0.5', writable: false },
  { tag: 'I0.6', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I0.6', writable: false },
  { tag: 'I0.7', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I0.7', writable: false },
  { tag: 'I1.0', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I1.0', writable: false },
  { tag: 'I1.1', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I1.1', writable: false },
  { tag: 'I1.2', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I1.2', writable: false },
  { tag: 'I1.3', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I1.3', writable: false },
  { tag: 'I1.4', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I1.4', writable: false },
  { tag: 'I1.5', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I1.5', writable: false },
  { tag: 'I1.6', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I1.6', writable: false },
  { tag: 'I1.7', group: 'مداخل CPU (I0–I1)', desc: 'مدخل I1.7', writable: false },
  // SM 1221 Expansion Digital Inputs (Read-Only)
  ...Array.from({ length: 8 }, (_, b) => ({
    tag: `I2.${b}`,
    group: 'توسعة SM 1221 (I2–I4)',
    desc: `مدخل توسعة I2.${b}`,
    writable: false,
  })),
  ...Array.from({ length: 8 }, (_, b) => ({
    tag: `I3.${b}`,
    group: 'توسعة SM 1221 (I2–I4)',
    desc: `مدخل توسعة I3.${b}`,
    writable: false,
  })),
  ...Array.from({ length: 8 }, (_, b) => ({
    tag: `I4.${b}`,
    group: 'توسعة SM 1221 (I2–I4)',
    desc: `مدخل توسعة I4.${b}`,
    writable: false,
  })),
  // Timers & Counters Done Bits (Read-Only)
  { tag: 'T1.Q', group: 'تايمر وعداد', desc: 'خرج تايمر T1', writable: false },
  { tag: 'T2.Q', group: 'تايمر وعداد', desc: 'خرج تايمر T2', writable: false },
  { tag: 'T3.Q', group: 'تايمر وعداد', desc: 'خرج تايمر T3', writable: false },
  { tag: 'T4.Q', group: 'تايمر وعداد', desc: 'خرج تايمر T4', writable: false },
  { tag: 'C1.Q', group: 'تايمر وعداد', desc: 'خرج عداد C1', writable: false },
  { tag: 'C2.Q', group: 'تايمر وعداد', desc: 'خرج عداد C2', writable: false },
  { tag: 'C3.Q', group: 'تايمر وعداد', desc: 'خرج عداد C3', writable: false },
  { tag: 'C4.Q', group: 'تايمر وعداد', desc: 'خرج عداد C4', writable: false },
  { tag: 'HMI_OK', group: 'الشبكة', desc: 'حالة اتصال PROFINET', writable: false },
];

export const HMI_WRITABLE_BIT_TAGS = HMI_BIT_TAG_OPTIONS.filter((t) => t.writable);

export const HMI_NUM_TAG_OPTIONS: HmiNumTagOption[] = [
  { tag: 'HMI_SP', desc: 'نسبة السرعة / Setpoint (%)', writable: true },
  { tag: 'MW0', desc: 'ذاكرة رقمية MW0', writable: true },
  { tag: 'MW1', desc: 'ذاكرة رقمية MW1', writable: true },
  { tag: 'MW2', desc: 'ذاكرة رقمية MW2', writable: true },
  { tag: 'MW3', desc: 'ذاكرة رقمية MW3', writable: true },
  { tag: 'MW4', desc: 'ذاكرة رقمية MW4', writable: true },
  { tag: 'MW5', desc: 'ذاكرة رقمية MW5', writable: true },
  { tag: 'MW6', desc: 'ذاكرة رقمية MW6', writable: true },
  { tag: 'MW7', desc: 'ذاكرة رقمية MW7', writable: true },
  { tag: 'C1.CV', desc: 'قيمة عداد C1 الحالي', writable: false },
  { tag: 'C2.CV', desc: 'قيمة عداد C2 الحالي', writable: false },
  { tag: 'C3.CV', desc: 'قيمة عداد C3 الحالي', writable: false },
  { tag: 'C4.CV', desc: 'قيمة عداد C4 الحالي', writable: false },
  { tag: 'T1.ET', desc: 'زمن تايمر T1 (ثانية)', writable: false },
  { tag: 'T2.ET', desc: 'زمن تايمر T2 (ثانية)', writable: false },
  { tag: 'T3.ET', desc: 'زمن تايمر T3 (ثانية)', writable: false },
  { tag: 'T4.ET', desc: 'زمن تايمر T4 (ثانية)', writable: false },
  { tag: 'AQ0', desc: 'خرج أنالوج AQ0 (0-10V)', writable: false },
];

/**
 * Pure vector inner markup (viewBox 0 0 24 24) for authentic Siemens WinCC / IEC industrial icons.
 * Used both inside the SVG canvas KTP400 bezel and inside the React WinCC Designer & Runtime.
 */
export function getSiemensIconInnerSvg(icon: WorkshopHmiIconId | undefined, strokeColor = 'currentColor'): string {
  switch (icon) {
    case 'home':
      return `<path d="M3 11.5L12 4l9 7.5" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 10.5V20h13v-9.5" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linejoin="round"/><rect x="10" y="14" width="4" height="6" fill="none" stroke="${strokeColor}" stroke-width="1.8"/>`;
    case 'power':
      return `<path d="M12 3v8" fill="none" stroke="${strokeColor}" stroke-width="2.3" stroke-linecap="round"/><path d="M7.05 6.55a7.5 7.5 0 1 0 9.9 0" fill="none" stroke="${strokeColor}" stroke-width="2.2" stroke-linecap="round"/>`;
    case 'target_bars':
      return `<rect x="3.5" y="14" width="3.5" height="6.5" rx="0.6" fill="${strokeColor}"/><rect x="8.5" y="10.5" width="3.5" height="10" rx="0.6" fill="${strokeColor}"/><rect x="13.5" y="7" width="3.5" height="13.5" rx="0.6" fill="${strokeColor}"/><rect x="18.5" y="3.5" width="3.2" height="17" rx="0.6" fill="${strokeColor}"/>`;
    case 'settings':
      return `<circle cx="12" cy="12" r="3.4" fill="none" stroke="${strokeColor}" stroke-width="2"/><path d="M12 2.5v2.4M12 19.1v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7" stroke="${strokeColor}" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="12" r="7" fill="none" stroke="${strokeColor}" stroke-width="1.8"/>`;
    case 'play':
      return `<polygon points="6.5,4.5 20,12 6.5,19.5" fill="${strokeColor}" stroke="${strokeColor}" stroke-width="1.4" stroke-linejoin="round"/>`;
    case 'stop':
      return `<rect x="5.5" y="5.5" width="13" height="13" rx="1.5" fill="${strokeColor}"/>`;
    case 'reset':
      return `<path d="M4.5 12a7.5 7.5 0 1 1 2.2 5.3" fill="none" stroke="${strokeColor}" stroke-width="2.1" stroke-linecap="round"/><polyline points="4.5 7 4.5 12 9.5 12" fill="none" stroke="${strokeColor}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'motor':
      return `<rect x="5" y="7" width="12" height="10" rx="2" fill="none" stroke="${strokeColor}" stroke-width="1.9"/><line x1="8" y1="9.5" x2="14" y2="9.5" stroke="${strokeColor}" stroke-width="1.4"/><line x1="8" y1="12" x2="14" y2="12" stroke="${strokeColor}" stroke-width="1.4"/><line x1="8" y1="14.5" x2="14" y2="14.5" stroke="${strokeColor}" stroke-width="1.4"/><rect x="17" y="10.2" width="4.5" height="3.6" rx="0.6" fill="${strokeColor}"/><rect x="8.5" y="4" width="5" height="3" rx="0.5" fill="none" stroke="${strokeColor}" stroke-width="1.6"/><line x1="6.5" y1="19.5" x2="15.5" y2="19.5" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round"/>`;
    case 'conveyor':
      return `<rect x="2.5" y="9" width="19" height="6" rx="3" fill="none" stroke="${strokeColor}" stroke-width="1.9"/><circle cx="6" cy="12" r="1.4" fill="${strokeColor}"/><circle cx="12" cy="12" r="1.4" fill="${strokeColor}"/><circle cx="18" cy="12" r="1.4" fill="${strokeColor}"/><path d="M7 5.5h9l-2.5-2.2M16 5.5l-2.5 2.2" fill="none" stroke="${strokeColor}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'pump':
      return `<circle cx="11" cy="13" r="6.5" fill="none" stroke="${strokeColor}" stroke-width="2"/><polygon points="9,9.5 15.5,13 9,16.5" fill="${strokeColor}"/><path d="M11 6.5h9v3.5h-4" fill="none" stroke="${strokeColor}" stroke-width="1.8" stroke-linejoin="round"/>`;
    case 'lamp':
      return `<circle cx="12" cy="12" r="7.5" fill="none" stroke="${strokeColor}" stroke-width="2"/><line x1="6.7" y1="6.7" x2="17.3" y2="17.3" stroke="${strokeColor}" stroke-width="1.9"/><line x1="17.3" y1="6.7" x2="6.7" y2="17.3" stroke="${strokeColor}" stroke-width="1.9"/>`;
    case 'estop':
      return `<path d="M4.5 12c0-4 3.4-6.8 7.5-6.8s7.5 2.8 7.5 6.8H4.5z" fill="${strokeColor}"/><rect x="9.5" y="12" width="5" height="4.5" fill="none" stroke="${strokeColor}" stroke-width="1.8"/><rect x="5" y="16.5" width="14" height="3.2" rx="1" fill="none" stroke="${strokeColor}" stroke-width="1.8"/>`;
    case 'alarm':
      return `<path d="M12 3.5L21 19.5H3L12 3.5z" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linejoin="round"/><line x1="12" y1="9.5" x2="12" y2="14" stroke="${strokeColor}" stroke-width="2.1" stroke-linecap="round"/><circle cx="12" cy="17" r="1.2" fill="${strokeColor}"/>`;
    case 'wrench':
      return `<path d="M14.7 6.3a4.5 4.5 0 0 0-5.8 5.8L4 17a1.8 1.8 0 0 0 2.6 2.6l4.9-4.9a4.5 4.5 0 0 0 5.8-5.8l-2.6 2.6-2.4-.5-.5-2.4 2.9-2.3z" fill="none" stroke="${strokeColor}" stroke-width="1.9" stroke-linejoin="round"/>`;
    case 'lock':
      return `<rect x="5.5" y="10.5" width="13" height="9.5" rx="2" fill="none" stroke="${strokeColor}" stroke-width="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="15.2" r="1.3" fill="${strokeColor}"/>`;
    case 'bolt':
      return `<polygon points="13.5,2.5 5.5,13 11.5,13 10.5,21.5 18.5,11 12.5,11" fill="${strokeColor}"/>`;
    case 'up':
      return `<polyline points="5.5 15 12 8.5 18.5 15" fill="none" stroke="${strokeColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'down':
      return `<polyline points="5.5 9 12 15.5 18.5 9" fill="none" stroke="${strokeColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    default:
      return '';
  }
}

export const HMI_COLOR_STYLES: Record<
  WorkshopHmiColor,
  { bg: string; activeBg: string; border: string; text: string; activeText: string; labelAr: string }
> = {
  siemens_blue: {
    bg: '#1d4ed8',
    activeBg: '#1e3a8a',
    border: '#1e40af',
    text: '#ffffff',
    activeText: '#dbeafe',
    labelAr: 'أزرق سيمنز',
  },
  teal: {
    bg: '#007a87',
    activeBg: '#005b66',
    border: '#00505a',
    text: '#ffffff',
    activeText: '#ccfbf1',
    labelAr: 'تيل SIMATIC',
  },
  emerald: {
    bg: '#15803d',
    activeBg: '#166534',
    border: '#14532d',
    text: '#ffffff',
    activeText: '#dcfce7',
    labelAr: 'أخضر تشغيل',
  },
  red: {
    bg: '#b91c1c',
    activeBg: '#991b1b',
    border: '#7f1d1d',
    text: '#ffffff',
    activeText: '#fee2e2',
    labelAr: 'أحمر إيقاف',
  },
  amber: {
    bg: '#b45309',
    activeBg: '#92400e',
    border: '#78350f',
    text: '#ffffff',
    activeText: '#fef3c7',
    labelAr: 'برتقالي تنبيه',
  },
  slate: {
    bg: '#334155',
    activeBg: '#1e293b',
    border: '#475569',
    text: '#f8fafc',
    activeText: '#e2e8f0',
    labelAr: 'رمادي صناعي',
  },
  white: {
    bg: '#f1f5f9',
    activeBg: '#cbd5e1',
    border: '#64748b',
    text: '#0f172a',
    activeText: '#0f172a',
    labelAr: 'أبيض WinCC',
  },
};

export const HMI_BG_STYLES: Record<
  NonNullable<WorkshopHmiScreen['bgStyle']>,
  { bg: string; headerBg: string; headerText: string; border: string; gridLine: string; labelAr: string }
> = {
  wincc_ice: {
    bg: '#dbe6f4',
    headerBg: '#1c3557',
    headerText: '#f8fafc',
    border: '#94a3b8',
    gridLine: 'rgba(30,58,138,0.10)',
    labelAr: 'أزرق WinCC كلاسيك',
  },
  wincc_sky: {
    bg: '#b8d1ea',
    headerBg: '#0f2942',
    headerText: '#f8fafc',
    border: '#64748b',
    gridLine: 'rgba(15,41,66,0.12)',
    labelAr: 'سماوي سيمنز KTP400',
  },
  wincc_slate: {
    bg: '#cfd6df',
    headerBg: '#1e293b',
    headerText: '#f8fafc',
    border: '#64748b',
    gridLine: 'rgba(15,23,42,0.10)',
    labelAr: 'رمادي TIA Portal',
  },
  wincc_dark: {
    bg: '#0f172a',
    headerBg: '#020617',
    headerText: '#e2e8f0',
    border: '#334155',
    gridLine: 'rgba(148,163,184,0.12)',
    labelAr: 'ليلي صناعي',
  },
};

export function createGeneralIoHmiProject(): WorkshopHmiProject {
  return {
    name: 'KTP400 General Control',
    screens: [
      {
        id: 'scr_home',
        name: '01_Main',
        title: 'SIMATIC KTP400 — MAIN CONTROL',
        bgStyle: 'wincc_ice',
        widgets: [
          {
            id: 'w_btn1',
            kind: 'button',
            x: 0,
            y: 0,
            w: 3,
            h: 3,
            label: 'START',
            icon: 'play',
            color: 'emerald',
            tag: 'HMI_1',
            action: 'momentary',
          },
          {
            id: 'w_btn2',
            kind: 'button',
            x: 3,
            y: 0,
            w: 3,
            h: 3,
            label: 'STOP',
            icon: 'stop',
            color: 'red',
            tag: 'HMI_2',
            action: 'momentary',
          },
          {
            id: 'w_btn3',
            kind: 'button',
            x: 6,
            y: 0,
            w: 3,
            h: 3,
            label: 'AUX 1',
            icon: 'bolt',
            color: 'siemens_blue',
            tag: 'HMI_3',
            action: 'toggle',
          },
          {
            id: 'w_btn4',
            kind: 'button',
            x: 9,
            y: 0,
            w: 3,
            h: 3,
            label: 'RESET',
            icon: 'reset',
            color: 'amber',
            tag: 'HMI_4',
            action: 'momentary',
          },
          {
            id: 'w_q0',
            kind: 'lamp',
            x: 0,
            y: 3,
            w: 3,
            h: 2,
            label: 'Q0.0',
            tag: 'Q0.0',
            color: 'emerald',
          },
          {
            id: 'w_q1',
            kind: 'lamp',
            x: 3,
            y: 3,
            w: 3,
            h: 2,
            label: 'Q0.1',
            tag: 'Q0.1',
            color: 'emerald',
          },
          {
            id: 'w_q2',
            kind: 'lamp',
            x: 6,
            y: 3,
            w: 3,
            h: 2,
            label: 'Q0.2',
            tag: 'Q0.2',
            color: 'amber',
          },
          {
            id: 'w_q3',
            kind: 'lamp',
            x: 9,
            y: 3,
            w: 3,
            h: 2,
            label: 'Q0.3',
            tag: 'Q0.3',
            color: 'red',
          },
          {
            id: 'w_sp_io',
            kind: 'io_field',
            x: 0,
            y: 5,
            w: 4,
            h: 3,
            label: 'SPEED SP',
            tag: 'HMI_SP',
            ioMode: 'input_output',
            min: 0,
            max: 100,
            decimals: 0,
            unit: '%',
          },
          {
            id: 'w_sp_bar',
            kind: 'bar',
            x: 4,
            y: 5,
            w: 5,
            h: 3,
            label: 'HMI_SP',
            tag: 'HMI_SP',
            min: 0,
            max: 100,
            unit: '%',
            color: 'teal',
          },
          {
            id: 'w_aq_io',
            kind: 'io_field',
            x: 9,
            y: 5,
            w: 3,
            h: 3,
            label: 'AQ0 OUT',
            tag: 'AQ0',
            ioMode: 'output',
            min: 0,
            max: 10,
            decimals: 1,
            unit: 'V',
          },
        ],
      },
      {
        id: 'scr_diag',
        name: '02_IO_Status',
        title: 'PLC I/O DIAGNOSTICS',
        bgStyle: 'wincc_slate',
        widgets: [
          { id: 'd_i0', kind: 'lamp', x: 0, y: 0, w: 3, h: 2, label: 'I0.0', tag: 'I0.0', color: 'teal' },
          { id: 'd_i1', kind: 'lamp', x: 3, y: 0, w: 3, h: 2, label: 'I0.1', tag: 'I0.1', color: 'teal' },
          { id: 'd_i2', kind: 'lamp', x: 6, y: 0, w: 3, h: 2, label: 'I0.2', tag: 'I0.2', color: 'teal' },
          { id: 'd_i3', kind: 'lamp', x: 9, y: 0, w: 3, h: 2, label: 'I0.3', tag: 'I0.3', color: 'teal' },
          { id: 'd_c1', kind: 'io_field', x: 0, y: 2, w: 4, h: 3, label: 'COUNTER C1', tag: 'C1.CV', ioMode: 'output', min: 0, max: 999, decimals: 0, unit: 'PCS' },
          { id: 'd_t1', kind: 'io_field', x: 4, y: 2, w: 4, h: 3, label: 'TIMER T1', tag: 'T1.ET', ioMode: 'output', min: 0, max: 999, decimals: 1, unit: 's' },
          { id: 'd_mw0', kind: 'io_field', x: 8, y: 2, w: 4, h: 3, label: 'DATA MW0', tag: 'MW0', ioMode: 'input_output', min: 0, max: 9999, decimals: 0, unit: '' },
          { id: 'd_back', kind: 'button', x: 0, y: 5, w: 4, h: 3, label: 'HOME', icon: 'home', color: 'slate', action: 'screen', targetScreenId: 'scr_home' },
          { id: 'd_alm', kind: 'alarm_banner', x: 4, y: 5, w: 8, h: 3, label: 'FAULT / OVERLOAD (I0.1)', tag: 'I0.1', color: 'red', blink: true },
        ],
      },
    ],
    fKeys: [
      { key: 'F1', label: 'HOME', action: 'screen', targetScreenId: 'scr_home' },
      { key: 'F2', label: 'I/O', action: 'screen', targetScreenId: 'scr_diag' },
      { key: 'F3', label: 'START', action: 'momentary', tag: 'HMI_1' },
      { key: 'F4', label: 'STOP', action: 'momentary', tag: 'HMI_2' },
      { key: 'F5', label: 'AUX 1', action: 'toggle', tag: 'HMI_3' },
      { key: 'F6', label: 'RESET', action: 'momentary', tag: 'HMI_4' },
      { key: 'F7', label: '', action: 'none' },
      { key: 'F8', label: '', action: 'none' },
    ],
  };
}

export function createMotorVfdHmiProject(): WorkshopHmiProject {
  return {
    name: 'Motor & SINAMICS V20',
    screens: [
      {
        id: 'scr_motor',
        name: '01_Motor_Home',
        title: 'DRIVE CONTROL — MOTOR M1',
        bgStyle: 'wincc_ice',
        widgets: [
          {
            id: 'm_gfx',
            kind: 'graphic',
            x: 0,
            y: 0,
            w: 4,
            h: 5,
            label: 'MOTOR M1',
            icon: 'motor',
            tag: 'Q0.0',
            color: 'emerald',
          },
          {
            id: 'm_start',
            kind: 'button',
            x: 4,
            y: 0,
            w: 4,
            h: 3,
            label: 'RUN',
            icon: 'play',
            color: 'emerald',
            tag: 'HMI_1',
            action: 'momentary',
          },
          {
            id: 'm_stop',
            kind: 'button',
            x: 8,
            y: 0,
            w: 4,
            h: 3,
            label: 'STOP',
            icon: 'stop',
            color: 'red',
            tag: 'HMI_2',
            action: 'momentary',
          },
          {
            id: 'm_lamp_run',
            kind: 'lamp',
            x: 4,
            y: 3,
            w: 4,
            h: 2,
            label: 'RUNNING',
            tag: 'Q0.0',
            color: 'emerald',
          },
          {
            id: 'm_lamp_flt',
            kind: 'lamp',
            x: 8,
            y: 3,
            w: 4,
            h: 2,
            label: 'FAULT',
            tag: 'Q0.2',
            color: 'red',
            blink: true,
          },
          {
            id: 'm_sp',
            kind: 'io_field',
            x: 0,
            y: 5,
            w: 4,
            h: 3,
            label: 'SPEED %',
            tag: 'HMI_SP',
            ioMode: 'input_output',
            min: 0,
            max: 100,
            decimals: 0,
            unit: '%',
          },
          {
            id: 'm_bar',
            kind: 'bar',
            x: 4,
            y: 5,
            w: 5,
            h: 3,
            label: 'ANALOG AQ0',
            tag: 'AQ0',
            min: 0,
            max: 10,
            unit: 'V',
            color: 'siemens_blue',
          },
          {
            id: 'm_cfg',
            kind: 'button',
            x: 9,
            y: 5,
            w: 3,
            h: 3,
            label: 'SETUP',
            icon: 'settings',
            color: 'slate',
            action: 'screen',
            targetScreenId: 'scr_speed',
          },
        ],
      },
      {
        id: 'scr_speed',
        name: '02_Speed_Ref',
        title: 'SPEED & ANALOG SETTINGS',
        bgStyle: 'wincc_slate',
        widgets: [
          { id: 's_sp', kind: 'io_field', x: 0, y: 0, w: 6, h: 3, label: 'SET SPEED', tag: 'HMI_SP', ioMode: 'input_output', min: 0, max: 100, decimals: 0, unit: '%' },
          { id: 's_aq', kind: 'io_field', x: 6, y: 0, w: 6, h: 3, label: 'AQ0 OUTPUT', tag: 'AQ0', ioMode: 'output', min: 0, max: 10, decimals: 1, unit: 'V' },
          { id: 's_bar', kind: 'bar', x: 0, y: 3, w: 12, h: 2, label: 'DRIVE SPEED REFERENCE', tag: 'HMI_SP', min: 0, max: 100, unit: '%', color: 'teal' },
          { id: 's_home', kind: 'button', x: 0, y: 5, w: 4, h: 3, label: 'HOME', icon: 'home', color: 'siemens_blue', action: 'screen', targetScreenId: 'scr_motor' },
          { id: 's_rst', kind: 'button', x: 8, y: 5, w: 4, h: 3, label: 'RESET', icon: 'reset', color: 'amber', tag: 'HMI_4', action: 'momentary' },
        ],
      },
    ],
    fKeys: [
      { key: 'F1', label: 'HOME', action: 'screen', targetScreenId: 'scr_motor' },
      { key: 'F2', label: 'SPEED', action: 'screen', targetScreenId: 'scr_speed' },
      { key: 'F3', label: 'RUN', action: 'momentary', tag: 'HMI_1' },
      { key: 'F4', label: 'STOP', action: 'momentary', tag: 'HMI_2' },
      { key: 'F5', label: 'RESET', action: 'momentary', tag: 'HMI_4' },
      { key: 'F6', label: '', action: 'none' },
      { key: 'F7', label: '', action: 'none' },
      { key: 'F8', label: '', action: 'none' },
    ],
  };
}

export function createBlankHmiProject(): WorkshopHmiProject {
  return {
    name: 'New KTP700 Project',
    screens: [
      {
        id: 'scr_1',
        name: '01_Screen_1',
        title: 'SIMATIC HMI — SCREEN 1',
        bgStyle: 'wincc_ice',
        widgets: [],
      },
    ],
    fKeys: HMI_FKEY_ORDER.map((k) =>
      k === 'F1'
        ? { key: 'F1', label: 'HOME', action: 'screen', targetScreenId: 'scr_1' }
        : { key: k, label: '', action: 'none' },
    ),
  };
}

/** Ensures any loaded or legacy project always exposes all 8 physical F1..F8 keys cleanly. */
export function normalizeHmiProject(proj: WorkshopHmiProject): WorkshopHmiProject {
  const byKey = new Map<WorkshopHmiFKeyKey, WorkshopHmiFKeyConfig>();
  (proj.fKeys || []).forEach((fk) => {
    if (fk && HMI_FKEY_ORDER.includes(fk.key)) byKey.set(fk.key, fk);
  });
  const fKeys: WorkshopHmiFKeyConfig[] = HMI_FKEY_ORDER.map(
    (k) => byKey.get(k) || { key: k, label: '', action: 'none' },
  );
  return {
    ...proj,
    fKeys,
  };
}

/** Resolves effective F-key config for the active screen (Local override takes precedence over Global Template, matching TIA Portal WinCC Basic). */
export function resolveEffectiveFKey(
  project: WorkshopHmiProject,
  screen: WorkshopHmiScreen,
  key: WorkshopHmiFKeyKey,
): { config: WorkshopHmiFKeyConfig; isLocal: boolean } {
  const local = screen.localFKeys?.[key];
  if (local) {
    return { config: { key, ...local }, isLocal: true };
  }
  const global =
    project.fKeys.find((fk) => fk.key === key) || ({ key, label: '', action: 'none' } as WorkshopHmiFKeyConfig);
  return { config: global, isLocal: false };
}

export function getEffectiveHmiProject(s: WorkshopDeviceState): WorkshopHmiProject {
  if (s.hmiProject && Array.isArray(s.hmiProject.screens) && s.hmiProject.screens.length > 0) {
    return normalizeHmiProject(s.hmiProject);
  }
  return createGeneralIoHmiProject();
}

export function getActiveHmiScreen(s: WorkshopDeviceState): {
  project: WorkshopHmiProject;
  screen: WorkshopHmiScreen;
} {
  const project = getEffectiveHmiProject(s);
  const found = s.hmiActiveScreenId
    ? project.screens.find((sc) => sc.id === s.hmiActiveScreenId)
    : undefined;
  return { project, screen: found || project.screens[0] };
}

export function readHmiBitTag(
  s: WorkshopDeviceState,
  o: WorkshopOutputState,
  tag?: string,
): boolean {
  if (!tag) return false;
  if (tag === 'HMI_OK') return Boolean(o.hmiOnline);
  const plc = o.hmiPlc;
  if (plc) {
    if (tag.startsWith('Q')) return Boolean(plc.dqBits[tag]);
    if (tag.startsWith('I') || tag.startsWith('PN_')) return Boolean(plc.diBits[tag]);
    if (tag.startsWith('M') || tag.endsWith('.Q')) {
      return Boolean(plc.memBits[tag] ?? s.hmiWriteBits?.[tag]);
    }
    if (tag.startsWith('HMI_')) {
      if (s.hmiWriteBits && tag in s.hmiWriteBits) return Boolean(s.hmiWriteBits[tag]);
      const idx = Number(tag.slice(4)) - 1;
      if (idx >= 0 && idx < 4) return Boolean(s.hmiBtns?.[idx]);
      return Boolean(plc.diBits[tag]);
    }
  }
  if (tag.startsWith('Q')) return Boolean(o.hmiPlcQs?.[tag as keyof typeof o.hmiPlcQs]);
  if (s.hmiWriteBits && tag in s.hmiWriteBits) return Boolean(s.hmiWriteBits[tag]);
  if (tag.startsWith('HMI_')) {
    const idx = Number(tag.slice(4)) - 1;
    if (idx >= 0 && idx < 4) return Boolean(s.hmiBtns?.[idx]);
  }
  return false;
}

export function readHmiNumTag(
  s: WorkshopDeviceState,
  o: WorkshopOutputState,
  tag?: string,
): number {
  if (!tag) return 0;
  if (tag === 'HMI_SP') {
    if (s.hmiWriteWords && typeof s.hmiWriteWords['HMI_SP'] === 'number') {
      return s.hmiWriteWords['HMI_SP'];
    }
    return s.hmiSp ?? 50;
  }
  const plc = o.hmiPlc;
  if (tag === 'AQ0') return plc ? plc.aqVolts : o.hmiPlcAq ?? 0;
  if (tag.startsWith('MW')) {
    if (plc && typeof plc.words[tag] === 'number') return plc.words[tag];
    if (s.hmiWriteWords && typeof s.hmiWriteWords[tag] === 'number') return s.hmiWriteWords[tag];
    return 0;
  }
  if (tag.endsWith('.CV')) {
    const cid = tag.slice(0, -3);
    return plc?.counters[cid] ?? 0;
  }
  if (tag.endsWith('.ET')) {
    const tid = tag.slice(0, -3);
    return plc?.timers[tid] ?? 0;
  }
  return 0;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Renders the user's live active WinCC Basic screen inside a given LCD viewport rect.
 */
export function renderKtp400CanvasScreenSvg(
  s: WorkshopDeviceState,
  o: WorkshopOutputState,
  sx = 24,
  sy = 42,
  sw = 272,
  sh = 132,
): string {
  if (!o.on) {
    return `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="3" fill="#090e17"/>
      <text x="${sx + sw / 2}" y="${sy + sh / 2 - 4}" text-anchor="middle" fill="#64748b" font-size="11.5" font-family="'IBM Plex Mono',monospace" font-weight="700" direction="ltr">KTP700 · 24V DC OFF</text>
      <text x="${sx + sw / 2}" y="${sy + sh / 2 + 13}" text-anchor="middle" fill="#475569" font-size="8.5" font-family="'IBM Plex Mono',monospace" direction="ltr">Wire +24V &amp; 0V to PSU (+V / -V)</text>`;
  }

  const { screen } = getActiveHmiScreen(s);
  const bg = HMI_BG_STYLES[screen.bgStyle || 'wincc_ice'];
  const online = Boolean(o.hmiOnline);
  const cpuRun = Boolean(o.hmiPlc?.cpuRun);

  const hdrH = 18;
  const gx = sx + 3;
  const gy = sy + hdrH + 2.5;
  const gw = sw - 6;
  const gh = sh - hdrH - 5;
  const cw = gw / 12;
  const ch = gh / 8;

  const statusColor = online ? (cpuRun ? '#4ade80' : '#fbbf24') : '#f87171';
  const statusText = online ? (cpuRun ? 'PLC RUN' : 'PLC STOP') : 'NO PLC';

  const itemsSvg = screen.widgets
    .filter((w) => {
      if (!w.visibilityTag) return true;
      const bitOn = readHmiBitTag(s, o, w.visibilityTag);
      return (w.visibilityWhen || 'on') === 'on' ? bitOn : !bitOn;
    })
    .map((w) => {
      const wx = gx + w.x * cw + 1.2;
      const wy = gy + w.y * ch + 1.2;
      const ww = Math.max(8, w.w * cw - 2.4);
      const wh = Math.max(8, w.h * ch - 2.4);
      const col = HMI_COLOR_STYLES[w.color || 'siemens_blue'];

      if (w.kind === 'switch') {
        const active = readHmiBitTag(s, o, w.tag);
        const lbl = escapeXml((w.label || '').slice(0, 10));
        const knobX = active ? wx + ww - 13 : wx + 3;
        return `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="${ww.toFixed(1)}" height="${wh.toFixed(1)}" rx="2.5" fill="#f1f5f9" stroke="#64748b" stroke-width="0.9"/>
          <rect x="${(wx + 2.5).toFixed(1)}" y="${(wy + wh / 2 - 5).toFixed(1)}" width="${Math.max(18, ww - 5).toFixed(1)}" height="10" rx="5" fill="${active ? col.bg : '#94a3b8'}"/>
          <circle cx="${(knobX + 5).toFixed(1)}" cy="${(wy + wh / 2).toFixed(1)}" r="4" fill="#ffffff"/>
          <text x="${(wx + ww / 2).toFixed(1)}" y="${(wy + 8).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="6.4" font-family="sans-serif" font-weight="800" direction="ltr">${lbl}</text>`;
      }

      if (w.kind === 'button') {
        const active = w.action !== 'screen' && readHmiBitTag(s, o, w.tag);
        const fill = active ? col.activeBg : col.bg;
        const txtCol = active ? col.activeText : col.text;
        const lbl = escapeXml((w.label || '').slice(0, 10));
        const hasIcon = w.icon && w.icon !== 'none' && wh >= 20;
        const iconSize = Math.min(ww * 0.42, wh * 0.46, 19);
        const iconSvg = hasIcon
          ? `<svg x="${(wx + (ww - iconSize) / 2).toFixed(1)}" y="${(wy + 3).toFixed(1)}" width="${iconSize.toFixed(1)}" height="${iconSize.toFixed(1)}" viewBox="0 0 24 24">${getSiemensIconInnerSvg(w.icon, txtCol)}</svg>`
          : '';
        const textY = hasIcon ? wy + wh - 4.2 : wy + wh / 2 + 2.8;
        return `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="${ww.toFixed(1)}" height="${wh.toFixed(1)}" rx="2.5" fill="${fill}" stroke="${active ? '#38bdf8' : col.border}" stroke-width="${active ? 1.5 : 1}"/>
          ${iconSvg}
          <text x="${(wx + ww / 2).toFixed(1)}" y="${textY.toFixed(1)}" text-anchor="middle" fill="${txtCol}" font-size="7.4" font-family="sans-serif" font-weight="800" direction="ltr">${lbl}</text>`;
      }

      if (w.kind === 'lamp') {
        const on = readHmiBitTag(s, o, w.tag);
        const lampFill = on ? col.bg : '#334155';
        const lbl = escapeXml((w.label || '').slice(0, 8));
        return `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="${ww.toFixed(1)}" height="${wh.toFixed(1)}" rx="2" fill="#edf2f7" stroke="#64748b" stroke-width="0.9"/>
          <circle cx="${(wx + 9).toFixed(1)}" cy="${(wy + wh / 2).toFixed(1)}" r="4.8" fill="${lampFill}" stroke="#334155" stroke-width="1"/>
          <text x="${(wx + 17).toFixed(1)}" y="${(wy + wh / 2 + 2.6).toFixed(1)}" fill="#0f172a" font-size="7" font-family="'IBM Plex Mono',monospace" font-weight="800" direction="ltr">${lbl}</text>`;
      }

      if (w.kind === 'io_field') {
        const val = readHmiNumTag(s, o, w.tag);
        const dec = w.decimals ?? 0;
        const valTxt = `${val.toFixed(dec)}${w.unit ? ` ${w.unit}` : ''}`;
        const lbl = escapeXml((w.label || '').slice(0, 11));
        return `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="${ww.toFixed(1)}" height="${wh.toFixed(1)}" rx="2" fill="#f8fafc" stroke="#334155" stroke-width="1"/>
          <text x="${(wx + ww / 2).toFixed(1)}" y="${(wy + 8.5).toFixed(1)}" text-anchor="middle" fill="#475569" font-size="6" font-family="sans-serif" font-weight="800" direction="ltr">${lbl}</text>
          <rect x="${(wx + 2.5).toFixed(1)}" y="${(wy + 11).toFixed(1)}" width="${(ww - 5).toFixed(1)}" height="${Math.max(8, wh - 13.5).toFixed(1)}" rx="1.2" fill="#e2e8f0" stroke="#64748b" stroke-width="0.8"/>
          <text x="${(wx + ww / 2).toFixed(1)}" y="${(wy + wh - 5).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="8.6" font-family="'IBM Plex Mono',monospace" font-weight="800" direction="ltr">${escapeXml(valTxt.slice(0, 9))}</text>`;
      }

      if (w.kind === 'bar') {
        const val = readHmiNumTag(s, o, w.tag);
        const lo = w.min ?? 0;
        const hi = w.max ?? 100;
        const pct = Math.max(0, Math.min(1, hi > lo ? (val - lo) / (hi - lo) : 0));
        const fillW = Math.max(0, (ww - 5) * pct);
        return `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="${ww.toFixed(1)}" height="${wh.toFixed(1)}" rx="2" fill="#f1f5f9" stroke="#64748b" stroke-width="0.9"/>
          <rect x="${(wx + 2.5).toFixed(1)}" y="${(wy + wh - 11).toFixed(1)}" width="${(ww - 5).toFixed(1)}" height="8" rx="1.2" fill="#cbd5e1"/>
          <rect x="${(wx + 2.5).toFixed(1)}" y="${(wy + wh - 11).toFixed(1)}" width="${fillW.toFixed(1)}" height="8" rx="1.2" fill="${col.bg}"/>
          <text x="${(wx + 3.5).toFixed(1)}" y="${(wy + 9).toFixed(1)}" fill="#1e293b" font-size="6.4" font-family="'IBM Plex Mono',monospace" font-weight="800" direction="ltr">${escapeXml((w.label || '').slice(0, 12))} ${Math.round(val)}${escapeXml(w.unit || '')}</text>`;
      }

      if (w.kind === 'alarm_banner') {
        const active = readHmiBitTag(s, o, w.tag);
        return `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="${ww.toFixed(1)}" height="${wh.toFixed(1)}" rx="2" fill="${active ? '#b91c1c' : '#e2e8f0'}" stroke="${active ? '#7f1d1d' : '#94a3b8'}" stroke-width="1"/>
          <text x="${(wx + ww / 2).toFixed(1)}" y="${(wy + wh / 2 + 2.5).toFixed(1)}" text-anchor="middle" fill="${active ? '#ffffff' : '#64748b'}" font-size="7" font-family="sans-serif" font-weight="800" direction="ltr">${escapeXml((active ? w.label : 'SYSTEM OK').slice(0, 20))}</text>`;
      }

      if (w.kind === 'text') {
        const lbl = escapeXml((w.label || '').slice(0, 26));
        return `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="${ww.toFixed(1)}" height="${wh.toFixed(1)}" rx="2" fill="${col.bg === '#f1f5f9' ? 'rgba(255,255,255,0.75)' : col.bg}" fill-opacity="0.14" stroke="${col.border}" stroke-opacity="0.35" stroke-width="0.7"/>
          <text x="${(wx + ww / 2).toFixed(1)}" y="${(wy + wh / 2 + 2.8).toFixed(1)}" text-anchor="middle" fill="${col.bg === '#f1f5f9' ? '#0f172a' : col.bg}" font-size="7.6" font-family="sans-serif" font-weight="800" direction="ltr">${lbl}</text>`;
      }

      // graphic
      const active = readHmiBitTag(s, o, w.tag);
      const gfxCol = active ? col.bg : '#334155';
      const iconSz = Math.min(ww * 0.62, wh * 0.56, 30);
      return `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="${ww.toFixed(1)}" height="${wh.toFixed(1)}" rx="2.2" fill="#f8fafc" stroke="${active ? col.bg : '#94a3b8'}" stroke-width="${active ? 1.5 : 0.9}"/>
        <svg x="${(wx + (ww - iconSz) / 2).toFixed(1)}" y="${(wy + 3.5).toFixed(1)}" width="${iconSz.toFixed(1)}" height="${iconSz.toFixed(1)}" viewBox="0 0 24 24">${getSiemensIconInnerSvg(w.icon || 'motor', gfxCol)}</svg>
        <text x="${(wx + ww / 2).toFixed(1)}" y="${(wy + wh - 4).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="6.8" font-family="sans-serif" font-weight="800" direction="ltr">${escapeXml((w.label || '').slice(0, 10))}</text>`;
    })
    .join('');

  return `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="3" fill="${bg.bg}"/>
    <rect x="${sx}" y="${sy}" width="${sw}" height="${hdrH}" rx="2" fill="${bg.headerBg}"/>
    <text x="${sx + 6}" y="${sy + 12.2}" fill="${bg.headerText}" font-size="7.8" font-family="sans-serif" font-weight="800" direction="ltr">${escapeXml((screen.title || screen.name).slice(0, 26))}</text>
    <rect x="${sx + sw - 54}" y="${sy + 3}" width="50" height="12" rx="2" fill="#0f172a"/>
    <circle cx="${sx + sw - 47}" cy="${sy + 9}" r="2.5" fill="${statusColor}"/>
    <text x="${sx + sw - 25}" y="${sy + 11.7}" text-anchor="middle" fill="${statusColor}" font-size="6.7" font-family="'IBM Plex Mono',monospace" font-weight="800" direction="ltr">${statusText}</text>
    ${itemsSvg}`;
}

export interface HmiCompileIssue {
  id: string;
  severity: 'error' | 'warning';
  code: string;
  screenId?: string;
  screenName?: string;
  widgetId?: string;
  fKeyIdx?: number;
  location: string;
  message: string;
  fixable: boolean;
}

export function widgetsOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function findOpenGridSlot(
  widgets: Array<{ x: number; y: number; w: number; h: number }>,
  w: number,
  h: number,
): { x: number; y: number } | null {
  for (let y = 0; y <= 8 - h; y++) {
    for (let x = 0; x <= 12 - w; x++) {
      if (!widgets.some((item) => widgetsOverlap({ x, y, w, h }, item))) {
        return { x, y };
      }
    }
  }
  return null;
}

const BIT_TAG_MAP = new Map(HMI_BIT_TAG_OPTIONS.map((o) => [o.tag, o]));
const NUM_TAG_MAP = new Map(HMI_NUM_TAG_OPTIONS.map((o) => [o.tag, o]));

/**
 * Authentic WinCC Basic project compiler: scans all screens, widgets, and hardware F-keys
 * for invalid tag bindings, read-only writes, broken navigation targets, range errors, and overlaps.
 */
export function compileHmiProject(rawProject: WorkshopHmiProject): HmiCompileIssue[] {
  const project = normalizeHmiProject(rawProject);
  const issues: HmiCompileIssue[] = [];
  const screenIds = new Set(project.screens.map((s) => s.id));
  let seq = 1;
  const push = (item: Omit<HmiCompileIssue, 'id'>) => {
    issues.push({ id: `iss_${seq++}`, ...item });
  };

  for (const scr of project.screens) {
    if (scr.widgets.length === 0) {
      push({
        severity: 'warning',
        code: 'W_EMPTY_SCREEN',
        screenId: scr.id,
        screenName: scr.name,
        location: scr.name,
        message: `الشاشة (${scr.name}) فارغة بدون أي عناصر.`,
        fixable: false,
      });
    }

    // Check widget-level rules
    for (let i = 0; i < scr.widgets.length; i++) {
      const w = scr.widgets[i];
      const loc = `${scr.name} › ${w.label || w.kind}`;

      // Bounds check
      if (w.x < 0 || w.y < 0 || w.x + w.w > 12 || w.y + w.h > 8) {
        push({
          severity: 'error',
          code: 'E_OUT_OF_BOUNDS',
          screenId: scr.id,
          screenName: scr.name,
          widgetId: w.id,
          location: loc,
          message: `العنصر خارج حدود الشاشة (الشبكة 12×8).`,
          fixable: true,
        });
      }

      if (w.kind === 'button') {
        const act = w.action || 'momentary';
        if (act === 'screen') {
          if (!w.targetScreenId || !screenIds.has(w.targetScreenId)) {
            push({
              severity: 'error',
              code: 'E_BROKEN_SCREEN_LINK',
              screenId: scr.id,
              screenName: scr.name,
              widgetId: w.id,
              location: loc,
              message: `زر الانتقال "${w.label}" مربوط بشاشة غير موجودة أو محذوفة.`,
              fixable: true,
            });
          }
        } else {
          const meta = w.tag ? BIT_TAG_MAP.get(w.tag) : undefined;
          if (!w.tag || !meta) {
            push({
              severity: 'error',
              code: 'E_MISSING_BTN_TAG',
              screenId: scr.id,
              screenName: scr.name,
              widgetId: w.id,
              location: loc,
              message: `الزر "${w.label}" غير مربوط بعنوان بت صحيح في الـ PLC.`,
              fixable: true,
            });
          } else if (!meta.writable) {
            push({
              severity: 'error',
              code: 'E_READONLY_BTN_TAG',
              screenId: scr.id,
              screenName: scr.name,
              widgetId: w.id,
              location: loc,
              message: `لا يمكن للزر "${w.label}" الكتابة على (${w.tag}) لأنه للقراءة فقط — استخدم HMI_1..8 أو M0.0..M1.7.`,
              fixable: true,
            });
          }
        }
      } else if (w.kind === 'switch') {
        const meta = w.tag ? BIT_TAG_MAP.get(w.tag) : undefined;
        if (!w.tag || !meta || !meta.writable) {
          push({
            severity: 'error',
            code: 'E_INVALID_SWITCH_TAG',
            screenId: scr.id,
            screenName: scr.name,
            widgetId: w.id,
            location: loc,
            message: `المفتاح "${w.label}" يحتاج تاج قابل للكتابة (HMI_1..8 أو M0.0..M1.7).`,
            fixable: true,
          });
        }
      } else if (w.kind === 'io_field' || w.kind === 'bar') {
        const meta = w.tag ? NUM_TAG_MAP.get(w.tag) : undefined;
        if (!w.tag || !meta) {
          push({
            severity: 'error',
            code: 'E_INVALID_NUM_TAG',
            screenId: scr.id,
            screenName: scr.name,
            widgetId: w.id,
            location: loc,
            message: `العنوان الرقمي (${w.tag || 'فارغ'}) غير موجود في جدول ذاكرة الـ PLC (المتاح: HMI_SP, MW0..MW7, AQ0, C/T).`,
            fixable: true,
          });
        } else if (w.kind === 'io_field' && w.ioMode !== 'output' && !meta.writable) {
          push({
            severity: 'error',
            code: 'E_READONLY_IO_FIELD',
            screenId: scr.id,
            screenName: scr.name,
            widgetId: w.id,
            location: loc,
            message: `خانة الإدخال "${w.label}" مضبوطة على (Input/Output) بينما التاج (${w.tag}) للقراءة فقط.`,
            fixable: true,
          });
        }
        const lo = w.min ?? 0;
        const hi = w.max ?? 100;
        if (lo >= hi) {
          push({
            severity: 'error',
            code: 'E_INVALID_RANGE',
            screenId: scr.id,
            screenName: scr.name,
            widgetId: w.id,
            location: loc,
            message: `نطاق القيم غير صحيح في "${w.label}" (أقل قيمة ${lo} ≥ أقصى قيمة ${hi}).`,
            fixable: true,
          });
        }
      } else if (w.kind === 'lamp' || w.kind === 'alarm_banner') {
        if (!w.tag || !BIT_TAG_MAP.has(w.tag)) {
          push({
            severity: 'warning',
            code: 'W_MISSING_IND_TAG',
            screenId: scr.id,
            screenName: scr.name,
            widgetId: w.id,
            location: loc,
            message: `العنصر "${w.label}" غير مربوط بتاج بت صحيح من الـ PLC.`,
            fixable: true,
          });
        }
      }

      if (w.visibilityTag && !BIT_TAG_MAP.has(w.visibilityTag)) {
        push({
          severity: 'warning',
          code: 'W_INVALID_VIS_TAG',
          screenId: scr.id,
          screenName: scr.name,
          widgetId: w.id,
          location: loc,
          message: `شرط الظهور (Visibility) للعنصر "${w.label}" مربوط بتاج غير موجود (${w.visibilityTag}).`,
          fixable: true,
        });
      }

      if (w.flashTag && !BIT_TAG_MAP.has(w.flashTag)) {
        push({
          severity: 'warning',
          code: 'W_INVALID_FLASH_TAG',
          screenId: scr.id,
          screenName: scr.name,
          widgetId: w.id,
          location: loc,
          message: `شرط الوميض (Flashing) للعنصر "${w.label}" مربوط بتاج غير موجود (${w.flashTag}).`,
          fixable: true,
        });
      }

      // Overlap detection against later widgets on same screen
      for (let j = i + 1; j < scr.widgets.length; j++) {
        const other = scr.widgets[j];
        if (widgetsOverlap(w, other)) {
          push({
            severity: 'warning',
            code: 'W_WIDGET_OVERLAP',
            screenId: scr.id,
            screenName: scr.name,
            widgetId: other.id,
            location: `${scr.name} › ${other.label || other.kind}`,
            message: `تداخل في المكان بين "${w.label || w.kind}" و "${other.label || other.kind}".`,
            fixable: true,
          });
        }
      }
    }

    // Check per-screen Local Function Key overrides (F1..F8)
    if (scr.localFKeys) {
      HMI_FKEY_ORDER.forEach((k, idx) => {
        const fk = scr.localFKeys?.[k];
        if (!fk || fk.action === 'none') return;
        if (fk.action === 'screen') {
          if (!fk.targetScreenId || !screenIds.has(fk.targetScreenId)) {
            push({
              severity: 'error',
              code: 'E_LOCAL_FKEY_SCREEN',
              screenId: scr.id,
              screenName: scr.name,
              fKeyIdx: idx,
              location: `${scr.name} › ${k} (Local)`,
              message: `المفتاح المحلي ${k} في شاشة (${scr.name}) مربوط بشاشة غير موجودة.`,
              fixable: true,
            });
          }
        } else {
          const meta = fk.tag ? BIT_TAG_MAP.get(fk.tag) : undefined;
          if (!fk.tag || !meta || !meta.writable) {
            push({
              severity: 'error',
              code: 'E_LOCAL_FKEY_TAG',
              screenId: scr.id,
              screenName: scr.name,
              fKeyIdx: idx,
              location: `${scr.name} › ${k} (Local)`,
              message: `المفتاح المحلي ${k} في شاشة (${scr.name}) يحتاج تاج قابل للكتابة (HMI_1..8 أو M).`,
              fixable: true,
            });
          }
        }
      });
    }
  }

  // Check Global physical F1..F8 hardware keys
  project.fKeys.forEach((fk, idx) => {
    if (fk.action === 'none') return;
    if (fk.action === 'screen') {
      if (!fk.targetScreenId || !screenIds.has(fk.targetScreenId)) {
        push({
          severity: 'error',
          code: 'E_FKEY_BROKEN_SCREEN',
          fKeyIdx: idx,
          location: `Global Key ${fk.key}`,
          message: `الزر ${fk.key} (Global) مربوط بشاشة غير موجودة أو محذوفة.`,
          fixable: true,
        });
      }
    } else {
      const meta = fk.tag ? BIT_TAG_MAP.get(fk.tag) : undefined;
      if (!fk.tag || !meta || !meta.writable) {
        push({
          severity: 'error',
          code: 'E_FKEY_INVALID_TAG',
          fKeyIdx: idx,
          location: `Global Key ${fk.key}`,
          message: `الزر ${fk.key} (Global) يحتاج تاج قابل للكتابة (HMI_1..8 أو M0.0..M1.7).`,
          fixable: true,
        });
      }
    }
  });

  return issues;
}

/**
 * Automatically repairs all fixable errors & warnings detected by `compileHmiProject`.
 */
export function autoFixHmiProject(rawProject: WorkshopHmiProject): WorkshopHmiProject {
  const project = normalizeHmiProject(rawProject);
  const firstScreenId = project.screens[0]?.id;
  const screenIds = new Set(project.screens.map((s) => s.id));

  const fixedScreens: WorkshopHmiScreen[] = project.screens.map((scr) => {
    const placed: typeof scr.widgets = [];
    for (const rawW of scr.widgets) {
      const w = { ...rawW };
      w.w = Math.max(1, Math.min(12, Math.round(w.w)));
      w.h = Math.max(1, Math.min(8, Math.round(w.h)));
      w.x = Math.max(0, Math.min(12 - w.w, Math.round(w.x)));
      w.y = Math.max(0, Math.min(8 - w.h, Math.round(w.y)));

      if (w.kind === 'button') {
        const act = w.action || 'momentary';
        if (act === 'screen') {
          if (!w.targetScreenId || !screenIds.has(w.targetScreenId)) {
            w.targetScreenId = firstScreenId;
          }
        } else {
          const meta = w.tag ? BIT_TAG_MAP.get(w.tag) : undefined;
          if (!meta || !meta.writable) {
            w.tag = 'HMI_1';
          }
        }
      } else if (w.kind === 'switch') {
        const meta = w.tag ? BIT_TAG_MAP.get(w.tag) : undefined;
        if (!meta || !meta.writable) {
          w.tag = 'HMI_3';
        }
      } else if (w.kind === 'io_field' || w.kind === 'bar') {
        let meta = w.tag ? NUM_TAG_MAP.get(w.tag) : undefined;
        if (!meta) {
          w.tag = 'MW0';
          meta = NUM_TAG_MAP.get('MW0');
        }
        if (w.kind === 'io_field' && w.ioMode !== 'output' && meta && !meta.writable) {
          w.ioMode = 'output';
        }
        const lo = w.min ?? 0;
        const hi = w.max ?? 100;
        if (lo >= hi) {
          w.min = 0;
          w.max = Math.max(100, lo + 100);
        }
      } else if (w.kind === 'lamp' || w.kind === 'alarm_banner') {
        if (!w.tag || !BIT_TAG_MAP.has(w.tag)) {
          w.tag = w.kind === 'alarm_banner' ? 'I0.1' : 'Q0.0';
        }
      }

      if (w.visibilityTag && !BIT_TAG_MAP.has(w.visibilityTag)) {
        delete w.visibilityTag;
      }
      if (w.flashTag && !BIT_TAG_MAP.has(w.flashTag)) {
        delete w.flashTag;
      }

      // Resolve overlap by moving colliding later widget to first free grid slot
      if (placed.some((p) => widgetsOverlap(p, w))) {
        const slot = findOpenGridSlot(placed, w.w, w.h);
        if (slot) {
          w.x = slot.x;
          w.y = slot.y;
        }
      }
      placed.push(w);
    }

    let fixedLocalFKeys = scr.localFKeys;
    if (scr.localFKeys) {
      const nextLocal: NonNullable<WorkshopHmiScreen['localFKeys']> = {};
      HMI_FKEY_ORDER.forEach((k, idx) => {
        const fk = scr.localFKeys?.[k];
        if (!fk) return;
        if (fk.action === 'none') {
          nextLocal[k] = fk;
        } else if (fk.action === 'screen') {
          nextLocal[k] = {
            ...fk,
            targetScreenId:
              fk.targetScreenId && screenIds.has(fk.targetScreenId)
                ? fk.targetScreenId
                : firstScreenId,
          };
        } else {
          const meta = fk.tag ? BIT_TAG_MAP.get(fk.tag) : undefined;
          nextLocal[k] = {
            ...fk,
            tag: meta && meta.writable ? fk.tag : `HMI_${idx + 1}`,
          };
        }
      });
      fixedLocalFKeys = nextLocal;
    }

    return { ...scr, widgets: placed, ...(fixedLocalFKeys ? { localFKeys: fixedLocalFKeys } : {}) };
  });

  const fixedFKeys = project.fKeys.map((fk, idx) => {
    if (fk.action === 'none') return fk;
    if (fk.action === 'screen') {
      if (!fk.targetScreenId || !screenIds.has(fk.targetScreenId)) {
        return { ...fk, targetScreenId: firstScreenId };
      }
      return fk;
    }
    const meta = fk.tag ? BIT_TAG_MAP.get(fk.tag) : undefined;
    if (!meta || !meta.writable) {
      return { ...fk, tag: `HMI_${idx + 1}` };
    }
    return fk;
  });

  return { ...project, screens: fixedScreens, fKeys: fixedFKeys };
}
