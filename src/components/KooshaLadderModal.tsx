import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Plus, Scan, X } from 'lucide-react';
import {
  evaluateKooshaLadder,
  type LadderBranch,
  type LadderCellElement,
  type LadderRung,
} from '../data/kooshaProgramData';
import type { DerivedState, SimState } from '../types/sim';

interface KooshaLadderModalProps {
  open: boolean;
  sim: SimState;
  derived: DerivedState;
  onClose: () => void;
}

type RungFilterId = 'all' | 'safety' | 'drive' | 'counter' | 'lamps' | 'bell_io';

const RUNG_FILTERS: Array<{ id: RungFilterId; label: string; nums: string[] }> = [
  { id: 'all', label: 'كل السطور (17)', nums: [] },
  { id: 'safety', label: 'النظام والأمان', nums: ['01', '02', '03', '04'] },
  { id: 'drive', label: 'الإنفرتر والسرعة', nums: ['05', '06', '07'] },
  { id: 'counter', label: 'العدّاد والتارجت', nums: ['08', '09'] },
  { id: 'lamps', label: 'البرج واللمبات', nums: ['10', '11', '12', '13', '14', '15'] },
  { id: 'bell_io', label: 'الجرس والتوسعة', nums: ['16', '17'] },
];

// Crisp Siemens TIA Portal IEC 61131-3 geometry constants
const SVG_W = 880;
const RAIL_L = 26;
const RAIL_R = 854;
const COL_START = 46;
const COL_W = 132; // 6 columns: 46 .. 838
const BASE_ROW_H = 86;
const TOP_PAD = 24;
const BOTTOM_PAD = 24;

function colLeftX(col: number): number {
  return COL_START + (col - 1) * COL_W;
}

function colCenterX(col: number, colSpan = 1): number {
  return colLeftX(col) + (COL_W * colSpan) / 2;
}

function branchVisualHeight(branch: LadderBranch): number {
  let maxBlockRows = 0;
  for (const el of branch.elements) {
    if (el.kind === 'BLOCK') {
      maxBlockRows = Math.max(maxBlockRows, el.blockRows?.length ?? 2);
    }
  }
  if (maxBlockRows >= 4) return 146;
  if (maxBlockRows === 3) return 128;
  if (maxBlockRows >= 1) return 110;
  return BASE_ROW_H;
}

function computeBranchCenters(branches: LadderBranch[]): {
  centers: Map<number, number>;
  totalHeight: number;
} {
  const sorted = [...branches].sort((a, b) => a.rowIndex - b.rowIndex);
  const centers = new Map<number, number>();
  let cursorY = TOP_PAD;
  for (const br of sorted) {
    const h = branchVisualHeight(br);
    centers.set(br.rowIndex, cursorY + Math.min(44, h * 0.42));
    cursorY += h;
  }
  return { centers, totalHeight: Math.max(114, cursorY + BOTTOM_PAD) };
}

function elementBoundsX(el: LadderCellElement): { left: number; right: number } {
  const span = el.colSpan ?? 1;
  const cx = colCenterX(el.col, span);
  if (el.kind === 'BLOCK') {
    const w = Math.min(COL_W * span - 24, span >= 3 ? 344 : span === 2 ? 236 : 114);
    return { left: cx - w / 2, right: cx + w / 2 };
  }
  if (el.kind === 'COIL') {
    return { left: cx - 19, right: cx + 19 };
  }
  return { left: cx - 17, right: cx + 17 };
}

const LIVE_STROKE = '#15803d'; // Crisp emerald-700 for white engineering paper
const LIVE_GLOW = '#dcfce7';
const IDLE_STROKE = '#64748b'; // Slate-500 engineering ink
const RAIL_IDLE = '#475569';

interface LadderRungCardProps {
  rung: LadderRung;
  selectedId: string | null;
  onSelectElement: (el: LadderCellElement, rungNum: string) => void;
}

const LadderRungCard = memo<LadderRungCardProps>(({ rung, selectedId, onSelectElement }) => {
  const { centers, totalHeight } = useMemo(
    () => computeBranchCenters(rung.branches),
    [rung.branches],
  );

  const railTop = TOP_PAD - 8;
  const railBottom = totalHeight - BOTTOM_PAD + 10;

  // Check if any branch reaches the right rail with a COIL
  const hasRightCoil = rung.branches.some((b) =>
    b.elements.some((el) => el.kind === 'COIL'),
  );

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
      {/* Network Header */}
      <header
        dir="rtl"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/75 px-4 py-2.5"
      >
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span
            dir="ltr"
            className="font-mono-tech text-xs font-extrabold tracking-wide text-slate-900 tabular-nums"
          >
            Network {rung.num}
          </span>
          <span className="text-slate-300" aria-hidden="true">
            |
          </span>
          <h3 className="m-0 text-sm font-bold text-slate-900 sm:text-[15px]">
            {rung.titleAr}
          </h3>
          <span className="text-xs font-medium text-slate-500">
            · {rung.section}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold tabular-nums">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              !rung.railLive
                ? 'bg-slate-300'
                : rung.outputEnergized
                  ? 'bg-emerald-600'
                  : 'bg-slate-400'
            }`}
          />
          <span
            className={
              !rung.railLive
                ? 'text-slate-400'
                : rung.outputEnergized
                  ? 'text-emerald-700'
                  : 'text-slate-500'
            }
          >
            {!rung.railLive ? 'PLC متوقف' : rung.outputEnergized ? 'مفعّل ON' : 'غير مفعّل OFF'}
          </span>
        </div>
      </header>

      {/* Crisp White Paper SVG Diagram */}
      <div className="bg-white px-2 py-2 sm:px-3" dir="ltr">
        <svg
          viewBox={`0 0 ${SVG_W} ${totalHeight}`}
          className="block h-auto w-full select-none"
          role="img"
          aria-label={`Network ${rung.num}: ${rung.titleAr}`}
        >
          <defs>
            <pattern
              id={`grid-${rung.num}`}
              width="22"
              height="22"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 22 0 L 0 0 0 22"
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="0.8"
              />
            </pattern>
          </defs>

          {/* Subtle engineering drafting grid */}
          <rect
            x="0"
            y="0"
            width={SVG_W}
            height={totalHeight}
            fill={`url(#grid-${rung.num})`}
          />

          {/* Left Power Rail */}
          <line
            x1={RAIL_L}
            y1={railTop}
            x2={RAIL_L}
            y2={railBottom}
            stroke={rung.railLive ? LIVE_STROKE : RAIL_IDLE}
            strokeWidth={rung.railLive ? 3.5 : 2.5}
            strokeLinecap="round"
          />

          {/* Right Power Rail (subtle when block-terminated, bold when coil-terminated) */}
          <line
            x1={RAIL_R}
            y1={railTop}
            x2={RAIL_R}
            y2={railBottom}
            stroke={hasRightCoil && rung.outputEnergized ? LIVE_STROKE : '#cbd5e1'}
            strokeWidth={hasRightCoil ? (rung.outputEnergized ? 3 : 2) : 1.5}
            strokeDasharray={hasRightCoil ? undefined : '4 4'}
            strokeLinecap="round"
          />

          {/* Render branches & orthogonal wires */}
          {rung.branches.map((branch) => {
            const y = centers.get(branch.rowIndex) ?? TOP_PAD + 40;
            const els = [...branch.elements].sort((a, b) => a.col - b.col);
            const firstEl = els[0];
            const lastEl = els[els.length - 1];
            const splitX =
              branch.splitFromCol !== undefined
                ? colLeftX(branch.splitFromCol)
                : RAIL_L;
            const mergeX =
              branch.mergeAtCol !== undefined
                ? colLeftX(branch.mergeAtCol) - 10
                : null;
            const targetRowIdx = branch.mergeToRowIndex ?? 0;
            const targetY = centers.get(targetRowIdx) ?? TOP_PAD + 40;

            return (
              <g key={`br-${branch.rowIndex}`}>
                {/* Left split lead-in wire */}
                {firstEl && (
                  <line
                    x1={splitX}
                    y1={y}
                    x2={elementBoundsX(firstEl).left}
                    y2={y}
                    stroke={firstEl.powerIn ? LIVE_STROKE : IDLE_STROKE}
                    strokeWidth={firstEl.powerIn ? 2.6 : 1.7}
                  />
                )}

                {/* Vertical riser if branch splits from an inner column */}
                {branch.splitFromCol !== undefined && (
                  <line
                    x1={splitX}
                    y1={targetY}
                    x2={splitX}
                    y2={y}
                    stroke={firstEl?.powerIn ? LIVE_STROKE : IDLE_STROKE}
                    strokeWidth={firstEl?.powerIn ? 2.4 : 1.6}
                  />
                )}

                {/* Wires between consecutive elements in this branch */}
                {els.map((el, idx) => {
                  const next = els[idx + 1];
                  if (!next) return null;
                  const x1 = elementBoundsX(el).right;
                  const x2 = elementBoundsX(next).left;
                  const live = next.powerIn;
                  return (
                    <line
                      key={`w-${el.id}-${next.id}`}
                      x1={x1}
                      y1={y}
                      x2={x2}
                      y2={y}
                      stroke={live ? LIVE_STROKE : IDLE_STROKE}
                      strokeWidth={live ? 2.6 : 1.7}
                    />
                  );
                })}

                {/* Tail wire after the last element */}
                {lastEl &&
                  (() => {
                    const x1 = elementBoundsX(lastEl).right;
                    if (mergeX !== null) {
                      // Parallel OR branch merging back up into main rail
                      const live = branch.tailEnergized;
                      return (
                        <g>
                          <line
                            x1={x1}
                            y1={y}
                            x2={mergeX}
                            y2={y}
                            stroke={live ? LIVE_STROKE : IDLE_STROKE}
                            strokeWidth={live ? 2.6 : 1.7}
                          />
                          <line
                            x1={mergeX}
                            y1={y}
                            x2={mergeX}
                            y2={targetY}
                            stroke={live ? LIVE_STROKE : IDLE_STROKE}
                            strokeWidth={live ? 2.6 : 1.7}
                          />
                          <circle
                            cx={mergeX}
                            cy={targetY}
                            r={live ? 3.2 : 2.4}
                            fill={live ? LIVE_STROKE : IDLE_STROKE}
                          />
                        </g>
                      );
                    }
                    if (lastEl.kind === 'COIL') {
                      // Coil terminates cleanly into the right rail
                      const live = lastEl.powerOut;
                      return (
                        <line
                          x1={x1}
                          y1={y}
                          x2={RAIL_R}
                          y2={y}
                          stroke={live ? LIVE_STROKE : IDLE_STROKE}
                          strokeWidth={live ? 2.6 : 1.7}
                        />
                      );
                    }
                    // Block-terminated branch (NO fake coil! Clean TIA Portal ENO stub)
                    const live = lastEl.powerOut;
                    const stubEnd = Math.min(RAIL_R - 18, x1 + 34);
                    return (
                      <g>
                        <line
                          x1={x1}
                          y1={y}
                          x2={stubEnd}
                          y2={y}
                          stroke={live ? LIVE_STROKE : '#94a3b8'}
                          strokeWidth={live ? 2.2 : 1.5}
                          strokeDasharray="4 3"
                        />
                        <text
                          x={stubEnd + 6}
                          y={y + 3.5}
                          fill="#64748b"
                          fontSize="9.5"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                          fontWeight="600"
                        >
                          ENO
                        </text>
                      </g>
                    );
                  })()}

                {/* Render individual elements */}
                {els.map((el) => {
                  const span = el.colSpan ?? 1;
                  const cx = colCenterX(el.col, span);
                  const { left, right } = elementBoundsX(el);
                  const isSelected = selectedId === el.id;

                  if (el.kind === 'BLOCK') {
                    const boxW = right - left;
                    const rows = el.blockRows ?? [];
                    const headerH = 22;
                    const rowLineH = 18;
                    const boxH = headerH + Math.max(2, rows.length) * rowLineH + 10;
                    const boxTop = y - 16;
                    const borderCol = isSelected
                      ? '#0284c7'
                      : el.powerOut
                        ? LIVE_STROKE
                        : el.powerIn
                          ? '#0284c7'
                          : '#64748b';
                    const headerBg = el.powerOut
                      ? '#dcfce7'
                      : el.powerIn
                        ? '#e0f2fe'
                        : '#f1f5f9';
                    const headerText = el.powerOut
                      ? '#166534'
                      : el.powerIn
                        ? '#075985'
                        : '#0f172a';

                    return (
                      <g
                        key={el.id}
                        className="cursor-pointer"
                        onClick={() => onSelectElement(el, rung.num)}
                      >
                        {isSelected && (
                          <rect
                            x={left - 4}
                            y={boxTop - 4}
                            width={boxW + 8}
                            height={boxH + 8}
                            rx={8}
                            fill="none"
                            stroke="#0284c7"
                            strokeWidth="2"
                            strokeDasharray="4 3"
                          />
                        )}
                        {/* Instance / Block name above box */}
                        <text
                          x={cx}
                          y={boxTop - 5}
                          textAnchor="middle"
                          fill="#0f172a"
                          fontSize="10.5"
                          fontWeight="700"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          {el.address}
                        </text>
                        {/* Main IEC Block body */}
                        <rect
                          x={left}
                          y={boxTop}
                          width={boxW}
                          height={boxH}
                          rx={5}
                          fill="#ffffff"
                          stroke={borderCol}
                          strokeWidth={el.powerOut ? 2 : 1.5}
                        />
                        {/* Header strip */}
                        <path
                          d={`M ${left + 5} ${boxTop} H ${right - 5} Q ${right} ${boxTop} ${right} ${boxTop + 5} V ${boxTop + headerH} H ${left} V ${boxTop + 5} Q ${left} ${boxTop} ${left + 5} ${boxTop} Z`}
                          fill={headerBg}
                        />
                        <line
                          x1={left}
                          y1={boxTop + headerH}
                          x2={right}
                          y2={boxTop + headerH}
                          stroke={borderCol}
                          strokeWidth="1"
                        />
                        <text
                          x={cx}
                          y={boxTop + 14.5}
                          textAnchor="middle"
                          fill={headerText}
                          fontSize="10.5"
                          fontWeight="800"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          {el.blockType ?? el.symbol}
                        </text>

                        {/* EN / ENO pins aligned with main rung wire y */}
                        <text
                          x={left + 6}
                          y={y + 3.5}
                          fill="#475569"
                          fontSize="8.5"
                          fontWeight="700"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          EN
                        </text>
                        <text
                          x={right - 6}
                          y={y + 3.5}
                          textAnchor="end"
                          fill="#475569"
                          fontSize="8.5"
                          fontWeight="700"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          ENO
                        </text>

                        {/* Parameter rows */}
                        {rows.map((row, rIdx) => {
                          const ry = boxTop + headerH + 15 + rIdx * rowLineH;
                          return (
                            <g key={`${el.id}-row-${rIdx}`}>
                              <text
                                x={left + 9}
                                y={ry}
                                fill="#475569"
                                fontSize="10"
                                fontWeight="700"
                                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                              >
                                {row.label}
                              </text>
                              <text
                                x={right - 9}
                                y={ry}
                                textAnchor="end"
                                fill={row.highlight ? '#15803d' : '#0f172a'}
                                fontSize="10.5"
                                fontWeight={row.highlight ? '800' : '600'}
                                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                              >
                                {row.value}
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    );
                  }

                  if (el.kind === 'COIL') {
                    const live = el.active;
                    const strokeCol = isSelected
                      ? '#0284c7'
                      : live
                        ? LIVE_STROKE
                        : '#334155';
                    return (
                      <g
                        key={el.id}
                        className="cursor-pointer"
                        onClick={() => onSelectElement(el, rung.num)}
                      >
                        <rect
                          x={cx - 46}
                          y={y - 32}
                          width={92}
                          height={64}
                          rx={6}
                          fill={isSelected ? '#f0f9ff' : live ? LIVE_GLOW : 'transparent'}
                          fillOpacity={isSelected ? 0.9 : live ? 0.55 : 0}
                          stroke={isSelected ? '#0284c7' : 'none'}
                          strokeWidth="1.5"
                        />
                        {/* Address above coil */}
                        <text
                          x={cx}
                          y={y - 18}
                          textAnchor="middle"
                          fill={live ? '#166534' : '#0f172a'}
                          fontSize="11"
                          fontWeight="800"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          {el.address}
                        </text>
                        {/* Coil parentheses ( ) */}
                        <path
                          d={`M ${cx - 12} ${y - 11} Q ${cx - 21} ${y} ${cx - 12} ${y + 11}`}
                          fill="none"
                          stroke={strokeCol}
                          strokeWidth={live ? 2.6 : 2}
                          strokeLinecap="round"
                        />
                        <path
                          d={`M ${cx + 12} ${y - 11} Q ${cx + 21} ${y} ${cx + 12} ${y + 11}`}
                          fill="none"
                          stroke={strokeCol}
                          strokeWidth={live ? 2.6 : 2}
                          strokeLinecap="round"
                        />
                        {live && (
                          <circle cx={cx} cy={y} r={4.2} fill={LIVE_STROKE} />
                        )}
                        {/* Symbol below coil */}
                        <text
                          x={cx}
                          y={y + 24}
                          textAnchor="middle"
                          fill={live ? '#166534' : '#475569'}
                          fontSize="9.8"
                          fontWeight="700"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          {el.symbol}
                        </text>
                      </g>
                    );
                  }

                  // Contact: NO | |, NC |/|, P |P|, N |N|
                  const live = el.powerOut;
                  const strokeCol = isSelected
                    ? '#0284c7'
                    : live
                      ? LIVE_STROKE
                      : el.active
                        ? '#0369a1'
                        : '#334155';
                  return (
                    <g
                      key={el.id}
                      className="cursor-pointer"
                      onClick={() => onSelectElement(el, rung.num)}
                    >
                      <rect
                        x={cx - 46}
                        y={y - 32}
                        width={92}
                        height={64}
                        rx={6}
                        fill={isSelected ? '#f0f9ff' : live ? LIVE_GLOW : 'transparent'}
                        fillOpacity={isSelected ? 0.9 : live ? 0.55 : 0}
                        stroke={isSelected ? '#0284c7' : 'none'}
                        strokeWidth="1.5"
                      />
                      {/* Address above contact */}
                      <text
                        x={cx}
                        y={y - 18}
                        textAnchor="middle"
                        fill={live ? '#166534' : '#0f172a'}
                        fontSize="11"
                        fontWeight="800"
                        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      >
                        {el.address}
                      </text>
                      {/* Contact parallel plates */}
                      <line
                        x1={cx - 11}
                        y1={y - 11}
                        x2={cx - 11}
                        y2={y + 11}
                        stroke={strokeCol}
                        strokeWidth={live ? 2.6 : 2}
                        strokeLinecap="round"
                      />
                      <line
                        x1={cx + 11}
                        y1={y - 11}
                        x2={cx + 11}
                        y2={y + 11}
                        stroke={strokeCol}
                        strokeWidth={live ? 2.6 : 2}
                        strokeLinecap="round"
                      />
                      {/* Short leads from elementBoundsX to plates */}
                      <line
                        x1={left}
                        y1={y}
                        x2={cx - 11}
                        y2={y}
                        stroke={el.powerIn ? LIVE_STROKE : IDLE_STROKE}
                        strokeWidth={el.powerIn ? 2.4 : 1.7}
                      />
                      <line
                        x1={cx + 11}
                        y1={y}
                        x2={right}
                        y2={y}
                        stroke={el.powerOut ? LIVE_STROKE : IDLE_STROKE}
                        strokeWidth={el.powerOut ? 2.4 : 1.7}
                      />
                      {/* NC diagonal slash */}
                      {el.kind === 'NC' && (
                        <line
                          x1={cx - 8}
                          y1={y + 10}
                          x2={cx + 8}
                          y2={y - 10}
                          stroke={strokeCol}
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      )}
                      {/* Edge trigger P or N */}
                      {(el.kind === 'P' || el.kind === 'N') && (
                        <text
                          x={cx}
                          y={y + 4}
                          textAnchor="middle"
                          fill={strokeCol}
                          fontSize="12"
                          fontWeight="900"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          {el.kind}
                        </text>
                      )}
                      {/* Symbol below contact */}
                      <text
                        x={cx}
                        y={y + 24}
                        textAnchor="middle"
                        fill={live ? '#166534' : '#475569'}
                        fontSize="9.8"
                        fontWeight="700"
                        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      >
                        {el.symbol}
                      </text>
                      {el.subLabel && (
                        <text
                          x={cx}
                          y={y + 35}
                          textAnchor="middle"
                          fill="#64748b"
                          fontSize="8.8"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          {el.subLabel}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Dedicated Visible Arabic Explanation Strip underneath every Network */}
      <footer
        dir="rtl"
        className="border-t border-slate-200 bg-slate-50/90 px-4 py-3 text-right"
      >
        <p className="m-0 text-[13.5px] leading-relaxed font-medium text-slate-800">
          <span className="font-extrabold text-slate-950">الشرح: </span>
          {rung.explanationAr}
        </p>
        <p className="mt-1.5 mb-0 text-xs leading-5 text-slate-600">
          <span className="font-bold text-slate-700">التوصيل في اللوحة: </span>
          {rung.wiringNoteAr}
        </p>
      </footer>
    </article>
  );
});

LadderRungCard.displayName = 'LadderRungCard';

export const KooshaLadderModal: React.FC<KooshaLadderModalProps> = ({
  open,
  sim,
  derived,
  onClose,
}) => {
  const [filterId, setFilterId] = useState<RungFilterId>('all');
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [selectedInfo, setSelectedInfo] = useState<{
    el: LadderCellElement;
    rungNum: string;
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pinchStartRef = useRef<{ dist: number; startZoom: number } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const rungs = useMemo(() => evaluateKooshaLadder(sim, derived), [sim, derived]);

  const visibleRungs = useMemo(() => {
    const f = RUNG_FILTERS.find((item) => item.id === filterId);
    if (!f || f.nums.length === 0) return rungs;
    const set = new Set(f.nums);
    return rungs.filter((r) => set.has(r.num));
  }, [rungs, filterId]);

  // Keep selected element live-updated as sim ticks
  const liveSelected = useMemo(() => {
    if (!selectedInfo) return null;
    for (const r of rungs) {
      for (const b of r.branches) {
        for (const el of b.elements) {
          if (el.id === selectedInfo.el.id) {
            return { el, rungNum: r.num };
          }
        }
      }
    }
    return selectedInfo;
  }, [rungs, selectedInfo]);

  if (!open) return null;

  const plcStatusLabel = !derived.plcPow
    ? '24V OFF · مفصول'
    : sim.panel.plcMcRemoved
      ? 'ERROR · كارت MC منزوع'
      : sim.panel.plcStop
        ? 'STOP · متوقف'
        : 'ONLINE · RUN';

  const plcStatusTone = !derived.plcPow
    ? 'text-slate-500'
    : sim.panel.plcMcRemoved
      ? 'text-rose-700'
      : sim.panel.plcStop
        ? 'text-amber-700'
        : 'text-emerald-700';

  const plcDotTone = !derived.plcPow
    ? 'bg-slate-400'
    : sim.panel.plcMcRemoved
      ? 'bg-rose-600'
      : sim.panel.plcStop
        ? 'bg-amber-500'
        : 'bg-emerald-600';

  const clampZoom = (v: number) => Math.max(70, Math.min(200, Math.round(v)));

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-100 text-slate-900"
      role="dialog"
      aria-modal="true"
      aria-label="صفحة برنامج اللدر Main OB1"
      dir="rtl"
    >
      {/* Crisp White Presentation Header */}
      <header className="shrink-0 border-b border-slate-200 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:px-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5">
          {/* Title & Hardware Spec */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="m-0 text-base font-extrabold tracking-tight text-slate-950 sm:text-lg">
                برنامج اللدر — <bdi dir="ltr" className="font-mono-tech">Main [OB1]</bdi>
              </h1>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-bold text-slate-600">
                برنامج افتراضي — الماكس
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className={`inline-flex items-center gap-1.5 text-xs font-bold tabular-nums ${plcStatusTone}`}>
                <span className={`h-2 w-2 rounded-full ${plcDotTone}`} />
                <bdi dir="ltr">{plcStatusLabel}</bdi>
              </span>
            </div>
            <p className="mt-0.5 mb-0 text-[11.5px] font-medium text-slate-500">
              <bdi dir="ltr" className="font-mono-tech">Siemens S7-1200 CPU 1215C DC/DC/RLY</bdi> · كارت السرعة <bdi dir="ltr" className="font-mono-tech">SB 1232 AQ</bdi> (<bdi dir="ltr" className="font-mono-tech tabular-nums text-slate-700">{derived.aqVolts.toFixed(2)}V</bdi>) · التوسعة <bdi dir="ltr" className="font-mono-tech">SM 1221 DC</bdi>
            </p>
          </div>

          {/* Zoom & Close Controls */}
          <div className="flex items-center gap-1.5">
            <div
              className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-bold text-slate-700"
              dir="ltr"
            >
              <button
                type="button"
                onClick={() => setZoomPct(100)}
                title="احتواء العرض"
                className={`flex h-7 items-center gap-1 rounded-md px-2 transition ${
                  zoomPct === 100
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">احتواء</span>
              </button>
              <button
                type="button"
                onClick={() => setZoomPct(130)}
                title="حجم عرض مقروء"
                className={`flex h-7 items-center gap-1 rounded-md px-2 transition ${
                  zoomPct === 130
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Scan className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">مقروء</span>
              </button>
              <span className="mx-0.5 h-4 w-px bg-slate-200" />
              <button
                type="button"
                onClick={() => setZoomPct((z) => clampZoom(z - 15))}
                aria-label="تصغير"
                className="flex h-7 w-7 items-center justify-center rounded-md text-slate-700 hover:bg-white"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center font-mono-tech text-[11px] font-bold text-slate-800 tabular-nums">
                {zoomPct}%
              </span>
              <button
                type="button"
                onClick={() => setZoomPct((z) => clampZoom(z + 15))}
                aria-label="تكبير"
                className="flex h-7 w-7 items-center justify-center rounded-md text-slate-700 hover:bg-white"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق صفحة اللدر"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 hover:text-slate-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Clean Section Navigation Bar */}
        <nav
          aria-label="أقسام برنامج اللدر"
          className="mx-auto mt-2 flex max-w-6xl items-center gap-1 overflow-x-auto border-t border-slate-100 pt-2"
        >
          {RUNG_FILTERS.map((tab) => {
            const active = filterId === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilterId(tab.id);
                  scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`shrink-0 border-b-2 px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'border-emerald-700 text-slate-950'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* White Engineering Sheet Scroll Area with Pinch-to-Zoom */}
      <main
        ref={scrollRef}
        className="flex-1 overflow-auto px-3 py-4 sm:px-6 sm:py-5"
        onTouchStart={(e) => {
          if (e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            pinchStartRef.current = { dist: Math.hypot(dx, dy), startZoom: zoomPct };
          }
        }}
        onTouchMove={(e) => {
          if (e.touches.length === 2 && pinchStartRef.current && pinchStartRef.current.dist > 0) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const ratio = Math.hypot(dx, dy) / pinchStartRef.current.dist;
            setZoomPct(clampZoom(pinchStartRef.current.startZoom * ratio));
          }
        }}
        onTouchEnd={() => {
          pinchStartRef.current = null;
        }}
      >
        <div
          className="mx-auto space-y-4 transition-[width] duration-150"
          style={{
            width: zoomPct <= 100 ? `${zoomPct}%` : `${zoomPct}%`,
            maxWidth: zoomPct <= 100 ? '1040px' : `${Math.round(10.4 * zoomPct)}px`,
            minWidth: zoomPct > 100 ? `${Math.round(7.6 * zoomPct)}px` : undefined,
          }}
        >
          {/* Concise Legend Strip on top of the white sheet */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <span className="inline-block h-0.5 w-4 bg-emerald-700" />
                مسار مُغذّى (TRUE)
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
                <span className="inline-block h-0.5 w-4 bg-slate-400" />
                مسار مفصول (FALSE)
              </span>
              <span className="font-mono-tech text-[11px] text-slate-500" dir="ltr">
                | | NO · |/| NC · |P| ↑ · |N| ↓ · ( ) Coil
              </span>
            </div>
            <span className="text-[11px] text-slate-500">
              اضغط على أي عنصر لعرض تفاصيل توصيله
            </span>
          </div>

          {/* 17 Clean Engineering Networks */}
          {visibleRungs.map((rung) => (
            <LadderRungCard
              key={rung.num}
              rung={rung}
              selectedId={liveSelected?.el.id ?? null}
              onSelectElement={(el, rungNum) => setSelectedInfo({ el, rungNum })}
            />
          ))}
        </div>
      </main>

      {/* Optional Slim Bottom Element Inspector (only shown when user clicks an element) */}
      {liveSelected && (
        <aside
          dir="rtl"
          className="shrink-0 border-t border-slate-200 bg-white px-4 py-2.5 shadow-[0_-4px_12px_rgba(15,23,42,0.06)]"
        >
          <div className="mx-auto flex max-w-6xl items-start justify-between gap-3">
            <div className="min-w-0 text-xs leading-5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  dir="ltr"
                  className="font-mono-tech font-extrabold text-slate-950"
                >
                  {liveSelected.el.address} · {liveSelected.el.symbol}
                </span>
                <span className="text-slate-300">|</span>
                <span className="font-mono-tech text-slate-500" dir="ltr">
                  NW {liveSelected.rungNum}
                </span>
                <span className="text-slate-300">|</span>
                <span
                  className={`font-bold tabular-nums ${
                    liveSelected.el.active ? 'text-emerald-700' : 'text-slate-600'
                  }`}
                >
                  الحالة: <bdi dir="ltr">{liveSelected.el.liveValueText}</bdi>
                </span>
              </div>
              <p className="mt-0.5 mb-0 text-slate-700">{liveSelected.el.description}</p>
              <p className="mt-0.5 mb-0 text-[11px] text-slate-500">
                التوصيل: {liveSelected.el.wireRef}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedInfo(null)}
              aria-label="إغلاق التفاصيل"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>
      )}
    </div>
  );
};
