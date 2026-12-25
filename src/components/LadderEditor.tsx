import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  BookOpen,
  Check,
  CheckCircle2,
  Cpu,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileCode2,
  GitBranch,
  HardDrive,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  MousePointer2,
  Network,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Search,
  Sliders,
  Square,
  Table2,
  Tag,
  Trash2,
  Undo2,
  Upload,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  compileLadderGrid,
  COUNTER_IDS,
  CPU_DI_ADDRESSES,
  CPU_DQ_ADDRESSES,
  createBlankLadderGrid,
  createDefaultLadderGrid,
  createEmptyGridRow,
  getLadderCrossReference,
  MEM_BIT_ADDRESSES,
  NET_BIT_ADDRESSES,
  SM_DI_ADDRESSES,
  TIMER_IDS,
  WORD_ADDRESSES,
} from '../engine/ladderEngine';
import type {
  LadderGridCell,
  LadderGridProgram,
  LadderGridRow,
  LadderTrace,
  PlcInputBit,
  PlcOutputBit,
  WorkshopPlcConfig,
} from '../types/workshop';
import { LadderCellPickerModal } from './LadderCellPickerModal';

type CadTool = 'select' | 'hwire' | 'vwire' | 'erase' | 'stamp';
type WorkspaceView = 'ob1' | 'tags' | 'watch' | 'device' | 'xref' | 'templates';
type TagFilterGroup = 'all' | 'cpu_di' | 'sm_di' | 'cpu_dq' | 'mem' | 'words' | 'net';

interface LadderEditorProps {
  program: LadderGridProgram;
  onDownload: (nextProgram: LadderGridProgram) => void;
  trace?: LadderTrace;
  powered: boolean;
  simRunning: boolean;
  cpuRun: boolean;
  directFullScreen?: boolean;
  onClose?: () => void;
  cpuMode?: 'RUN' | 'STOP';
  onToggleCpuMode?: () => void;
  config?: WorkshopPlcConfig;
  onChangeConfig?: (next: WorkshopPlcConfig) => void;
  smCount?: number;
  p1Link?: boolean;
  p2Link?: boolean;
  hmiOnline?: boolean;
}

const CELL_W = 132;
const RUNG_COL_W = 46;
const RAIL_W = 12;
const ROW_H = 74;
const SHEET_BASE_W = RUNG_COL_W + RAIL_W + CELL_W * 6 + RAIL_W;

function cloneProgram(p: LadderGridProgram): LadderGridProgram {
  return JSON.parse(JSON.stringify(p)) as LadderGridProgram;
}

interface QuickInstructionSpec {
  id: string;
  group: 'bit' | 'timer' | 'counter' | 'compare' | 'math' | 'analog';
  symbol: string;
  label: string;
  isOutputCol: boolean;
  create: () => LadderGridCell;
}

const STEP7_INSTRUCTIONS: QuickInstructionSpec[] = [
  // Bit logic operations
  { id: 'no', group: 'bit', symbol: '─| |─', label: 'NO Contact', isOutputCol: false, create: () => ({ kind: 'no', addr: 'I0.0' }) },
  { id: 'nc', group: 'bit', symbol: '─|/|─', label: 'NC Contact', isOutputCol: false, create: () => ({ kind: 'nc', addr: 'I0.1' }) },
  { id: 'pos', group: 'bit', symbol: '─|P|─', label: 'P_TRIG', isOutputCol: false, create: () => ({ kind: 'pos', addr: 'I0.0' }) },
  { id: 'neg', group: 'bit', symbol: '─|N|─', label: 'N_TRIG', isOutputCol: false, create: () => ({ kind: 'neg', addr: 'I0.0' }) },
  { id: 'coil', group: 'bit', symbol: '─( )─', label: 'Assignment', isOutputCol: true, create: () => ({ kind: 'coil', addr: 'Q0.0' }) },
  { id: 'set', group: 'bit', symbol: '─(S)─', label: 'Set Bit', isOutputCol: true, create: () => ({ kind: 'set', addr: 'Q0.0' }) },
  { id: 'reset', group: 'bit', symbol: '─(R)─', label: 'Reset Bit', isOutputCol: true, create: () => ({ kind: 'reset', addr: 'Q0.0' }) },
  // Timers
  { id: 'ton', group: 'timer', symbol: 'TON', label: 'On-Delay', isOutputCol: false, create: () => ({ kind: 'ton', timerId: 'T1', ptSec: 3 }) },
  { id: 'tof', group: 'timer', symbol: 'TOF', label: 'Off-Delay', isOutputCol: false, create: () => ({ kind: 'tof', timerId: 'T2', ptSec: 3 }) },
  { id: 'tp', group: 'timer', symbol: 'TP', label: 'Pulse', isOutputCol: false, create: () => ({ kind: 'tp', timerId: 'T3', ptSec: 2 }) },
  { id: 'rto', group: 'timer', symbol: 'TONR', label: 'Retentive', isOutputCol: false, create: () => ({ kind: 'rto', timerId: 'T4', ptSec: 5, resetAddr: 'I0.1' }) },
  // Counters
  { id: 'ctu', group: 'counter', symbol: 'CTU', label: 'Count Up', isOutputCol: false, create: () => ({ kind: 'ctu', counterId: 'C1', pv: 5, resetAddr: 'I0.1' }) },
  { id: 'ctd', group: 'counter', symbol: 'CTD', label: 'Count Down', isOutputCol: false, create: () => ({ kind: 'ctd', counterId: 'C2', pv: 5, resetAddr: 'I0.1' }) },
  // Comparators
  { id: 'equ', group: 'compare', symbol: '==', label: 'Equal', isOutputCol: false, create: () => ({ kind: 'equ', srcA: 'MW0', srcB: '10' }) },
  { id: 'neq', group: 'compare', symbol: '<>', label: 'Not Equal', isOutputCol: false, create: () => ({ kind: 'neq', srcA: 'MW0', srcB: '0' }) },
  { id: 'grt', group: 'compare', symbol: '>', label: 'Greater', isOutputCol: false, create: () => ({ kind: 'grt', srcA: 'MW0', srcB: '5' }) },
  { id: 'geq', group: 'compare', symbol: '>=', label: 'Greater/Eq', isOutputCol: false, create: () => ({ kind: 'geq', srcA: 'C1.CV', srcB: '3' }) },
  { id: 'les', group: 'compare', symbol: '<', label: 'Less', isOutputCol: false, create: () => ({ kind: 'les', srcA: 'MW0', srcB: '50' }) },
  { id: 'leq', group: 'compare', symbol: '<=', label: 'Less/Eq', isOutputCol: false, create: () => ({ kind: 'leq', srcA: 'MW0', srcB: '100' }) },
  // Math & Move
  { id: 'mov', group: 'math', symbol: 'MOVE', label: 'Move Value', isOutputCol: false, create: () => ({ kind: 'mov', srcA: 'HMI_SP', dest: 'MW0' }) },
  { id: 'add', group: 'math', symbol: 'ADD', label: 'Add', isOutputCol: false, create: () => ({ kind: 'add', srcA: 'MW0', srcB: '1', dest: 'MW1' }) },
  { id: 'sub', group: 'math', symbol: 'SUB', label: 'Subtract', isOutputCol: false, create: () => ({ kind: 'sub', srcA: 'MW0', srcB: '1', dest: 'MW1' }) },
  { id: 'mul', group: 'math', symbol: 'MUL', label: 'Multiply', isOutputCol: false, create: () => ({ kind: 'mul', srcA: 'MW0', srcB: '2', dest: 'MW1' }) },
  { id: 'div', group: 'math', symbol: 'DIV', label: 'Divide', isOutputCol: false, create: () => ({ kind: 'div', srcA: 'MW0', srcB: '2', dest: 'MW1' }) },
  // Analog & Process
  { id: 'scale', group: 'analog', symbol: 'SCALE', label: 'Scale Value', isOutputCol: false, create: () => ({ kind: 'scale', src: 'HMI_SP', inMin: 0, inMax: 100, outMin: 0, outMax: 10, dest: 'AQ0' }) },
  { id: 'hyst', group: 'analog', symbol: 'HYST', label: 'Hysteresis', isOutputCol: false, create: () => ({ kind: 'hyst', src: 'AI0', low: 3, high: 7 }) },
  { id: 'aq_move', group: 'analog', symbol: 'AQ0', label: 'Analog Out', isOutputCol: true, create: () => ({ kind: 'aq_move', volts: 5, src: 'AQ0' }) },
];

const INSTRUCTION_GROUP_LABELS: Record<QuickInstructionSpec['group'], string> = {
  bit: 'Bit logic operations',
  timer: 'Timer operations',
  counter: 'Counter operations',
  compare: 'Comparator operations',
  math: 'Math & Move',
  analog: 'Analog & Process (AQ0)',
};

const INDUSTRIAL_TEMPLATES: Array<{
  id: string;
  title: string;
  desc: string;
  build: () => LadderGridProgram;
}> = [
  {
    id: 'hmi_motor_vfd',
    title: 'ربط شاشة سيمنز KTP700 + إنفرتر V20 (جاهز للتجربة مع الشاشة)',
    desc: 'HMI_1 تشغيل، HMI_2 إيقاف، HMI_3 عكس اتجاه، و HMI_SP يضبط سرعة AQ0 (0–10V) مع Q0.0/Q0.1/Q0.2',
    build: () => ({
      rows: [
        {
          id: 'hm_1',
          comment: 'Network 1: HMI_1 (Start) / HMI_2 (Stop) Seal-In Latch → Q0.0 (RUN).',
          cells: [
            { kind: 'no', addr: 'HMI_1' },
            { kind: 'nc', addr: 'HMI_2' },
            { kind: 'nc', addr: 'I0.1' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'coil', addr: 'Q0.0' },
          ],
          vWires: [true, false, false, false, false],
        },
        {
          id: 'hm_2',
          comment: '',
          cells: [{ kind: 'no', addr: 'Q0.0' }, null, null, null, null, null],
          vWires: [false, false, false, false, false],
        },
        createEmptyGridRow(),
        {
          id: 'hm_4',
          comment: 'Network 2: Stopped Lamp Q0.1 active when Q0.0 is OFF.',
          cells: [
            { kind: 'nc', addr: 'Q0.0' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'coil', addr: 'Q0.1' },
          ],
          vWires: [false, false, false, false, false],
        },
        createEmptyGridRow(),
        {
          id: 'hm_6',
          comment: 'Network 3: HMI_3 Reverse command drives Q0.2 while motor is running.',
          cells: [
            { kind: 'no', addr: 'Q0.0' },
            { kind: 'no', addr: 'HMI_3' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'coil', addr: 'Q0.2' },
          ],
          vWires: [false, false, false, false, false],
        },
        createEmptyGridRow(),
        {
          id: 'hm_8',
          comment: 'Network 4: Scale HMI_SP (0..100%) to 0..10V on AQ0 when Q0.0 is ON.',
          cells: [
            { kind: 'no', addr: 'Q0.0' },
            { kind: 'scale', src: 'HMI_SP', inMin: 0, inMax: 100, outMin: 0, outMax: 10, dest: 'AQ0' },
            { kind: 'mov', srcA: 'HMI_SP', dest: 'MW0' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'aq_move', volts: 0, src: 'AQ0' },
          ],
          vWires: [false, false, false, false, false],
        },
        ...Array.from({ length: 4 }, () => createEmptyGridRow()),
      ],
      tags: {
        HMI_1: 'HMI Start',
        HMI_2: 'HMI Stop',
        HMI_3: 'HMI Reverse',
        'I0.1': 'HW Stop',
        'Q0.0': 'Motor RUN',
        'Q0.1': 'Stop Lamp',
        'Q0.2': 'Motor REV',
        MW0: 'Speed Ref %',
      },
    }),
  },
  {
    id: 'latch',
    title: 'Start / Stop Seal-In Latch',
    desc: 'I0.0 توازي مع Q0.0 وتوالي مع STOP (I0.1 NC) لتشغيل Q0.0 + لمبة إيقاف Q0.1',
    build: () => createDefaultLadderGrid(),
  },
  {
    id: 'ton_seq',
    title: 'تشغيل متتابع بتايمر TON',
    desc: 'I0.0 يشغّل Q0.0 فوراً، وبعد 3 ثواني T1 يشغّل Q0.1 تلقائياً',
    build: () => ({
      rows: [
        {
          id: 'seq_1',
          comment: 'Stage 1: I0.0 energizes Q0.0 immediately.',
          cells: [
            { kind: 'no', addr: 'I0.0' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'coil', addr: 'Q0.0' },
          ],
          vWires: [false, false, false, false, false],
        },
        createEmptyGridRow(),
        {
          id: 'seq_3',
          comment: 'Stage 2: After 3.0s delay (TON T1), Q0.1 energizes.',
          cells: [
            { kind: 'no', addr: 'Q0.0' },
            { kind: 'ton', timerId: 'T1', ptSec: 3 },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'coil', addr: 'Q0.1' },
          ],
          vWires: [false, false, false, false, false],
        },
        ...Array.from({ length: 9 }, () => createEmptyGridRow()),
      ],
      tags: {
        'I0.0': 'RUN Switch',
        'Q0.0': 'Motor 1',
        'Q0.1': 'Motor 2',
      },
    }),
  },
  {
    id: 'ctu_cmp',
    title: 'عدّاد CTU + مقارنة GEQ + تصفير من SM 1221',
    desc: 'I0.0 يعد في C1، لما C1.CV >= 3 يشغّل Q0.0، ومدخل التوسعة I2.0 يصفّر العدّاد',
    build: () => ({
      rows: [
        {
          id: 'cnt_1',
          comment: 'Count pulses on I0.0 in C1 (PV=3); SM 1221 I2.0 resets.',
          cells: [
            { kind: 'no', addr: 'I0.0' },
            { kind: 'ctu', counterId: 'C1', pv: 3, resetAddr: 'I2.0' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'coil', addr: 'M0.0' },
          ],
          vWires: [false, false, false, false, false],
        },
        createEmptyGridRow(),
        {
          id: 'cnt_3',
          comment: 'Compare C1.CV >= 3 to energize Q0.0 output.',
          cells: [
            { kind: 'geq', srcA: 'C1.CV', srcB: '3' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'coil', addr: 'Q0.0' },
          ],
          vWires: [false, false, false, false, false],
        },
        ...Array.from({ length: 9 }, () => createEmptyGridRow()),
      ],
      tags: {
        'I0.0': 'Count Sensor',
        'I2.0': 'Reset Counter',
        'M0.0': 'Count Done',
        'Q0.0': 'Batch Output',
      },
    }),
  },
  {
    id: 'bottle_line',
    title: 'خط تعبئة صناعي (متعدد الفروع V-wire)',
    desc: 'مثال حقيقي بفروع توازي متعددة وذاكرة M0.0/M0.1 وحساسات وإنذار أعطال Q0.1',
    build: () => ({
      rows: [
        {
          id: 'bl_1',
          comment: 'Start/stop seal-in; STOP (I0.1) or E-STOP (I0.2) resets RUN.',
          cells: [
            { kind: 'no', addr: 'I0.1' },
            { kind: 'no', addr: 'I0.2' },
            { kind: 'pos', addr: 'I0.0' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'coil', addr: 'M0.0' },
          ],
          vWires: [false, true, true, false, false],
        },
        {
          id: 'bl_2',
          comment: '',
          cells: [null, null, { kind: 'no', addr: 'M0.0' }, null, null, null],
          vWires: [false, false, false, false, false],
        },
        createEmptyGridRow(),
        {
          id: 'bl_4',
          comment: 'Conveyor Q0.0 runs while RUN active and bottle not at nozzle (I0.3).',
          cells: [
            { kind: 'no', addr: 'M0.0' },
            { kind: 'nc', addr: 'I0.3' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'coil', addr: 'Q0.0' },
          ],
          vWires: [false, false, false, false, false],
        },
        createEmptyGridRow(),
        {
          id: 'bl_6',
          comment: 'Fault alarm Q0.1 if STOP (I0.1) OR E-STOP (I0.2) OR SM Low Tank (I2.0).',
          cells: [
            { kind: 'nc', addr: 'I0.1' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'coil', addr: 'Q0.1' },
          ],
          vWires: [true, false, false, false, false],
        },
        {
          id: 'bl_7',
          comment: '',
          cells: [{ kind: 'nc', addr: 'I0.2' }, null, null, null, null, null],
          vWires: [true, false, false, false, false],
        },
        {
          id: 'bl_8',
          comment: '',
          cells: [{ kind: 'no', addr: 'I2.0' }, null, null, null, null, null],
          vWires: [false, false, false, false, false],
        },
        ...Array.from({ length: 4 }, () => createEmptyGridRow()),
      ],
      tags: {
        'I0.0': 'START',
        'I0.1': 'STOP healthy',
        'I0.2': 'E-STOP healthy',
        'I0.3': 'Bottle sensor',
        'I2.0': 'LOW tank',
        'M0.0': 'RUN seal-in',
        'Q0.0': 'KM1 conveyor',
        'Q0.1': 'Fault alarm',
      },
    }),
  },
  {
    id: 'aq_scale',
    title: 'تحكم سرعة إنفرتر SCALE → AQ0 (0–10V)',
    desc: 'كل ضغطة I0.0 تعد في C1 (0..5) وتحوّله بـ SCALE لـ 0–10V على خرج AQ0 مباشرة',
    build: () => ({
      rows: [
        {
          id: 'aq_1',
          comment: 'Step counter C1 (0..5) with reset on I2.0.',
          cells: [
            { kind: 'no', addr: 'I0.0' },
            { kind: 'ctu', counterId: 'C1', pv: 5, resetAddr: 'I2.0' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'coil', addr: 'M0.0' },
          ],
          vWires: [false, false, false, false, false],
        },
        createEmptyGridRow(),
        {
          id: 'aq_3',
          comment: 'Scale C1.CV (0..5) linearly into 0..10V on AQ0.',
          cells: [
            { kind: 'wire' },
            {
              kind: 'scale',
              src: 'C1.CV',
              inMin: 0,
              inMax: 5,
              outMin: 0,
              outMax: 10,
              dest: 'AQ0',
            },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'wire' },
            { kind: 'aq_move', volts: 0, src: 'AQ0' },
          ],
          vWires: [false, false, false, false, false],
        },
        ...Array.from({ length: 9 }, () => createEmptyGridRow()),
      ],
      tags: {
        'I0.0': 'Speed +',
        'I2.0': 'Speed Reset',
        'M0.0': 'Max Speed',
      },
    }),
  },
];

interface TagRowDef {
  addr: string;
  group: Exclude<TagFilterGroup, 'all'>;
  dataType: 'Bool' | 'Int / Word';
  area: string;
}

const ALL_PLC_TAG_ROWS: TagRowDef[] = [
  ...CPU_DI_ADDRESSES.map((addr) => ({ addr, group: 'cpu_di' as const, dataType: 'Bool' as const, area: 'CPU 1215C DI' })),
  ...SM_DI_ADDRESSES.map((addr) => ({ addr, group: 'sm_di' as const, dataType: 'Bool' as const, area: 'SM 1221 Expansion' })),
  ...CPU_DQ_ADDRESSES.map((addr) => ({ addr, group: 'cpu_dq' as const, dataType: 'Bool' as const, area: 'CPU 1215C DQ' })),
  ...MEM_BIT_ADDRESSES.map((addr) => ({ addr, group: 'mem' as const, dataType: 'Bool' as const, area: 'Bit Memory (M)' })),
  ...WORD_ADDRESSES.map((addr) => ({ addr, group: 'words' as const, dataType: 'Int / Word' as const, area: 'Word Memory (MW)' })),
  ...NET_BIT_ADDRESSES.map((addr) => ({ addr, group: 'net' as const, dataType: 'Bool' as const, area: 'PROFINET / HMI' })),
];

export const LadderEditor: React.FC<LadderEditorProps> = ({
  program,
  onDownload,
  trace,
  powered,
  simRunning,
  cpuRun,
  directFullScreen = false,
  onClose,
  cpuMode,
  onToggleCpuMode,
  config,
  onChangeConfig,
  smCount = 0,
  p1Link = false,
  p2Link = false,
  hmiOnline = false,
}) => {
  const [draft, setDraft] = useState<LadderGridProgram>(() => cloneProgram(program));
  const [undoStack, setUndoStack] = useState<LadderGridProgram[]>([]);
  const [redoStack, setRedoStack] = useState<LadderGridProgram[]>([]);
  const [activeView, setActiveView] = useState<WorkspaceView>('ob1');
  const [tool, setTool] = useState<CadTool>('select');
  const [activeStampId, setActiveStampId] = useState<string | null>(null);
  const [onlineMon, setOnlineMon] = useState(true);
  const [fullScreen, setFullScreen] = useState(directFullScreen);
  const [zoom, setZoom] = useState<number>(88);
  const [pickerTarget, setPickerTarget] = useState<{ rowIdx: number; colIdx: number } | null>(null);
  const [highlightCell, setHighlightCell] = useState<{ rowIdx: number; colIdx: number } | null>(null);
  const [rowMenuIdx, setRowMenuIdx] = useState<number | null>(null);
  const [showCompileDrawer, setShowCompileDrawer] = useState<boolean>(true);
  const [toastMsg, setToastMsg] = useState<{ text: string; tone: 'ok' | 'warn' | 'err' } | null>(null);
  const [tagFilter, setTagFilter] = useState<TagFilterGroup>('all');
  const [tagSearch, setTagSearch] = useState('');
  const [xrefSearch, setXrefSearch] = useState('');
  const [instFilter, setInstFilter] = useState('');

  const scrollWrapRef = useRef<HTMLDivElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const skipExternalSyncRef = useRef(false);

  const externalSig = useMemo(() => JSON.stringify(program), [program]);
  useEffect(() => {
    if (skipExternalSyncRef.current) {
      skipExternalSyncRef.current = false;
      return;
    }
    setDraft(cloneProgram(program));
  }, [externalSig]); // eslint-disable-line react-hooks/exhaustive-deps

  const showToast = useCallback((text: string, tone: 'ok' | 'warn' | 'err' = 'ok') => {
    setToastMsg({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  // Auto-fit sheet width cleanly on initial open
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const w = scrollWrapRef.current?.clientWidth;
      if (!w) return;
      const pct = Math.max(55, Math.min(100, Math.floor(((w - 24) / SHEET_BASE_W) * 100)));
      setZoom(pct);
    });
    return () => {
      window.cancelAnimationFrame(raf);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const monLive = onlineMon && powered && simRunning && cpuRun && Boolean(trace?.railPowered);

  const compileIssues = useMemo(() => compileLadderGrid(draft), [draft]);
  const errorCount = useMemo(
    () => compileIssues.filter((i) => i.severity === 'error').length,
    [compileIssues],
  );
  const warningCount = useMemo(
    () => compileIssues.filter((i) => i.severity === 'warning').length,
    [compileIssues],
  );
  const crossRefMap = useMemo(() => getLadderCrossReference(draft), [draft]);

  const anyForce = useMemo(() => {
    if (!config) return false;
    return (
      Object.keys(config.forceI || {}).length > 0 ||
      Object.keys(config.forceQ || {}).length > 0 ||
      config.forceAqVolts !== null && config.forceAqVolts !== undefined
    );
  }, [config]);

  const commitDraft = useCallback(
    (next: LadderGridProgram, pushUndo = true) => {
      const cleaned = cloneProgram(next);
      if (pushUndo) {
        setUndoStack((prev) => [...prev.slice(-29), cloneProgram(draft)]);
        setRedoStack([]);
      }
      setDraft(cleaned);
      skipExternalSyncRef.current = true;
      onDownload(cleaned);
    },
    [draft, onDownload],
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s.slice(-29), cloneProgram(draft)]);
    setDraft(cloneProgram(prev));
    skipExternalSyncRef.current = true;
    onDownload(cloneProgram(prev));
  }, [draft, onDownload, undoStack]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s.slice(-29), cloneProgram(draft)]);
    setDraft(cloneProgram(next));
    skipExternalSyncRef.current = true;
    onDownload(cloneProgram(next));
  }, [draft, onDownload, redoStack]);

  // Keyboard Ctrl+Z / Ctrl+Y support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pickerTarget) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleRedo, handleUndo, pickerTarget]);

  const handleCompile = () => {
    setShowCompileDrawer(true);
    if (errorCount > 0) {
      showToast(`فشل الترجمة: ${errorCount} أخطاء و ${warningCount} تحذيرات`, 'err');
    } else if (warningCount > 0) {
      showToast(`تمت الترجمة: 0 أخطاء و ${warningCount} تحذيرات`, 'warn');
    } else {
      showToast('Compile OK — 0 أخطاء، 0 تحذيرات ✓', 'ok');
    }
  };

  const handleDownloadToPlc = () => {
    const cleaned = cloneProgram(draft);
    skipExternalSyncRef.current = true;
    onDownload(cleaned);
    setShowCompileDrawer(true);
    if (errorCount > 0) {
      showToast(`تم التحميل مع وجود ${errorCount} أخطاء — راجع نافذة Compile`, 'warn');
    } else {
      showToast('تم تحميل برنامج Main [OB1] إلى CPU 1215C بنجاح ✓', 'ok');
    }
  };

  const handleExportJson = () => {
    const payload = {
      format: 'siemens-s7-1200-ob1-v1',
      exportedAt: new Date().toISOString(),
      program: draft,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 's7-1200-ob1-program.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تصدير برنامج الـ PLC بصيغة JSON ✓', 'ok');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const prog: LadderGridProgram = parsed.program?.rows ? parsed.program : parsed;
        if (!Array.isArray(prog.rows) || prog.rows.length === 0) {
          showToast('ملف JSON غير صالح — لا يحتوي على سطور Ladder', 'err');
          return;
        }
        commitDraft({
          rows: prog.rows,
          tags: prog.tags && typeof prog.tags === 'object' ? prog.tags : {},
        });
        setActiveView('ob1');
        showToast('تم استيراد وتحميل برنامج الـ PLC بنجاح ✓', 'ok');
      } catch {
        showToast('تعذّر قراءة ملف JSON — تأكد من سلامة الملف', 'err');
      }
    };
    reader.readAsText(file);
  };

  const handleFitWidth = () => {
    const w = scrollWrapRef.current?.clientWidth || 720;
    const pct = Math.max(45, Math.min(115, Math.floor(((w - 24) / SHEET_BASE_W) * 100)));
    setZoom(pct);
  };

  const handleFitAll = () => {
    const w = scrollWrapRef.current?.clientWidth || 720;
    const h = scrollWrapRef.current?.clientHeight || 420;
    const sheetH = 34 + draft.rows.length * ROW_H;
    const pctW = ((w - 24) / SHEET_BASE_W) * 100;
    const pctH = ((h - 24) / sheetH) * 100;
    setZoom(Math.max(40, Math.min(100, Math.floor(Math.min(pctW, pctH)))));
  };

  const autoBridgeRow = (rows: LadderGridRow[], rowIdx: number) => {
    const targetRow = rows[rowIdx];
    if (!targetRow || !targetRow.cells[5]) return;
    const firstLogic = targetRow.cells.slice(0, 5).findIndex((c) => c !== null);
    if (firstLogic >= 0) {
      const prevRow = rowIdx > 0 ? rows[rowIdx - 1] : null;
      const fedFromAbove = Boolean(firstLogic > 0 && prevRow && prevRow.vWires[firstLogic - 1]);
      const startCol = fedFromAbove ? firstLogic : 0;
      for (let c = startCol; c < 5; c++) {
        if (targetRow.cells[c] === null) {
          targetRow.cells[c] = { kind: 'wire' };
        }
      }
    }
  };

  const handleCellTap = (rowIdx: number, colIdx: number) => {
    setRowMenuIdx(null);
    setHighlightCell({ rowIdx, colIdx });

    if (tool === 'stamp' && activeStampId) {
      const spec = STEP7_INSTRUCTIONS.find((s) => s.id === activeStampId);
      if (spec) {
        if (spec.isOutputCol && colIdx !== 5) {
          showToast('الملفات ومخارج AQ0 توضع في عمود Output (العمود الأخير على اليمين)', 'warn');
          return;
        }
        if (!spec.isOutputCol && colIdx === 5) {
          showToast('الملامسات والبلوكات توضع في أعمدة Contact 1–5', 'warn');
          return;
        }
        const next = cloneProgram(draft);
        next.rows[rowIdx].cells[colIdx] = spec.create();
        autoBridgeRow(next.rows, rowIdx);
        commitDraft(next);
        return;
      }
    }

    if (tool === 'select') {
      setPickerTarget({ rowIdx, colIdx });
      return;
    }
    if (tool === 'hwire') {
      if (colIdx === 5) return;
      const next = cloneProgram(draft);
      const cur = next.rows[rowIdx].cells[colIdx];
      next.rows[rowIdx].cells[colIdx] = cur?.kind === 'wire' ? null : { kind: 'wire' };
      commitDraft(next);
      return;
    }
    if (tool === 'erase') {
      const next = cloneProgram(draft);
      next.rows[rowIdx].cells[colIdx] = null;
      commitDraft(next);
    }
  };

  const handleVWireTap = (rowIdx: number, vIdx: number) => {
    if (rowIdx >= draft.rows.length - 1) return;
    const next = cloneProgram(draft);
    if (tool === 'erase') {
      next.rows[rowIdx].vWires[vIdx] = false;
    } else {
      next.rows[rowIdx].vWires[vIdx] = !next.rows[rowIdx].vWires[vIdx];
    }
    commitDraft(next);
  };

  const addRungRow = () => {
    const next = cloneProgram(draft);
    next.rows.push(createEmptyGridRow());
    commitDraft(next);
  };

  const insertRowAt = (idx: number) => {
    const next = cloneProgram(draft);
    next.rows.splice(idx, 0, createEmptyGridRow());
    commitDraft(next);
    setRowMenuIdx(null);
  };

  const deleteRowAt = (idx: number) => {
    if (draft.rows.length <= 4) return;
    const next = cloneProgram(draft);
    next.rows.splice(idx, 1);
    commitDraft(next);
    setRowMenuIdx(null);
  };

  const jumpToCell = (rowIdx?: number, colIdx?: number) => {
    setActiveView('ob1');
    if (rowIdx !== undefined) {
      setHighlightCell({ rowIdx, colIdx: colIdx ?? 0 });
      window.requestAnimationFrame(() => {
        if (scrollWrapRef.current) {
          const y = Math.max(0, rowIdx * ROW_H * (zoom / 100) - 80);
          scrollWrapRef.current.scrollTo({ top: y, behavior: 'smooth' });
        }
      });
    }
  };

  // Config helpers for Force Table & Device Configuration
  const updateForceI = (bit: PlcInputBit, val: boolean | undefined) => {
    if (!config || !onChangeConfig) return;
    const nextForce = { ...(config.forceI || {}) };
    if (val === undefined) delete nextForce[bit];
    else nextForce[bit] = val;
    onChangeConfig({ ...config, forceI: nextForce });
  };

  const updateForceQ = (bit: PlcOutputBit, val: boolean | undefined) => {
    if (!config || !onChangeConfig) return;
    const nextForce = { ...(config.forceQ || {}) };
    if (val === undefined) delete nextForce[bit];
    else nextForce[bit] = val;
    onChangeConfig({ ...config, forceQ: nextForce });
  };

  const clearAllForces = () => {
    if (!config || !onChangeConfig) return;
    onChangeConfig({ ...config, forceI: {}, forceQ: {}, forceAqVolts: null });
    showToast('تم إلغاء جميع أوامر الإجبار (Forces) ✓', 'ok');
  };

  const activeStampSpec = activeStampId
    ? STEP7_INSTRUCTIONS.find((s) => s.id === activeStampId) || null
    : null;

  const toolHint =
    tool === 'stamp' && activeStampSpec
      ? `إدراج سريع (${activeStampSpec.symbol} ${activeStampSpec.label}): اضغط على أي خانة ${activeStampSpec.isOutputCol ? 'في عمود Output' : 'في أعمدة Contact 1–5'} لإضافته — أو اضغط Select للتعديل`
      : tool === 'select'
        ? 'اضغط على أي خانة في شبكة Main [OB1] لتعديل الأمر أو العنوان'
        : tool === 'hwire'
          ? 'وضع السلك الأفقي (H-Wire): اضغط على أي خانة لمد أو إزالة سلك توصيل'
          : tool === 'vwire'
            ? 'وضع الفرع الرأسي (V-Wire): اضغط على الفواصل بين الأعمدة لعمل توازي OR'
            : 'وضع المسح (Erase): اضغط على أي عنصر أو سلك لمسحه';

  // Filtered tags
  const filteredTagRows = useMemo(() => {
    const q = tagSearch.trim().toLowerCase();
    return ALL_PLC_TAG_ROWS.filter((row) => {
      if (tagFilter !== 'all' && row.group !== tagFilter) return false;
      if (!q) return true;
      const tagName = (draft.tags[row.addr] || '').toLowerCase();
      return (
        row.addr.toLowerCase().includes(q) ||
        tagName.includes(q) ||
        row.area.toLowerCase().includes(q)
      );
    });
  }, [draft.tags, tagFilter, tagSearch]);

  const filteredXrefEntries = useMemo(() => {
    const q = xrefSearch.trim().toLowerCase();
    return Object.entries(crossRefMap)
      .filter(([addr]) => {
        if (!q) return true;
        const name = (draft.tags[addr] || '').toLowerCase();
        return addr.toLowerCase().includes(q) || name.includes(q);
      })
      .sort(([a], [b]) => a.localeCompare(b));
  }, [crossRefMap, draft.tags, xrefSearch]);

  // Render crisp IEC engineering schematic inside one grid cell (100% preserved engine visuals!)
  const renderCellSvg = (cell: LadderGridCell | null, rowIdx: number, colIdx: number) => {
    if (!cell) return null;

    const pIn = monLive && Boolean(trace?.gridNodes?.[`${rowIdx}:${colIdx}`]);
    const pOut = monLive && Boolean(trace?.gridCellOut?.[`${rowIdx}:${colIdx}`]);
    const strokeIn = pIn ? '#16a34a' : '#0f172a';
    const strokeOut = pOut ? '#16a34a' : '#0f172a';
    const wIn = pIn ? 2.4 : 1.6;
    const wOut = pOut ? 2.4 : 1.6;

    if (cell.kind === 'wire') {
      return (
        <svg width={CELL_W} height={ROW_H} viewBox={`0 0 ${CELL_W} ${ROW_H}`} className="pointer-events-none block">
          <line x1="0" y1={ROW_H / 2} x2={CELL_W} y2={ROW_H / 2} stroke={strokeOut} strokeWidth={wOut} />
        </svg>
      );
    }

    if (cell.kind === 'no' || cell.kind === 'nc' || cell.kind === 'pos' || cell.kind === 'neg') {
      const bitOn = monLive && Boolean(trace?.bitState?.[cell.addr]);
      const symStroke = pOut ? '#16a34a' : bitOn ? '#0284c7' : '#0f172a';
      const tag = draft.tags[cell.addr] || '';
      const mid = ROW_H / 2;
      const cx = CELL_W / 2;
      return (
        <svg width={CELL_W} height={ROW_H} viewBox={`0 0 ${CELL_W} ${ROW_H}`} className="pointer-events-none block">
          <text
            x={cx}
            y={mid - 14}
            textAnchor="middle"
            fill={bitOn ? '#15803d' : '#0f172a'}
            style={{ fontSize: '11px', fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace' }}
          >
            {cell.addr}
          </text>
          <line x1="0" y1={mid} x2={cx - 9} y2={mid} stroke={strokeIn} strokeWidth={wIn} />
          <line x1={cx + 9} y1={mid} x2={CELL_W} y2={mid} stroke={strokeOut} strokeWidth={wOut} />
          <line x1={cx - 9} y1={mid - 9} x2={cx - 9} y2={mid + 9} stroke={symStroke} strokeWidth={pOut ? 2.3 : 1.7} />
          <line x1={cx + 9} y1={mid - 9} x2={cx + 9} y2={mid + 9} stroke={symStroke} strokeWidth={pOut ? 2.3 : 1.7} />
          {cell.kind === 'nc' && (
            <line x1={cx - 6} y1={mid + 8} x2={cx + 6} y2={mid - 8} stroke={symStroke} strokeWidth="1.7" />
          )}
          {(cell.kind === 'pos' || cell.kind === 'neg') && (
            <text
              x={cx}
              y={mid + 4}
              textAnchor="middle"
              fill={symStroke}
              style={{ fontSize: '10px', fontWeight: 800, fontFamily: 'IBM Plex Mono, monospace' }}
            >
              {cell.kind === 'pos' ? 'P' : 'N'}
            </text>
          )}
          {tag && (
            <text x={cx} y={mid + 24} textAnchor="middle" fill="#475569" style={{ fontSize: '9.5px', fontWeight: 500 }}>
              {tag.length > 18 ? `${tag.slice(0, 17)}…` : tag}
            </text>
          )}
        </svg>
      );
    }

    if (cell.kind === 'coil' || cell.kind === 'set' || cell.kind === 'reset') {
      const bitOn = monLive && Boolean(trace?.bitState?.[cell.addr]);
      const symStroke = bitOn || pOut ? '#16a34a' : '#0f172a';
      const tag = draft.tags[cell.addr] || '';
      const mid = ROW_H / 2;
      const cx = CELL_W / 2;
      return (
        <svg width={CELL_W} height={ROW_H} viewBox={`0 0 ${CELL_W} ${ROW_H}`} className="pointer-events-none block">
          <text
            x={cx}
            y={mid - 14}
            textAnchor="middle"
            fill={bitOn ? '#15803d' : '#0f172a'}
            style={{ fontSize: '11px', fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace' }}
          >
            {cell.addr}
            {tag ? ` ${tag.slice(0, 12)}` : ''}
          </text>
          <line x1="0" y1={mid} x2={cx - 12} y2={mid} stroke={strokeIn} strokeWidth={wIn} />
          <line x1={cx + 12} y1={mid} x2={CELL_W} y2={mid} stroke={strokeOut} strokeWidth={wOut} />
          {bitOn && <circle cx={cx} cy={mid} r="10" fill="#dcfce7" />}
          <path
            d={`M${cx - 8} ${mid - 9} C${cx - 14} ${mid - 4}, ${cx - 14} ${mid + 4}, ${cx - 8} ${mid + 9}`}
            fill="none"
            stroke={symStroke}
            strokeWidth={bitOn ? 2.3 : 1.7}
          />
          <path
            d={`M${cx + 8} ${mid - 9} C${cx + 14} ${mid - 4}, ${cx + 14} ${mid + 4}, ${cx + 8} ${mid + 9}`}
            fill="none"
            stroke={symStroke}
            strokeWidth={bitOn ? 2.3 : 1.7}
          />
          {cell.kind !== 'coil' && (
            <text
              x={cx}
              y={mid + 4}
              textAnchor="middle"
              fill={symStroke}
              style={{ fontSize: '10px', fontWeight: 800, fontFamily: 'IBM Plex Mono, monospace' }}
            >
              {cell.kind === 'set' ? 'S' : 'R'}
            </text>
          )}
        </svg>
      );
    }

    const mid = ROW_H / 2;
    let title = cell.kind.toUpperCase();
    let line1 = '';
    let line2 = '';

    if (cell.kind === 'ton' || cell.kind === 'tof' || cell.kind === 'tp' || cell.kind === 'rto') {
      const et = monLive ? trace?.timerEt?.[cell.timerId] ?? 0 : 0;
      title = `${cell.kind.toUpperCase()} ${cell.timerId}`;
      line1 = `PT:${cell.ptSec}s`;
      line2 = monLive ? `ET:${et.toFixed(1)}s` : cell.resetAddr ? `R:${cell.resetAddr}` : 'ET:0.0s';
    } else if (cell.kind === 'ctu' || cell.kind === 'ctd') {
      const cv = monLive ? trace?.counterCv?.[cell.counterId] ?? 0 : 0;
      title = `${cell.kind.toUpperCase()} ${cell.counterId}${cell.retentive ? ' · Retain' : ''}`;
      line1 = `PV:${cell.pv} CV:${cv}`;
      line2 = cell.resetAddr ? `${cell.kind === 'ctu' ? 'R' : 'LD'}:${cell.resetAddr}` : cell.retentive ? 'RETAIN' : '';
    } else if (
      cell.kind === 'equ' ||
      cell.kind === 'neq' ||
      cell.kind === 'grt' ||
      cell.kind === 'geq' ||
      cell.kind === 'les' ||
      cell.kind === 'leq'
    ) {
      const sym =
        cell.kind === 'equ'
          ? '=='
          : cell.kind === 'neq'
            ? '!='
            : cell.kind === 'grt'
              ? '>'
              : cell.kind === 'geq'
                ? '>='
                : cell.kind === 'les'
                  ? '<'
                  : '<=';
      title = `${cell.kind.toUpperCase()} (${sym})`;
      line1 = `${cell.srcA} ${sym} ${cell.srcB}`;
    } else if (cell.kind === 'mov') {
      title = 'MOV';
      line1 = `${cell.srcA} → ${cell.dest}`;
      if (monLive && cell.dest.startsWith('MW')) {
        line2 = `=${trace?.words?.[cell.dest] ?? 0}`;
      }
    } else if (cell.kind === 'add' || cell.kind === 'sub' || cell.kind === 'mul' || cell.kind === 'div') {
      title = `${cell.kind.toUpperCase()} → ${cell.dest}`;
      line1 = `${cell.srcA}, ${cell.srcB ?? 0}`;
      if (monLive && cell.dest.startsWith('MW')) {
        line2 = `=${trace?.words?.[cell.dest] ?? 0}`;
      }
    } else if (cell.kind === 'scale') {
      title = `SCALE → ${cell.dest}`;
      line1 = `${cell.src} [${cell.inMin}..${cell.inMax}]`;
      line2 = `→ [${cell.outMin}..${cell.outMax}]`;
    } else if (cell.kind === 'hyst') {
      title = 'HYST';
      line1 = `${cell.src}`;
      line2 = `L:${cell.low} H:${cell.high}`;
    } else if (cell.kind === 'aq_move') {
      title = 'AQ0 OUT';
      line1 = cell.src ? `SRC: ${cell.src}` : `${cell.volts.toFixed(1)} V`;
      if (monLive) line2 = `LIVE ${(trace?.aqVolts ?? 0).toFixed(1)}V`;
    }

    const boxStroke = pOut ? '#16a34a' : pIn ? '#007a87' : '#334155';
    const boxFill = pOut ? '#f0fdf4' : '#f8fafc';

    return (
      <svg width={CELL_W} height={ROW_H} viewBox={`0 0 ${CELL_W} ${ROW_H}`} className="pointer-events-none block">
        <line x1="0" y1={mid} x2="12" y2={mid} stroke={strokeIn} strokeWidth={wIn} />
        <line x1={CELL_W - 12} y1={mid} x2={CELL_W} y2={mid} stroke={strokeOut} strokeWidth={wOut} />
        <rect x="12" y="10" width={CELL_W - 24} height={ROW_H - 20} rx="4" fill={boxFill} stroke={boxStroke} strokeWidth={pOut ? 1.8 : 1.3} />
        <text
          x={CELL_W / 2}
          y="25"
          textAnchor="middle"
          fill={pOut ? '#15803d' : '#005f69'}
          style={{ fontSize: '9.5px', fontWeight: 800, fontFamily: 'IBM Plex Mono, monospace' }}
        >
          {title}
        </text>
        <text
          x={CELL_W / 2}
          y="40"
          textAnchor="middle"
          fill="#0f172a"
          style={{ fontSize: '9px', fontWeight: 600, fontFamily: 'IBM Plex Mono, monospace' }}
        >
          {line1}
        </text>
        {line2 && (
          <text
            x={CELL_W / 2}
            y="54"
            textAnchor="middle"
            fill={pOut ? '#15803d' : '#475569'}
            style={{ fontSize: '9px', fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace' }}
          >
            {line2}
          </text>
        )}
      </svg>
    );
  };

  const isExpanded = directFullScreen || fullScreen;
  const containerClasses = isExpanded
    ? 'fixed inset-0 z-50 flex flex-col bg-[#f3f4f6] text-slate-900'
    : 'flex h-[600px] flex-col overflow-hidden rounded-xl border border-slate-300 bg-[#f3f4f6] text-slate-900 shadow-sm sm:h-[660px]';

  const treeItems: Array<{
    id: WorkspaceView;
    label: string;
    sub: string;
    icon: React.ReactNode;
    badge?: string;
  }> = [
    {
      id: 'ob1',
      label: 'Main [OB1]',
      sub: 'برنامج Ladder',
      icon: <FileCode2 className="h-4 w-4 text-[#007a87]" />,
    },
    {
      id: 'tags',
      label: 'PLC Tags',
      sub: 'جدول العناوين والتسميات',
      icon: <Tag className="h-4 w-4 text-sky-700" />,
      badge: String(Object.keys(draft.tags).length),
    },
    {
      id: 'watch',
      label: 'Watch & Force',
      sub: 'المراقبة والإجبار الحي',
      icon: <Table2 className="h-4 w-4 text-emerald-700" />,
      badge: anyForce ? 'FORCE' : undefined,
    },
    {
      id: 'device',
      label: 'Device Config',
      sub: 'CPU + التوسعة + MC',
      icon: <Cpu className="h-4 w-4 text-slate-700" />,
      badge: smCount > 0 ? `+${smCount} SM` : undefined,
    },
    {
      id: 'xref',
      label: 'Cross-Reference',
      sub: 'تتبع استخدام العناوين',
      icon: <GitBranch className="h-4 w-4 text-indigo-700" />,
      badge: String(Object.keys(crossRefMap).length),
    },
    {
      id: 'templates',
      label: 'Library / Templates',
      sub: 'أمثلة سيمنز جاهزة',
      icon: <BookOpen className="h-4 w-4 text-amber-700" />,
    },
  ];

  return (
    <div className={containerClasses} dir="rtl">
      <input
        ref={importInputRef}
        type="file"
        accept=".json"
        onChange={handleImportJson}
        className="hidden"
      />

      {/* WINDOWS / SIEMENS TIA PORTAL · STEP 7 BASIC TOP APPLICATION TOOLBAR */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-300 bg-white px-3 py-2 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        {/* Identity + Unboxed Live PLC Hardware Status */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#007a87]/30 bg-[#007a87] text-white">
            <Cpu className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-sm font-bold text-slate-900">
                TIA Portal · STEP 7 Basic
              </h2>
              <span className="hidden text-xs text-slate-400 sm:inline">/</span>
              <span
                className="hidden font-mono-tech text-xs font-semibold text-slate-600 sm:inline"
                dir="ltr"
              >
                CPU 1215C DC/DC/RLY
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-600">
              <span className={powered ? 'font-bold text-emerald-700' : 'font-semibold text-rose-700'}>
                {powered ? '24V DC متصل' : '24V DC مفصول'}
              </span>
              <span className="text-slate-300">•</span>
              <span
                className={
                  cpuRun
                    ? 'font-mono-tech font-bold text-emerald-700'
                    : 'font-mono-tech font-bold text-amber-700'
                }
                dir="ltr"
              >
                {config?.mcInserted === false ? 'ERROR (NO MC)' : cpuRun ? 'CPU RUN' : 'CPU STOP'}
              </span>
              <span className="text-slate-300">•</span>
              <span
                className={
                  hmiOnline
                    ? 'font-mono-tech font-semibold text-[#007a87]'
                    : 'font-mono-tech text-slate-400'
                }
                dir="ltr"
              >
                {hmiOnline ? 'HMI PROFINET OK' : 'HMI OFFLINE'}
              </span>
              {smCount > 0 && (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="font-mono-tech font-semibold text-slate-700" dir="ltr">
                    SM 1221 ×{smCount}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* TIA Portal Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center rounded border border-slate-300 bg-slate-50">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              title="تراجع (Ctrl+Z)"
              className="flex h-8 w-8 items-center justify-center text-slate-700 transition hover:bg-slate-200/70 disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <div className="h-4 w-px bg-slate-300" />
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              title="إعادة (Ctrl+Y)"
              className="flex h-8 w-8 items-center justify-center text-slate-700 transition hover:bg-slate-200/70 disabled:opacity-35"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleCompile}
            title="فحص وترجمة البرنامج (Compile)"
            className="flex h-8 items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
          >
            {errorCount > 0 ? (
              <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            )}
            <span>Compile</span>
            {(errorCount > 0 || warningCount > 0) && (
              <span
                className={`font-mono-tech text-[11px] font-bold ${
                  errorCount > 0 ? 'text-rose-600' : 'text-amber-700'
                }`}
              >
                ({errorCount}/{warningCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadToPlc}
            title="تحميل البرنامج إلى الـ PLC (Download to Device)"
            className="flex h-8 items-center gap-1.5 rounded border border-[#007a87] bg-[#007a87] px-2.5 text-xs font-bold text-white transition hover:bg-[#006470]"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download</span>
          </button>

          <button
            type="button"
            onClick={() => setOnlineMon((v) => !v)}
            title="تفعيل / إيقاف المراقبة الحية (Go Online / Monitoring)"
            className={`flex h-8 items-center gap-1.5 rounded border px-2.5 text-xs font-bold transition ${
              onlineMon
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {onlineMon ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span className="hidden md:inline">Monitoring</span>
          </button>

          {onToggleCpuMode && cpuMode && (
            <button
              type="button"
              onClick={onToggleCpuMode}
              title={cpuMode === 'RUN' ? 'إيقاف المعالج (STOP)' : 'تشغيل المعالج (RUN)'}
              className={`flex h-8 items-center gap-1.5 rounded border px-2.5 font-mono-tech text-xs font-bold transition ${
                cpuMode === 'RUN'
                  ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border-amber-500 bg-amber-500 text-white hover:bg-amber-600'
              }`}
              dir="ltr"
            >
              {cpuMode === 'RUN' ? (
                <Play className="h-3 w-3 fill-current" />
              ) : (
                <Square className="h-3 w-3 fill-current" />
              )}
              <span>{cpuMode}</span>
            </button>
          )}

          <div className="hidden items-center rounded border border-slate-300 bg-white sm:flex">
            <button
              type="button"
              onClick={handleExportJson}
              title="تصدير ملف البرنامج (JSON)"
              className="flex h-8 items-center gap-1 px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Upload className="h-3.5 w-3.5" />
            </button>
            <div className="h-4 w-px bg-slate-300" />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              title="استيراد ملف برنامج (JSON)"
              className="flex h-8 items-center gap-1 px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5 rotate-180" />
            </button>
          </div>

          {directFullScreen && onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق والرجوع للورشة"
              title="إغلاق والرجوع للورشة"
              className="flex h-8 w-8 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setFullScreen((v) => !v)}
              title={fullScreen ? 'تصغير' : 'ملء الشاشة'}
              className="flex h-8 w-8 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              {fullScreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          )}
        </div>
      </header>

      {/* Toast Feedback Strip */}
      {toastMsg && (
        <div
          className={`flex shrink-0 items-center justify-between border-b px-3 py-1.5 text-xs font-semibold ${
            toastMsg.tone === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : toastMsg.tone === 'warn'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-1.5">
            {toastMsg.tone === 'ok' ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )}
            <span>{toastMsg.text}</span>
          </div>
          <button type="button" onClick={() => setToastMsg(null)} className="rounded p-0.5 hover:bg-black/5">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Mobile View Switcher (visible below lg) */}
      <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-300 bg-white px-2 py-1.5 lg:hidden">
        {treeItems.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-bold transition ${
                active
                  ? 'border-[#007a87] bg-[#e6f4f5] text-[#005f69]'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* MAIN TIA PORTAL 3-PANE ENGINEERING WORKBENCH */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT PANE: PROJECT TREE (Desktop) */}
        <aside className="hidden w-56 shrink-0 flex-col border-l border-slate-300 bg-white lg:flex">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-700">
            <span>Project tree</span>
            <span className="font-mono-tech text-[10px] text-slate-500" dir="ltr">
              PLC_1
            </span>
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            <div className="px-2 py-1 font-mono-tech text-[10.5px] font-bold text-slate-500" dir="ltr">
              ▼ PLC_1 [CPU 1215C DC/DC/RLY]
            </div>
            {treeItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded border px-2.5 py-2 text-right transition ${
                    active
                      ? 'border-[#007a87] bg-[#e6f4f5] text-[#005f69]'
                      : 'border-transparent text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0">{item.icon}</span>
                    <div className="min-w-0">
                      <div className="truncate font-mono-tech text-xs font-bold">{item.label}</div>
                      <div className="truncate text-[10px] text-slate-500">{item.sub}</div>
                    </div>
                  </div>
                  {item.badge && (
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-bold ${
                        item.badge === 'FORCE'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                      dir="ltr"
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Quick Clear Sheet Action */}
            <div className="mt-3 border-t border-slate-200 pt-2">
              <button
                type="button"
                onClick={() => {
                  commitDraft(createBlankLadderGrid(12));
                  setActiveView('ob1');
                  showToast('تم تفريغ برنامج Main [OB1] لصفحة جديدة', 'ok');
                }}
                className="flex w-full items-center gap-2 rounded border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>مسح OB1 (صفحة فاضية)</span>
              </button>
            </div>
          </div>
        </aside>

        {/* CENTER WORKSPACE */}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#f3f4f6]">
          {/* VIEW 1: MAIN [OB1] LADDER PROGRAM EDITOR */}
          {activeView === 'ob1' && (
            <>
              {/* STEP 7 Ladder CAD Bar */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-300 bg-white px-3 py-1.5">
                <div className="flex flex-wrap items-center gap-1" dir="ltr">
                  <button
                    type="button"
                    onClick={() => {
                      setTool('select');
                      setActiveStampId(null);
                    }}
                    className={`flex h-7 items-center gap-1 rounded border px-2 text-xs font-bold transition ${
                      tool === 'select'
                        ? 'border-[#007a87] bg-[#e6f4f5] text-[#005f69]'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <MousePointer2 className="h-3.5 w-3.5" />
                    <span>Select</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTool('hwire');
                      setActiveStampId(null);
                    }}
                    className={`flex h-7 items-center gap-1 rounded border px-2 text-xs font-bold transition ${
                      tool === 'hwire'
                        ? 'border-[#007a87] bg-[#e6f4f5] text-[#005f69]'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Minus className="h-3.5 w-3.5" />
                    <span>H-Wire</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTool('vwire');
                      setActiveStampId(null);
                    }}
                    className={`flex h-7 items-center gap-1 rounded border px-2 text-xs font-bold transition ${
                      tool === 'vwire'
                        ? 'border-[#007a87] bg-[#e6f4f5] text-[#005f69]'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <ArrowUpDown className="h-3.5 w-3.5" />
                    <span>V-Wire</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTool('erase');
                      setActiveStampId(null);
                    }}
                    className={`flex h-7 items-center gap-1 rounded border px-2 text-xs font-bold transition ${
                      tool === 'erase'
                        ? 'border-rose-500 bg-rose-50 text-rose-700'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    <span>Erase</span>
                  </button>
                  <div className="mx-1 h-4 w-px bg-slate-300" />
                  <button
                    type="button"
                    onClick={addRungRow}
                    className="flex h-7 items-center gap-1 rounded border border-[#007a87] bg-[#007a87] px-2.5 text-xs font-bold text-white hover:bg-[#006470]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Rung</span>
                  </button>
                </div>

                {/* Zoom Controls */}
                <div className="flex items-center gap-1.5 text-xs" dir="ltr">
                  <button
                    type="button"
                    onClick={handleFitWidth}
                    className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Fit W
                  </button>
                  <button
                    type="button"
                    onClick={handleFitAll}
                    className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Fit All
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(40, z - 10))}
                    aria-label="تصغير"
                    className="flex h-7 w-7 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center font-mono-tech text-[11px] font-bold tabular-nums text-slate-700">
                    {zoom}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(130, z + 10))}
                    aria-label="تكبير"
                    className="flex h-7 w-7 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Subtle Instruction Hint Line */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1 text-[11px] text-slate-600">
                <span className="truncate font-medium">{toolHint}</span>
                {!simRunning ? (
                  <span className="shrink-0 font-bold text-amber-700">شغّل المحاكاة للمراقبة الحية</span>
                ) : !powered ? (
                  <span className="shrink-0 font-bold text-rose-700">وصّل 24V DC إلى L+ / M</span>
                ) : !cpuRun ? (
                  <span className="shrink-0 font-bold text-amber-700">المعالج في وضع STOP</span>
                ) : null}
              </div>

              {/* CRISP WHITE ENGINEERING 2D LADDER CANVAS */}
              <div
                ref={scrollWrapRef}
                className="relative flex-1 overflow-auto bg-[#eef1f5] p-3"
                dir="ltr"
              >
                <div
                  className="mx-auto"
                  style={{
                    width: `${Math.ceil(SHEET_BASE_W * (zoom / 100))}px`,
                    height: `${Math.ceil((34 + draft.rows.length * ROW_H) * (zoom / 100))}px`,
                  }}
                >
                  <div
                    className="origin-top-left border border-slate-300 bg-white shadow-sm"
                    style={{
                      width: `${SHEET_BASE_W}px`,
                      transform: `scale(${zoom / 100})`,
                      transformOrigin: 'top left',
                    }}
                  >
                    {/* Column Header Row */}
                    <div className="sticky top-0 z-20 flex h-8 items-center border-b border-slate-300 bg-slate-100 font-mono-tech text-[11px] font-semibold text-slate-600 select-none">
                      <div style={{ width: RUNG_COL_W }} className="border-r border-slate-300 text-center">
                        Rung
                      </div>
                      <div style={{ width: RAIL_W }} />
                      {['Contact 1', 'Contact 2', 'Contact 3', 'Contact 4', 'Contact 5', 'Output / Coil'].map(
                        (colTitle, idx) => (
                          <div
                            key={colTitle}
                            style={{ width: CELL_W }}
                            className={`px-2 text-left ${idx < 5 ? 'border-r border-slate-200' : ''}`}
                          >
                            {colTitle}
                          </div>
                        ),
                      )}
                      <div style={{ width: RAIL_W }} />
                    </div>

                    {/* Grid Rows with Continuous Left & Right Power Rails */}
                    <div className="relative">
                      <div
                        className="pointer-events-none absolute top-0 bottom-0 z-10"
                        style={{
                          left: RUNG_COL_W + RAIL_W - 2,
                          width: 2.5,
                          backgroundColor: monLive ? '#16a34a' : '#0f172a',
                        }}
                      />
                      <div
                        className="pointer-events-none absolute top-0 bottom-0 z-10"
                        style={{
                          left: RUNG_COL_W + RAIL_W + CELL_W * 6,
                          width: 2.5,
                          backgroundColor: monLive ? '#16a34a' : '#0f172a',
                        }}
                      />

                      {draft.rows.map((row: LadderGridRow, rIdx: number) => {
                        const rNum = String(rIdx + 1).padStart(3, '0');
                        return (
                          <div
                            key={row.id}
                            className="relative flex border-b border-dashed border-slate-200"
                            style={{ height: ROW_H }}
                          >
                            {row.comment && (
                              <div
                                className="pointer-events-none absolute top-0.5 z-10 truncate font-sans text-[10.5px] font-medium text-emerald-700"
                                style={{
                                  left: RUNG_COL_W + RAIL_W + 6,
                                  maxWidth: CELL_W * 5 - 12,
                                }}
                              >
                                {row.comment}
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => setRowMenuIdx((cur) => (cur === rIdx ? null : rIdx))}
                              style={{ width: RUNG_COL_W }}
                              className="relative flex shrink-0 items-center justify-center border-r border-slate-200 bg-slate-50/70 font-mono-tech text-[11px] font-semibold text-slate-500 tabular-nums hover:bg-[#e6f4f5] hover:text-[#005f69]"
                              title="إضافة أو حذف هذا السطر"
                            >
                              {rNum}
                            </button>

                            {rowMenuIdx === rIdx && (
                              <div
                                className="absolute top-1 left-12 z-30 flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 shadow-lg"
                                dir="rtl"
                              >
                                <button
                                  type="button"
                                  onClick={() => insertRowAt(rIdx)}
                                  className="rounded px-2 py-1 text-[11px] font-bold text-[#005f69] hover:bg-[#e6f4f5]"
                                >
                                  + سطر فوق
                                </button>
                                <button
                                  type="button"
                                  onClick={() => insertRowAt(rIdx + 1)}
                                  className="rounded px-2 py-1 text-[11px] font-bold text-[#005f69] hover:bg-[#e6f4f5]"
                                >
                                  + سطر تحت
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteRowAt(rIdx)}
                                  className="rounded px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50"
                                >
                                  حذف
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRowMenuIdx(null)}
                                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}

                            <div style={{ width: RAIL_W }} className="shrink-0" />

                            {row.cells.map((cell, cIdx) => {
                              const isHighlighted =
                                highlightCell?.rowIdx === rIdx && highlightCell?.colIdx === cIdx;
                              const isHoverHint =
                                tool === 'select' || tool === 'stamp'
                                  ? 'hover:bg-[#e6f4f5]/70'
                                  : tool === 'hwire'
                                    ? cIdx < 5
                                      ? 'hover:bg-sky-50/70'
                                      : ''
                                    : tool === 'erase'
                                      ? 'hover:bg-rose-50/70'
                                      : '';

                              return (
                                <div
                                  key={cIdx}
                                  onClick={() => handleCellTap(rIdx, cIdx)}
                                  style={{ width: CELL_W, height: ROW_H }}
                                  className={`relative shrink-0 cursor-pointer border-r border-slate-100 transition-colors ${isHoverHint} ${
                                    isHighlighted ? 'bg-[#e6f4f5]/50 ring-1 ring-inset ring-[#007a87]' : ''
                                  }`}
                                >
                                  {renderCellSvg(cell, rIdx, cIdx)}
                                </div>
                              );
                            })}

                            {/* Vertical Branch Wires (V-wires) */}
                            {rIdx < draft.rows.length - 1 &&
                              row.vWires.map((hasV, vIdx) => {
                                const xPos = RUNG_COL_W + RAIL_W + (vIdx + 1) * CELL_W;
                                const vHot = monLive && Boolean(trace?.gridVWires?.[`${rIdx}:${vIdx}`]);
                                const showTarget = tool === 'vwire' || (tool === 'erase' && hasV);
                                return (
                                  <React.Fragment key={vIdx}>
                                    {hasV && (
                                      <div
                                        className="pointer-events-none absolute z-10"
                                        style={{
                                          left: xPos - 1.2,
                                          top: ROW_H / 2,
                                          height: ROW_H,
                                          width: vHot ? 2.6 : 1.8,
                                          backgroundColor: vHot ? '#16a34a' : '#0f172a',
                                        }}
                                      />
                                    )}
                                    {showTarget && (
                                      <button
                                        type="button"
                                        aria-label={`V-wire row ${rIdx + 1} col ${vIdx + 1}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleVWireTap(rIdx, vIdx);
                                        }}
                                        style={{
                                          left: xPos - 14,
                                          top: ROW_H / 2,
                                          width: 28,
                                          height: ROW_H,
                                        }}
                                        className={`absolute z-20 flex items-center justify-center rounded transition ${
                                          tool === 'erase'
                                            ? 'bg-rose-500/15 hover:bg-rose-500/30'
                                            : hasV
                                              ? 'bg-[#007a87]/15 hover:bg-[#007a87]/30'
                                              : 'hover:bg-[#007a87]/20'
                                        }`}
                                      >
                                        <span
                                          className={`flex h-4 w-4 items-center justify-center rounded-full border text-[10px] font-bold leading-none ${
                                            tool === 'erase'
                                              ? 'border-rose-500 bg-white text-rose-600'
                                              : hasV
                                                ? 'border-[#007a87] bg-[#007a87] text-white'
                                                : 'border-[#007a87] bg-white text-[#007a87]'
                                          }`}
                                        >
                                          {tool === 'erase' ? '×' : hasV ? '✓' : '↕'}
                                        </span>
                                      </button>
                                    )}
                                  </React.Fragment>
                                );
                              })}

                            <div style={{ width: RAIL_W }} className="shrink-0" />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* VIEW 2: FULL PLC TAGS TABLE */}
          {activeView === 'tags' && (
            <div className="flex min-h-0 flex-1 flex-col bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Default tag table — جدول العناوين الكامل (PLC Tags)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    يشمل كل مداخل ومخارج الـ CPU وتوسعة SM 1221 والذاكرة M/MW وإشارات شاشة سيمنز HMI_1–HMI_8
                  </p>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-2 right-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    value={tagSearch}
                    onChange={(e) => setTagSearch(e.target.value)}
                    placeholder="بحث بعنوان أو اسم..."
                    className="h-8 w-52 rounded border border-slate-300 bg-white pr-8 pl-2 text-xs text-slate-900 focus:border-[#007a87] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-white px-4 py-2">
                {(
                  [
                    ['all', 'الكل'],
                    ['cpu_di', 'CPU DI (I0–I1)'],
                    ['sm_di', 'SM 1221 (I2–I4)'],
                    ['cpu_dq', 'CPU DQ (Q0–Q1)'],
                    ['mem', 'Memory (M0–M1)'],
                    ['words', 'Words (MW0–MW7)'],
                    ['net', 'HMI & PROFINET'],
                  ] as Array<[TagFilterGroup, string]>
                ).map(([gid, label]) => (
                  <button
                    key={gid}
                    type="button"
                    onClick={() => setTagFilter(gid)}
                    className={`rounded border px-2.5 py-1 text-[11px] font-bold transition ${
                      tagFilter === gid
                        ? 'border-[#007a87] bg-[#e6f4f5] text-[#005f69]'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-auto">
                <table className="w-full border-collapse text-right text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-100 text-[11px] font-bold text-slate-600">
                    <tr className="border-b border-slate-300">
                      <th className="px-3 py-2 text-left font-mono-tech" dir="ltr">
                        Address
                      </th>
                      <th className="px-3 py-2">الاسم الرمزي (Tag Name)</th>
                      <th className="px-3 py-2 text-left font-mono-tech" dir="ltr">
                        Data type
                      </th>
                      <th className="px-3 py-2">النطاق</th>
                      <th className="px-3 py-2 text-center">القيمة الحية</th>
                      <th className="px-3 py-2 text-center">مستخدم في OB1</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredTagRows.map((row) => {
                      const isWord = row.group === 'words';
                      const liveBit = !isWord && Boolean(trace?.bitState?.[row.addr]);
                      const liveWord = isWord ? trace?.words?.[row.addr] ?? 0 : 0;
                      const refs = crossRefMap[row.addr] || [];
                      return (
                        <tr key={row.addr} className="hover:bg-slate-50">
                          <td className="px-3 py-1.5 text-left font-mono-tech font-bold text-[#005f69]" dir="ltr">
                            {row.addr}
                          </td>
                          <td className="px-3 py-1.5">
                            <input
                              value={draft.tags[row.addr] || ''}
                              onChange={(e) => {
                                const next = cloneProgram(draft);
                                const v = e.target.value;
                                if (v.trim()) next.tags[row.addr] = v;
                                else delete next.tags[row.addr];
                                commitDraft(next);
                              }}
                              placeholder="أدخل اسم رمزي..."
                              className="h-7 w-full max-w-xs rounded border border-slate-200 bg-white px-2 text-xs text-slate-900 focus:border-[#007a87] focus:outline-none"
                            />
                          </td>
                          <td className="px-3 py-1.5 text-left font-mono-tech text-[11px] text-slate-500" dir="ltr">
                            {row.dataType}
                          </td>
                          <td className="px-3 py-1.5 text-[11px] text-slate-600">{row.area}</td>
                          <td className="px-3 py-1.5 text-center font-mono-tech font-bold tabular-nums" dir="ltr">
                            {isWord ? (
                              <span className="text-slate-900">{liveWord}</span>
                            ) : (
                              <span className={liveBit ? 'text-emerald-700' : 'text-slate-400'}>
                                {liveBit ? 'TRUE (1)' : 'FALSE (0)'}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-1.5 text-center">
                            {refs.length > 0 ? (
                              <button
                                type="button"
                                onClick={() => jumpToCell(refs[0].rowIdx, refs[0].colIdx)}
                                className="rounded border border-[#007a87]/40 bg-[#e6f4f5] px-2 py-0.5 font-mono-tech text-[10.5px] font-bold text-[#005f69] hover:bg-[#d2ecee]"
                                dir="ltr"
                              >
                                {refs.length}× (R{String(refs[0].rowIdx + 1).padStart(3, '0')})
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-300">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW 3: WATCH & FORCE TABLE */}
          {activeView === 'watch' && (
            <div className="flex min-h-0 flex-1 flex-col overflow-auto bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Watch and Force Table — جدول المراقبة الحية والإجبار
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    راقب حالة المداخل والمخارج والذاكرة والأنالوج وإشارات الشاشة، واجبر أي مدخل I أو مخرج Q للتجربة
                  </p>
                </div>
                {anyForce && (
                  <button
                    type="button"
                    onClick={clearAllForces}
                    className="flex items-center gap-1.5 rounded border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>إلغاء كل أوامر الإجبار (Clear Forces)</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {/* CPU Digital Inputs Force & Watch */}
                <section className="rounded border border-slate-300 bg-slate-50/50">
                  <div className="border-b border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-800">
                    CPU Digital Inputs (I0.0–I1.5) — Watch & Force
                  </div>
                  <div className="divide-y divide-slate-200">
                    {CPU_DI_ADDRESSES.map((bit) => {
                      const live = Boolean(trace?.bitState?.[bit]);
                      const forced = config?.forceI?.[bit];
                      return (
                        <div key={bit} className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 text-xs">
                          <div className="flex items-center gap-2" dir="ltr">
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${
                                live ? 'bg-emerald-500' : 'bg-slate-300'
                              }`}
                            />
                            <span className="w-10 font-mono-tech font-bold text-slate-900">{bit}</span>
                            <span className="truncate text-[11px] text-slate-500">
                              {draft.tags[bit] || ''}
                            </span>
                          </div>
                          {onChangeConfig && config && (
                            <div className="flex items-center gap-1 font-mono-tech text-[10.5px]" dir="ltr">
                              <button
                                type="button"
                                onClick={() => updateForceI(bit, undefined)}
                                className={`rounded border px-2 py-0.5 font-bold ${
                                  forced === undefined
                                    ? 'border-[#007a87] bg-[#e6f4f5] text-[#005f69]'
                                    : 'border-slate-200 text-slate-500 hover:bg-slate-100'
                                }`}
                              >
                                AUTO
                              </button>
                              <button
                                type="button"
                                onClick={() => updateForceI(bit, true)}
                                className={`rounded border px-2 py-0.5 font-bold ${
                                  forced === true
                                    ? 'border-emerald-600 bg-emerald-600 text-white'
                                    : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                F:1
                              </button>
                              <button
                                type="button"
                                onClick={() => updateForceI(bit, false)}
                                className={`rounded border px-2 py-0.5 font-bold ${
                                  forced === false
                                    ? 'border-rose-600 bg-rose-600 text-white'
                                    : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                F:0
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* CPU Digital Outputs Force & Watch */}
                <section className="rounded border border-slate-300 bg-slate-50/50">
                  <div className="border-b border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-800">
                    CPU Digital Outputs (Q0.0–Q1.2) — Watch & Force
                  </div>
                  <div className="divide-y divide-slate-200">
                    {CPU_DQ_ADDRESSES.map((bit) => {
                      const live = Boolean(trace?.bitState?.[bit]);
                      const forced = config?.forceQ?.[bit];
                      return (
                        <div key={bit} className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 text-xs">
                          <div className="flex items-center gap-2" dir="ltr">
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${
                                live ? 'bg-emerald-500' : 'bg-slate-300'
                              }`}
                            />
                            <span className="w-10 font-mono-tech font-bold text-slate-900">{bit}</span>
                            <span className="truncate text-[11px] text-slate-500">
                              {draft.tags[bit] || ''}
                            </span>
                          </div>
                          {onChangeConfig && config && (
                            <div className="flex items-center gap-1 font-mono-tech text-[10.5px]" dir="ltr">
                              <button
                                type="button"
                                onClick={() => updateForceQ(bit, undefined)}
                                className={`rounded border px-2 py-0.5 font-bold ${
                                  forced === undefined
                                    ? 'border-[#007a87] bg-[#e6f4f5] text-[#005f69]'
                                    : 'border-slate-200 text-slate-500 hover:bg-slate-100'
                                }`}
                              >
                                AUTO
                              </button>
                              <button
                                type="button"
                                onClick={() => updateForceQ(bit, true)}
                                className={`rounded border px-2 py-0.5 font-bold ${
                                  forced === true
                                    ? 'border-emerald-600 bg-emerald-600 text-white'
                                    : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                F:1
                              </button>
                              <button
                                type="button"
                                onClick={() => updateForceQ(bit, false)}
                                className={`rounded border px-2 py-0.5 font-bold ${
                                  forced === false
                                    ? 'border-rose-600 bg-rose-600 text-white'
                                    : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                F:0
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Live HMI_1..HMI_8 + Memory M + SM 1221 Watch */}
                <section className="rounded border border-slate-300 bg-white">
                  <div className="border-b border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-800">
                    PROFINET / HMI Bits (HMI_1–HMI_8) & Memory (M0.0–M1.7)
                  </div>
                  <div className="space-y-3 p-3" dir="ltr">
                    <div>
                      <div className="mb-1.5 font-mono-tech text-[10.5px] font-bold text-slate-500">
                        HMI / PROFINET SIGNALS
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                        {NET_BIT_ADDRESSES.map((a) => {
                          const on = Boolean(trace?.bitState?.[a]);
                          return (
                            <div
                              key={a}
                              className={`flex items-center justify-between rounded border px-2 py-1 font-mono-tech text-[11px] font-bold ${
                                on
                                  ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                                  : 'border-slate-200 bg-slate-50 text-slate-500'
                              }`}
                            >
                              <span>{a}</span>
                              <span>{on ? '1' : '0'}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <div className="mb-1.5 font-mono-tech text-[10.5px] font-bold text-slate-500">
                        BIT MEMORY (M0.0–M1.7)
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {MEM_BIT_ADDRESSES.map((a) => {
                          const on = Boolean(trace?.bitState?.[a]);
                          return (
                            <div
                              key={a}
                              className={`flex items-center justify-between rounded border px-2 py-1 font-mono-tech text-[11px] font-bold ${
                                on
                                  ? 'border-[#007a87] bg-[#e6f4f5] text-[#005f69]'
                                  : 'border-slate-200 bg-slate-50 text-slate-500'
                              }`}
                            >
                              <span>{a}</span>
                              <span>{on ? '1' : '0'}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    {smCount > 0 && (
                      <div>
                        <div className="mb-1.5 font-mono-tech text-[10.5px] font-bold text-slate-500">
                          SM 1221 EXPANSION INPUTS (I2.0–I4.7)
                        </div>
                        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                          {SM_DI_ADDRESSES.map((a) => {
                            const on = Boolean(trace?.bitState?.[a]);
                            return (
                              <div
                                key={a}
                                className={`flex items-center justify-between rounded border px-1.5 py-0.5 font-mono-tech text-[10.5px] font-bold ${
                                  on
                                    ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                                    : 'border-slate-200 bg-slate-50 text-slate-500'
                                }`}
                              >
                                <span>{a}</span>
                                <span>{on ? '1' : '0'}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* Analog, Words, Timers & Counters Watch + Force AQ0 */}
                <section className="rounded border border-slate-300 bg-white">
                  <div className="border-b border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-800">
                    Analog (AI0/AI1/HMI_SP/AQ0), Words (MW0–MW7), Timers & Counters
                  </div>
                  <div className="space-y-3 p-3" dir="ltr">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <div className="rounded border border-slate-200 bg-slate-50 p-2 font-mono-tech">
                        <div className="text-[10px] text-slate-500">AI0</div>
                        <div className="text-sm font-bold text-slate-900">
                          {(trace?.aiVolts?.AI0 ?? 0).toFixed(2)} V
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-slate-50 p-2 font-mono-tech">
                        <div className="text-[10px] text-slate-500">AI1</div>
                        <div className="text-sm font-bold text-slate-900">
                          {(trace?.aiVolts?.AI1 ?? 0).toFixed(2)} V
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-slate-50 p-2 font-mono-tech">
                        <div className="text-[10px] text-slate-500">HMI_SP</div>
                        <div className="text-sm font-bold text-[#005f69]">
                          {(trace?.aiVolts?.HMI_SP ?? 0).toFixed(0)} %
                        </div>
                      </div>
                      <div className="rounded border border-emerald-300 bg-emerald-50 p-2 font-mono-tech">
                        <div className="text-[10px] text-emerald-700">AQ0 LIVE</div>
                        <div className="text-sm font-bold text-emerald-900">
                          {(trace?.aqVolts ?? 0).toFixed(2)} V
                        </div>
                      </div>
                    </div>

                    {/* Force AQ0 Control */}
                    {config && onChangeConfig && (
                      <div className="rounded border border-slate-200 bg-slate-50 p-2.5" dir="rtl">
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800">
                            إجبار خرج الأنالوج Force AQ0 (0–10V):
                          </span>
                          {config.forceAqVolts !== null && config.forceAqVolts !== undefined ? (
                            <button
                              type="button"
                              onClick={() => onChangeConfig({ ...config, forceAqVolts: null })}
                              className="text-[11px] font-bold text-amber-700 underline"
                            >
                              إلغاء Force AQ0
                            </button>
                          ) : (
                            <span className="font-mono-tech text-[11px] text-slate-500">AUTO</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3" dir="ltr">
                          <input
                            type="range"
                            min={0}
                            max={10}
                            step={0.5}
                            value={config.forceAqVolts ?? trace?.aqVolts ?? 0}
                            onChange={(e) =>
                              onChangeConfig({ ...config, forceAqVolts: Number(e.target.value) })
                            }
                            className="flex-1 accent-[#007a87]"
                          />
                          <span className="w-14 text-right font-mono-tech text-xs font-bold text-slate-900">
                            {(config.forceAqVolts ?? trace?.aqVolts ?? 0).toFixed(1)} V
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Words MW0..MW7 */}
                    <div>
                      <div className="mb-1 font-mono-tech text-[10.5px] font-bold text-slate-500">
                        WORD MEMORY (MW0–MW7)
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {WORD_ADDRESSES.map((w) => (
                          <div
                            key={w}
                            className="flex items-center justify-between rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono-tech text-[11px]"
                          >
                            <span className="font-bold text-slate-600">{w}</span>
                            <span className="font-bold text-slate-900 tabular-nums">
                              {trace?.words?.[w] ?? 0}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Timers & Counters */}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 font-mono-tech text-[10.5px] font-bold text-slate-500">
                          TIMERS (T1–T8)
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {TIMER_IDS.map((t) => {
                            const et = trace?.timerEt?.[t] ?? 0;
                            const q = Boolean(trace?.bitState?.[`${t}.Q`]);
                            return (
                              <div
                                key={t}
                                className={`flex items-center justify-between rounded border px-2 py-0.5 font-mono-tech text-[10.5px] ${
                                  q
                                    ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                                    : 'border-slate-200 bg-slate-50 text-slate-600'
                                }`}
                              >
                                <span className="font-bold">{t}</span>
                                <span>{et.toFixed(1)}s</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <div className="mb-1 font-mono-tech text-[10.5px] font-bold text-slate-500">
                          COUNTERS (C1–C4)
                        </div>
                        <div className="space-y-1">
                          {COUNTER_IDS.map((c) => {
                            const cv = trace?.counterCv?.[c] ?? 0;
                            const q = Boolean(trace?.bitState?.[`${c}.Q`]);
                            return (
                              <div
                                key={c}
                                className={`flex items-center justify-between rounded border px-2 py-0.5 font-mono-tech text-[10.5px] ${
                                  q
                                    ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                                    : 'border-slate-200 bg-slate-50 text-slate-600'
                                }`}
                              >
                                <span className="font-bold">{c}</span>
                                <span>CV={cv}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* VIEW 4: DEVICE CONFIGURATION (CPU 1215C + MC + SB 1232 AQ + SM 1221 + PROFINET) */}
          {activeView === 'device' && (
            <div className="flex min-h-0 flex-1 flex-col overflow-auto bg-white p-4">
              <div className="mb-4 border-b border-slate-200 pb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Device configuration — تكوين الهاردوير (S7-1200 Rack)
                </h3>
                <p className="text-[11px] text-slate-500">
                  التحكم في حالة المعالج، كارت الذاكرة MC، كارت الأنالوج SB 1232 AQ، ومتابعة وحدات التوسعة والـ PROFINET
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* CPU 1215C Card */}
                <div className="rounded border border-slate-300 bg-slate-50 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Cpu className="h-5 w-5 text-[#007a87]" />
                      <div>
                        <div className="font-mono-tech text-xs font-bold text-slate-900" dir="ltr">
                          Slot 1 · CPU 1215C DC/DC/RLY
                        </div>
                        <div className="text-[11px] text-slate-500">6ES7 215-1HG40-0XB0 · 14 DI / 10 DQ / 2 AI</div>
                      </div>
                    </div>
                    <span
                      className={`font-mono-tech text-xs font-bold ${
                        cpuRun ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                      dir="ltr"
                    >
                      {cpuRun ? 'RUN' : 'STOP'}
                    </span>
                  </div>

                  {config && onChangeConfig && (
                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-center justify-between rounded border border-slate-200 bg-white px-3 py-2">
                        <span className="font-semibold text-slate-700">وضع تشغيل المعالج (CPU Mode)</span>
                        <div className="flex items-center gap-1" dir="ltr">
                          <button
                            type="button"
                            onClick={() => onChangeConfig({ ...config, cpuMode: 'RUN' })}
                            className={`rounded border px-3 py-1 font-mono-tech text-xs font-bold ${
                              config.cpuMode === 'RUN'
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-slate-300 bg-white text-slate-600'
                            }`}
                          >
                            RUN
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeConfig({ ...config, cpuMode: 'STOP' })}
                            className={`rounded border px-3 py-1 font-mono-tech text-xs font-bold ${
                              config.cpuMode === 'STOP'
                                ? 'border-amber-500 bg-amber-500 text-white'
                                : 'border-slate-300 bg-white text-slate-600'
                            }`}
                          >
                            STOP
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between rounded border border-slate-200 bg-white px-3 py-2">
                        <div className="flex items-center gap-2">
                          <HardDrive className="h-4 w-4 text-slate-600" />
                          <div>
                            <div className="font-semibold text-slate-800">SIMATIC Memory Card (MC)</div>
                            <div className="text-[10.5px] text-slate-500">نزعه يسبب عطل MAINT/ERROR ويوقف البرنامج</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeConfig({ ...config, mcInserted: config.mcInserted === false })
                          }
                          className={`rounded border px-3 py-1 text-xs font-bold ${
                            config.mcInserted !== false
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                              : 'border-rose-500 bg-rose-50 text-rose-700'
                          }`}
                        >
                          {config.mcInserted !== false ? 'مركّب ✓' : 'منزوع (عطل)'}
                        </button>
                      </div>

                      <div className="flex items-center justify-between rounded border border-slate-200 bg-white px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Sliders className="h-4 w-4 text-slate-600" />
                          <div>
                            <div className="font-semibold text-slate-800">Signal Board SB 1232 AQ (0–10V)</div>
                            <div className="text-[10.5px] text-slate-500">مخرج الأنالوج AQ0 لتشغيل الإنفرتر</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeConfig({ ...config, sbInserted: config.sbInserted === false })
                          }
                          className={`rounded border px-3 py-1 text-xs font-bold ${
                            config.sbInserted !== false
                              ? 'border-[#007a87] bg-[#e6f4f5] text-[#005f69]'
                              : 'border-slate-300 bg-slate-100 text-slate-500'
                          }`}
                        >
                          {config.sbInserted !== false ? 'مركّب ✓' : 'غير مركّب'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Expansion Modules & PROFINET Diagnostics */}
                <div className="space-y-4">
                  <div className="rounded border border-slate-300 bg-slate-50 p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <Layers className="h-5 w-5 text-[#007a87]" />
                      <div className="font-mono-tech text-xs font-bold text-slate-900" dir="ltr">
                        Slot 2+ · Signal Modules (Backplane Bus)
                      </div>
                    </div>
                    <div className="rounded border border-slate-200 bg-white p-3 text-xs">
                      {smCount > 0 ? (
                        <div className="space-y-1">
                          <div className="font-bold text-emerald-700">
                            تم اكتشاف {smCount} وحدة توسعة SM 1221 DC مدمجة بالناقل الخلفي ✓
                          </div>
                          <div className="font-mono-tech text-[11px] text-slate-600" dir="ltr">
                            Active Inputs: I2.0–I2.7, I3.0–I3.7, I4.0–I4.7
                          </div>
                        </div>
                      ) : (
                        <div className="text-slate-600">
                          لا توجد وحدات توسعة مدمجة حالياً — قرّب وحدة <span className="font-mono-tech font-bold">SM 1221 DC</span> من يمين الـ PLC في الورشة لتندمج مغناطيسياً بالناقل الخلفي.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded border border-slate-300 bg-slate-50 p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <Network className="h-5 w-5 text-[#007a87]" />
                      <div className="font-mono-tech text-xs font-bold text-slate-900" dir="ltr">
                        PROFINET Interface [X1]
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 font-mono-tech text-xs" dir="ltr">
                      <div className="rounded border border-slate-200 bg-white p-2 text-center">
                        <div className="text-[10px] text-slate-500">Port P1R</div>
                        <div className={p1Link ? 'font-bold text-emerald-700' : 'text-slate-400'}>
                          {p1Link ? 'LINK UP' : 'DOWN'}
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-white p-2 text-center">
                        <div className="text-[10px] text-slate-500">Port P2R</div>
                        <div className={p2Link ? 'font-bold text-emerald-700' : 'text-slate-400'}>
                          {p2Link ? 'LINK UP' : 'DOWN'}
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-white p-2 text-center">
                        <div className="text-[10px] text-slate-500">SIMATIC HMI</div>
                        <div className={hmiOnline ? 'font-bold text-[#007a87]' : 'text-slate-400'}>
                          {hmiOnline ? 'ONLINE' : 'OFFLINE'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 5: CROSS-REFERENCE TABLE */}
          {activeView === 'xref' && (
            <div className="flex min-h-0 flex-1 flex-col bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Cross-references — تتبع استخدام العناوين في Main [OB1]
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    اضغط على أي مرجع للانتقال مباشرة إلى السطر والخلية في الـ Ladder
                  </p>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-2 right-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    value={xrefSearch}
                    onChange={(e) => setXrefSearch(e.target.value)}
                    placeholder="فلترة بعنوان..."
                    className="h-8 w-48 rounded border border-slate-300 bg-white pr-8 pl-2 text-xs text-slate-900 focus:border-[#007a87] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-auto">
                {filteredXrefEntries.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    لا توجد عناوين مستخدمة مطابقة في Main [OB1].
                  </div>
                ) : (
                  <table className="w-full border-collapse text-right text-xs">
                    <thead className="sticky top-0 bg-slate-100 text-[11px] font-bold text-slate-600">
                      <tr className="border-b border-slate-300">
                        <th className="px-3 py-2 text-left font-mono-tech" dir="ltr">
                          Operand
                        </th>
                        <th className="px-3 py-2">Tag Name</th>
                        <th className="px-3 py-2">أماكن الاستخدام (Read / Write)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredXrefEntries.map(([addr, refs]) => (
                        <tr key={addr} className="hover:bg-slate-50">
                          <td className="px-3 py-2 text-left font-mono-tech font-bold text-[#005f69]" dir="ltr">
                            {addr}
                          </td>
                          <td className="px-3 py-2 text-slate-700">{draft.tags[addr] || '—'}</td>
                          <td className="px-3 py-2">
                            <div className="flex flex-wrap gap-1.5" dir="ltr">
                              {refs.map((ref, idx) => (
                                <button
                                  key={`${ref.rowIdx}-${ref.colIdx}-${idx}`}
                                  type="button"
                                  onClick={() => jumpToCell(ref.rowIdx, ref.colIdx)}
                                  className={`rounded border px-2 py-0.5 font-mono-tech text-[10.5px] font-bold transition ${
                                    ref.access === 'W'
                                      ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                                      : 'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100'
                                  }`}
                                >
                                  R{String(ref.rowIdx + 1).padStart(3, '0')} · {ref.kind.toUpperCase()} ({ref.access})
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* VIEW 6: INDUSTRIAL TEMPLATES LIBRARY */}
          {activeView === 'templates' && (
            <div className="flex min-h-0 flex-1 flex-col overflow-auto bg-white p-4">
              <div className="mb-3 border-b border-slate-200 pb-2.5">
                <h3 className="text-sm font-bold text-slate-900">
                  Library / Templates — أمثلة صناعية جاهزة للتحميل في Main [OB1]
                </h3>
                <p className="text-[11px] text-slate-500">
                  اختر أي مثال ليتم تحميله فوراً على الـ PLC وتجربته مع الورشة أو شاشة الـ HMI
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {INDUSTRIAL_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      commitDraft(tpl.build());
                      setActiveView('ob1');
                      showToast(`تم تحميل قالب: ${tpl.title} ✓`, 'ok');
                    }}
                    className="flex flex-col justify-between rounded border border-slate-300 bg-slate-50/70 p-3.5 text-right transition hover:border-[#007a87] hover:bg-[#e6f4f5]/50"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{tpl.title}</div>
                      <div className="mt-1 text-[11px] leading-relaxed text-slate-600">{tpl.desc}</div>
                    </div>
                    <div className="mt-2.5 text-[11px] font-bold text-[#007a87]">
                      تحميل في Main [OB1] ←
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* BOTTOM COLLAPSIBLE DIAGNOSTICS PANEL: INFO › COMPILE */}
          <section className="shrink-0 border-t border-slate-300 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-3 py-1">
              <button
                type="button"
                onClick={() => setShowCompileDrawer((v) => !v)}
                className="flex items-center gap-2 text-[11px] font-bold text-slate-800"
              >
                <Wrench className="h-3.5 w-3.5 text-[#007a87]" />
                <span>Info › Compile</span>
                <span
                  className={`font-mono-tech text-[10.5px] ${
                    errorCount > 0
                      ? 'text-rose-600'
                      : warningCount > 0
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                  }`}
                >
                  ({errorCount} Errors, {warningCount} Warnings)
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowCompileDrawer((v) => !v)}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
              >
                {showCompileDrawer ? 'إخفاء' : 'إظهار'}
              </button>
            </div>
            {showCompileDrawer && (
              <div className="max-h-28 overflow-y-auto px-3 py-1.5 text-xs">
                {compileIssues.length === 0 ? (
                  <div className="flex items-center gap-1.5 py-1 text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-semibold">
                      Main [OB1] سليم وجاهز للتشغيل — 0 أخطاء، 0 تحذيرات.
                    </span>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {compileIssues.map((iss) => (
                      <button
                        key={iss.id}
                        type="button"
                        onClick={() => jumpToCell(iss.rowIdx, iss.colIdx)}
                        className="flex w-full items-center gap-2 py-1 text-right hover:bg-slate-50"
                      >
                        <AlertTriangle
                          className={`h-3.5 w-3.5 shrink-0 ${
                            iss.severity === 'error' ? 'text-rose-600' : 'text-amber-600'
                          }`}
                        />
                        <span
                          className="shrink-0 font-mono-tech text-[10.5px] font-bold text-slate-500"
                          dir="ltr"
                        >
                          {iss.location}
                        </span>
                        <span className="truncate text-slate-800">{iss.message}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </main>

        {/* RIGHT PANE: STEP 7 INSTRUCTIONS PALETTE (when on Main [OB1]) */}
        {activeView === 'ob1' && (
          <aside className="hidden w-56 shrink-0 flex-col border-r border-slate-300 bg-white xl:flex">
            <div className="border-b border-slate-200 bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-700">
              Instructions (Basic)
            </div>
            <div className="border-b border-slate-200 p-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2 right-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  value={instFilter}
                  onChange={(e) => setInstFilter(e.target.value)}
                  placeholder="بحث في التعليمات..."
                  className="h-7 w-full rounded border border-slate-300 bg-white pr-7 pl-2 text-[11px] text-slate-900 focus:border-[#007a87] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-2">
              {(Object.keys(INSTRUCTION_GROUP_LABELS) as Array<QuickInstructionSpec['group']>).map(
                (grp) => {
                  const q = instFilter.trim().toLowerCase();
                  const list = STEP7_INSTRUCTIONS.filter(
                    (s) =>
                      s.group === grp &&
                      (!q ||
                        s.label.toLowerCase().includes(q) ||
                        s.symbol.toLowerCase().includes(q) ||
                        s.id.toLowerCase().includes(q)),
                  );
                  if (list.length === 0) return null;
                  return (
                    <div key={grp}>
                      <div className="mb-1 px-1 font-mono-tech text-[10px] font-bold text-slate-500" dir="ltr">
                        {INSTRUCTION_GROUP_LABELS[grp]}
                      </div>
                      <div className="grid grid-cols-2 gap-1" dir="ltr">
                        {list.map((spec) => {
                          const active = tool === 'stamp' && activeStampId === spec.id;
                          return (
                            <button
                              key={spec.id}
                              type="button"
                              onClick={() => {
                                if (active) {
                                  setTool('select');
                                  setActiveStampId(null);
                                } else {
                                  setTool('stamp');
                                  setActiveStampId(spec.id);
                                }
                              }}
                              title={spec.label}
                              className={`flex flex-col items-center justify-center rounded border px-1.5 py-1.5 text-center transition ${
                                active
                                  ? 'border-[#007a87] bg-[#e6f4f5] text-[#005f69]'
                                  : 'border-slate-200 bg-slate-50/60 text-slate-800 hover:border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              <span className="font-mono-tech text-[11px] font-bold">{spec.symbol}</span>
                              <span className="mt-0.5 truncate text-[9.5px] text-slate-500">
                                {spec.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                },
              )}
            </div>
          </aside>
        )}
      </div>

      {/* White Engineering Cell Picker Modal */}
      {pickerTarget && (
        <LadderCellPickerModal
          rowIdx={pickerTarget.rowIdx}
          colIdx={pickerTarget.colIdx}
          initialCell={draft.rows[pickerTarget.rowIdx]?.cells[pickerTarget.colIdx] || null}
          initialComment={draft.rows[pickerTarget.rowIdx]?.comment || ''}
          tags={draft.tags}
          onCancel={() => setPickerTarget(null)}
          onConfirm={(nextCell, nextComment, tagEdit) => {
            const next = cloneProgram(draft);
            const targetRow = next.rows[pickerTarget.rowIdx];
            targetRow.cells[pickerTarget.colIdx] = nextCell;
            targetRow.comment = nextComment;

            if (nextCell && targetRow.cells[5]) {
              autoBridgeRow(next.rows, pickerTarget.rowIdx);
            }

            if (tagEdit) {
              const [tAddr, tName] = tagEdit;
              if (tName) next.tags[tAddr] = tName;
              else delete next.tags[tAddr];
            }
            commitDraft(next);
            setPickerTarget(null);
          }}
        />
      )}
    </div>
  );
};
