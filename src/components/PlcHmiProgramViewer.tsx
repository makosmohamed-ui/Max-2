import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Cpu,
  ExternalLink,
  Layers,
  Lock,
  Monitor,
  Play,
  Power,
  RotateCcw,
  Search,
  Table2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ADMIN_PASSWORD,
  createInitialSimState,
  derive,
  ivTarget,
  speedFromTaskTime,
  TASK_TIME_MAX,
  TASK_TIME_MIN,
  taskTimeFromSpeed,
} from '../engine/carouselLogic';
import {
  buildHmiTagTable,
  buildPlcTagTable,
  evaluateKooshaLadder,
  HMI_PROGRAM_SCREENS,
  type HmiProgramScreenId,
  type LadderCellElement,
  type LadderRung,
  type PlcTagCategory,
} from '../data/kooshaProgramData';
import type { DerivedState, SimState } from '../types/sim';

export interface PlcHmiProgramViewerProps {
  /** Pass live simulator state when opened from CarouselSim; omit for standalone mode */
  sim?: SimState;
  derived?: DerivedState;
  onUpdateSim?: React.Dispatch<React.SetStateAction<SimState>>;
  onClose: () => void;
  closeLabel?: string;
  onOpenPanel?: () => void;
}

type ViewerTab = 'ladder' | 'tags' | 'hmi';

const SHEET_BASE_WIDTH = 980;
const RUNG_NUM_COL_W = 56;
const CONTACT_COL_W = 148;
const COIL_COL_W = 184;
const ROW_HEIGHT = 78;
const RUNG_HEADER_H = 26;
const MIN_ZOOM = 0.28;
const MAX_ZOOM = 1.45;

function colX(col: number): number {
  if (col === 6) return RUNG_NUM_COL_W + 5 * CONTACT_COL_W;
  return RUNG_NUM_COL_W + (col - 1) * CONTACT_COL_W;
}

function colWidth(col: number, span = 1): number {
  if (col === 6) return COIL_COL_W;
  return CONTACT_COL_W * span;
}

function rungFingerprint(rung: LadderRung): string {
  let sig = `${rung.railLive ? 1 : 0}|${rung.outputEnergized ? 1 : 0}`;
  for (const b of rung.branches) {
    sig += `|${b.tailEnergized ? 1 : 0}`;
    for (const el of b.elements) {
      sig += `,${el.active ? 1 : 0}${el.powerIn ? 1 : 0}${el.powerOut ? 1 : 0}:${el.liveValueText}`;
    }
  }
  return sig;
}

function createStandaloneInitialSim(): SimState {
  const base = createInitialSimState('panel');
  base.main = true;
  base.k = true;
  base.req = true;
  base.count = 14;
  base.tgt = 89;
  base.spd = 50;
  base.iv.hz = 25;
  return base;
}

/** Single Ladder Cell rendered inside the white CAD grid (matching reference style) */
const LadderElementSvg: React.FC<{
  el: LadderCellElement;
  x: number;
  w: number;
  y: number;
  selected: boolean;
  onSelect: (el: LadderCellElement) => void;
}> = ({ el, x, w, y, selected, onSelect }) => {
  const midY = y + ROW_HEIGHT / 2;
  const cx = x + w / 2;
  const inCol = el.powerIn ? '#16a34a' : '#1e293b';
  const outCol = el.powerOut ? '#16a34a' : '#1e293b';
  const symCol = el.powerOut ? '#15803d' : el.active ? '#0284c7' : '#0f172a';

  if (el.kind === 'BLOCK') {
    const boxX = x + 8;
    const boxW = w - 16;
    const rows = el.blockRows || [];
    const boxH = Math.max(54, 22 + rows.length * 13);
    const boxY = midY - boxH / 2;

    return (
      <g
        className="cursor-pointer"
        onClick={() => onSelect(el)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(el);
          }
        }}
      >
        {/* Left & Right stub wires */}
        <line x1={x} y1={midY} x2={boxX} y2={midY} stroke={inCol} strokeWidth={el.powerIn ? 2.4 : 1.7} />
        <line x1={boxX + boxW} y1={midY} x2={x + w} y2={midY} stroke={outCol} strokeWidth={el.powerOut ? 2.4 : 1.7} />

        {/* Block Frame */}
        <rect
          x={boxX}
          y={boxY}
          width={boxW}
          height={boxH}
          rx={3}
          fill={el.powerOut ? '#f0fdf4' : '#ffffff'}
          stroke={selected ? '#d97706' : el.powerOut ? '#16a34a' : '#334155'}
          strokeWidth={selected ? 2.5 : el.powerOut ? 1.8 : 1.3}
        />
        {/* Header bar */}
        <rect
          x={boxX}
          y={boxY}
          width={boxW}
          height={17}
          rx={2}
          fill={el.powerOut ? '#dcfce7' : '#f1f5f9'}
        />
        <line x1={boxX} y1={boxY + 17} x2={boxX + boxW} y2={boxY + 17} stroke={el.powerOut ? '#86efac' : '#cbd5e1'} strokeWidth={1} />
        <text
          x={boxX + 6}
          y={boxY + 12}
          fontSize={9.5}
          fontWeight={700}
          fill={el.powerOut ? '#166534' : '#0f172a'}
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          {el.blockType || el.symbol}
        </text>
        {rows.map((r, idx) => (
          <g key={r.label}>
            <text
              x={boxX + 6}
              y={boxY + 28 + idx * 12.5}
              fontSize={8.5}
              fill="#475569"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              {r.label}
            </text>
            <text
              x={boxX + boxW - 6}
              y={boxY + 28 + idx * 12.5}
              textAnchor="end"
              fontSize={9}
              fontWeight={r.highlight ? 700 : 600}
              fill={r.highlight ? '#15803d' : '#0f172a'}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              {r.value}
            </text>
          </g>
        ))}
      </g>
    );
  }

  if (el.kind === 'COIL') {
    const gap = 12;
    return (
      <g
        className="cursor-pointer"
        onClick={() => onSelect(el)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(el);
          }
        }}
      >
        {selected && (
          <rect
            x={x + 6}
            y={y + 8}
            width={w - 12}
            height={ROW_HEIGHT - 16}
            rx={6}
            fill="#fef3c7"
            fillOpacity={0.55}
            stroke="#d97706"
            strokeWidth={1.6}
          />
        )}
        <line x1={x} y1={midY} x2={cx - gap} y2={midY} stroke={inCol} strokeWidth={el.powerIn ? 2.4 : 1.7} />
        <line x1={cx + gap} y1={midY} x2={x + w} y2={midY} stroke={outCol} strokeWidth={el.powerOut ? 2.4 : 1.7} />

        {/* Coil parentheses ( ) */}
        <path
          d={`M ${cx - gap + 3} ${midY - 11} Q ${cx - gap - 4} ${midY} ${cx - gap + 3} ${midY + 11}`}
          fill="none"
          stroke={symCol}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <path
          d={`M ${cx + gap - 3} ${midY - 11} Q ${cx + gap + 4} ${midY} ${cx + gap - 3} ${midY + 11}`}
          fill="none"
          stroke={symCol}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        {el.active && (
          <circle cx={cx} cy={midY} r={4.2} fill="#16a34a" />
        )}

        {/* Address & Symbol above coil */}
        <text
          x={cx}
          y={midY - 19}
          textAnchor="middle"
          fontSize={10.5}
          fontWeight={700}
          fill={el.active ? '#15803d' : '#0f172a'}
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          {el.address} {el.symbol}
        </text>
        {/* Status badge & sublabel below coil */}
        <text
          x={cx}
          y={midY + 23}
          textAnchor="middle"
          fontSize={9}
          fontWeight={600}
          fill={el.active ? '#15803d' : '#64748b'}
          fontFamily="Cairo, sans-serif"
        >
          {el.subLabel || ''} · {el.active ? 'ON' : 'OFF'}
        </text>
      </g>
    );
  }

  // Contact: NO | |, NC |/|, P |P|, PN |PN|
  const barGap = 8;
  return (
    <g
      className="cursor-pointer"
      onClick={() => onSelect(el)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(el);
        }
      }}
    >
      {selected && (
        <rect
          x={x + 4}
          y={y + 8}
          width={w - 8}
          height={ROW_HEIGHT - 16}
          rx={6}
          fill="#fef3c7"
          fillOpacity={0.55}
          stroke="#d97706"
          strokeWidth={1.6}
        />
      )}
      <line x1={x} y1={midY} x2={cx - barGap} y2={midY} stroke={inCol} strokeWidth={el.powerIn ? 2.4 : 1.7} />
      <line x1={cx + barGap} y1={midY} x2={x + w} y2={midY} stroke={outCol} strokeWidth={el.powerOut ? 2.4 : 1.7} />

      {/* Vertical bars */}
      <line x1={cx - barGap} y1={midY - 11} x2={cx - barGap} y2={midY + 11} stroke={symCol} strokeWidth={2.2} />
      <line x1={cx + barGap} y1={midY - 11} x2={cx + barGap} y2={midY + 11} stroke={symCol} strokeWidth={2.2} />

      {el.kind === 'NC' && (
        <line x1={cx - barGap + 2} y1={midY + 9} x2={cx + barGap - 2} y2={midY - 9} stroke={symCol} strokeWidth={1.9} />
      )}
      {(el.kind === 'P' || el.kind === 'PN') && (
        <text
          x={cx}
          y={midY + 3.5}
          textAnchor="middle"
          fontSize={el.kind === 'PN' ? 8 : 9.5}
          fontWeight={800}
          fill={symCol}
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          {el.kind === 'PN' ? 'P/N' : 'P'}
        </text>
      )}

      {/* Address above */}
      <text
        x={cx}
        y={midY - 18}
        textAnchor="middle"
        fontSize={10.5}
        fontWeight={700}
        fill={el.powerOut ? '#15803d' : '#0f172a'}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {el.address}
      </text>
      {/* Symbol below */}
      <text
        x={cx}
        y={midY + 23}
        textAnchor="middle"
        fontSize={9}
        fontWeight={600}
        fill="#334155"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {el.symbol}
      </text>
      {el.subLabel && (
        <text
          x={cx}
          y={midY + 33}
          textAnchor="middle"
          fontSize={8}
          fill="#64748b"
          fontFamily="Cairo, sans-serif"
        >
          {el.subLabel}
        </text>
      )}
    </g>
  );
};

interface LadderRungRowProps {
  rung: LadderRung;
  focused: boolean;
  selectedId: string | null;
  onSelect: (el: LadderCellElement) => void;
}

/**
 * Each Rung is rendered as its own compact vector SVG strip (height ~112..346px)
 * instead of one monolithic 2400px SVG. This keeps iOS/mobile GPU texture memory
 * tiny during zoom/pinch and lets unchanged rungs skip re-rendering completely.
 */
const LadderRungRow = React.memo<LadderRungRowProps>(
  ({ rung, focused, selectedId, onSelect }) => {
    const bodyH = rung.branches.length * ROW_HEIGHT;
    const totalH = RUNG_HEADER_H + bodyH + 8;
    const mainBranch = rung.branches[0];
    const mainMidY = RUNG_HEADER_H + ROW_HEIGHT / 2;

    return (
      <div
        data-rung-num={rung.num}
        className="border-b border-slate-200/90"
        style={{ contain: 'layout style paint' }}
      >
        <svg
          viewBox={`0 0 ${SHEET_BASE_WIDTH} ${totalH}`}
          className="block h-auto w-full select-none"
          shapeRendering="geometricPrecision"
        >
          {/* Subtle Column Guides */}
          {[1, 2, 3, 4, 5].map((c) => (
            <line
              key={c}
              x1={colX(c)}
              y1={0}
              x2={colX(c)}
              y2={totalH}
              stroke="#e2e8f0"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          ))}
          <line x1={colX(6)} y1={0} x2={colX(6)} y2={totalH} stroke="#cbd5e1" strokeWidth={1} />

          {/* Left & Right Continuous Power Rails */}
          <line
            x1={RUNG_NUM_COL_W}
            y1={0}
            x2={RUNG_NUM_COL_W}
            y2={totalH}
            stroke={rung.railLive ? '#16a34a' : '#334155'}
            strokeWidth={3}
          />
          <line
            x1={SHEET_BASE_WIDTH - 4}
            y1={0}
            x2={SHEET_BASE_WIDTH - 4}
            y2={totalH}
            stroke="#334155"
            strokeWidth={2.5}
          />

          {focused && (
            <rect
              x={2}
              y={2}
              width={SHEET_BASE_WIDTH - 4}
              height={totalH - 4}
              fill="#fef3c7"
              fillOpacity={0.28}
              stroke="#f59e0b"
              strokeWidth={1.5}
              rx={4}
            />
          )}

          {/* Rung Number in Left Margin */}
          <text
            x={RUNG_NUM_COL_W / 2}
            y={mainMidY + 4}
            textAnchor="middle"
            fontSize={11}
            fontWeight={700}
            fill={rung.outputEnergized ? '#15803d' : '#64748b'}
            fontFamily="ui-monospace, monospace"
          >
            {rung.num}
          </text>

          {/* Rung Comment Banner */}
          <text
            x={RUNG_NUM_COL_W + 8}
            y={16}
            fontSize={10}
            fontWeight={700}
            fill="#15803d"
            fontFamily="ui-monospace, monospace"
          >
            [{rung.section}] {rung.comment}
          </text>
          <text
            x={SHEET_BASE_WIDTH - 14}
            y={16}
            textAnchor="end"
            fontSize={10.5}
            fontWeight={700}
            fill="#0f172a"
            fontFamily="Cairo, sans-serif"
          >
            {rung.titleAr}
          </text>

          {/* Branches */}
          {rung.branches.map((branch, bIdx) => {
            const rowY = RUNG_HEADER_H + bIdx * ROW_HEIGHT;
            const midY = rowY + ROW_HEIGHT / 2;
            const sorted = [...branch.elements].sort((a, b) => a.col - b.col);
            const nonCoils = sorted.filter((e) => e.col < 6);
            const coil = sorted.find((e) => e.col === 6);

            const segments: Array<{ x1: number; x2: number; live: boolean }> = [];
            let cursorX = RUNG_NUM_COL_W;
            let cursorLive = rung.railLive;

            for (const el of nonCoils) {
              const elX = colX(el.col);
              const elW = colWidth(el.col, el.colSpan ?? 1);
              if (elX > cursorX) {
                segments.push({ x1: cursorX, x2: elX, live: cursorLive });
              }
              cursorX = elX + elW;
              cursorLive = el.powerOut;
            }

            if (coil) {
              const coilX = colX(6);
              if (coilX > cursorX) {
                segments.push({
                  x1: cursorX,
                  x2: coilX,
                  live: branch.tailEnergized,
                });
              }
            } else if (branch.mergeAtCol) {
              const mergeX = colX(branch.mergeAtCol);
              if (mergeX > cursorX) {
                segments.push({ x1: cursorX, x2: mergeX, live: cursorLive });
              }
            }

            const mergeX = !coil && branch.mergeAtCol ? colX(branch.mergeAtCol) : null;
            const targetRowIdx = branch.mergeToRowIndex ?? 0;
            const targetMidY = RUNG_HEADER_H + targetRowIdx * ROW_HEIGHT + ROW_HEIGHT / 2;

            return (
              <g key={`${rung.num}-b${bIdx}`}>
                {segments.map((seg, sIdx) => (
                  <line
                    key={sIdx}
                    x1={seg.x1}
                    y1={midY}
                    x2={seg.x2}
                    y2={midY}
                    stroke={seg.live ? '#16a34a' : '#334155'}
                    strokeWidth={seg.live ? 2.4 : 1.7}
                  />
                ))}

                {mergeX !== null && mainBranch && !branch.tailEnergized && (
                  <line
                    x1={mergeX}
                    y1={targetMidY}
                    x2={mergeX}
                    y2={midY}
                    stroke="#334155"
                    strokeWidth={1.7}
                  />
                )}

                {sorted.map((el) => (
                  <LadderElementSvg
                    key={el.id}
                    el={el}
                    x={colX(el.col)}
                    w={colWidth(el.col, el.colSpan ?? 1)}
                    y={rowY}
                    selected={selectedId === el.id}
                    onSelect={onSelect}
                  />
                ))}

                {coil && (
                  <line
                    x1={colX(6) + COIL_COL_W}
                    y1={midY}
                    x2={SHEET_BASE_WIDTH - 4}
                    y2={midY}
                    stroke={coil.powerOut ? '#16a34a' : '#334155'}
                    strokeWidth={coil.powerOut ? 2.2 : 1.6}
                  />
                )}
              </g>
            );
          })}

          {/* Pass 2: Energized vertical merge lines rendered on top so lower dark branches never overwrite green paths */}
          {rung.branches.map((branch, bIdx) => {
            const hasCoil = branch.elements.some((e) => e.col === 6);
            if (hasCoil || !branch.mergeAtCol || !branch.tailEnergized) return null;
            const mergeX = colX(branch.mergeAtCol);
            const midY = RUNG_HEADER_H + bIdx * ROW_HEIGHT + ROW_HEIGHT / 2;
            const targetMidY =
              RUNG_HEADER_H + (branch.mergeToRowIndex ?? 0) * ROW_HEIGHT + ROW_HEIGHT / 2;
            return (
              <line
                key={`${rung.num}-m-live-${bIdx}`}
                x1={mergeX}
                y1={targetMidY}
                x2={mergeX}
                y2={midY}
                stroke="#16a34a"
                strokeWidth={2.4}
              />
            );
          })}
        </svg>
      </div>
    );
  },
  (prev, next) =>
    prev.focused === next.focused &&
    prev.selectedId === next.selectedId &&
    rungFingerprint(prev.rung) === rungFingerprint(next.rung),
);

export const PlcHmiProgramViewer: React.FC<PlcHmiProgramViewerProps> = ({
  sim: externalSim,
  derived: externalDerived,
  onUpdateSim: externalUpdateSim,
  onClose,
  closeLabel = 'رجوع',
  onOpenPanel,
}) => {
  const isStandalone = !externalSim || !externalUpdateSim;
  const [internalSim, setInternalSim] = useState<SimState>(() => createStandaloneInitialSim());

  const sim = externalSim ?? internalSim;
  const setSim = externalUpdateSim ?? setInternalSim;
  const derived: DerivedState = useMemo(
    () => externalDerived ?? derive(sim),
    [externalDerived, sim],
  );

  // Live tick loop ONLY in standalone mode (calm 250ms cadence to keep mobile GPU & battery light)
  useEffect(() => {
    if (!isStandalone) return;
    const id = window.setInterval(() => {
      if (isPinchingRef.current) return;
      setInternalSim((prev) => {
        const dt = 250;
        const d = derive(prev);
        const nextT = prev.t + dt;
        const helpActive = d.hl || d.hr;
        const nextHlp = helpActive ? Math.min(6000, (prev.hlp || 0) + dt) : 0;
        const nextBell = Math.max(0, (prev.bell || 0) - dt);
        const targetHz = ivTarget(prev, d);
        const hzStep = 4.5;
        const nextHz =
          Math.abs(targetHz - prev.iv.hz) <= hzStep
            ? targetHz
            : prev.iv.hz + Math.sign(targetHz - prev.iv.hz) * hzStep;
        return {
          ...prev,
          t: nextT,
          hlp: nextHlp,
          bell: nextBell,
          start: Math.max(0, prev.start - dt),
          iv: { ...prev.iv, hz: Number(nextHz.toFixed(2)) },
        };
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [isStandalone]);

  const [activeTab, setActiveTab] = useState<ViewerTab>('ladder');
  const [selectedEl, setSelectedEl] = useState<LadderCellElement | null>(null);
  const [focusedRung, setFocusedRung] = useState<string | null>(null);

  // Zoom & safe mobile pinch-to-zoom state for Ladder sheet
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const isPinchingRef = useRef(false);
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
    curRatio: number;
  } | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [zoomPreset, setZoomPreset] = useState<'all' | 'width' | 'read' | 'custom'>('width');

  // Tags tab filter state
  const [tagCategory, setTagCategory] = useState<'ALL' | PlcTagCategory>('ALL');
  const [tagSearch, setTagSearch] = useState('');

  // HMI tab state
  const [selectedHmiScreen, setSelectedHmiScreen] = useState<HmiProgramScreenId>('home');
  const [hmiPinInput, setHmiPinInput] = useState('');
  const [hmiPinError, setHmiPinError] = useState(false);
  const [hmiTargetDraft, setHmiTargetDraft] = useState<string>(String(sim.tgt));

  useEffect(() => {
    setHmiTargetDraft(String(sim.tgt));
  }, [sim.tgt]);

  const rungs = useMemo(() => evaluateKooshaLadder(sim, derived), [sim, derived]);
  const plcTags = useMemo(() => buildPlcTagTable(sim, derived), [sim, derived]);
  const hmiTags = useMemo(() => buildHmiTagTable(sim, derived), [sim, derived]);

  // Keep inspector synced with latest live value of selected element
  const liveSelectedEl = useMemo(() => {
    if (!selectedEl) return null;
    for (const r of rungs) {
      for (const b of r.branches) {
        const hit = b.elements.find((e) => e.id === selectedEl.id);
        if (hit) return hit;
      }
    }
    return selectedEl;
  }, [rungs, selectedEl]);

  const filteredTags = useMemo(() => {
    const q = tagSearch.trim().toLowerCase();
    return plcTags.filter((tag) => {
      if (tagCategory !== 'ALL' && tag.category !== tagCategory) return false;
      if (!q) return true;
      return (
        tag.address.toLowerCase().includes(q) ||
        tag.symbol.toLowerCase().includes(q) ||
        tag.nameAr.toLowerCase().includes(q) ||
        tag.wireRef.toLowerCase().includes(q)
      );
    });
  }, [plcTags, tagCategory, tagSearch]);

  // Calculate estimated sheet height for "احتواء الكل" preset
  const totalSheetHeight = useMemo(() => {
    let h = 30;
    for (const rung of rungs) {
      h += RUNG_HEADER_H + rung.branches.length * ROW_HEIGHT + 9;
    }
    return h + 16;
  }, [rungs]);

  // Fit-width automatically on mount & resize if preset is active
  useEffect(() => {
    const applyFit = () => {
      const vp = viewportRef.current;
      if (!vp) return;
      const availW = Math.max(280, vp.clientWidth - 16);
      const availH = Math.max(260, vp.clientHeight - 16);
      if (zoomPreset === 'width') {
        setZoom(Math.min(1.15, Math.max(0.36, +(availW / SHEET_BASE_WIDTH).toFixed(2))));
      } else if (zoomPreset === 'all') {
        const zw = availW / SHEET_BASE_WIDTH;
        const zh = availH / totalSheetHeight;
        setZoom(Math.max(MIN_ZOOM, +Math.min(zw, zh).toFixed(2)));
      } else if (zoomPreset === 'read') {
        setZoom(1.0);
      }
    };
    applyFit();
    window.addEventListener('resize', applyFit);
    return () => window.removeEventListener('resize', applyFit);
  }, [zoomPreset, totalSheetHeight, activeTab]);

  // Safe non-passive touch pinch-to-zoom inside viewport (prevents iOS WebKit native zoom OOM crash)
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp || activeTab !== 'ladder') return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (dist > 10) {
          isPinchingRef.current = true;
          pinchRef.current = { startDist: dist, startZoom: zoomRef.current, curRatio: 1 };
          if (sheetRef.current) {
            sheetRef.current.style.willChange = 'transform';
          }
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const p = pinchRef.current;
      if (!p || e.touches.length !== 2) return;
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const rawZoom = p.startZoom * (dist / p.startDist);
      const clampedZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, rawZoom));
      const ratio = clampedZoom / p.startZoom;
      p.curRatio = ratio;
      if (sheetRef.current) {
        sheetRef.current.style.transform = `scale(${ratio.toFixed(3)})`;
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      const p = pinchRef.current;
      if (!p || e.touches.length >= 2) return;
      const committedZoom = Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, +(p.startZoom * p.curRatio).toFixed(2)),
      );
      pinchRef.current = null;
      isPinchingRef.current = false;
      if (sheetRef.current) {
        sheetRef.current.style.transform = '';
        sheetRef.current.style.willChange = 'auto';
      }
      if (Math.abs(committedZoom - p.startZoom) >= 0.02) {
        setZoomPreset('custom');
        setZoom(committedZoom);
      }
    };

    vp.addEventListener('touchstart', onTouchStart, { passive: true });
    vp.addEventListener('touchmove', onTouchMove, { passive: false });
    vp.addEventListener('touchend', onTouchEnd, { passive: true });
    vp.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      vp.removeEventListener('touchstart', onTouchStart);
      vp.removeEventListener('touchmove', onTouchMove);
      vp.removeEventListener('touchend', onTouchEnd);
      vp.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [activeTab]);

  const handleSelectElement = useCallback((clicked: LadderCellElement) => {
    setFocusedRung(null);
    setSelectedEl(clicked);
  }, []);

  // Quick Test Bar Actions (wired directly to SimState)
  const toggleMainPower = () => {
    setSim((prev) => {
      const nextMain = !prev.main;
      return {
        ...prev,
        main: nextMain,
        k: nextMain ? prev.k : false,
        req: nextMain ? prev.req : false,
      };
    });
  };

  const toggleRunStart = () => {
    setSim((prev) => {
      if (!prev.main) {
        return {
          ...prev,
          main: true,
          es: false,
          liml: false,
          limr: false,
          hot: false,
          sts: prev.sts.map(() => ({ p: 1, es: false })),
          k: true,
          req: true,
          start: 400,
          bell: 3000,
        };
      }
      const nextRun = !(prev.k && prev.req);
      return {
        ...prev,
        k: nextRun,
        req: nextRun,
        start: nextRun ? 400 : 0,
        bell: 3000,
      };
    });
  };

  const toggleEstop = () => {
    setSim((prev) => {
      const active = prev.es || prev.sts.some((st) => st.es);
      if (active) {
        return {
          ...prev,
          es: false,
          sts: prev.sts.map((st) => ({ ...st, es: false })),
        };
      }
      const nextSts = prev.sts.map((st, idx) => (idx === 0 ? { ...st, es: true } : st));
      return {
        ...prev,
        sts: nextSts,
        k: false,
        req: false,
        bell: 3000,
      };
    });
  };

  const toggleHelpTest = () => {
    setSim((prev) => {
      const anyHelp = prev.sts.some((st) => st.p === 0);
      const nextSts = prev.sts.map((st, idx) =>
        anyHelp ? { ...st, p: st.p === 0 ? 1 : st.p } : idx === 0 ? { ...st, p: 0 } : st,
      );
      return {
        ...prev,
        sts: nextSts,
        hlp: anyHelp ? 0 : prev.hlp,
      };
    });
  };

  const toggleStopTest = () => {
    setSim((prev) => {
      const anyStop = prev.sts.some((st) => st.p === 2);
      const nextSts = prev.sts.map((st, idx) =>
        anyStop ? { ...st, p: st.p === 2 ? 1 : st.p } : idx === 1 ? { ...st, p: 2 } : st,
      );
      return { ...prev, sts: nextSts };
    });
  };

  const toggleMotorHot = () => {
    setSim((prev) => ({ ...prev, hot: !prev.hot }));
  };

  const pulseCounter = () => {
    setSim((prev) => ({
      ...prev,
      count: prev.count + 1,
      panel: {
        ...prev.panel,
        plcForceDi: { ...prev.panel.plcForceDi, 2: true },
      },
    }));
    window.setTimeout(() => {
      setSim((prev) => {
        const nextForce = { ...prev.panel.plcForceDi };
        delete nextForce[2];
        return {
          ...prev,
          panel: { ...prev.panel, plcForceDi: nextForce },
        };
      });
    }, 320);
  };

  const updateSpeed = (nextSpd: number) => {
    const clamped = Math.max(10, Math.min(100, Math.round(nextSpd)));
    setSim((prev) => ({ ...prev, spd: clamped }));
  };

  const updateTarget = (nextTgt: number) => {
    const clamped = Math.max(0, Math.min(9999, Math.round(nextTgt)));
    setSim((prev) => ({ ...prev, tgt: clamped }));
  };

  const resetProduction = () => {
    setSim((prev) => ({
      ...prev,
      count: 0,
      stt: Array(16).fill(0),
      hlp: 0,
      hot: false,
      es: false,
      liml: false,
      limr: false,
      sts: prev.sts.map(() => ({ p: 1, es: false })),
    }));
  };

  const jumpToRung = (rungNum: string) => {
    setActiveTab('ladder');
    setFocusedRung(rungNum);
    window.setTimeout(() => {
      const target = viewportRef.current?.querySelector<HTMLElement>(
        `[data-rung-num="${rungNum}"]`,
      );
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const emgNow = derived.esl || derived.esr || sim.es || derived.lim;
  const helpNow = derived.hl || derived.hr;
  const stopNow = derived.sl || derived.sr;
  const hmiConnected = derived.hmiLink && derived.plcLink && derived.plcRun;
  const activeHmiDoc = HMI_PROGRAM_SCREENS.find((sc) => sc.id === selectedHmiScreen) ?? HMI_PROGRAM_SCREENS[0];
  const diff = sim.count - sim.tgt;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#0a0f18] text-slate-100"
      dir="rtl"
    >
      {/* Top Engineering Header */}
      <header className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0d1320] px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#131d2e] px-3 text-xs font-bold text-slate-200 transition hover:border-[#e59a4b]/60 hover:text-white active:scale-[0.97]"
          >
            <ArrowRight className="h-4 w-4" />
            <span>{closeLabel}</span>
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-extrabold text-white sm:text-base">
                برنامج PLC و HMI — كارسول كوشا
              </h1>
              <span
                className={`hidden items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-bold sm:inline-flex ${
                  derived.plcRun
                    ? 'border-[#2bb59e]/45 bg-[#2bb59e]/12 text-[#55d3bd]'
                    : 'border-rose-500/45 bg-rose-500/12 text-rose-300'
                }`}
                dir="ltr"
              >
                <span className={`h-1.5 w-1.5 rounded-full ${derived.plcRun ? 'bg-[#2bb59e]' : 'bg-rose-400'}`} />
                {derived.plcRun ? 'ONLINE · RUN' : derived.v ? 'CPU STOP' : '24V OFF'}
              </span>
            </div>
            <p className="truncate text-[11px] text-slate-400" dir="ltr">
              S7-1200 CPU 1215C DC/DC/RLY · SB 1232 AQ · SM 1221 16xDI · KTP400 Basic PN
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onOpenPanel && (
            <button
              type="button"
              onClick={onOpenPanel}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#e59a4b]/45 bg-[#e59a4b]/12 px-3 text-xs font-bold text-[#f3ba78] transition hover:bg-[#e59a4b]/22"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">لوحة كوشا</span>
              <span className="sm:hidden">اللوحة</span>
            </button>
          )}
        </div>
      </header>

      {/* Main 3 Tabs */}
      <div className="border-b border-white/[0.07] bg-[#0a0f18] px-3 py-1.5 sm:px-4">
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.07] bg-[#0e1522] p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ladder'}
            onClick={() => setActiveTab('ladder')}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'ladder'
                ? 'border-[#e59a4b]/55 bg-[#e59a4b]/15 text-[#f3ba78]'
                : 'border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
            }`}
          >
            <Cpu className="h-4 w-4 shrink-0" />
            <span className="truncate">برنامج PLC (OB1)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tags'}
            onClick={() => setActiveTab('tags')}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'tags'
                ? 'border-[#e59a4b]/55 bg-[#e59a4b]/15 text-[#f3ba78]'
                : 'border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
            }`}
          >
            <Table2 className="h-4 w-4 shrink-0" />
            <span className="truncate">جدول الـ Tags</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'hmi'}
            onClick={() => setActiveTab('hmi')}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'hmi'
                ? 'border-[#e59a4b]/55 bg-[#e59a4b]/15 text-[#f3ba78]'
                : 'border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
            }`}
          >
            <Monitor className="h-4 w-4 shrink-0" />
            <span className="truncate">برنامج الشاشة HMI</span>
          </button>
        </div>
      </div>

      {/* Live Quick-Test Bar (shared for Ladder & Tags so you can test every Rung live) */}
      {(activeTab === 'ladder' || activeTab === 'tags') && (
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/[0.07] bg-[#0e1522] px-3 py-2 sm:px-4">
          <span className="shrink-0 text-[11px] font-bold text-slate-400">الإشارات:</span>

          <button
            type="button"
            onClick={toggleMainPower}
            className={`flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border px-2.5 text-xs font-bold transition ${
              sim.main
                ? 'border-[#2bb59e]/50 bg-[#2bb59e]/15 text-[#55d3bd]'
                : 'border-white/[0.1] bg-[#141e30] text-slate-300'
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            <span>24V {sim.main ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={toggleRunStart}
            className={`flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border px-2.5 text-xs font-bold transition ${
              derived.qs[1]
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                : 'border-white/[0.1] bg-[#141e30] text-slate-300'
            }`}
          >
            <Play className="h-3.5 w-3.5" />
            <span>{derived.qs[1] ? 'إيقاف الخط' : 'Start تشغيل'}</span>
          </button>

          <button
            type="button"
            onClick={toggleEstop}
            className={`min-h-[36px] shrink-0 rounded-lg border px-2.5 text-xs font-bold transition ${
              emgNow
                ? 'border-rose-500/70 bg-rose-500/25 text-rose-200'
                : 'border-white/[0.1] bg-[#141e30] text-slate-300'
            }`}
          >
            E-Stop {emgNow ? 'نشط' : ''}
          </button>

          <button
            type="button"
            onClick={toggleHelpTest}
            className={`min-h-[36px] shrink-0 rounded-lg border px-2.5 text-xs font-bold tabular-nums transition ${
              helpNow
                ? 'border-amber-400/70 bg-amber-500/25 text-amber-200'
                : 'border-white/[0.1] bg-[#141e30] text-slate-300'
            }`}
          >
            HELP {helpNow ? (derived.hs ? '(توقف)' : `(${derived.cd}s)`) : ''}
          </button>

          <button
            type="button"
            onClick={toggleStopTest}
            className={`min-h-[36px] shrink-0 rounded-lg border px-2.5 text-xs font-bold transition ${
              stopNow
                ? 'border-orange-400/70 bg-orange-500/25 text-orange-200'
                : 'border-white/[0.1] bg-[#141e30] text-slate-300'
            }`}
          >
            STOP {stopNow ? 'نشط' : ''}
          </button>

          <button
            type="button"
            onClick={toggleMotorHot}
            className={`min-h-[36px] shrink-0 rounded-lg border px-2.5 text-xs font-bold transition ${
              sim.hot
                ? 'border-rose-400/70 bg-rose-500/20 text-rose-200'
                : 'border-white/[0.1] bg-[#141e30] text-slate-300'
            }`}
          >
            حرارة I0.1
          </button>

          <button
            type="button"
            onClick={pulseCounter}
            className="min-h-[36px] shrink-0 rounded-lg border border-sky-400/45 bg-sky-500/15 px-2.5 text-xs font-bold text-sky-200 tabular-nums transition hover:bg-sky-500/25 active:scale-[0.97]"
          >
            +1 عدّاد ({sim.count})
          </button>

          <div className="flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#141e30] px-2 text-xs">
            <span className="text-slate-400">الزمن</span>
            <input
              type="range"
              min={TASK_TIME_MIN}
              max={TASK_TIME_MAX}
              step={0.25}
              value={taskTimeFromSpeed(sim.spd)}
              onChange={(e) => updateSpeed(speedFromTaskTime(Number(e.target.value)))}
              aria-label="ضبط زمن الدورة Task time"
              className="w-16 accent-[#e59a4b]"
            />
            <span className="w-16 text-left font-mono font-bold text-[#f3ba78] tabular-nums" dir="ltr">
              {taskTimeFromSpeed(sim.spd).toFixed(2)}m
            </span>
          </div>

          <button
            type="button"
            onClick={resetProduction}
            title="تصفير العدّاد والأعطال"
            className="flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-white/[0.1] bg-[#141e30] px-2.5 text-xs font-bold text-slate-300 hover:border-white/25 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      )}

      {/* TAB 1: PLC LADDER OB1 */}
      {activeTab === 'ladder' && (
        <div className="relative flex min-h-0 flex-1 flex-col">
          {/* Scrollable White CAD Grid Viewport (crash-safe per-rung SVGs + touch pinch) */}
          <div
            ref={viewportRef}
            className="flex-1 overflow-auto bg-[#e2e8f0] p-2 sm:p-4"
            style={{ touchAction: 'pan-x pan-y', WebkitOverflowScrolling: 'touch' }}
            dir="ltr"
          >
            <div
              ref={sheetRef}
              className="mx-auto origin-top-left overflow-hidden rounded-lg border border-slate-300 bg-white shadow-xl"
              style={{
                width: Math.round(SHEET_BASE_WIDTH * zoom),
                backgroundImage:
                  'linear-gradient(to right, rgba(226,232,240,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(226,232,240,0.45) 1px, transparent 1px)',
                backgroundSize: `${Math.max(10, Math.round(24 * zoom))}px ${Math.max(10, Math.round(24 * zoom))}px`,
              }}
            >
              {/* Sticky Column Header Bar (Rung | Contact 1..5 | Output / Coil) */}
              <div
                className="sticky top-0 z-10 grid border-b border-slate-300 bg-[#f8fafc] font-mono text-slate-600"
                style={{
                  gridTemplateColumns: `${(RUNG_NUM_COL_W / SHEET_BASE_WIDTH) * 100}% repeat(5, ${(CONTACT_COL_W / SHEET_BASE_WIDTH) * 100}%) ${(COIL_COL_W / SHEET_BASE_WIDTH) * 100}%`,
                  fontSize: `${Math.max(8, Math.round(10.5 * zoom))}px`,
                  lineHeight: `${Math.max(18, Math.round(26 * zoom))}px`,
                }}
              >
                <div className="border-r border-slate-300 text-center font-bold">Rung</div>
                {[1, 2, 3, 4, 5].map((c) => (
                  <div key={c} className="border-r border-dashed border-slate-200 text-center font-semibold">
                    Contact {c}
                  </div>
                ))}
                <div className="text-center font-bold">Output / Coil</div>
              </div>

              {/* 14 Independent Lightweight Memoized Rung Strips */}
              {rungs.map((rung) => {
                const rungHasSelected =
                  liveSelectedEl &&
                  rung.branches.some((b) => b.elements.some((e) => e.id === liveSelectedEl.id))
                    ? liveSelectedEl.id
                    : null;
                return (
                  <LadderRungRow
                    key={rung.num}
                    rung={rung}
                    focused={focusedRung === rung.num}
                    selectedId={rungHasSelected}
                    onSelect={handleSelectElement}
                  />
                );
              })}
            </div>
          </div>

          {/* Selected Element Inspector Strip */}
          {liveSelectedEl && (
            <div className="border-t border-[#e59a4b]/35 bg-[#0e1522] px-3 py-2.5 sm:px-4">
              <div className="mx-auto flex max-w-5xl items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#1a2538] px-2 py-0.5 font-mono text-xs font-bold text-[#f3ba78]" dir="ltr">
                      {liveSelectedEl.address}
                    </span>
                    <span className="font-mono text-xs font-bold text-white" dir="ltr">
                      {liveSelectedEl.symbol}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                        liveSelectedEl.active
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                      dir="ltr"
                    >
                      {liveSelectedEl.liveValueText}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200">{liveSelectedEl.description}</p>
                  <p className="text-[11px] text-[#7ad5c4]">الربط باللوحة: {liveSelectedEl.wireRef}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEl(null)}
                  aria-label="إغلاق التفاصيل"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#152033] text-slate-300 hover:border-white/25 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Bottom Zoom Bar (Matching Reference: احتواء الكل · احتواء العرض · حجم مقروء · + · % · -) */}
          <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] bg-[#0d1320] px-2.5 py-2 sm:px-4">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => setZoomPreset('all')}
                className={`min-h-[40px] shrink-0 rounded-lg border px-3 text-xs font-bold transition ${
                  zoomPreset === 'all'
                    ? 'border-[#e59a4b]/60 bg-[#e59a4b]/15 text-[#f3ba78]'
                    : 'border-white/[0.08] bg-[#131d2e] text-slate-300 hover:text-white'
                }`}
              >
                احتواء الكل
              </button>
              <button
                type="button"
                onClick={() => setZoomPreset('width')}
                className={`min-h-[40px] shrink-0 rounded-lg border px-3 text-xs font-bold transition ${
                  zoomPreset === 'width'
                    ? 'border-[#e59a4b]/60 bg-[#e59a4b]/15 text-[#f3ba78]'
                    : 'border-white/[0.08] bg-[#131d2e] text-slate-300 hover:text-white'
                }`}
              >
                احتواء العرض
              </button>
              <button
                type="button"
                onClick={() => setZoomPreset('read')}
                className={`min-h-[40px] shrink-0 rounded-lg border px-3 text-xs font-bold transition ${
                  zoomPreset === 'read'
                    ? 'border-[#e59a4b]/60 bg-[#e59a4b]/15 text-[#f3ba78]'
                    : 'border-white/[0.08] bg-[#131d2e] text-slate-300 hover:text-white'
                }`}
              >
                حجم مقروء
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-1.5" dir="ltr">
              <button
                type="button"
                aria-label="تصغير"
                onClick={() => {
                  setZoomPreset('custom');
                  setZoom((z) => Math.max(MIN_ZOOM, +(z - 0.12).toFixed(2)));
                }}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.1] bg-[#131d2e] text-slate-200 hover:border-white/25"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="w-12 text-center font-mono text-xs font-bold text-slate-200 tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="تكبير"
                onClick={() => {
                  setZoomPreset('custom');
                  setZoom((z) => Math.min(MAX_ZOOM, +(z + 0.12).toFixed(2)));
                }}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.1] bg-[#131d2e] text-slate-200 hover:border-white/25"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PLC TAGS & I/O TABLE */}
      {activeTab === 'tags' && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0a0f18]">
          {/* Filter + Search Toolbar */}
          <div className="flex flex-col gap-2 border-b border-white/[0.07] bg-[#0d1320] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {(
                [
                  { id: 'ALL', label: 'الكل' },
                  { id: 'I', label: 'المداخل I' },
                  { id: 'Q', label: 'المخارج Q' },
                  { id: 'M_DB', label: 'الذاكرة M/DB' },
                  { id: 'TC', label: 'التايمر والعدّاد' },
                  { id: 'AQ', label: 'الأنالوج AQ' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setTagCategory(cat.id)}
                  className={`min-h-[38px] shrink-0 rounded-lg border px-3 text-xs font-bold transition ${
                    tagCategory === cat.id
                      ? 'border-[#e59a4b]/60 bg-[#e59a4b]/15 text-[#f3ba78]'
                      : 'border-white/[0.08] bg-[#131d2e] text-slate-300 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={tagSearch}
                onChange={(e) => setTagSearch(e.target.value)}
                placeholder="بحث بالعنوان أو الرمز (Q0.1 / QW80)..."
                className="min-h-[38px] w-full rounded-lg border border-white/[0.1] bg-[#131d2e] pr-9 pl-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#e59a4b]/60 focus:outline-none"
              />
            </div>
          </div>

          {/* Hardware / Device Configuration Address Summary */}
          <div className="border-b border-white/[0.06] bg-[#0b111d] px-3 py-2 sm:px-4">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 text-[11px]">
              <span className="font-bold text-slate-400">إعدادات العتاد (Device Config):</span>
              <span className="rounded-md border border-white/[0.08] bg-[#111a2b] px-2 py-0.5 font-mono text-slate-200" dir="ltr">
                CPU 1215C: I0.0–I1.5 · Q0.0–Q1.1
              </span>
              <span className="rounded-md border border-[#e59a4b]/35 bg-[#e59a4b]/10 px-2 py-0.5 font-mono font-bold text-[#f3ba78]" dir="ltr">
                SB 1232 AQ (X19): QW80 (0–10V)
              </span>
              <span className="rounded-md border border-[#2bb59e]/35 bg-[#2bb59e]/10 px-2 py-0.5 font-mono text-[#7ad5c4]" dir="ltr">
                SM 1221 (Slot 2): I2.0–I3.7
              </span>
              <span className="rounded-md border border-sky-400/30 bg-sky-500/10 px-2 py-0.5 font-mono text-sky-200" dir="ltr">
                System MB1 (M1.2) · Clock MB0 (M0.5)
              </span>
            </div>
          </div>

          {/* Tags List / Table */}
          <div className="flex-1 overflow-auto p-3 sm:p-4">
            {filteredTags.length === 0 ? (
              <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0e1522] px-6 py-10 text-center">
                <p className="text-sm font-bold text-slate-200">لا توجد نتائج مطابقة للبحث</p>
                <p className="mt-1 text-xs text-slate-400">لا يوجد متغير مطابق لهذا العنوان أو الفلتر.</p>
                <button
                  type="button"
                  onClick={() => {
                    setTagCategory('ALL');
                    setTagSearch('');
                  }}
                  className="mt-4 min-h-[40px] rounded-xl border border-[#e59a4b]/50 bg-[#e59a4b]/15 px-4 text-xs font-bold text-[#f3ba78]"
                >
                  مسح الفلتر
                </button>
              </div>
            ) : (
              <div className="mx-auto max-w-6xl overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#0e1522]">
                <table className="w-full min-w-[720px] border-collapse text-right text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.08] bg-[#121b2b] text-[11px] font-bold text-slate-400">
                      <th className="px-3 py-2.5">العنوان</th>
                      <th className="px-3 py-2.5">الرمز (Symbol)</th>
                      <th className="px-3 py-2.5">النوع</th>
                      <th className="px-3 py-2.5">الوظيفة والربط باللوحة</th>
                      <th className="px-3 py-2.5">القيمة الحية</th>
                      <th className="px-3 py-2.5">الشبكة (Rung)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredTags.map((tag) => (
                      <tr key={tag.id} className="transition hover:bg-white/[0.025]">
                        <td className="px-3 py-2.5 font-mono font-bold text-[#f3ba78] tabular-nums" dir="ltr">
                          {tag.address}
                        </td>
                        <td className="px-3 py-2.5 font-mono font-semibold text-slate-100" dir="ltr">
                          {tag.symbol}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-400" dir="ltr">
                          {tag.dataType}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-100">{tag.nameAr}</div>
                          <div className="mt-0.5 text-[11px] text-slate-400">{tag.wireRef}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                              tag.isTrue
                                ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                                : 'border-white/[0.08] bg-[#141e30] text-slate-400'
                            }`}
                            dir="ltr"
                          >
                            {tag.liveText}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {tag.rungRefs.map((rNum) => (
                              <button
                                key={rNum}
                                type="button"
                                onClick={() => jumpToRung(rNum)}
                                className="rounded border border-sky-400/35 bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-300 hover:bg-sky-500/20"
                                dir="ltr"
                              >
                                NW {rNum}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: HMI PROGRAM (SIMATIC KTP400 BASIC PN) */}
      {activeTab === 'hmi' && (
        <div className="flex-1 overflow-auto bg-[#0a0f18] p-3 sm:p-4">
          <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-[270px_1fr]">
            {/* Left/Top: Screen Tree */}
            <aside className="rounded-2xl border border-white/[0.08] bg-[#0e1522] p-3">
              <div className="mb-2.5 flex items-center justify-between border-b border-white/[0.07] pb-2">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#e59a4b]" />
                  <span className="text-xs font-extrabold text-white">شاشات برنامج KTP400</span>
                </div>
                <span className="font-mono text-[10px] text-slate-400" dir="ltr">
                  4 Screens
                </span>
              </div>

              <div className="space-y-1.5">
                {HMI_PROGRAM_SCREENS.map((sc) => {
                  const active = selectedHmiScreen === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        setSelectedHmiScreen(sc.id);
                        setHmiPinError(false);
                      }}
                      className={`w-full rounded-xl border px-3 py-2.5 text-right transition ${
                        active
                          ? 'border-[#e59a4b]/60 bg-[#e59a4b]/14 text-white'
                          : 'border-white/[0.06] bg-[#121b2c] text-slate-300 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#f3ba78]" dir="ltr">
                          {sc.code}
                        </span>
                        {sc.id === 'login' && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                      </div>
                      <div className="mt-1 text-xs font-bold">{sc.titleAr}</div>
                      <div className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{sc.subtitleAr}</div>
                    </button>
                  );
                })}
              </div>

              {/* Screen Specs Box */}
              <div className="mt-3 rounded-xl border border-white/[0.07] bg-[#0a0f18] p-2.5 text-[11px]">
                <div className="font-bold text-[#7ad5c4]">طريقة الفتح:</div>
                <p className="mt-0.5 text-slate-300">{activeHmiDoc.triggerAr}</p>
                <div className="mt-2 font-bold text-[#7ad5c4]">وظائف الشاشة:</div>
                <ul className="mt-1 space-y-1 text-slate-300">
                  {activeHmiDoc.controlsAr.map((line) => (
                    <li key={line} className="leading-relaxed">
                      • {line}
                    </li>
                  ))}
                </ul>
              </div>
            </aside>

            {/* Right: Live KTP400 Interactive Bezel + Linked HMI Tags */}
            <div className="flex flex-col gap-4">
              {/* Interactive SIMATIC KTP400 Basic PN Panel */}
              <section className="rounded-2xl border border-white/[0.08] bg-[#0e1522] p-3.5 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold text-white">شاشة KTP400 — {activeHmiDoc.code}</h2>
                    <p className="text-[11px] text-slate-400">
                      اتصال مباشر عبر PROFINET مع وحدة CPU 1215C
                    </p>
                  </div>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                      hmiConnected
                        ? 'border-[#2bb59e]/45 bg-[#2bb59e]/15 text-[#55d3bd]'
                        : 'border-rose-500/45 bg-rose-500/15 text-rose-300'
                    }`}
                    dir="ltr"
                  >
                    PROFINET: {hmiConnected ? 'CONNECTED' : 'NO PLC'}
                  </span>
                </div>

                {/* Siemens KTP400 Bezel */}
                <div className="mx-auto max-w-[460px] rounded-[18px] border-2 border-[#475569] bg-gradient-to-b from-[#334155] to-[#1e293b] p-3 shadow-2xl" dir="ltr">
                  <div className="mb-2 flex items-center justify-between px-1 text-[10px] font-bold tracking-wider text-slate-300">
                    <span>SIEMENS</span>
                    <span className="text-slate-400">SIMATIC HMI · KTP400 Basic</span>
                  </div>

                  {/* LCD Screen */}
                  <div className="relative min-h-[224px] overflow-hidden rounded-lg border-2 border-[#0f172a] bg-[#dbeafe] text-slate-900">
                    {!derived.v ? (
                      <div className="flex h-[224px] flex-col items-center justify-center bg-[#090d14] text-slate-400">
                        <span className="font-mono text-xs font-bold">24V DC POWER OFF</span>
                        <button
                          type="button"
                          onClick={toggleMainPower}
                          className="mt-3 rounded-lg border border-[#e59a4b]/60 bg-[#e59a4b]/20 px-3 py-1.5 text-xs font-bold text-[#f3ba78]"
                        >
                          تشغيل تغذية 24V
                        </button>
                      </div>
                    ) : (
                      <>
                        {/* HMI Top Bar */}
                        <div className="flex items-center justify-between bg-[#1e3a8a] px-2.5 py-1.5 text-[11px] font-bold text-white">
                          <span>KOOSHA CAROUSEL</span>
                          <span className="font-mono">{activeHmiDoc.code}</span>
                          {!hmiConnected ? (
                            <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px]">NO PLC</span>
                          ) : (
                            <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px]">RUN</span>
                          )}
                        </div>

                        {/* Screen 01: Home (Matches real KOOSHA KTP400 Home) */}
                        {selectedHmiScreen === 'home' && (
                          <div className="flex min-h-[192px] flex-col justify-between bg-gradient-to-b from-[#eef3f8] to-[#dbe5f1] p-3.5">
                            <div className="flex items-start justify-between">
                              <div>
                                <div className="font-mono text-base font-black tracking-tight text-slate-800">
                                  KOOSHA
                                </div>
                                <div className="text-[9px] font-bold tracking-wider text-slate-500">
                                  FOR ENGINEERING EQUIPMENT · قوشة
                                </div>
                              </div>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${
                                  emgNow
                                    ? 'bg-rose-600'
                                    : helpNow
                                      ? 'bg-amber-600'
                                      : derived.run
                                        ? 'bg-emerald-600'
                                        : 'bg-slate-500'
                                }`}
                              >
                                {emgNow ? 'E-STOP' : helpNow ? `HELP ${derived.cd}s` : derived.run ? 'RUN' : 'IDLE'}
                              </span>
                            </div>

                            <div className="flex items-end justify-between pt-4">
                              {/* Red glossy power icon (matching real screen bottom-left) */}
                              <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-slate-400 bg-gradient-to-b from-rose-500 to-red-700 text-white shadow">
                                <Power className="h-6 w-6" />
                              </div>

                              <div className="flex items-center gap-3">
                                {/* Blue circular Target button */}
                                <button
                                  type="button"
                                  onClick={() => setSelectedHmiScreen('tgt')}
                                  className="flex h-12 w-12 flex-col items-center justify-center rounded-full border border-blue-900 bg-gradient-to-b from-blue-500 to-blue-800 text-[9px] font-bold text-white shadow hover:brightness-110"
                                >
                                  <span>Target</span>
                                </button>
                                {/* Cyan Settings square tile */}
                                <button
                                  type="button"
                                  onClick={() => setSelectedHmiScreen(sim.adm ? 'settings' : 'login')}
                                  className="flex h-12 w-12 flex-col items-center justify-center rounded border border-sky-400 bg-gradient-to-b from-sky-400 to-sky-600 text-[9px] font-bold text-white shadow hover:brightness-110"
                                >
                                  <span>Settings</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Screen 02: Target / Actul / Diffrence (Matches real KTP400 Target Screen) */}
                        {selectedHmiScreen === 'tgt' && (
                          <div className="space-y-2.5 bg-[#e2eaf4] p-3">
                            <div className="mx-auto max-w-[300px] space-y-2 rounded border border-[#94a9ce] bg-[#aebfdf] p-3">
                              <div className="flex items-center justify-between gap-2">
                                <input
                                  type="number"
                                  min={0}
                                  max={9999}
                                  value={hmiTargetDraft}
                                  onChange={(e) => setHmiTargetDraft(e.target.value)}
                                  onBlur={() => updateTarget(Number(hmiTargetDraft) || 0)}
                                  className="w-28 rounded border border-slate-700 bg-[#274f9e] px-2 py-1 text-center font-mono text-sm font-extrabold text-white tabular-nums"
                                />
                                <span className="flex-1 text-left text-xs font-extrabold text-slate-700">Target</span>
                                <button
                                  type="button"
                                  onClick={() => updateTarget(Number(hmiTargetDraft) || 0)}
                                  className="rounded bg-emerald-700 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-800"
                                >
                                  حفظ
                                </button>
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <div className="w-28 rounded border border-slate-700 bg-[#e8ecf2] px-2 py-1 text-center font-mono text-sm font-extrabold text-slate-800 tabular-nums">
                                  {hmiConnected ? sim.count : '###'}
                                </div>
                                <span className="flex-1 text-left text-xs font-extrabold text-slate-700">Actul</span>
                                <button
                                  type="button"
                                  onClick={pulseCounter}
                                  className="rounded bg-blue-700 px-2 py-1 text-[10px] font-bold text-white hover:bg-blue-800"
                                >
                                  +1
                                </button>
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <div
                                  className={`w-28 rounded border border-slate-700 bg-[#e8ecf2] px-2 py-1 text-center font-mono text-sm font-extrabold tabular-nums ${
                                    diff >= 0 ? 'text-emerald-700' : 'text-rose-700'
                                  }`}
                                >
                                  {hmiConnected ? (diff >= 0 ? `+${diff}` : diff) : '###'}
                                </div>
                                <span className="flex-1 text-left text-xs font-extrabold text-slate-700">Diffrence</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Screen 03: Admin Login */}
                        {selectedHmiScreen === 'login' && (
                          <div className="space-y-2.5 bg-[#e2eaf4] p-3.5">
                            <div className="space-y-2 rounded border border-[#7e94bc] bg-[#aebfdf] p-3">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-bold text-slate-800">User</span>
                                <div className="w-48 rounded border border-slate-600 bg-[#e8ecf2] px-2.5 py-1 text-center font-mono font-bold text-slate-800">
                                  Admin
                                </div>
                              </div>
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-bold text-slate-800">Password</span>
                                <input
                                  type="password"
                                  value={hmiPinInput}
                                  onChange={(e) => {
                                    setHmiPinInput(e.target.value);
                                    setHmiPinError(false);
                                  }}
                                  placeholder="1234"
                                  className="w-48 rounded border border-slate-700 bg-white px-2.5 py-1 text-center font-mono font-bold text-slate-900"
                                />
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (hmiPinInput === ADMIN_PASSWORD) {
                                  setSim((prev) => ({ ...prev, adm: true }));
                                  setHmiPinInput('');
                                  setHmiPinError(false);
                                  setSelectedHmiScreen('settings');
                                } else {
                                  setHmiPinError(true);
                                }
                              }}
                              className="w-full rounded border border-[#166a50] bg-[#1f8e6c] py-1.5 text-xs font-extrabold text-slate-950 hover:brightness-110"
                            >
                              Login
                            </button>
                            {hmiPinError && (
                              <div className="text-center text-[11px] font-bold text-rose-700">
                                Wrong! (Default Admin PIN: 1234)
                              </div>
                            )}
                          </div>
                        )}

                        {/* Screen 04: Task time & Reset Target (Matches real KTP400 Admin Screen) */}
                        {selectedHmiScreen === 'settings' && (
                          <div className="space-y-3 bg-[#e2eaf4] p-3.5">
                            <div className="space-y-2 rounded border border-[#7e94bc] bg-[#aebfdf] p-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-bold text-slate-800">Task time</span>
                                <span className="rounded border border-slate-700 bg-[#274f9e] px-2.5 py-1 font-mono font-extrabold text-white tabular-nums">
                                  {taskTimeFromSpeed(sim.spd).toFixed(2)} MIN
                                </span>
                                <span className="font-bold text-slate-800">Target</span>
                                <span className="rounded border border-slate-700 bg-[#e8ecf2] px-2.5 py-1 font-mono font-extrabold text-slate-800 tabular-nums">
                                  {sim.tgt}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 pt-1">
                                <span className="text-[10px] font-bold text-slate-700">
                                  QW80 ({derived.aqVolts.toFixed(1)}V · {sim.iv.hz.toFixed(0)}Hz)
                                </span>
                                <input
                                  type="range"
                                  min={TASK_TIME_MIN}
                                  max={TASK_TIME_MAX}
                                  step={0.25}
                                  value={taskTimeFromSpeed(sim.spd)}
                                  onChange={(e) => updateSpeed(speedFromTaskTime(Number(e.target.value)))}
                                  className="flex-1 accent-[#274f9e]"
                                />
                                <span className="font-mono text-[10px] font-bold text-slate-800 tabular-nums">
                                  {sim.spd}%
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={resetProduction}
                              className="w-full rounded border border-[#166a50] bg-[#1f8e6c] py-1.5 text-xs font-extrabold text-slate-950 hover:brightness-110"
                            >
                              Reset Target
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Hardware Function Keys F1..F4 (Matching real KTP400 keys in carouselLogic.ts) */}
                  <div className="mt-2.5 grid grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedHmiScreen('home')}
                      className="rounded border border-slate-500 bg-slate-800 py-1.5 font-mono text-[11px] font-bold text-slate-200 hover:bg-slate-700"
                    >
                      F1 Home
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedHmiScreen('settings')}
                      className="rounded border border-slate-500 bg-slate-800 py-1.5 font-mono text-[11px] font-bold text-slate-200 hover:bg-slate-700"
                    >
                      F2 Speed
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedHmiScreen('tgt')}
                      className="rounded border border-slate-500 bg-slate-800 py-1.5 font-mono text-[11px] font-bold text-slate-300 hover:bg-slate-700"
                    >
                      F3
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedHmiScreen('login')}
                      className="rounded border border-slate-500 bg-slate-800 py-1.5 font-mono text-[11px] font-bold text-slate-300 hover:bg-slate-700"
                    >
                      F4
                    </button>
                  </div>
                </div>
              </section>

              {/* HMI Tags Binding Table */}
              <section className="rounded-2xl border border-white/[0.08] bg-[#0e1522] p-3.5 sm:p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-white sm:text-sm">
                    جدول متغيرات الشاشة (HMI Tags) وربطها مع الـ PLC
                  </h3>
                  <span className="text-[11px] text-[#f3ba78]">
                    متغيرات الشاشة النشطة: {activeHmiDoc.code}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-right text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-[11px] text-slate-400">
                        <th className="px-2.5 py-2">HMI Tag</th>
                        <th className="px-2.5 py-2">عنوان PLC</th>
                        <th className="px-2.5 py-2">الاتجاه</th>
                        <th className="px-2.5 py-2">الوصف</th>
                        <th className="px-2.5 py-2">القيمة الحية</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {hmiTags.map((tag) => {
                        const usedHere = tag.screens.includes(selectedHmiScreen);
                        return (
                          <tr
                            key={tag.id}
                            className={usedHere ? 'bg-[#e59a4b]/[0.08]' : 'opacity-70'}
                          >
                            <td className="px-2.5 py-2 font-mono font-bold text-slate-100" dir="ltr">
                              {tag.hmiName}
                            </td>
                            <td className="px-2.5 py-2 font-mono font-semibold text-[#f3ba78]" dir="ltr">
                              {tag.plcAddress}
                            </td>
                            <td className="px-2.5 py-2 whitespace-nowrap font-semibold text-[#7ad5c4]">
                              {tag.direction}
                            </td>
                            <td className="px-2.5 py-2 text-slate-300">{tag.descriptionAr}</td>
                            <td className="px-2.5 py-2">
                              <span
                                className={`inline-block rounded border px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                                  tag.linked
                                    ? 'border-[#2bb59e]/45 bg-[#2bb59e]/12 text-[#55d3bd]'
                                    : 'border-rose-500/45 bg-rose-500/12 text-rose-300'
                                }`}
                                dir="ltr"
                              >
                                {tag.liveValue}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
