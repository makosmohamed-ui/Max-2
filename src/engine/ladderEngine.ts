import type {
  LadderGridCell,
  LadderGridProgram,
  LadderGridRow,
  LadderNode,
  LadderRung,
  LadderRuntimeState,
  LadderSeriesItem,
  LadderTrace,
  PlcInputBit,
  PlcOutputBit,
  WorkshopPlcConfig,
} from '../types/workshop';

export const CPU_DI_ADDRESSES: PlcInputBit[] = [
  'I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5', 'I0.6', 'I0.7',
  'I1.0', 'I1.1', 'I1.2', 'I1.3', 'I1.4', 'I1.5', 'I1.6', 'I1.7',
];

export const SM_DI_ADDRESSES: string[] = [
  'I2.0', 'I2.1', 'I2.2', 'I2.3', 'I2.4', 'I2.5', 'I2.6', 'I2.7',
  'I3.0', 'I3.1', 'I3.2', 'I3.3', 'I3.4', 'I3.5', 'I3.6', 'I3.7',
  'I4.0', 'I4.1', 'I4.2', 'I4.3', 'I4.4', 'I4.5', 'I4.6', 'I4.7',
];

export const CPU_DQ_ADDRESSES: PlcOutputBit[] = [
  'Q0.0', 'Q0.1', 'Q0.2', 'Q0.3', 'Q0.4', 'Q0.5', 'Q0.6', 'Q0.7', 'Q1.0', 'Q1.1', 'Q1.2',
];

export const MEM_BIT_ADDRESSES: string[] = [
  'M0.0', 'M0.1', 'M0.2', 'M0.3', 'M0.4', 'M0.5', 'M0.6', 'M0.7',
  'M1.0', 'M1.1', 'M1.2', 'M1.3', 'M1.4', 'M1.5', 'M1.6', 'M1.7',
];

export const NET_BIT_ADDRESSES: string[] = [
  'PN_P1', 'PN_P2', 'HMI_OK', 'HMI_1', 'HMI_2', 'HMI_3', 'HMI_4', 'HMI_5', 'HMI_6', 'HMI_7', 'HMI_8',
];

export const WORD_ADDRESSES = ['MW0', 'MW1', 'MW2', 'MW3', 'MW4', 'MW5', 'MW6', 'MW7'] as const;
export const TIMER_IDS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8'] as const;
export const COUNTER_IDS = ['C1', 'C2', 'C3', 'C4'] as const;

export const WRITABLE_BIT_ADDRESSES: string[] = [...CPU_DQ_ADDRESSES, ...MEM_BIT_ADDRESSES];
export const NUMERIC_SOURCE_ADDRESSES: string[] = [
  'AI0',
  'AI1',
  'HMI_SP',
  'IB0',
  'IB1',
  'IB2',
  'IB3',
  ...WORD_ADDRESSES,
  ...COUNTER_IDS.map((c) => `${c}.CV`),
  ...TIMER_IDS.map((t) => `${t}.ET`),
  'AQ0',
];
export const NUMERIC_DEST_ADDRESSES: string[] = [...WORD_ADDRESSES, 'AQ0'];

export const GRID_COLS = 6; // 0..4 Contacts/Blocks, 5 Output/Coil
export const GRID_VWIRE_COLS = 5; // Vertical junctions 1..5

let idSeq = 1;
export function nextLadderId(prefix = 'r'): string {
  idSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${idSeq}`;
}

export function isOutputNode(item: LadderSeriesItem): boolean {
  return (
    item.kind === 'coil' ||
    item.kind === 'set' ||
    item.kind === 'reset' ||
    item.kind === 'aq_move'
  );
}

export function createEmptyGridRow(comment = ''): LadderGridRow {
  return {
    id: nextLadderId('row'),
    comment,
    cells: [null, null, null, null, null, null],
    vWires: [false, false, false, false, false],
  };
}

export function createBlankLadderGrid(rowCount = 12): LadderGridProgram {
  return {
    rows: Array.from({ length: rowCount }, () => createEmptyGridRow()),
    tags: {
      'I0.0': 'START',
      'I0.1': 'STOP NC',
      'I2.0': 'SM I2.0',
      'M0.0': 'RUN latch',
      'Q0.0': 'Motor / Lamp',
      'Q0.1': 'STOP Lamp',
    },
  };
}

/** Authentic industrial starter Ladder Grid: Start/Stop Seal-In Latch + Stop Indicator */
export function createDefaultLadderGrid(): LadderGridProgram {
  const rows: LadderGridRow[] = [
    {
      id: 'row_001',
      comment: 'Start (I0.0) latches Q0.0; STOP (I0.1) breaks Q0.0.',
      cells: [
        { kind: 'no', addr: 'I0.0' },
        { kind: 'nc', addr: 'I0.1' },
        { kind: 'wire' },
        { kind: 'wire' },
        { kind: 'wire' },
        { kind: 'coil', addr: 'Q0.0' },
      ],
      vWires: [true, false, false, false, false],
    },
    {
      id: 'row_002',
      comment: '',
      cells: [{ kind: 'no', addr: 'Q0.0' }, null, null, null, null, null],
      vWires: [false, false, false, false, false],
    },
    createEmptyGridRow(),
    {
      id: 'row_004',
      comment: 'STOP indicator lamp Q0.1 ON whenever Q0.0 is OFF.',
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
    ...Array.from({ length: 8 }, () => createEmptyGridRow()),
  ];

  return {
    rows,
    tags: {
      'I0.0': 'START',
      'I0.1': 'STOP (NC)',
      'I2.0': 'SM 1221 I2.0',
      'M0.0': 'RUN flag',
      'Q0.0': 'RUN output',
      'Q0.1': 'STOP lamp',
    },
  };
}

/** Legacy default starter rungs (kept for backward compatibility) */
export function createDefaultLadderProgram(): LadderRung[] {
  return [
    {
      id: 'rung_start_stop',
      title: 'تشغيل وإيقاف بمفتاح لاتش (Start / Stop Latch)',
      series: [
        {
          id: 'br_latch_1',
          kind: 'branch',
          branches: [
            [{ id: 'c_start', kind: 'no', addr: 'I0.0' }],
            [{ id: 'c_seal', kind: 'no', addr: 'Q0.0' }],
          ],
        },
        { id: 'c_stop', kind: 'no', addr: 'I0.1' },
        { id: 'q_run', kind: 'coil', addr: 'Q0.0' },
      ],
    },
    {
      id: 'rung_stop_lamp',
      title: 'لمبة توقف (شغالة لما Q0.0 طافي)',
      series: [
        { id: 'c_not_run', kind: 'nc', addr: 'Q0.0' },
        { id: 'q_stop', kind: 'coil', addr: 'Q0.1' },
      ],
    },
  ];
}

export function createEmptyLadderRuntime(): LadderRuntimeState {
  return {
    mem: {},
    qBits: {},
    timerEt: {},
    timerQ: {},
    timerRun: {},
    counterCv: {},
    counterQ: {},
    counterInit: {},
    words: {},
    hystState: {},
    prevBits: {},
    prevNodeIn: {},
    aqVolts: 0,
  };
}

function legacyNodeToGridCell(node: LadderNode): LadderGridCell {
  switch (node.kind) {
    case 'no':
    case 'nc':
    case 'pos':
    case 'neg':
      return { kind: node.kind, addr: node.addr };
    case 'coil':
    case 'set':
    case 'reset':
      return { kind: node.kind, addr: node.addr };
    case 'ton':
    case 'tof':
      return { kind: node.kind, timerId: node.timerId, ptSec: node.ptSec };
    case 'ctu':
      return { kind: 'ctu', counterId: node.counterId, pv: node.pv, resetAddr: node.resetAddr };
    case 'aq_move':
      return { kind: 'aq_move', volts: node.volts };
  }
}

/** Converts legacy LadderRung[] into authentic 2D LadderGridProgram */
export function rungsToLadderGrid(rungs: LadderRung[]): LadderGridProgram {
  const rows: LadderGridRow[] = [];

  rungs.forEach((rung) => {
    const logicItems = rung.series.filter((it) => !isOutputNode(it));
    const outputItems = rung.series.filter((it) => isOutputNode(it));

    // Determine max parallel rows needed for this network
    let maxRows = Math.max(1, outputItems.length);
    logicItems.forEach((it) => {
      if (it.kind === 'branch') {
        maxRows = Math.max(maxRows, it.branches.length);
      }
    });

    const netRows: LadderGridRow[] = Array.from({ length: maxRows }, (_, idx) =>
      createEmptyGridRow(idx === 0 ? rung.title || '' : ''),
    );

    let col = 0;
    logicItems.forEach((it) => {
      if (col >= 5) return;
      if (it.kind === 'branch') {
        const span = Math.max(1, ...it.branches.map((b) => b.length));
        const endCol = Math.min(5, col + span);
        it.branches.forEach((brNodes, bIdx) => {
          brNodes.forEach((bn, k) => {
            if (col + k < endCol) {
              netRows[bIdx].cells[col + k] = legacyNodeToGridCell(bn);
            }
          });
          for (let k = brNodes.length; col + k < endCol; k++) {
            netRows[bIdx].cells[col + k] = { kind: 'wire' };
          }
          if (bIdx < it.branches.length - 1) {
            if (col > 0) netRows[bIdx].vWires[col - 1] = true;
            if (endCol >= 1 && endCol <= 5) netRows[bIdx].vWires[endCol - 1] = true;
          }
        });
        col = endCol;
      } else {
        netRows[0].cells[col] = legacyNodeToGridCell(it);
        col += 1;
      }
    });

    // Fill horizontal wires on top row to reach Output column 5
    for (let c = col; c < 5; c++) {
      netRows[0].cells[c] = { kind: 'wire' };
    }

    // Place output coils vertically on column 5
    outputItems.forEach((outIt, oIdx) => {
      if (outIt.kind !== 'branch') {
        netRows[oIdx].cells[5] = legacyNodeToGridCell(outIt);
        if (oIdx < outputItems.length - 1) {
          netRows[oIdx].vWires[4] = true;
        }
      }
    });

    rows.push(...netRows, createEmptyGridRow());
  });

  while (rows.length < 12) {
    rows.push(createEmptyGridRow());
  }

  return {
    rows,
    tags: {
      'I0.0': 'START',
      'I0.1': 'STOP (NC)',
      'I2.0': 'SM 1221 I2.0',
      'M0.0': 'RUN flag',
      'Q0.0': 'RUN output',
      'Q0.1': 'STOP lamp',
    },
  };
}

/** Converts legacy rule-based PLC configs into LadderRung[] */
export function rulesToLadder(cfg: WorkshopPlcConfig): LadderRung[] {
  if (Array.isArray(cfg.ladder)) return cfg.ladder;
  if (!cfg.rules || cfg.rules.length === 0) return [];

  const rungs: LadderRung[] = [];
  let tIdx = 1;

  cfg.rules.forEach((rule, idx) => {
    const rid = `legacy_r_${idx}`;
    if (rule.mode === 'follow') {
      rungs.push({
        id: rid,
        title: `${rule.out} = ${rule.inA}`,
        series: [
          { id: `${rid}_a`, kind: 'no', addr: rule.inA },
          { id: `${rid}_q`, kind: 'coil', addr: rule.out },
        ],
      });
    } else if (rule.mode === 'not') {
      rungs.push({
        id: rid,
        title: `${rule.out} = NOT ${rule.inA}`,
        series: [
          { id: `${rid}_a`, kind: 'nc', addr: rule.inA },
          { id: `${rid}_q`, kind: 'coil', addr: rule.out },
        ],
      });
    } else if (rule.mode === 'and') {
      rungs.push({
        id: rid,
        title: `${rule.out} = ${rule.inA} AND ${rule.inB || 'I0.1'}`,
        series: [
          { id: `${rid}_a`, kind: 'no', addr: rule.inA },
          { id: `${rid}_b`, kind: 'no', addr: rule.inB || 'I0.1' },
          { id: `${rid}_q`, kind: 'coil', addr: rule.out },
        ],
      });
    } else if (rule.mode === 'or') {
      rungs.push({
        id: rid,
        title: `${rule.out} = ${rule.inA} OR ${rule.inB || 'I0.1'}`,
        series: [
          {
            id: `${rid}_br`,
            kind: 'branch',
            branches: [
              [{ id: `${rid}_a`, kind: 'no', addr: rule.inA }],
              [{ id: `${rid}_b`, kind: 'no', addr: rule.inB || 'I0.1' }],
            ],
          },
          { id: `${rid}_q`, kind: 'coil', addr: rule.out },
        ],
      });
    } else if (rule.mode === 'latch') {
      rungs.push({
        id: rid,
        title: `لاتش ${rule.out} (${rule.inA} / ${rule.inB || 'I0.1'})`,
        series: [
          {
            id: `${rid}_br`,
            kind: 'branch',
            branches: [
              [{ id: `${rid}_a`, kind: 'no', addr: rule.inA }],
              [{ id: `${rid}_seal`, kind: 'no', addr: rule.out }],
            ],
          },
          { id: `${rid}_b`, kind: 'no', addr: rule.inB || 'I0.1' },
          { id: `${rid}_q`, kind: 'coil', addr: rule.out },
        ],
      });
    } else if (rule.mode === 'ton') {
      const tid = `T${Math.min(8, tIdx++)}`;
      rungs.push({
        id: rid,
        title: `تأخير ${rule.delaySec ?? 3}s لـ ${rule.out}`,
        series: [
          { id: `${rid}_a`, kind: 'no', addr: rule.inA },
          { id: `${rid}_t`, kind: 'ton', timerId: tid, ptSec: rule.delaySec ?? 3 },
          { id: `${rid}_q`, kind: 'coil', addr: rule.out },
        ],
      });
    }
  });

  if (cfg.aqMode === 'step' && cfg.aqSteps?.length) {
    cfg.aqSteps.forEach((st, i) => {
      rungs.push({
        id: `legacy_aq_${i}`,
        title: `سرعة أنالوج ${st.volts}V عبر ${st.input}`,
        series: [
          { id: `legacy_aq_${i}_in`, kind: 'no', addr: st.input },
          { id: `legacy_aq_${i}_mv`, kind: 'aq_move', volts: st.volts },
        ],
      });
    });
  }

  return rungs;
}

/** Resolves any WorkshopPlcConfig (new ladderGrid, legacy ladder, or legacy rules) into a LadderGridProgram */
export function configToLadderGrid(cfg: WorkshopPlcConfig): LadderGridProgram {
  if (cfg.ladderGrid && Array.isArray(cfg.ladderGrid.rows)) {
    return {
      rows: cfg.ladderGrid.rows,
      tags: cfg.ladderGrid.tags || {},
    };
  }
  const legacyRungs = rulesToLadder(cfg);
  if (legacyRungs.length > 0) {
    return rungsToLadderGrid(legacyRungs);
  }
  return createBlankLadderGrid(12);
}

export interface LadderCompileIssue {
  id: string;
  severity: 'error' | 'warning';
  code: string;
  rowIdx?: number;
  colIdx?: number;
  location: string;
  message: string;
}

export interface LadderCrossRefItem {
  addr: string;
  rowIdx: number;
  colIdx: number;
  kind: LadderGridCell['kind'];
  access: 'R' | 'W';
}

/** Authentic STEP 7 Basic compiler: detects floating cells, double coils, invalid timer/counter presets, divide-by-zero, and SCALE range errors. */
export function compileLadderGrid(program: LadderGridProgram): LadderCompileIssue[] {
  const issues: LadderCompileIssue[] = [];
  const rows = program.rows;
  const coilRows = new Map<string, Array<{ rowIdx: number; rNum: string }>>();
  let seq = 1;
  const push = (item: Omit<LadderCompileIssue, 'id'>) => {
    issues.push({ id: `plc_iss_${seq++}`, ...item });
  };

  let totalNonEmpty = 0;

  // Build structural reachability from Left Power Rail (col 0) ignoring contact bit states
  const reach: boolean[][] = rows.map(() => [true, false, false, false, false, false]);
  const propagateV = (colNode: number) => {
    const vIdx = colNode - 1;
    let r = 0;
    while (r < rows.length) {
      let end = r;
      while (end < rows.length - 1 && rows[end].vWires[vIdx]) {
        end += 1;
      }
      if (end > r) {
        let anyReach = false;
        for (let k = r; k <= end; k++) {
          if (reach[k][colNode]) anyReach = true;
        }
        if (anyReach) {
          for (let k = r; k <= end; k++) reach[k][colNode] = true;
        }
      }
      r = end + 1;
    }
  };

  for (let col = 0; col < 5; col++) {
    for (let r = 0; r < rows.length; r++) {
      if (rows[r].cells[col] && reach[r][col]) {
        reach[r][col + 1] = true;
      }
    }
    propagateV(col + 1);
  }

  rows.forEach((row, rIdx) => {
    const rNum = String(rIdx + 1).padStart(3, '0');
    row.cells.forEach((cell, cIdx) => {
      if (!cell) return;
      totalNonEmpty += 1;
      const colName = cIdx === 5 ? 'Output' : `Contact ${cIdx + 1}`;
      const loc = `Rung ${rNum} · ${colName}`;

      if (cIdx > 0 && !reach[rIdx][cIdx]) {
        push({
          severity: 'error',
          code: 'E_FLOATING_CELL',
          rowIdx: rIdx,
          colIdx: cIdx,
          location: loc,
          message: `السطر ${rNum} (${colName}): العنصر غير موصّل بالخط اليسار — كمل بسلك أفقي (H wire) أو وصلة رأسية (V wire).`,
        });
      }

      if (cell.kind === 'coil') {
        const list = coilRows.get(cell.addr) || [];
        list.push({ rowIdx: rIdx, rNum });
        coilRows.set(cell.addr, list);
      }

      if (
        (cell.kind === 'ton' || cell.kind === 'tof' || cell.kind === 'tp' || cell.kind === 'rto') &&
        (!Number.isFinite(cell.ptSec) || cell.ptSec <= 0)
      ) {
        push({
          severity: 'error',
          code: 'E_TIMER_PT',
          rowIdx: rIdx,
          colIdx: cIdx,
          location: loc,
          message: `التايمر ${cell.timerId} له زمن PT غير صالح (يجب أن يكون أكبر من 0).`,
        });
      }

      if (
        (cell.kind === 'ctu' || cell.kind === 'ctd') &&
        (!Number.isFinite(cell.pv) || cell.pv <= 0)
      ) {
        push({
          severity: 'error',
          code: 'E_COUNTER_PV',
          rowIdx: rIdx,
          colIdx: cIdx,
          location: loc,
          message: `العدّاد ${cell.counterId} له قيمة PV غير صالحة (يجب أن تكون 1 أو أكثر).`,
        });
      }

      if (cell.kind === 'scale' && cell.inMin === cell.inMax) {
        push({
          severity: 'error',
          code: 'E_SCALE_RANGE',
          rowIdx: rIdx,
          colIdx: cIdx,
          location: loc,
          message: `بلوك SCALE به نطاق إدخال صفري (inMin = inMax = ${cell.inMin}) — يسبب قسمة على صفر.`,
        });
      }

      if (cell.kind === 'div' && cell.srcB !== undefined && Number(cell.srcB) === 0 && !Number.isNaN(Number(cell.srcB))) {
        push({
          severity: 'error',
          code: 'E_DIV_ZERO',
          rowIdx: rIdx,
          colIdx: cIdx,
          location: loc,
          message: `بلوك القسمة DIV يقسم على صفر (srcB = 0).`,
        });
      }
    });
  });

  if (totalNonEmpty === 0) {
    push({
      severity: 'warning',
      code: 'W_EMPTY_OB1',
      location: 'Main [OB1]',
      message: 'البرنامج الرئيسي Main [OB1] فارغ بدون أي تعليمات Ladder.',
    });
  }

  coilRows.forEach((entries, addr) => {
    if (entries.length > 1) {
      push({
        severity: 'warning',
        code: 'W_DOUBLE_COIL',
        rowIdx: entries[entries.length - 1].rowIdx,
        colIdx: 5,
        location: `Rung ${entries.map((e) => e.rNum).join(', ')}`,
        message: `تنبيه Double Coil: العنوان ${addr} مستخدم كملف ─( )─ في أكثر من سطر (${entries.map((e) => e.rNum).join('، ')}) — السطر الأخير بس هو اللي هيتحكم فيه! استخدم (S)/(R) أو فرع توازي V wire.`,
      });
    }
  });

  return issues;
}

/** Validates a 2D Engineering Ladder Grid for Double Coils, Broken Wires, and Floating Elements */
export function validateLadderGrid(program: LadderGridProgram): string[] {
  return compileLadderGrid(program)
    .filter((iss) => iss.code !== 'W_EMPTY_OB1')
    .map((iss) => iss.message);
}

/** Authentic STEP 7 Basic Cross-Reference table generator for OB1 */
export function getLadderCrossReference(
  program: LadderGridProgram,
): Record<string, LadderCrossRefItem[]> {
  const map: Record<string, LadderCrossRefItem[]> = {};
  const add = (
    addr: string | undefined,
    rowIdx: number,
    colIdx: number,
    kind: LadderGridCell['kind'],
    access: 'R' | 'W',
  ) => {
    if (!addr) return;
    const trimmed = addr.trim();
    if (!trimmed || !Number.isNaN(Number(trimmed))) return;
    if (!map[trimmed]) map[trimmed] = [];
    map[trimmed].push({ addr: trimmed, rowIdx, colIdx, kind, access });
  };

  program.rows.forEach((row, rIdx) => {
    row.cells.forEach((cell, cIdx) => {
      if (!cell || cell.kind === 'wire') return;
      switch (cell.kind) {
        case 'no':
        case 'nc':
        case 'pos':
        case 'neg':
          add(cell.addr, rIdx, cIdx, cell.kind, 'R');
          break;
        case 'coil':
        case 'set':
        case 'reset':
          add(cell.addr, rIdx, cIdx, cell.kind, 'W');
          break;
        case 'ton':
        case 'tof':
        case 'tp':
        case 'rto':
          add(cell.timerId, rIdx, cIdx, cell.kind, 'W');
          add(cell.resetAddr, rIdx, cIdx, cell.kind, 'R');
          break;
        case 'ctu':
        case 'ctd':
          add(cell.counterId, rIdx, cIdx, cell.kind, 'W');
          add(cell.resetAddr, rIdx, cIdx, cell.kind, 'R');
          break;
        case 'equ':
        case 'neq':
        case 'grt':
        case 'geq':
        case 'les':
        case 'leq':
          add(cell.srcA, rIdx, cIdx, cell.kind, 'R');
          add(cell.srcB, rIdx, cIdx, cell.kind, 'R');
          break;
        case 'mov':
        case 'add':
        case 'sub':
        case 'mul':
        case 'div':
          add(cell.srcA, rIdx, cIdx, cell.kind, 'R');
          add(cell.srcB, rIdx, cIdx, cell.kind, 'R');
          add(cell.dest, rIdx, cIdx, cell.kind, 'W');
          break;
        case 'scale':
          add(cell.src, rIdx, cIdx, cell.kind, 'R');
          add(cell.dest, rIdx, cIdx, cell.kind, 'W');
          break;
        case 'hyst':
          add(cell.src, rIdx, cIdx, cell.kind, 'R');
          break;
        case 'aq_move':
          add(cell.src, rIdx, cIdx, cell.kind, 'R');
          add('AQ0', rIdx, cIdx, cell.kind, 'W');
          break;
      }
    });
  });

  return map;
}

export interface LadderGridScanInput {
  program: LadderGridProgram;
  powered: boolean;
  plcRun: boolean;
  sbInstalled: boolean;
  defaultAqVolts: number;
  forceAqVolts?: number | null;
  forceQ?: Partial<Record<PlcOutputBit, boolean>>;
  diBits: Record<string, boolean>;
  aiVolts?: { AI0?: number; AI1?: number; HMI_SP?: number };
  hmiWriteBits?: Record<string, boolean>;
  hmiWriteWords?: Record<string, number>;
  hmiWriteSeq?: Record<string, number>;
  prevState?: LadderRuntimeState;
  dtSec: number;
}

export interface LadderScanResult {
  nextState: LadderRuntimeState;
  dqBits: Partial<Record<PlcOutputBit, boolean>>;
  aqVolts: number;
  trace: LadderTrace;
}

/**
 * Authentic IEC 61131-3 / S7-1200 2D Grid Ladder Scan Engine:
 * - Partitions rows into electrically connected Networks (via V wires) and scans top-to-bottom
 * - Evaluates columns left-to-right with multi-row vertical OR bus propagation
 * - Supports NO, NC, P/N Edge, Wire, TON, TOF, TP, RTO, CTU, CTD, Compare (EQU..LEQ),
 *   Math (ADD/SUB/MUL/DIV/MOV), SCALE, HYST, Coil/Set/Reset, and AQ0 analog output
 */
export function runLadderGridScan(input: LadderGridScanInput): LadderScanResult {
  const {
    program,
    powered,
    plcRun,
    sbInstalled,
    defaultAqVolts,
    forceAqVolts,
    forceQ,
    diBits,
    dtSec,
  } = input;

  const base = input.prevState || createEmptyLadderRuntime();
  const isTick = dtSec > 0;

  const mem: Record<string, boolean> = { ...base.mem };
  const qBits: Partial<Record<PlcOutputBit, boolean>> = { ...base.qBits };
  const timerEt: Record<string, number> = { ...base.timerEt };
  const timerQ: Record<string, boolean> = { ...base.timerQ };
  const timerRun: Record<string, boolean> = { ...(base.timerRun || {}) };
  const counterCv: Record<string, number> = { ...base.counterCv };
  const counterQ: Record<string, boolean> = { ...base.counterQ };
  const counterInit: Record<string, boolean> = { ...(base.counterInit || {}) };
  const words: Record<string, number> = { ...(base.words || {}) };
  const hystState: Record<string, boolean> = { ...(base.hystState || {}) };
  const prevBitsSnapshot: Record<string, boolean> = { ...base.prevBits };
  const prevNodeInSnapshot: Record<string, boolean> = { ...base.prevNodeIn };
  const nextPrevNodeIn: Record<string, boolean> = { ...base.prevNodeIn };

  const gridNodes: Record<string, boolean> = {};
  const gridCellOut: Record<string, boolean> = {};
  const gridVWires: Record<string, boolean> = {};

  let aqFromLadder: number | null = null;
  let hasAnyAqBlock = false;

  const readBit = (addr: string): boolean => {
    if (!addr) return false;
    if (addr.startsWith('I') || addr.startsWith('PN_') || addr.startsWith('HMI_')) {
      return Boolean(diBits[addr]);
    }
    if (addr.startsWith('Q')) return Boolean(qBits[addr as PlcOutputBit]);
    if (addr.startsWith('M')) return Boolean(mem[addr]);
    if (addr.endsWith('.Q')) {
      const baseId = addr.slice(0, -2);
      if (baseId.startsWith('T')) return Boolean(timerQ[baseId]);
      if (baseId.startsWith('C')) return Boolean(counterQ[baseId]);
    }
    return false;
  };

  const writeBit = (addr: string, val: boolean) => {
    if (addr.startsWith('Q')) {
      qBits[addr as PlcOutputBit] = val;
    } else if (addr.startsWith('M')) {
      mem[addr] = val;
    }
  };

  const readNum = (ref?: string): number => {
    if (!ref) return 0;
    const trimmed = ref.trim();
    if (trimmed === 'AI0') return input.aiVolts?.AI0 ?? 0;
    if (trimmed === 'AI1') return input.aiVolts?.AI1 ?? 0;
    if (trimmed === 'HMI_SP') return input.aiVolts?.HMI_SP ?? 0;
    const ibMatch = /^IB([0-3])$/.exec(trimmed);
    if (ibMatch) {
      const byteNum = Number(ibMatch[1]);
      let packed = 0;
      for (let bit = 0; bit < 8; bit++) {
        if (diBits[`I${byteNum}.${bit}`]) packed |= 1 << bit;
      }
      return packed;
    }
    if (trimmed.startsWith('MW')) return words[trimmed] ?? 0;
    if (trimmed.endsWith('.CV')) {
      const cid = trimmed.slice(0, -3);
      return counterCv[cid] ?? 0;
    }
    if (trimmed.endsWith('.ET')) {
      const tid = trimmed.slice(0, -3);
      return timerEt[tid] ?? 0;
    }
    if (trimmed === 'AQ0') return aqFromLadder ?? base.aqVolts ?? 0;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const writeNum = (dest: string, val: number) => {
    const clean = Number.isFinite(val) ? Math.round(val * 100) / 100 : 0;
    if (dest === 'AQ0') {
      hasAnyAqBlock = true;
      aqFromLadder = Math.max(0, Math.min(10, clean));
    } else if (dest.startsWith('MW')) {
      words[dest] = clean;
    }
  };

  const appliedHmiWriteSeq: Record<string, number> = { ...(base.appliedHmiWriteSeq || {}) };
  const lastHmiWriteBits: Record<string, boolean> = { ...(base.lastHmiWriteBits || {}) };
  const lastHmiWriteWords: Record<string, number> = { ...(base.lastHmiWriteWords || {}) };

  if (!powered || !plcRun) {
    const retentiveCounters = new Set<string>();
    program.rows.forEach((row) => {
      row.cells.forEach((cell) => {
        if (cell && (cell.kind === 'ctu' || cell.kind === 'ctd') && cell.retentive) {
          retentiveCounters.add(cell.counterId);
        }
      });
    });
    CPU_DQ_ADDRESSES.forEach((q) => {
      qBits[q] = false;
    });
    Object.keys(mem).forEach((m) => {
      mem[m] = false;
    });
    Object.keys(timerEt).forEach((t) => {
      timerEt[t] = 0;
      timerQ[t] = false;
      timerRun[t] = false;
    });
    Object.keys(counterCv).forEach((c) => {
      if (!retentiveCounters.has(c)) {
        counterCv[c] = 0;
        counterInit[c] = false;
      }
      counterQ[c] = false;
    });
    Object.keys(words).forEach((w) => {
      words[w] = 0;
    });
    Object.keys(hystState).forEach((k) => {
      hystState[k] = false;
    });
  } else {
    // Event-driven HMI -> PLC writes for shared Memory bits (M*) and Words (MW*):
    // Only apply when HMI actually triggered a new write event (matching real S7-1200 PROFINET HMI writes),
    // so PLC Set/Reset/Latch and Math/MOV instructions are NEVER overwritten on subsequent scans!
    if (input.hmiWriteBits) {
      Object.entries(input.hmiWriteBits).forEach(([addr, val]) => {
        if (!addr.startsWith('M')) return;
        const boolVal = Boolean(val);
        const seq = input.hmiWriteSeq?.[addr];
        const isNewEvent =
          seq !== undefined
            ? seq > (appliedHmiWriteSeq[addr] ?? 0)
            : !(addr in lastHmiWriteBits) || lastHmiWriteBits[addr] !== boolVal;
        if (isNewEvent) {
          mem[addr] = boolVal;
          lastHmiWriteBits[addr] = boolVal;
          if (seq !== undefined) appliedHmiWriteSeq[addr] = seq;
        }
      });
    }
    if (input.hmiWriteWords) {
      Object.entries(input.hmiWriteWords).forEach(([addr, val]) => {
        if (!addr.startsWith('MW') || !Number.isFinite(val)) return;
        const rounded = Math.round(val * 100) / 100;
        const seq = input.hmiWriteSeq?.[addr];
        const isNewEvent =
          seq !== undefined
            ? seq > (appliedHmiWriteSeq[addr] ?? 0)
            : !(addr in lastHmiWriteWords) || lastHmiWriteWords[addr] !== rounded;
        if (isNewEvent) {
          words[addr] = rounded;
          lastHmiWriteWords[addr] = rounded;
          if (seq !== undefined) appliedHmiWriteSeq[addr] = seq;
        }
      });
    }
    const evalCell = (
      cell: LadderGridCell,
      rowId: string,
      colIdx: number,
      powerIn: boolean,
    ): boolean => {
      const cellKey = `${rowId}:${colIdx}`;
      const wasIn = Boolean(prevNodeInSnapshot[cellKey]);
      nextPrevNodeIn[cellKey] = powerIn;

      switch (cell.kind) {
        case 'wire':
          return powerIn;
        case 'no':
          return powerIn && readBit(cell.addr);
        case 'nc':
          return powerIn && !readBit(cell.addr);
        case 'pos': {
          const cur = readBit(cell.addr);
          const prev = Boolean(prevBitsSnapshot[cell.addr]);
          return powerIn && cur && !prev;
        }
        case 'neg': {
          const cur = readBit(cell.addr);
          const prev = Boolean(prevBitsSnapshot[cell.addr]);
          return powerIn && !cur && prev;
        }
        case 'ton': {
          const pt = Math.max(0.1, Number(cell.ptSec) || 1);
          const curEt = timerEt[cell.timerId] ?? 0;
          if (powerIn) {
            const nextEt = isTick ? Math.min(pt, +(curEt + dtSec).toFixed(3)) : curEt;
            timerEt[cell.timerId] = nextEt;
            const done = nextEt >= pt - 0.001;
            timerQ[cell.timerId] = done;
            return done;
          }
          timerEt[cell.timerId] = 0;
          timerQ[cell.timerId] = false;
          return false;
        }
        case 'tof': {
          const pt = Math.max(0.1, Number(cell.ptSec) || 1);
          const curEt = timerEt[cell.timerId] ?? 0;
          const wasQ = Boolean(timerQ[cell.timerId]);
          if (powerIn) {
            timerEt[cell.timerId] = 0;
            timerQ[cell.timerId] = true;
            return true;
          }
          if (wasQ) {
            const nextEt = isTick ? Math.min(pt, +(curEt + dtSec).toFixed(3)) : curEt;
            timerEt[cell.timerId] = nextEt;
            const stillOn = nextEt < pt - 0.001;
            timerQ[cell.timerId] = stillOn;
            return stillOn;
          }
          timerEt[cell.timerId] = 0;
          timerQ[cell.timerId] = false;
          return false;
        }
        case 'tp': {
          const pt = Math.max(0.1, Number(cell.ptSec) || 1);
          let running = Boolean(timerRun[cell.timerId]);
          let curEt = timerEt[cell.timerId] ?? 0;
          if (!running && powerIn && !wasIn) {
            running = true;
            curEt = 0;
          }
          if (running) {
            const nextEt = isTick ? Math.min(pt, +(curEt + dtSec).toFixed(3)) : curEt;
            timerEt[cell.timerId] = nextEt;
            const active = nextEt < pt - 0.001;
            timerRun[cell.timerId] = active;
            timerQ[cell.timerId] = active;
            return active;
          }
          if (!powerIn) {
            timerEt[cell.timerId] = 0;
          }
          timerQ[cell.timerId] = false;
          return false;
        }
        case 'rto': {
          const pt = Math.max(0.1, Number(cell.ptSec) || 1);
          const resetOn = cell.resetAddr ? readBit(cell.resetAddr) : false;
          let curEt = timerEt[cell.timerId] ?? 0;
          if (resetOn) {
            curEt = 0;
          } else if (powerIn && isTick) {
            curEt = Math.min(pt, +(curEt + dtSec).toFixed(3));
          }
          timerEt[cell.timerId] = curEt;
          const done = curEt >= pt - 0.001;
          timerQ[cell.timerId] = done;
          return done;
        }
        case 'ctu': {
          const pv = Math.max(1, Math.round(Number(cell.pv) || 1));
          const resetOn = cell.resetAddr ? readBit(cell.resetAddr) : false;
          let cv = counterCv[cell.counterId] ?? 0;
          if (resetOn) {
            cv = 0;
          } else if (isTick && powerIn && !wasIn) {
            cv = Math.min(999, cv + 1);
          }
          counterCv[cell.counterId] = cv;
          const reached = cv >= pv;
          counterQ[cell.counterId] = reached;
          return reached;
        }
        case 'ctd': {
          const pv = Math.max(1, Math.round(Number(cell.pv) || 1));
          const loadOn = cell.resetAddr ? readBit(cell.resetAddr) : false;
          let cv = counterCv[cell.counterId] ?? pv;
          if (!counterInit[cell.counterId] || loadOn) {
            cv = pv;
            counterInit[cell.counterId] = true;
          } else if (isTick && powerIn && !wasIn) {
            cv = Math.max(0, cv - 1);
          }
          counterCv[cell.counterId] = cv;
          const done = cv <= 0;
          counterQ[cell.counterId] = done;
          return done;
        }
        case 'equ':
        case 'neq':
        case 'grt':
        case 'geq':
        case 'les':
        case 'leq': {
          if (!powerIn) return false;
          const a = readNum(cell.srcA);
          const b = readNum(cell.srcB);
          if (cell.kind === 'equ') return Math.abs(a - b) < 0.001;
          if (cell.kind === 'neq') return Math.abs(a - b) >= 0.001;
          if (cell.kind === 'grt') return a > b;
          if (cell.kind === 'geq') return a >= b;
          if (cell.kind === 'les') return a < b;
          return a <= b;
        }
        case 'mov': {
          if (cell.dest === 'AQ0') hasAnyAqBlock = true;
          if (powerIn) writeNum(cell.dest, readNum(cell.srcA));
          return powerIn;
        }
        case 'add':
        case 'sub':
        case 'mul':
        case 'div': {
          if (cell.dest === 'AQ0') hasAnyAqBlock = true;
          if (powerIn) {
            const a = readNum(cell.srcA);
            const b = readNum(cell.srcB);
            const res =
              cell.kind === 'add'
                ? a + b
                : cell.kind === 'sub'
                  ? a - b
                  : cell.kind === 'mul'
                    ? a * b
                    : Math.abs(b) > 0.0001
                      ? a / b
                      : 0;
            writeNum(cell.dest, res);
          }
          return powerIn;
        }
        case 'scale': {
          if (cell.dest === 'AQ0') hasAnyAqBlock = true;
          if (powerIn) {
            const val = readNum(cell.src);
            const spanIn = cell.inMax - cell.inMin;
            const ratio = Math.abs(spanIn) > 0.0001 ? (val - cell.inMin) / spanIn : 0;
            const raw = cell.outMin + ratio * (cell.outMax - cell.outMin);
            const lo = Math.min(cell.outMin, cell.outMax);
            const hi = Math.max(cell.outMin, cell.outMax);
            writeNum(cell.dest, Math.max(lo, Math.min(hi, raw)));
          }
          return powerIn;
        }
        case 'hyst': {
          if (!powerIn) return false;
          const v = readNum(cell.src);
          let st = Boolean(hystState[cellKey]);
          if (v >= cell.high) st = true;
          else if (v <= cell.low) st = false;
          hystState[cellKey] = st;
          return st;
        }
        case 'coil': {
          writeBit(cell.addr, powerIn);
          return powerIn;
        }
        case 'set': {
          if (powerIn) writeBit(cell.addr, true);
          return powerIn;
        }
        case 'reset': {
          if (powerIn) writeBit(cell.addr, false);
          return powerIn;
        }
        case 'aq_move': {
          hasAnyAqBlock = true;
          if (powerIn) {
            const raw = cell.src ? readNum(cell.src) : Number(cell.volts) || 0;
            aqFromLadder = Math.max(0, Math.min(10, raw));
          }
          return powerIn;
        }
      }
    };

    // Partition rows into vertically-connected Networks and solve top-to-bottom!
    const rows = program.rows;
    let rStart = 0;
    while (rStart < rows.length) {
      let rEnd = rStart;
      while (rEnd < rows.length - 1 && rows[rEnd].vWires.some(Boolean)) {
        rEnd += 1;
      }

      const netHeight = rEnd - rStart + 1;
      const nodePower: boolean[][] = Array.from({ length: netHeight }, () => [
        true,
        false,
        false,
        false,
        false,
        false,
      ]);

      for (let col = 0; col < 5; col++) {
        for (let offset = 0; offset < netHeight; offset++) {
          const r = rStart + offset;
          const cell = rows[r].cells[col];
          const pIn = nodePower[offset][col];
          gridNodes[`${r}:${col}`] = pIn;
          const pOut = cell ? evalCell(cell, rows[r].id, col, pIn) : false;
          gridCellOut[`${r}:${col}`] = pOut;
          nodePower[offset][col + 1] = pOut;
        }

        // Propagate vertical OR wires at junction (col + 1)
        let seg = 0;
        while (seg < netHeight) {
          let segEnd = seg;
          while (segEnd < netHeight - 1 && rows[rStart + segEnd].vWires[col]) {
            segEnd += 1;
          }
          if (segEnd > seg) {
            let anyHot = false;
            for (let k = seg; k <= segEnd; k++) {
              if (nodePower[k][col + 1]) anyHot = true;
            }
            if (anyHot) {
              for (let k = seg; k <= segEnd; k++) {
                nodePower[k][col + 1] = true;
                if (k < segEnd) {
                  gridVWires[`${rStart + k}:${col}`] = true;
                }
              }
            }
          }
          seg = segEnd + 1;
        }
      }

      // Column 5 (Output / Coil / Math / AQ0)
      for (let offset = 0; offset < netHeight; offset++) {
        const r = rStart + offset;
        const pIn = nodePower[offset][5];
        gridNodes[`${r}:5`] = pIn;
        const outCell = rows[r].cells[5];
        if (outCell) {
          const pOut = evalCell(outCell, rows[r].id, 5, pIn);
          gridCellOut[`${r}:5`] = pOut;
        }
      }

      rStart = rEnd + 1;
    }
  }

  // Apply Online Force overrides on Q bits (only when powered)
  if (powered && forceQ) {
    CPU_DQ_ADDRESSES.forEach((q) => {
      if (forceQ[q] !== undefined) {
        qBits[q] = Boolean(forceQ[q]);
      }
    });
  }

  // Compute AQ0 voltage: Force override > Ladder AQ0/MOV > default manual slider
  let aqVolts = 0;
  if (powered && sbInstalled) {
    if (forceAqVolts !== null && forceAqVolts !== undefined) {
      aqVolts = Math.max(0, Math.min(10, forceAqVolts));
    } else if (plcRun) {
      if (hasAnyAqBlock) {
        aqVolts = aqFromLadder ?? 0;
      } else {
        aqVolts = Math.max(0, Math.min(10, defaultAqVolts));
      }
    }
  }

  // Snapshot all current bit states for Online Monitoring & next scan's edge detection
  const bitState: Record<string, boolean> = {};
  CPU_DI_ADDRESSES.forEach((a) => {
    bitState[a] = Boolean(diBits[a]);
  });
  SM_DI_ADDRESSES.forEach((a) => {
    bitState[a] = Boolean(diBits[a]);
  });
  NET_BIT_ADDRESSES.forEach((a) => {
    bitState[a] = Boolean(diBits[a]);
  });
  CPU_DQ_ADDRESSES.forEach((a) => {
    bitState[a] = Boolean(qBits[a]);
  });
  MEM_BIT_ADDRESSES.forEach((a) => {
    bitState[a] = Boolean(mem[a]);
  });
  TIMER_IDS.forEach((t) => {
    bitState[`${t}.Q`] = Boolean(timerQ[t]);
  });
  COUNTER_IDS.forEach((c) => {
    bitState[`${c}.Q`] = Boolean(counterQ[c]);
  });

  const nextState: LadderRuntimeState = {
    mem,
    qBits,
    timerEt,
    timerQ,
    timerRun,
    counterCv,
    counterQ,
    counterInit,
    words,
    hystState,
    prevBits: isTick ? { ...bitState } : prevBitsSnapshot,
    prevNodeIn: isTick ? nextPrevNodeIn : prevNodeInSnapshot,
    aqVolts,
    appliedHmiWriteSeq,
    lastHmiWriteBits,
    lastHmiWriteWords,
  };

  return {
    nextState,
    dqBits: qBits,
    aqVolts,
    trace: {
      railPowered: powered && plcRun,
      nodeIn: {},
      nodeOut: {},
      gridNodes,
      gridCellOut,
      gridVWires,
      bitState,
      timerEt: { ...timerEt },
      counterCv: { ...counterCv },
      words: { ...words },
      aiVolts: {
        AI0: input.aiVolts?.AI0 ?? 0,
        AI1: input.aiVolts?.AI1 ?? 0,
        HMI_SP: input.aiVolts?.HMI_SP ?? 0,
      },
      aqVolts,
    },
  };
}
