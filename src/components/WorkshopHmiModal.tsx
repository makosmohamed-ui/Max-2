import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileCode2,
  FolderOpen,
  Keyboard,
  Lock,
  Monitor,
  Play,
  Plus,
  Redo2,
  Search,
  Settings,
  ShieldAlert,
  Sliders,
  Table2,
  Trash2,
  Undo2,
  Upload,
  Wrench,
  X,
  ZapOff,
} from 'lucide-react';
import type {
  WorkshopDevice,
  WorkshopHmiButtonAction,
  WorkshopHmiColor,
  WorkshopHmiFKeyConfig,
  WorkshopHmiFKeyKey,
  WorkshopHmiIconId,
  WorkshopHmiProject,
  WorkshopHmiScreen,
  WorkshopHmiWidget,
  WorkshopHmiWidgetKind,
  WorkshopOutputState,
} from '../types/workshop';
import { PART_PHOTOS } from '../assets/mediaMap';
import {
  autoFixHmiProject,
  compileHmiProject,
  createBlankHmiProject,
  createGeneralIoHmiProject,
  createMotorVfdHmiProject,
  findOpenGridSlot,
  getActiveHmiScreen,
  getSiemensIconInnerSvg,
  HMI_BG_STYLES,
  HMI_BIT_TAG_OPTIONS,
  HMI_COLOR_STYLES,
  HMI_FKEY_ORDER,
  HMI_NUM_TAG_OPTIONS,
  HMI_WRITABLE_BIT_TAGS,
  normalizeHmiProject,
  readHmiBitTag,
  readHmiNumTag,
  resolveEffectiveFKey,
  SIEMENS_HMI_ICONS,
  type HmiCompileIssue,
} from '../data/workshopHmiPresets';
import { industrialAudio } from '../engine/industrialAudio';

interface WorkshopHmiModalProps {
  device: WorkshopDevice;
  out: WorkshopOutputState;
  workshopRunning: boolean;
  onClose: () => void;
  onUpdateProject: (project: WorkshopHmiProject, nextActiveScreenId?: string) => void;
  onSwitchScreen: (screenId: string) => void;
  onSetBit: (tag: string, value: boolean) => void;
  onToggleBit: (tag: string) => void;
  onWriteNum: (tag: string, value: number) => void;
}

type CenterView = 'screen' | 'tags' | 'fkeys' | 'alarms';
type InspectorTab = 'properties' | 'diagnostics';
type PropSubTab = 'general' | 'events' | 'animations' | 'security' | 'layout';

interface AlarmLogEntry {
  id: string;
  tag: string;
  text: string;
  screenName: string;
  time: string;
  active: boolean;
  acked: boolean;
}

function SiemensSvgIcon({
  icon,
  color = 'currentColor',
  className = 'h-5 w-5',
}: {
  icon?: WorkshopHmiIconId;
  color?: string;
  className?: string;
}) {
  if (!icon || icon === 'none') return null;
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: getSiemensIconInnerSvg(icon, color) }}
    />
  );
}

export const WorkshopHmiModal: React.FC<WorkshopHmiModalProps> = ({
  device,
  out,
  workshopRunning,
  onClose,
  onUpdateProject,
  onSwitchScreen,
  onSetBit,
  onToggleBit,
  onWriteNum,
}) => {
  const isPowered = Boolean(workshopRunning && out.on);
  const isOnline = Boolean(isPowered && out.hmiOnline);
  const isCpuRun = Boolean(isOnline && out.hmiPlc?.cpuRun);

  const [mode, setMode] = useState<'runtime' | 'designer'>(isPowered ? 'runtime' : 'designer');
  const [centerView, setCenterView] = useState<CenterView>('screen');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('properties');
  const [propSubTab, setPropSubTab] = useState<PropSubTab>('general');
  const [selectedWidgetId, setSelectedWidgetId] = useState<string | null>(null);
  const [selectedFKey, setSelectedFKey] = useState<WorkshopHmiFKeyKey | null>(null);

  // Local undo / redo history inside WinCC Basic IDE
  const [undoStack, setUndoStack] = useState<WorkshopHmiProject[]>([]);
  const [redoStack, setRedoStack] = useState<WorkshopHmiProject[]>([]);

  // Runtime interactive overlays
  const [keypadWidget, setKeypadWidget] = useState<WorkshopHmiWidget | null>(null);
  const [keypadDraft, setKeypadDraft] = useState<string>('');
  const [passcodePrompt, setPasscodePrompt] = useState<{
    expected: string;
    title: string;
    onGranted: () => void;
  } | null>(null);
  const [passcodeDraft, setPasscodeDraft] = useState<string>('');
  const [passcodeError, setPasscodeError] = useState<boolean>(false);
  const [pressedMomentary, setPressedMomentary] = useState<Record<string, boolean>>({});

  // Live 500ms clock & flash pulse for real WinCC blinking and header clock
  const [flashTick, setFlashTick] = useState(false);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('en-GB', { hour12: false }),
  );

  // Download to HMI simulation banner & Toast
  const [downloadingPct, setDownloadingPct] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<{ tone: 'ok' | 'warn' | 'err'; text: string } | null>(
    null,
  );

  // Tag table filter
  const [tagSearch, setTagSearch] = useState('');
  const [tagFilter, setTagFilter] = useState<'all' | 'bit' | 'num'>('all');

  // Alarm log tracking
  const [alarmLog, setAlarmLog] = useState<AlarmLogEntry[]>([]);

  // Drag / Resize state on the 12x8 designer grid
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const dragOpRef = useRef<{
    kind: 'move' | 'resize';
    widgetId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    pushedUndo: boolean;
  } | null>(null);

  const importInputRef = useRef<HTMLInputElement | null>(null);

  const { project, screen } = useMemo(() => getActiveHmiScreen(device.s), [device.s]);
  const bgStyle = HMI_BG_STYLES[screen.bgStyle || 'wincc_ice'];

  const selectedWidget = useMemo(
    () => screen.widgets.find((w) => w.id === selectedWidgetId) || null,
    [screen.widgets, selectedWidgetId],
  );

  const compileIssues = useMemo(() => compileHmiProject(project), [project]);
  const errorCount = useMemo(
    () => compileIssues.filter((i) => i.severity === 'error').length,
    [compileIssues],
  );
  const warningCount = useMemo(
    () => compileIssues.filter((i) => i.severity === 'warning').length,
    [compileIssues],
  );

  // Clock + WinCC 500ms flash timer
  useEffect(() => {
    const id = window.setInterval(() => {
      setFlashTick((f) => !f);
      setClockText(new Date().toLocaleTimeString('en-GB', { hour12: false }));
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  // Auto-dismiss transient status toast
  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3400);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Track real active alarm banners across all project screens into Alarm Log
  useEffect(() => {
    if (!isPowered) return;
    const alarmWidgets = project.screens.flatMap((sc) =>
      sc.widgets
        .filter((w) => w.kind === 'alarm_banner' && w.tag)
        .map((w) => ({
          key: `${sc.id}:${w.id}`,
          tag: w.tag!,
          text: w.label || `ALARM ${w.tag}`,
          screenName: sc.name,
          active: readHmiBitTag(device.s, out, w.tag),
        })),
    );
    setAlarmLog((prev) => {
      let changed = false;
      const next = prev.map((entry) => {
        const match = alarmWidgets.find((a) => a.key === entry.id);
        const nowActive = Boolean(match?.active);
        if (entry.active !== nowActive) {
          changed = true;
          return { ...entry, active: nowActive, acked: nowActive ? false : entry.acked };
        }
        return entry;
      });
      const nowStr = new Date().toLocaleTimeString('en-GB', { hour12: false });
      for (const aw of alarmWidgets) {
        if (aw.active && !next.some((e) => e.id === aw.key)) {
          changed = true;
          next.unshift({
            id: aw.key,
            tag: aw.tag,
            text: aw.text,
            screenName: aw.screenName,
            time: nowStr,
            active: true,
            acked: false,
          });
        }
      }
      return changed ? next.slice(0, 30) : prev;
    });
  }, [isPowered, project.screens, device.s, out]);

  // Close overlays when switching screen or mode
  useEffect(() => {
    setKeypadWidget(null);
    setPasscodePrompt(null);
  }, [screen.id, mode]);

  // Push project update with Undo stack
  const commitProject = useCallback(
    (nextProj: WorkshopHmiProject, nextScreenId?: string, recordUndo = true) => {
      if (recordUndo) {
        setUndoStack((prev) => [...prev.slice(-39), project]);
        setRedoStack([]);
      }
      onUpdateProject(normalizeHmiProject(nextProj), nextScreenId ?? screen.id);
    },
    [onUpdateProject, project, screen.id],
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    industrialAudio.playButtonClick();
    const prevProj = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, project]);
    const validScreen = prevProj.screens.some((sc) => sc.id === screen.id)
      ? screen.id
      : prevProj.screens[0]?.id;
    onUpdateProject(normalizeHmiProject(prevProj), validScreen);
  }, [undoStack, project, screen.id, onUpdateProject]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    industrialAudio.playButtonClick();
    const nextProj = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, project]);
    const validScreen = nextProj.screens.some((sc) => sc.id === screen.id)
      ? screen.id
      : nextProj.screens[0]?.id;
    onUpdateProject(normalizeHmiProject(nextProj), validScreen);
  }, [redoStack, project, screen.id, onUpdateProject]);

  const mutateScreen = useCallback(
    (updater: (scr: WorkshopHmiScreen) => WorkshopHmiScreen, recordUndo = true) => {
      const nextProject: WorkshopHmiProject = {
        ...project,
        screens: project.screens.map((sc) => (sc.id === screen.id ? updater(sc) : sc)),
      };
      commitProject(nextProject, screen.id, recordUndo);
    },
    [project, screen.id, commitProject],
  );

  const updateWidget = useCallback(
    (widgetId: string, patch: Partial<WorkshopHmiWidget>, recordUndo = true) => {
      mutateScreen(
        (sc) => ({
          ...sc,
          widgets: sc.widgets.map((w) => {
            if (w.id !== widgetId) return w;
            const merged = { ...w, ...patch };
            merged.w = Math.max(1, Math.min(12, Math.round(merged.w)));
            merged.h = Math.max(1, Math.min(8, Math.round(merged.h)));
            merged.x = Math.max(0, Math.min(12 - merged.w, Math.round(merged.x)));
            merged.y = Math.max(0, Math.min(8 - merged.h, Math.round(merged.y)));
            return merged;
          }),
        }),
        recordUndo,
      );
    },
    [mutateScreen],
  );

  const deleteWidget = useCallback(
    (widgetId: string) => {
      industrialAudio.playButtonClick();
      mutateScreen((sc) => ({
        ...sc,
        widgets: sc.widgets.filter((w) => w.id !== widgetId),
      }));
      if (selectedWidgetId === widgetId) setSelectedWidgetId(null);
    },
    [mutateScreen, selectedWidgetId],
  );

  // Runtime Keypad & Passcode helpers
  const commitKeypadRef = useRef<() => void>(() => {});
  const commitKeypad = () => {
    if (!keypadWidget || !keypadWidget.tag) {
      setKeypadWidget(null);
      return;
    }
    const parsed = Number(keypadDraft);
    if (Number.isFinite(parsed)) {
      const lo = keypadWidget.min ?? -9999;
      const hi = keypadWidget.max ?? 9999;
      const clamped = Math.max(lo, Math.min(hi, parsed));
      const dec = keypadWidget.decimals ?? 0;
      const rounded = dec > 0 ? Number(clamped.toFixed(dec)) : Math.round(clamped);
      industrialAudio.playRelayClick(true);
      onWriteNum(keypadWidget.tag, rounded);
    }
    setKeypadWidget(null);
  };
  commitKeypadRef.current = commitKeypad;

  const commitPasscodeRef = useRef<() => void>(() => {});
  const commitPasscode = () => {
    if (!passcodePrompt) return;
    if (passcodeDraft === passcodePrompt.expected) {
      industrialAudio.playRelayClick(true);
      const cb = passcodePrompt.onGranted;
      setPasscodePrompt(null);
      setPasscodeDraft('');
      setPasscodeError(false);
      cb();
    } else {
      industrialAudio.playEstop(true);
      setPasscodeError(true);
      setPasscodeDraft('');
    }
  };
  commitPasscodeRef.current = commitPasscode;

  const requestWithPasscode = (
    passcode: string | undefined,
    title: string,
    actionFn: () => void,
  ) => {
    const clean = (passcode || '').trim();
    if (!clean) {
      actionFn();
      return;
    }
    industrialAudio.playButtonClick();
    setPasscodeDraft('');
    setPasscodeError(false);
    setPasscodePrompt({ expected: clean, title, onGranted: actionFn });
  };

  const openKeypad = (w: WorkshopHmiWidget) => {
    if (w.ioMode === 'output' || !w.tag) return;
    requestWithPasscode(w.passcode, w.label || w.tag, () => {
      industrialAudio.playButtonClick();
      const cur = readHmiNumTag(device.s, out, w.tag);
      setKeypadDraft(String(w.decimals ? cur.toFixed(w.decimals) : Math.round(cur)));
      setKeypadWidget(w);
    });
  };

  // Runtime Action Handlers
  const executeActionDown = useCallback(
    (
      actionKey: string,
      action: WorkshopHmiButtonAction | 'none' | undefined,
      tag?: string,
      targetScreenId?: string,
    ) => {
      if (!action || action === 'none') return;
      industrialAudio.playButtonClick();
      if (action === 'screen') {
        if (targetScreenId && project.screens.some((s) => s.id === targetScreenId)) {
          onSwitchScreen(targetScreenId);
        }
        return;
      }
      if (!tag) return;
      if (action === 'momentary') {
        setPressedMomentary((prev) => ({ ...prev, [actionKey]: true }));
        onSetBit(tag, true);
      } else if (action === 'toggle') {
        onToggleBit(tag);
      } else if (action === 'set') {
        onSetBit(tag, true);
      } else if (action === 'reset') {
        onSetBit(tag, false);
      }
    },
    [onSetBit, onSwitchScreen, onToggleBit, project.screens],
  );

  const handleActionDown = useCallback(
    (
      actionKey: string,
      action: WorkshopHmiButtonAction | 'none' | undefined,
      tag?: string,
      targetScreenId?: string,
      passcode?: string,
      label?: string,
    ) => {
      if (mode !== 'runtime' || !isPowered || !action || action === 'none') return;
      if (passcode && passcode.trim()) {
        requestWithPasscode(passcode, label || actionKey, () => {
          // For momentary under passcode, pulse cleanly
          if (action === 'momentary' && tag) {
            onSetBit(tag, true);
            window.setTimeout(() => onSetBit(tag, false), 220);
          } else {
            executeActionDown(actionKey, action, tag, targetScreenId);
          }
        });
        return;
      }
      executeActionDown(actionKey, action, tag, targetScreenId);
    },
    [mode, isPowered, executeActionDown, onSetBit],
  );

  const handleActionUp = useCallback(
    (
      actionKey: string,
      action: WorkshopHmiButtonAction | 'none' | undefined,
      tag?: string,
    ) => {
      if (action !== 'momentary' || !tag) return;
      if (!pressedMomentary[actionKey]) return;
      setPressedMomentary((prev) => {
        const next = { ...prev };
        delete next[actionKey];
        return next;
      });
      onSetBit(tag, false);
    },
    [pressedMomentary, onSetBit],
  );

  // Global Keyboard Shortcuts: Keypad, Passcode, Designer Undo/Redo/Delete/Nudge, Runtime F1–F8
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Passcode overlay keyboard
      if (passcodePrompt) {
        if (e.key === 'Escape') {
          setPasscodePrompt(null);
        } else if (e.key === 'Enter') {
          commitPasscodeRef.current();
        } else if (e.key === 'Backspace') {
          setPasscodeDraft((prev) => prev.slice(0, -1));
        } else if (/^[0-9]$/.test(e.key)) {
          setPasscodeError(false);
          setPasscodeDraft((prev) => (prev.length < 6 ? prev + e.key : prev));
        }
        return;
      }
      // Numeric keypad overlay keyboard
      if (keypadWidget) {
        if (e.key === 'Escape') {
          setKeypadWidget(null);
        } else if (e.key === 'Enter') {
          commitKeypadRef.current();
        } else if (e.key === 'Backspace') {
          setKeypadDraft((prev) => prev.slice(0, -1));
        } else if (/^[0-9]$/.test(e.key)) {
          setKeypadDraft((prev) => (prev.length < 8 ? prev + e.key : prev));
        } else if (e.key === '.' && (keypadWidget.decimals ?? 0) > 0) {
          setKeypadDraft((prev) => (prev.includes('.') ? prev : `${prev || '0'}.`));
        } else if (e.key === '-' && (keypadWidget.min ?? 0) < 0) {
          setKeypadDraft((prev) => (prev.startsWith('-') ? prev.slice(1) : `-${prev}`));
        }
        return;
      }

      const tagName = (e.target as HTMLElement | null)?.tagName;
      const typing = tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT';

      // Physical F1–F8 keyboard shortcuts in Runtime
      if (mode === 'runtime' && isPowered && /^F[1-8]$/.test(e.key)) {
        e.preventDefault();
        if (e.repeat) return;
        const fKey = e.key as WorkshopHmiFKeyKey;
        const { config } = resolveEffectiveFKey(project, screen, fKey);
        handleActionDown(
          `f:${fKey}`,
          config.action,
          config.tag,
          config.targetScreenId,
          config.passcode,
          config.label || fKey,
        );
        return;
      }

      if (mode === 'designer' && !typing) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) handleRedo();
          else handleUndo();
          return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          handleRedo();
          return;
        }
        if (selectedWidget && (e.key === 'Delete' || e.key === 'Backspace')) {
          e.preventDefault();
          deleteWidget(selectedWidget.id);
          return;
        }
        if (selectedWidget && e.key === 'ArrowLeft') {
          e.preventDefault();
          updateWidget(selectedWidget.id, { x: selectedWidget.x - 1 });
        } else if (selectedWidget && e.key === 'ArrowRight') {
          e.preventDefault();
          updateWidget(selectedWidget.id, { x: selectedWidget.x + 1 });
        } else if (selectedWidget && e.key === 'ArrowUp') {
          e.preventDefault();
          updateWidget(selectedWidget.id, { y: selectedWidget.y - 1 });
        } else if (selectedWidget && e.key === 'ArrowDown') {
          e.preventDefault();
          updateWidget(selectedWidget.id, { y: selectedWidget.y + 1 });
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (mode === 'runtime' && /^F[1-8]$/.test(e.key)) {
        const fKey = e.key as WorkshopHmiFKeyKey;
        const { config } = resolveEffectiveFKey(project, screen, fKey);
        handleActionUp(`f:${fKey}`, config.action, config.tag);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    passcodePrompt,
    keypadWidget,
    mode,
    isPowered,
    project,
    screen,
    selectedWidget,
    handleUndo,
    handleRedo,
    deleteWidget,
    updateWidget,
    handleActionDown,
    handleActionUp,
  ]);

  // Direct Canvas Drag-to-Move and Corner Drag-to-Resize
  const startWidgetDrag = (
    e: React.PointerEvent,
    w: WorkshopHmiWidget,
    kind: 'move' | 'resize',
  ) => {
    if (mode !== 'designer') return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setSelectedFKey(null);
    setSelectedWidgetId(w.id);
    dragOpRef.current = {
      kind,
      widgetId: w.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: w.x,
      origY: w.y,
      origW: w.w,
      origH: w.h,
      pushedUndo: false,
    };
  };

  const handleWidgetPointerMove = (e: React.PointerEvent) => {
    const op = dragOpRef.current;
    const gridEl = gridContainerRef.current;
    if (!op || !gridEl) return;
    const rect = gridEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const cellW = rect.width / 12;
    const cellH = rect.height / 8;
    const dxCells = Math.round((e.clientX - op.startClientX) / cellW);
    const dyCells = Math.round((e.clientY - op.startClientY) / cellH);
    if (dxCells === 0 && dyCells === 0) return;

    const recordUndo = !op.pushedUndo;
    if (recordUndo) op.pushedUndo = true;

    if (op.kind === 'move') {
      const nextX = Math.max(0, Math.min(12 - op.origW, op.origX + dxCells));
      const nextY = Math.max(0, Math.min(8 - op.origH, op.origY + dyCells));
      updateWidget(op.widgetId, { x: nextX, y: nextY }, recordUndo);
    } else {
      const nextW = Math.max(1, Math.min(12 - op.origX, op.origW + dxCells));
      const nextH = Math.max(1, Math.min(8 - op.origY, op.origH + dyCells));
      updateWidget(op.widgetId, { w: nextW, h: nextH }, recordUndo);
    }
  };

  const endWidgetDrag = () => {
    dragOpRef.current = null;
  };

  // Widget & Screen CRUD
  const addWidget = (kind: WorkshopHmiWidgetKind) => {
    industrialAudio.playButtonClick();
    setCenterView('screen');
    const id = `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const defaults: Record<WorkshopHmiWidgetKind, Omit<WorkshopHmiWidget, 'id' | 'x' | 'y'>> = {
      text: {
        kind: 'text',
        w: 6,
        h: 1,
        label: 'SECTION TITLE',
        color: 'slate',
      },
      button: {
        kind: 'button',
        w: 3,
        h: 3,
        label: 'START',
        icon: 'play',
        color: 'emerald',
        tag: 'HMI_1',
        action: 'momentary',
      },
      switch: {
        kind: 'switch',
        w: 3,
        h: 2,
        label: 'AUTO / MAN',
        tag: 'HMI_3',
        color: 'teal',
      },
      lamp: {
        kind: 'lamp',
        w: 3,
        h: 2,
        label: 'Q0.0',
        tag: 'Q0.0',
        color: 'emerald',
      },
      io_field: {
        kind: 'io_field',
        w: 4,
        h: 3,
        label: 'SETPOINT',
        tag: 'MW0',
        ioMode: 'input_output',
        min: 0,
        max: 9999,
        decimals: 0,
        unit: '',
      },
      bar: {
        kind: 'bar',
        w: 6,
        h: 2,
        label: 'SPEED',
        tag: 'HMI_SP',
        min: 0,
        max: 100,
        unit: '%',
        color: 'teal',
      },
      alarm_banner: {
        kind: 'alarm_banner',
        w: 8,
        h: 2,
        label: 'ALARM: OVERLOAD',
        tag: 'I0.1',
        color: 'red',
        blink: true,
      },
      graphic: {
        kind: 'graphic',
        w: 4,
        h: 4,
        label: 'MOTOR',
        icon: 'motor',
        tag: 'Q0.0',
        color: 'emerald',
      },
    };
    const spec = defaults[kind];
    const slot = findOpenGridSlot(screen.widgets, spec.w, spec.h) || { x: 0, y: 0 };
    const created: WorkshopHmiWidget = { id, ...spec, x: slot.x, y: slot.y };
    mutateScreen((sc) => ({ ...sc, widgets: [...sc.widgets, created] }));
    setSelectedFKey(null);
    setSelectedWidgetId(id);
    setInspectorTab('properties');
    setPropSubTab('general');
  };

  const duplicateWidget = (w: WorkshopHmiWidget) => {
    industrialAudio.playButtonClick();
    const id = `w_${Date.now().toString(36)}`;
    const slot = findOpenGridSlot(screen.widgets, w.w, w.h) || {
      x: Math.min(12 - w.w, w.x + 1),
      y: Math.min(8 - w.h, w.y + 1),
    };
    const copy: WorkshopHmiWidget = { ...w, id, x: slot.x, y: slot.y };
    mutateScreen((sc) => ({ ...sc, widgets: [...sc.widgets, copy] }));
    setSelectedWidgetId(id);
  };

  const addNewScreen = () => {
    industrialAudio.playButtonClick();
    const num = project.screens.length + 1;
    const id = `scr_${Date.now().toString(36)}`;
    const nextScreen: WorkshopHmiScreen = {
      id,
      name: `${String(num).padStart(2, '0')}_Screen`,
      title: `SIMATIC SCREEN ${num}`,
      bgStyle: screen.bgStyle || 'wincc_ice',
      widgets: [
        {
          id: `w_home_${id}`,
          kind: 'button',
          x: 0,
          y: 5,
          w: 3,
          h: 3,
          label: 'HOME',
          icon: 'home',
          color: 'siemens_blue',
          action: 'screen',
          targetScreenId: project.screens[0].id,
        },
      ],
    };
    commitProject({ ...project, screens: [...project.screens, nextScreen] }, id);
    setCenterView('screen');
    setSelectedWidgetId(null);
    setSelectedFKey(null);
  };

  const deleteScreenById = (screenIdToDelete: string) => {
    if (project.screens.length <= 1) return;
    industrialAudio.playButtonClick();
    const remaining = project.screens.filter((sc) => sc.id !== screenIdToDelete);
    const fallbackId = remaining[0].id;
    // Automatically clean up references to the deleted screen (zero broken links!)
    const cleaned = autoFixHmiProject({
      ...project,
      screens: remaining,
    });
    commitProject(cleaned, screen.id === screenIdToDelete ? fallbackId : screen.id);
    setSelectedWidgetId(null);
    setSelectedFKey(null);
  };

  // Global vs Local F-Key updates (F1..F8)
  const updateGlobalFKey = (key: WorkshopHmiFKeyKey, patch: Partial<WorkshopHmiFKeyConfig>) => {
    const nextFKeys = project.fKeys.map((fk) => {
      if (fk.key !== key) return fk;
      const merged = { ...fk, ...patch };
      if (merged.action === 'screen' && !merged.targetScreenId) {
        merged.targetScreenId = project.screens[0]?.id;
      }
      if (
        merged.action !== 'none' &&
        merged.action !== 'screen' &&
        !merged.tag
      ) {
        const num = HMI_FKEY_ORDER.indexOf(key) + 1;
        merged.tag = `HMI_${num}`;
      }
      return merged;
    });
    commitProject({ ...project, fKeys: nextFKeys }, screen.id);
  };

  const toggleLocalFKey = (key: WorkshopHmiFKeyKey, useLocal: boolean) => {
    industrialAudio.playButtonClick();
    mutateScreen((sc) => {
      const nextLocal = { ...(sc.localFKeys || {}) };
      if (!useLocal) {
        delete nextLocal[key];
      } else {
        const globalCfg = project.fKeys.find((fk) => fk.key === key) || {
          key,
          label: '',
          action: 'none' as const,
        };
        const { key: _omit, ...rest } = globalCfg;
        nextLocal[key] = { ...rest };
      }
      return {
        ...sc,
        localFKeys: Object.keys(nextLocal).length > 0 ? nextLocal : undefined,
      };
    });
  };

  const updateLocalFKey = (
    key: WorkshopHmiFKeyKey,
    patch: Partial<Omit<WorkshopHmiFKeyConfig, 'key'>>,
  ) => {
    mutateScreen((sc) => {
      const existing = sc.localFKeys?.[key] || { label: '', action: 'none' as const };
      const merged = { ...existing, ...patch };
      if (merged.action === 'screen' && !merged.targetScreenId) {
        merged.targetScreenId = project.screens[0]?.id;
      }
      if (merged.action !== 'none' && merged.action !== 'screen' && !merged.tag) {
        const num = HMI_FKEY_ORDER.indexOf(key) + 1;
        merged.tag = `HMI_${num}`;
      }
      return {
        ...sc,
        localFKeys: { ...(sc.localFKeys || {}), [key]: merged },
      };
    });
  };

  // Templates
  const applyTemplate = (preset: 'general' | 'motor' | 'blank') => {
    industrialAudio.playRelayClick(true);
    const next =
      preset === 'motor'
        ? createMotorVfdHmiProject()
        : preset === 'blank'
          ? createBlankHmiProject()
          : createGeneralIoHmiProject();
    commitProject(next, next.screens[0].id);
    setCenterView('screen');
    setSelectedWidgetId(null);
    setSelectedFKey(null);
    setToastMsg({ tone: 'ok', text: `تم تحميل قالب: ${next.name}` });
  };

  // WinCC Basic Compile & Download to Device
  const handleCompile = () => {
    industrialAudio.playButtonClick();
    setInspectorTab('diagnostics');
    if (errorCount === 0 && warningCount === 0) {
      setToastMsg({ tone: 'ok', text: 'فحص المشروع (Compile): 0 أخطاء، 0 تحذيرات — جاهز للتحميل.' });
    } else if (errorCount > 0) {
      setToastMsg({
        tone: 'err',
        text: `فحص المشروع: يوجد ${errorCount} خطأ و ${warningCount} تحذير — راجع جدول الأخطاء أسفل الشاشة.`,
      });
    } else {
      setToastMsg({
        tone: 'warn',
        text: `فحص المشروع: 0 أخطاء و ${warningCount} تحذير — يمكنك التحميل أو الإصلاح التلقائي.`,
      });
    }
  };

  const handleAutoFix = () => {
    industrialAudio.playRelayClick(true);
    const fixed = autoFixHmiProject(project);
    commitProject(fixed, screen.id);
    setToastMsg({ tone: 'ok', text: 'تم إصلاح جميع الأخطاء القابلة للمعالجة تلقائياً.' });
  };

  const handleDownloadToHmi = () => {
    if (errorCount > 0) {
      industrialAudio.playEstop(true);
      setInspectorTab('diagnostics');
      setToastMsg({
        tone: 'err',
        text: `لا يمكن التحميل للشاشة قبل حل ${errorCount} خطأ — اضغط "إصلاح تلقائي" أو عالجها من جدول الأخطاء.`,
      });
      return;
    }
    industrialAudio.playRelayClick(true);
    setDownloadingPct(18);
    window.setTimeout(() => setDownloadingPct(64), 220);
    window.setTimeout(() => setDownloadingPct(100), 480);
    window.setTimeout(() => {
      setDownloadingPct(null);
      setMode('runtime');
      setToastMsg({
        tone: 'ok',
        text: isOnline
          ? 'تم تحميل البرنامج إلى شاشة KTP700 وتشغيل Runtime بنجاح.'
          : 'تم حفظ البرنامج على شاشة KTP700 (وصّل 24V و PROFINET للتشغيل الكامل).',
      });
    }, 760);
  };

  // Export / Import WinCC Project JSON
  const handleExportProject = () => {
    industrialAudio.playButtonClick();
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(project.name || 'ktp700_project').replace(/[^a-z0-9_-]+/gi, '_')}.hmi.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToastMsg({ tone: 'ok', text: 'تم تصدير ملف مشروع الشاشة بنجاح.' });
  };

  const handleImportProject = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '')) as WorkshopHmiProject;
        if (!parsed || !Array.isArray(parsed.screens) || parsed.screens.length === 0) {
          throw new Error('Invalid project');
        }
        const normalized = normalizeHmiProject(parsed);
        commitProject(normalized, normalized.screens[0].id);
        setSelectedWidgetId(null);
        setSelectedFKey(null);
        setCenterView('screen');
        setToastMsg({ tone: 'ok', text: `تم استيراد المشروع: ${normalized.name}` });
      } catch {
        industrialAudio.playEstop(true);
        setToastMsg({ tone: 'err', text: 'ملف المشروع غير صالح — اختر ملف .hmi.json صحيح.' });
      }
    };
    reader.readAsText(file);
  };

  const jumpToIssue = (iss: HmiCompileIssue) => {
    industrialAudio.playButtonClick();
    if (iss.screenId && iss.screenId !== screen.id) {
      onSwitchScreen(iss.screenId);
    }
    setCenterView('screen');
    if (iss.widgetId) {
      setSelectedFKey(null);
      setSelectedWidgetId(iss.widgetId);
      setInspectorTab('properties');
      setPropSubTab('general');
    } else if (iss.fKeyIdx !== undefined) {
      setSelectedWidgetId(null);
      setSelectedFKey(HMI_FKEY_ORDER[iss.fKeyIdx] || 'F1');
      setInspectorTab('properties');
    }
  };

  const devName = device.s.label || 'HMI_1';
  const activeAlarmCount = alarmLog.filter((a) => a.active).length;

  // Filtered tags for the WinCC HMI Tag Table view
  const tagTableRows = useMemo(() => {
    const q = tagSearch.trim().toLowerCase();
    const rows: Array<{
      tag: string;
      type: 'Bool' | 'Int' | 'Real';
      group: string;
      desc: string;
      writable: boolean;
      liveValue: string;
      isTrue?: boolean;
    }> = [];

    if (tagFilter === 'all' || tagFilter === 'bit') {
      for (const b of HMI_BIT_TAG_OPTIONS) {
        if (q && !b.tag.toLowerCase().includes(q) && !b.desc.toLowerCase().includes(q) && !b.group.toLowerCase().includes(q)) {
          continue;
        }
        const on = readHmiBitTag(device.s, out, b.tag);
        rows.push({
          tag: b.tag,
          type: 'Bool',
          group: b.group,
          desc: b.desc,
          writable: b.writable,
          liveValue: on ? '1 (TRUE)' : '0 (FALSE)',
          isTrue: on,
        });
      }
    }
    if (tagFilter === 'all' || tagFilter === 'num') {
      for (const n of HMI_NUM_TAG_OPTIONS) {
        if (q && !n.tag.toLowerCase().includes(q) && !n.desc.toLowerCase().includes(q)) {
          continue;
        }
        const val = readHmiNumTag(device.s, out, n.tag);
        const isFloat = n.tag === 'AQ0' || n.tag.endsWith('.ET');
        rows.push({
          tag: n.tag,
          type: isFloat ? 'Real' : 'Int',
          group: 'قيم رقمية (Word / Analog)',
          desc: n.desc,
          writable: n.writable,
          liveValue: isFloat ? val.toFixed(1) : String(Math.round(val)),
        });
      }
    }
    return rows;
  }, [tagSearch, tagFilter, device.s, out]);

  // Render the authentic Siemens KTP700 Basic PN hardware bezel & live LCD
  const renderHardwareBezel = (maxWidthClass: string) => (
    <div
      className={`relative w-full ${maxWidthClass} select-none overflow-hidden rounded-[10px] shadow-[0_18px_45px_rgba(15,23,42,0.22)] ring-1 ring-slate-300`}
      style={{ aspectRatio: '1168 / 864' }}
      dir="ltr"
    >
      <img
        src={PART_PHOTOS.ktp}
        alt="Siemens SIMATIC HMI KTP700 Basic"
        draggable={false}
        className="pointer-events-none block h-full w-full object-fill"
      />

      {/* Live Interactive WinCC LCD aligned precisely inside the real Siemens photo cutout */}
      <div
        className="absolute overflow-hidden rounded-[2px]"
        style={{
          left: '13.0%',
          top: '18.4%',
          width: '74.2%',
          height: '56.0%',
          backgroundColor: isPowered || mode === 'designer' ? bgStyle.bg : 'transparent',
        }}
        onClick={() => {
          if (mode === 'designer') {
            setSelectedWidgetId(null);
            setSelectedFKey(null);
          }
        }}
      >
        {!isPowered && mode === 'runtime' ? (
          <div
            className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#090d14]/95 p-6 text-center"
            dir="rtl"
          >
            <ZapOff className="h-9 w-9 text-slate-500" />
            <div className="text-sm font-bold text-slate-200">الشاشة فاصلة تغذية 24V DC</div>
            <p className="max-w-sm text-xs leading-relaxed text-slate-400">
              وصّل طرف <span className="font-mono-tech text-rose-400">L+</span> بموجب الباور سبلاي (
              <span className="font-mono-tech text-rose-400">+V</span>) وطرف{' '}
              <span className="font-mono-tech text-sky-400">M</span> بالسالب (
              <span className="font-mono-tech text-sky-400">-V</span>) وشغّل كهرباء الورشة.
            </p>
            <button
              type="button"
              onClick={() => setMode('designer')}
              className="rounded border border-[#007a87] bg-[#007a87] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#006670]"
            >
              فتح محرر WinCC Basic
            </button>
          </div>
        ) : (
          <div className="flex h-full w-full flex-col">
            {/* WinCC LCD Top Header Bar (with real Siemens Date/Time & PLC link state) */}
            <div
              className="flex h-6 shrink-0 items-center justify-between border-b px-2 sm:h-7"
              style={{
                backgroundColor: bgStyle.headerBg,
                borderColor: bgStyle.border,
                color: bgStyle.headerText,
              }}
            >
              <span className="truncate font-sans text-[10px] font-bold tracking-wide sm:text-xs">
                {screen.title || screen.name}
              </span>
              <div className="flex shrink-0 items-center gap-2 font-mono-tech text-[9px] font-semibold tabular-nums sm:text-[10px]">
                <span className="opacity-85">{clockText}</span>
                <span className="opacity-45">|</span>
                <span
                  className={
                    !isPowered
                      ? 'text-slate-300'
                      : isOnline
                        ? isCpuRun
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                        : 'text-rose-300'
                  }
                >
                  {!isPowered
                    ? 'EDIT'
                    : isOnline
                      ? isCpuRun
                        ? 'PLC RUN'
                        : 'PLC STOP'
                      : 'NO PLC'}
                </span>
              </div>
            </div>

            {/* 12x8 WinCC Coordinate Canvas */}
            <div
              ref={gridContainerRef}
              onPointerMove={handleWidgetPointerMove}
              onPointerUp={endWidgetDrag}
              onPointerCancel={endWidgetDrag}
              className="relative flex-1 p-1 sm:p-1.5"
            >
              {/* Designer 12x8 Grid Lines */}
              {mode === 'designer' && (
                <div
                  className="pointer-events-none absolute inset-1 grid grid-cols-12 grid-rows-8 sm:inset-1.5"
                  aria-hidden="true"
                >
                  {Array.from({ length: 96 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="border-[0.5px]"
                      style={{ borderColor: bgStyle.gridLine }}
                    />
                  ))}
                </div>
              )}

              {/* WinCC Screen Objects */}
              <div className="relative grid h-full w-full grid-cols-12 grid-rows-8 gap-1">
                {screen.widgets.map((w) => {
                  // Evaluate real WinCC Visibility Animation
                  const visBitOn = w.visibilityTag
                    ? readHmiBitTag(device.s, out, w.visibilityTag)
                    : true;
                  const isVisibleRuntime = !w.visibilityTag
                    ? true
                    : (w.visibilityWhen || 'on') === 'on'
                      ? visBitOn
                      : !visBitOn;

                  if (mode === 'runtime' && !isVisibleRuntime) return null;

                  const isSel = mode === 'designer' && selectedWidgetId === w.id;
                  const col = HMI_COLOR_STYLES[w.color || 'siemens_blue'];
                  const gridStyle: React.CSSProperties = {
                    gridColumn: `${w.x + 1} / span ${w.w}`,
                    gridRow: `${w.y + 1} / span ${w.h}`,
                  };

                  // Evaluate real WinCC Flashing Animation
                  const flashTrigger = w.flashTag
                    ? readHmiBitTag(device.s, out, w.flashTag)
                    : Boolean(w.blink && readHmiBitTag(device.s, out, w.tag));
                  const isFlashDim = mode === 'runtime' && flashTrigger && flashTick;

                  const selClasses = isSel
                    ? 'ring-2 ring-[#0078d4] ring-offset-1 ring-offset-white z-20 cursor-move'
                    : mode === 'designer'
                      ? 'hover:ring-1 hover:ring-[#0078d4]/70 z-10 cursor-move'
                      : 'z-10';

                  const hiddenInRuntimeHint =
                    mode === 'designer' && w.visibilityTag ? 'opacity-80 border-dashed' : '';

                  const resizeHandle = isSel ? (
                    <span
                      onPointerDown={(e) => startWidgetDrag(e, w, 'resize')}
                      title="اسحب لتغيير الحجم"
                      className="absolute -right-1 -bottom-1 z-30 h-3 w-3 cursor-nwse-resize rounded-[1px] border border-white bg-[#0078d4] shadow"
                    />
                  ) : null;

                  const designerMeta =
                    mode === 'designer' ? (
                      <span className="pointer-events-none absolute top-0.5 right-0.5 rounded-[2px] bg-slate-900/75 px-1 font-mono-tech text-[8px] font-bold text-white">
                        {w.kind === 'button' && w.action === 'screen'
                          ? 'SCR'
                          : w.tag || w.kind.toUpperCase()}
                      </span>
                    ) : null;

                  // TEXT LABEL
                  if (w.kind === 'text') {
                    return (
                      <div
                        key={w.id}
                        style={{
                          ...gridStyle,
                          color: w.color === 'white' ? '#ffffff' : col.bg,
                        }}
                        onPointerDown={(e) => startWidgetDrag(e, w, 'move')}
                        onClick={(e) => {
                          if (mode === 'designer') e.stopPropagation();
                        }}
                        className={`relative flex items-center justify-center rounded-[3px] px-1 text-center font-sans text-[11px] font-extrabold tracking-wide sm:text-xs ${
                          mode === 'designer' ? 'border border-dashed border-slate-400/80 bg-white/35' : ''
                        } ${selClasses} ${hiddenInRuntimeHint}`}
                      >
                        <span className="truncate">{w.label}</span>
                        {resizeHandle}
                      </div>
                    );
                  }

                  // SWITCH (Real WinCC Basic Switch Element)
                  if (w.kind === 'switch') {
                    const isOn = readHmiBitTag(device.s, out, w.tag);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        style={gridStyle}
                        onPointerDown={(e) => {
                          if (mode === 'designer') {
                            startWidgetDrag(e, w, 'move');
                          }
                        }}
                        onClick={(e) => {
                          if (mode === 'designer') {
                            e.stopPropagation();
                          } else if (isPowered && w.tag) {
                            requestWithPasscode(w.passcode, w.label || w.tag, () => {
                              industrialAudio.playSwitchSnap();
                              onToggleBit(w.tag!);
                            });
                          }
                        }}
                        className={`relative flex flex-col items-center justify-between rounded-[3px] border border-slate-500 bg-[#f8fafc] p-1 text-slate-900 shadow-sm ${selClasses} ${hiddenInRuntimeHint}`}
                      >
                        <span className="max-w-full truncate font-sans text-[9px] font-bold text-slate-700 sm:text-[10px]">
                          {w.label}
                        </span>
                        <div className="flex w-full items-center justify-center gap-1.5">
                          <span className="font-mono-tech text-[8px] font-bold text-slate-500">0</span>
                          <div
                            className="relative h-4 w-9 rounded-full border border-slate-500 transition-colors sm:h-5 sm:w-11"
                            style={{ backgroundColor: isOn ? col.bg : '#cbd5e1' }}
                          >
                            <span
                              className="absolute top-0.5 h-2.5 w-2.5 rounded-full bg-white shadow transition-transform sm:h-3.5 sm:w-3.5"
                              style={{
                                transform: isOn ? 'translateX(17px)' : 'translateX(2px)',
                                left: 0,
                              }}
                            />
                          </div>
                          <span className="font-mono-tech text-[8px] font-bold text-slate-700">1</span>
                        </div>
                        {designerMeta}
                        {resizeHandle}
                      </button>
                    );
                  }

                  // BUTTON
                  if (w.kind === 'button') {
                    const isBitOn =
                      w.action !== 'screen' &&
                      (pressedMomentary[`w:${w.id}`] || readHmiBitTag(device.s, out, w.tag));
                    const bg = isFlashDim ? '#f8fafc' : isBitOn ? col.activeBg : col.bg;
                    const fg = isFlashDim ? col.bg : isBitOn ? col.activeText : col.text;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        style={{
                          ...gridStyle,
                          backgroundColor: bg,
                          borderColor: isBitOn ? '#38bdf8' : col.border,
                          color: fg,
                        }}
                        onClick={(e) => {
                          if (mode === 'designer') e.stopPropagation();
                        }}
                        onPointerDown={(e) => {
                          if (mode === 'designer') {
                            startWidgetDrag(e, w, 'move');
                          } else {
                            e.currentTarget.setPointerCapture?.(e.pointerId);
                            handleActionDown(
                              `w:${w.id}`,
                              w.action,
                              w.tag,
                              w.targetScreenId,
                              w.passcode,
                              w.label,
                            );
                          }
                        }}
                        onPointerUp={() => handleActionUp(`w:${w.id}`, w.action, w.tag)}
                        onPointerCancel={() => handleActionUp(`w:${w.id}`, w.action, w.tag)}
                        className={`relative flex flex-col items-center justify-center gap-0.5 rounded-[3px] border-2 px-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_1px_2px_rgba(0,0,0,0.24)] active:translate-y-[1px] ${selClasses} ${hiddenInRuntimeHint}`}
                      >
                        {w.icon && w.icon !== 'none' && (
                          <SiemensSvgIcon
                            icon={w.icon}
                            color={fg}
                            className={
                              w.h >= 4
                                ? 'h-6 w-6 sm:h-8 sm:w-8'
                                : w.h >= 3
                                  ? 'h-4 w-4 sm:h-5 sm:w-5'
                                  : 'h-3.5 w-3.5'
                            }
                          />
                        )}
                        <span className="max-w-full truncate text-center font-sans text-[9px] font-extrabold leading-tight sm:text-[11px]">
                          {w.label}
                        </span>
                        {w.passcode && (
                          <Lock className="pointer-events-none absolute bottom-0.5 left-0.5 h-2.5 w-2.5 opacity-75" />
                        )}
                        {designerMeta}
                        {resizeHandle}
                      </button>
                    );
                  }

                  // PILOT LAMP
                  if (w.kind === 'lamp') {
                    const isOn = readHmiBitTag(device.s, out, w.tag);
                    const lampLit = isOn && !isFlashDim;
                    return (
                      <div
                        key={w.id}
                        style={gridStyle}
                        onPointerDown={(e) => startWidgetDrag(e, w, 'move')}
                        onClick={(e) => {
                          if (mode === 'designer') e.stopPropagation();
                        }}
                        className={`relative flex items-center justify-between gap-1 rounded-[3px] border border-slate-500 bg-[#edf2f7] px-1.5 text-slate-900 shadow-[inset_0_1px_2px_rgba(0,0,0,0.1)] ${selClasses} ${hiddenInRuntimeHint}`}
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-slate-600 sm:h-4 sm:w-4"
                            style={{
                              backgroundColor: lampLit ? col.bg : '#334155',
                              boxShadow: lampLit
                                ? `0 0 8px ${col.bg}, inset 0 1px 2px rgba(255,255,255,0.6)`
                                : 'inset 0 2px 3px rgba(0,0,0,0.55)',
                            }}
                          />
                          <span className="truncate font-mono-tech text-[9px] font-extrabold text-slate-900 sm:text-[11px]">
                            {w.label}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 font-mono-tech text-[9px] font-black ${
                            isOn ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {isOn ? 'ON' : 'OFF'}
                        </span>
                        {designerMeta}
                        {resizeHandle}
                      </div>
                    );
                  }

                  // I/O FIELD
                  if (w.kind === 'io_field') {
                    const val = readHmiNumTag(device.s, out, w.tag);
                    const dec = w.decimals ?? 0;
                    const editable = w.ioMode !== 'output';
                    return (
                      <button
                        key={w.id}
                        type="button"
                        style={gridStyle}
                        onPointerDown={(e) => {
                          if (mode === 'designer') startWidgetDrag(e, w, 'move');
                        }}
                        onClick={(e) => {
                          if (mode === 'designer') {
                            e.stopPropagation();
                          } else if (editable && isPowered) {
                            openKeypad(w);
                          }
                        }}
                        className={`relative flex flex-col justify-between rounded-[3px] border border-slate-600 bg-[#f8fafc] p-1 text-left shadow-sm ${
                          mode === 'runtime' && editable
                            ? 'cursor-pointer hover:border-[#0078d4]'
                            : 'cursor-default'
                        } ${selClasses} ${hiddenInRuntimeHint}`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span className="truncate font-sans text-[8px] font-extrabold uppercase tracking-tight text-slate-600 sm:text-[9px]">
                            {w.label}
                          </span>
                          {editable && (
                            <span className="font-mono-tech text-[7px] font-bold text-blue-700">
                              IN/OUT
                            </span>
                          )}
                        </div>
                        <div className="flex w-full flex-1 items-center justify-end rounded-[2px] border border-slate-500 bg-[#e2e8f0] px-1.5 font-mono-tech text-xs font-black tabular-nums text-slate-950 shadow-inner sm:text-sm">
                          <span>{val.toFixed(dec)}</span>
                          {w.unit && (
                            <span className="ml-0.5 text-[9px] font-bold text-slate-600">
                              {w.unit}
                            </span>
                          )}
                        </div>
                        {designerMeta}
                        {resizeHandle}
                      </button>
                    );
                  }

                  // BAR GRAPH
                  if (w.kind === 'bar') {
                    const val = readHmiNumTag(device.s, out, w.tag);
                    const lo = w.min ?? 0;
                    const hi = w.max ?? 100;
                    const pct = Math.max(
                      0,
                      Math.min(100, hi > lo ? ((val - lo) / (hi - lo)) * 100 : 0),
                    );
                    return (
                      <div
                        key={w.id}
                        style={gridStyle}
                        onPointerDown={(e) => startWidgetDrag(e, w, 'move')}
                        onClick={(e) => {
                          if (mode === 'designer') e.stopPropagation();
                        }}
                        className={`relative flex flex-col justify-between rounded-[3px] border border-slate-500 bg-[#f1f5f9] p-1 text-slate-900 ${selClasses} ${hiddenInRuntimeHint}`}
                      >
                        <div className="flex items-center justify-between font-mono-tech text-[8px] font-extrabold sm:text-[10px]">
                          <span className="truncate text-slate-700">{w.label}</span>
                          <span className="tabular-nums text-slate-950">
                            {val.toFixed(w.decimals ?? 0)}
                            {w.unit || ''}
                          </span>
                        </div>
                        <div className="relative h-3.5 w-full overflow-hidden rounded-[2px] border border-slate-500 bg-slate-300 shadow-inner sm:h-4">
                          <div
                            className="h-full transition-all duration-150"
                            style={{ width: `${pct}%`, backgroundColor: col.bg }}
                          />
                          <div className="pointer-events-none absolute inset-0 flex justify-between px-[25%]">
                            <span className="h-full w-px bg-slate-700/35" />
                            <span className="h-full w-px bg-slate-700/35" />
                            <span className="h-full w-px bg-slate-700/35" />
                          </div>
                        </div>
                        {designerMeta}
                        {resizeHandle}
                      </div>
                    );
                  }

                  // ALARM VIEW / BANNER
                  if (w.kind === 'alarm_banner') {
                    const active = readHmiBitTag(device.s, out, w.tag);
                    const flashing = active && isFlashDim;
                    return (
                      <div
                        key={w.id}
                        style={gridStyle}
                        onPointerDown={(e) => startWidgetDrag(e, w, 'move')}
                        onClick={(e) => {
                          if (mode === 'designer') e.stopPropagation();
                        }}
                        className={`relative flex items-center justify-center gap-1.5 rounded-[3px] border-2 px-2 font-sans text-[9px] font-extrabold sm:text-[11px] ${
                          active
                            ? flashing
                              ? 'border-red-700 bg-amber-300 text-red-950'
                              : 'border-red-900 bg-red-700 text-white'
                            : 'border-slate-400 bg-slate-200/90 text-slate-600'
                        } ${selClasses} ${hiddenInRuntimeHint}`}
                      >
                        <SiemensSvgIcon
                          icon="alarm"
                          color={active ? (flashing ? '#7f1d1d' : '#ffffff') : '#64748b'}
                          className="h-3.5 w-3.5 shrink-0"
                        />
                        <span className="truncate">
                          {active ? w.label : 'SYSTEM OK — NO ACTIVE ALARM'}
                        </span>
                        {designerMeta}
                        {resizeHandle}
                      </div>
                    );
                  }

                  // GRAPHIC VIEW (Motor / Pump / Conveyor / Valve)
                  const active = readHmiBitTag(device.s, out, w.tag);
                  return (
                    <div
                      key={w.id}
                      style={gridStyle}
                      onPointerDown={(e) => startWidgetDrag(e, w, 'move')}
                      onClick={(e) => {
                        if (mode === 'designer') e.stopPropagation();
                      }}
                      className={`relative flex flex-col items-center justify-center gap-0.5 rounded-[3px] border-2 bg-[#f8fafc] p-1 text-slate-900 shadow-sm ${
                        active && !isFlashDim ? 'border-emerald-600' : 'border-slate-400'
                      } ${selClasses} ${hiddenInRuntimeHint}`}
                    >
                      <SiemensSvgIcon
                        icon={w.icon || 'motor'}
                        color={active && !isFlashDim ? col.bg : '#334155'}
                        className="h-8 w-8 sm:h-10 sm:w-10"
                      />
                      <span className="truncate font-sans text-[9px] font-extrabold text-slate-800 sm:text-[11px]">
                        {w.label}
                      </span>
                      <span
                        className={`font-mono-tech text-[8px] font-bold ${
                          active ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {w.tag ? `${w.tag}: ${active ? 'RUN' : 'STOP'}` : 'GRAPHIC'}
                      </span>
                      {designerMeta}
                      {resizeHandle}
                    </div>
                  );
                })}
              </div>

              {/* Empty Screen Prompt in Designer */}
              {mode === 'designer' && screen.widgets.length === 0 && (
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 text-center"
                  dir="rtl"
                >
                  <span className="rounded border border-slate-300 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
                    شاشة فارغة — أضف عناصر من صندوق الأدوات (Toolbox) واسحبها داخل الشبكة
                  </span>
                </div>
              )}

              {/* AUTHENTIC SIEMENS NUMERIC KEYPAD OVERLAY */}
              {keypadWidget && (
                <div
                  className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/45 p-2"
                  onClick={(e) => {
                    e.stopPropagation();
                    setKeypadWidget(null);
                  }}
                >
                  <div
                    className="w-full max-w-[260px] rounded-[4px] border-2 border-[#334155] bg-[#d4d8df] p-2 text-slate-950 shadow-xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="mb-1.5 flex items-center justify-between bg-[#1c3557] px-2 py-1 text-[10px] font-bold text-white">
                      <span className="truncate">
                        {keypadWidget.label} ({keypadWidget.tag})
                      </span>
                      <span className="font-mono-tech opacity-85">
                        {keypadWidget.min ?? 0}..{keypadWidget.max ?? 9999}
                      </span>
                    </div>
                    <div className="mb-1.5 flex h-8 items-center justify-end rounded-[2px] border border-slate-600 bg-white px-2 font-mono-tech text-sm font-black tabular-nums text-slate-950 shadow-inner">
                      {keypadDraft || '0'}
                      {keypadWidget.unit ? (
                        <span className="ml-1 text-xs font-bold text-slate-500">
                          {keypadWidget.unit}
                        </span>
                      ) : null}
                    </div>
                    <div className="grid grid-cols-4 gap-1 font-mono-tech text-xs font-extrabold">
                      {['7', '8', '9', 'BS', '4', '5', '6', 'CLR', '1', '2', '3', 'ESC'].map(
                        (k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => {
                              industrialAudio.playButtonClick();
                              if (k === 'BS') setKeypadDraft((p) => p.slice(0, -1));
                              else if (k === 'CLR') setKeypadDraft('');
                              else if (k === 'ESC') setKeypadWidget(null);
                              else
                                setKeypadDraft((p) =>
                                  p.length < 8 ? (p === '0' ? k : p + k) : p,
                                );
                            }}
                            className={`h-7 rounded-[2px] border border-slate-500 shadow-sm active:translate-y-[1px] ${
                              k === 'ESC'
                                ? 'bg-rose-700 text-white'
                                : k === 'CLR' || k === 'BS'
                                  ? 'bg-slate-600 text-white'
                                  : 'bg-[#f8fafc] text-slate-950 hover:bg-blue-50'
                            }`}
                          >
                            {k}
                          </button>
                        ),
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          industrialAudio.playButtonClick();
                          setKeypadDraft((p) => (p.length < 8 ? p + '0' : p));
                        }}
                        className="col-span-2 h-7 rounded-[2px] border border-slate-500 bg-[#f8fafc] text-slate-950 shadow-sm hover:bg-blue-50"
                      >
                        0
                      </button>
                      <button
                        type="button"
                        disabled={(keypadWidget.decimals ?? 0) <= 0}
                        onClick={() => {
                          industrialAudio.playButtonClick();
                          setKeypadDraft((p) => (p.includes('.') ? p : `${p || '0'}.`));
                        }}
                        className="h-7 rounded-[2px] border border-slate-500 bg-[#f8fafc] text-slate-950 shadow-sm disabled:opacity-40"
                      >
                        .
                      </button>
                      <button
                        type="button"
                        onClick={commitKeypad}
                        className="h-7 rounded-[2px] border border-emerald-900 bg-emerald-700 text-white shadow-sm hover:bg-emerald-600"
                      >
                        ENT
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* AUTHENTIC SIEMENS RUNTIME AUTHORIZATION PASSCODE DIALOG */}
              {passcodePrompt && (
                <div
                  className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/50 p-2"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPasscodePrompt(null);
                  }}
                >
                  <div
                    className="w-full max-w-[240px] rounded-[4px] border-2 border-[#1c3557] bg-[#d4d8df] p-2 text-slate-950 shadow-xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="mb-1.5 flex items-center justify-between bg-[#1c3557] px-2 py-1 text-[10px] font-bold text-white">
                      <span className="truncate">LOGON — {passcodePrompt.title}</span>
                      <Lock className="h-3 w-3 shrink-0" />
                    </div>
                    <div
                      className={`mb-1.5 flex h-7 items-center justify-center rounded-[2px] border bg-white px-2 font-mono-tech text-sm font-black tracking-widest ${
                        passcodeError
                          ? 'border-rose-600 text-rose-700'
                          : 'border-slate-600 text-slate-950'
                      }`}
                    >
                      {passcodeError ? 'DENIED' : passcodeDraft.replace(/./g, '•') || '----'}
                    </div>
                    <div className="grid grid-cols-3 gap-1 font-mono-tech text-xs font-extrabold">
                      {['7', '8', '9', '4', '5', '6', '1', '2', '3', 'ESC', '0', 'OK'].map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => {
                            industrialAudio.playButtonClick();
                            if (k === 'ESC') setPasscodePrompt(null);
                            else if (k === 'OK') commitPasscode();
                            else {
                              setPasscodeError(false);
                              setPasscodeDraft((p) => (p.length < 6 ? p + k : p));
                            }
                          }}
                          className={`h-7 rounded-[2px] border border-slate-500 shadow-sm ${
                            k === 'OK'
                              ? 'bg-emerald-700 text-white'
                              : k === 'ESC'
                                ? 'bg-rose-700 text-white'
                                : 'bg-[#f8fafc] text-slate-950 hover:bg-blue-50'
                          }`}
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* OPTIONAL INTERNAL LCD SOFT-KEY BAR (Strictly INSIDE LCD, only when screen.showSoftKeyBar is enabled) */}
            {screen.showSoftKeyBar && (
              <div
                className="grid h-5 shrink-0 grid-cols-8 border-t bg-[#1c3557] text-[8px] font-bold text-white sm:h-6 sm:text-[9px]"
                style={{ borderColor: bgStyle.border }}
              >
                {HMI_FKEY_ORDER.map((fkKey) => {
                  const { config } = resolveEffectiveFKey(project, screen, fkKey);
                  return (
                    <div
                      key={fkKey}
                      className="flex items-center justify-center truncate border-r border-slate-600/70 px-0.5 last:border-r-0"
                    >
                      {config.action !== 'none' ? config.label || fkKey : ''}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ALL 8 REAL PHYSICAL F1..F8 MEMBRANE KEYS — ZERO TEXT PRINTED OVER THE BEZEL PHOTO */}
      {HMI_FKEY_ORDER.map((fkKey, idx) => {
        const { config, isLocal } = resolveEffectiveFKey(project, screen, fkKey);
        const isFSelected = mode === 'designer' && selectedFKey === fkKey;
        const isFActive =
          mode === 'runtime' &&
          isPowered &&
          config.action !== 'none' &&
          config.action !== 'screen' &&
          (pressedMomentary[`f:${fkKey}`] || readHmiBitTag(device.s, out, config.tag));
        const leftPct = 14.35 + idx * 9.28;
        return (
          <button
            key={fkKey}
            type="button"
            aria-label={`${fkKey}${config.label ? ` ${config.label}` : ''}`}
            title={
              mode === 'designer'
                ? `${fkKey} (${isLocal ? 'Local Screen' : 'Global'}) — ${config.label || config.action}`
                : fkKey
            }
            style={{
              left: `${leftPct.toFixed(2)}%`,
              top: '83.2%',
              width: '7.6%',
              height: '9.8%',
            }}
            onClick={() => {
              if (mode === 'designer') {
                industrialAudio.playButtonClick();
                setSelectedWidgetId(null);
                setSelectedFKey(fkKey);
                setInspectorTab('properties');
              }
            }}
            onPointerDown={(e) => {
              if (mode === 'runtime') {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                handleActionDown(
                  `f:${fkKey}`,
                  config.action,
                  config.tag,
                  config.targetScreenId,
                  config.passcode,
                  config.label || fkKey,
                );
              }
            }}
            onPointerUp={() => handleActionUp(`f:${fkKey}`, config.action, config.tag)}
            onPointerCancel={() => handleActionUp(`f:${fkKey}`, config.action, config.tag)}
            className={`absolute rounded-[2px] transition-colors ${
              isFSelected
                ? 'border-2 border-[#0078d4] bg-[#0078d4]/15'
                : mode === 'designer'
                  ? 'border border-transparent hover:border-[#0078d4]/60 hover:bg-[#0078d4]/10'
                  : isFActive
                    ? 'bg-slate-900/20 shadow-inner'
                    : 'bg-transparent hover:bg-slate-900/10 active:bg-slate-900/25'
            }`}
          />
        );
      })}
    </div>
  );

  // Selected F-Key resolved state for Inspector
  const resolvedSelectedFKey = selectedFKey
    ? resolveEffectiveFKey(project, screen, selectedFKey)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#f3f4f6] text-slate-900"
      dir="rtl"
    >
      {/* Hidden JSON Import Input */}
      <input
        ref={importInputRef}
        type="file"
        accept=".json,.hmi.json"
        onChange={handleImportProject}
        className="hidden"
      />

      {/* WINDOWS / TIA PORTAL TOP APPLICATION TITLE & TOOLBAR */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 bg-white px-3 py-2 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        {/* Left: Application Identity & Clean Unboxed Live Status */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#007a87]/30 bg-[#007a87] text-white">
            <Monitor className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-sm font-bold text-slate-900">
                TIA Portal · WinCC Basic — {devName}
              </h2>
              <span className="hidden text-xs text-slate-400 sm:inline">/</span>
              <span
                className="hidden font-mono-tech text-xs font-semibold text-slate-600 sm:inline"
                dir="ltr"
              >
                KTP700 Basic PN (F1–F8)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-600">
              <span className={isPowered ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>
                {isPowered ? 'تغذية 24V DC متصل' : '24V DC مفصول'}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  isOnline
                    ? isCpuRun
                      ? 'font-semibold text-[#007a87]'
                      : 'font-semibold text-amber-700'
                    : 'font-semibold text-rose-700'
                }
              >
                {isOnline ? (isCpuRun ? 'PROFINET متصل (PLC RUN)' : 'PROFINET متصل (PLC STOP)') : 'PROFINET غير متصل'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tech text-slate-500" dir="ltr">
                {project.name}
              </span>
            </div>
          </div>
        </div>

        {/* Center / Right: Authentic WinCC Engineering Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5">
          {mode === 'designer' && (
            <>
              <div className="flex items-center rounded border border-slate-300 bg-slate-50">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={undoStack.length === 0}
                  title="تراجع (Ctrl+Z)"
                  className="flex h-8 w-8 items-center justify-center text-slate-700 hover:bg-slate-200 disabled:opacity-35"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={redoStack.length === 0}
                  title="إعادة (Ctrl+Y)"
                  className="flex h-8 w-8 items-center justify-center border-r border-slate-300 text-slate-700 hover:bg-slate-200 disabled:opacity-35"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleCompile}
                className={`flex h-8 items-center gap-1.5 whitespace-nowrap rounded border px-2.5 text-xs font-semibold transition ${
                  errorCount > 0
                    ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                    : warningCount > 0
                      ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {errorCount > 0 ? (
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                ) : warningCount > 0 ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                )}
                <span>فحص (Compile)</span>
                {(errorCount > 0 || warningCount > 0) && (
                  <span className="font-mono-tech text-[11px] font-bold tabular-nums">
                    ({errorCount}/{warningCount})
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadToHmi}
                className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded border border-[#007a87] bg-[#007a87] px-3 text-xs font-bold text-white hover:bg-[#006670]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>تحميل للشاشة</span>
              </button>

              <div className="hidden items-center rounded border border-slate-300 bg-white sm:flex">
                <button
                  type="button"
                  onClick={handleExportProject}
                  title="تصدير المشروع (.hmi.json)"
                  className="flex h-8 items-center gap-1 px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  <span>تصدير</span>
                </button>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  title="استيراد مشروع (.hmi.json)"
                  className="flex h-8 items-center gap-1 border-r border-slate-300 px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>استيراد</span>
                </button>
              </div>
            </>
          )}

          {/* Mode Segmented Control */}
          <div className="flex items-center rounded border border-slate-300 bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => {
                industrialAudio.playButtonClick();
                setMode('designer');
              }}
              className={`flex h-7 items-center gap-1.5 whitespace-nowrap rounded-[3px] px-2.5 text-xs font-bold transition ${
                mode === 'designer'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>برمجة WinCC</span>
            </button>
            <button
              type="button"
              onClick={() => {
                industrialAudio.playButtonClick();
                setMode('runtime');
              }}
              className={`flex h-7 items-center gap-1.5 whitespace-nowrap rounded-[3px] px-2.5 text-xs font-bold transition ${
                mode === 'runtime'
                  ? 'bg-[#007a87] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Play className="h-3.5 w-3.5" />
              <span>تشغيل Runtime</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-8 w-8 items-center justify-center rounded border border-slate-300 bg-white text-slate-600 hover:bg-rose-50 hover:text-rose-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Transient Feedback Strip */}
      {toastMsg && (
        <div
          className={`flex items-center justify-between border-b px-4 py-1.5 text-xs font-semibold ${
            toastMsg.tone === 'err'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : toastMsg.tone === 'warn'
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <span>{toastMsg.text}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-current opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Download to HMI Progress Modal (Authentic TIA Portal Transfer) */}
      {downloadingPct !== null && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/35 backdrop-blur-[1px]">
          <div className="w-full max-w-sm rounded border border-slate-300 bg-white p-4 shadow-xl">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-900">
              <span>Load preview — SIMATIC KTP700 Basic PN</span>
              <span className="font-mono-tech tabular-nums text-[#007a87]">{downloadingPct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-[2px] bg-slate-200">
              <div
                className="h-full bg-[#007a87] transition-all duration-200"
                style={{ width: `${downloadingPct}%` }}
              />
            </div>
            <div className="mt-2 text-[11px] text-slate-600">
              جاري نقل الشاشات وجدول التاجات عبر PROFINET وتشغيل Runtime...
            </div>
          </div>
        </div>
      )}

      {/* MAIN BODY: RUNTIME VIEW OR FULL WHITE TIA PORTAL WINCC STUDIO */}
      {mode === 'runtime' ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto bg-[#e9edf2] p-4 sm:p-6">
          {renderHardwareBezel('max-w-[780px]')}

          {/* Clean Unboxed Live PLC Watch Bar below Hardware Panel */}
          <div className="flex w-full max-w-[780px] flex-wrap items-center justify-between gap-2 rounded border border-slate-300 bg-white px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-3 font-mono-tech tabular-nums" dir="ltr">
              {(['Q0.0', 'Q0.1', 'Q0.2', 'Q0.3'] as const).map((q) => {
                const on = readHmiBitTag(device.s, out, q);
                return (
                  <span key={q} className={on ? 'font-bold text-emerald-700' : 'text-slate-500'}>
                    {q}={on ? '1' : '0'}
                  </span>
                );
              })}
              <span className="text-slate-300">|</span>
              <span className="font-semibold text-slate-700">
                HMI_SP={Math.round(readHmiNumTag(device.s, out, 'HMI_SP'))}%
              </span>
              <span className="font-semibold text-slate-700">
                AQ0={readHmiNumTag(device.s, out, 'AQ0').toFixed(1)}V
              </span>
              <span className="font-semibold text-slate-700">
                MW0={Math.round(readHmiNumTag(device.s, out, 'MW0'))}
              </span>
            </div>
            <div className="text-[11px] text-slate-500">
              يمكنك الضغط على الشاشة أو أزرار <span className="font-mono-tech font-bold text-slate-700">F1–F8</span> بالماوس أو الكيبورد
            </div>
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* TOP SPLIT: PROJECT TREE | WHITE WORKSPACE CANVAS | TOOLBOX */}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
            {/* RIGHT IN RTL (START): PROJECT TREE (شجرة المشروع) */}
            <aside className="flex w-full shrink-0 flex-col border-b border-slate-300 bg-white lg:w-[235px] lg:overflow-y-auto lg:border-b-0 lg:border-l">
              <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700">
                شجرة المشروع (Project Tree)
              </div>

              {/* Screens Tree */}
              <div className="border-b border-slate-200 p-2.5">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                    <FolderOpen className="h-3.5 w-3.5 text-[#007a87]" />
                    <span>الشاشات (Screens)</span>
                  </span>
                  <button
                    type="button"
                    onClick={addNewScreen}
                    title="إضافة شاشة جديدة"
                    className="flex items-center gap-0.5 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-700 hover:border-[#007a87] hover:text-[#007a87]"
                  >
                    <Plus className="h-3 w-3" />
                    <span>جديدة</span>
                  </button>
                </div>
                <div className="space-y-0.5">
                  {project.screens.map((sc) => {
                    const active = centerView === 'screen' && sc.id === screen.id;
                    return (
                      <div
                        key={sc.id}
                        className={`group flex items-center justify-between rounded-[3px] px-2 py-1 text-xs ${
                          active
                            ? 'bg-[#e6f4f5] font-bold text-[#005f69]'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            industrialAudio.playButtonClick();
                            setCenterView('screen');
                            onSwitchScreen(sc.id);
                            setSelectedWidgetId(null);
                            setSelectedFKey(null);
                          }}
                          className="flex min-w-0 flex-1 items-center gap-1.5 text-right"
                        >
                          <Monitor className="h-3.5 w-3.5 shrink-0 opacity-75" />
                          <span className="truncate font-mono-tech text-[11px]" dir="ltr">
                            {sc.name}
                          </span>
                        </button>
                        {project.screens.length > 1 && (
                          <button
                            type="button"
                            onClick={() => deleteScreenById(sc.id)}
                            title="حذف الشاشة"
                            className="opacity-0 transition group-hover:opacity-100 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* HMI System Views: Tags, Function Keys, Alarm Log */}
              <div className="border-b border-slate-200 p-2.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    industrialAudio.playButtonClick();
                    setCenterView('tags');
                  }}
                  className={`flex w-full items-center justify-between rounded-[3px] px-2 py-1.5 text-xs font-semibold ${
                    centerView === 'tags'
                      ? 'bg-[#e6f4f5] text-[#005f69]'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Table2 className="h-3.5 w-3.5 text-[#007a87]" />
                    <span>جدول التاجات (HMI Tags)</span>
                  </span>
                  <span className="font-mono-tech text-[10px] text-slate-500">
                    {HMI_BIT_TAG_OPTIONS.length + HMI_NUM_TAG_OPTIONS.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    industrialAudio.playButtonClick();
                    setCenterView('fkeys');
                    setSelectedWidgetId(null);
                    if (!selectedFKey) setSelectedFKey('F1');
                  }}
                  className={`flex w-full items-center justify-between rounded-[3px] px-2 py-1.5 text-xs font-semibold ${
                    centerView === 'fkeys'
                      ? 'bg-[#e6f4f5] text-[#005f69]'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Keyboard className="h-3.5 w-3.5 text-[#007a87]" />
                    <span>أزرار الشاشة (F1–F8)</span>
                  </span>
                  <span className="font-mono-tech text-[10px] text-slate-500">8</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    industrialAudio.playButtonClick();
                    setCenterView('alarms');
                  }}
                  className={`flex w-full items-center justify-between rounded-[3px] px-2 py-1.5 text-xs font-semibold ${
                    centerView === 'alarms'
                      ? 'bg-[#e6f4f5] text-[#005f69]'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Bell className="h-3.5 w-3.5 text-[#007a87]" />
                    <span>سجل الإنذارات (Alarms)</span>
                  </span>
                  {activeAlarmCount > 0 && (
                    <span className="font-mono-tech text-[10px] font-bold text-rose-700">
                      {activeAlarmCount}
                    </span>
                  )}
                </button>
              </div>

              {/* Siemens Standard Templates */}
              <div className="p-2.5">
                <div className="mb-1.5 text-[11px] font-bold text-slate-600">
                  قوالب سيمنز القياسية
                </div>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => applyTemplate('general')}
                    className="w-full rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-right text-[11px] font-semibold text-slate-700 hover:border-[#007a87] hover:bg-white"
                  >
                    لوحة تحكم 4 مخارج (I/O)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate('motor')}
                    className="w-full rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-right text-[11px] font-semibold text-slate-700 hover:border-[#007a87] hover:bg-white"
                  >
                    تحكم موتور وإنفرتر V20
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate('blank')}
                    className="w-full rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-right text-[11px] font-semibold text-slate-700 hover:border-[#007a87] hover:bg-white"
                  >
                    مشروع جديد فارغ
                  </button>
                </div>
              </div>
            </aside>

            {/* CENTER: WHITE ENGINEERING CANVAS OR TAG TABLE / F-KEYS / ALARMS */}
            <main className="flex min-w-0 flex-1 flex-col bg-[#f8fafc] lg:overflow-y-auto">
              {/* Document Tab Bar (Windows / TIA Portal Open Editors Bar) */}
              <div className="flex items-center justify-between border-b border-slate-300 bg-[#eef1f5] px-3 py-1">
                <div className="flex items-center gap-1 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setCenterView('screen')}
                    className={`whitespace-nowrap rounded-t border-x border-t px-3 py-1 text-xs font-bold ${
                      centerView === 'screen'
                        ? 'border-slate-300 bg-white text-slate-900'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="font-mono-tech" dir="ltr">
                      {screen.name}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCenterView('tags')}
                    className={`whitespace-nowrap rounded-t border-x border-t px-3 py-1 text-xs font-bold ${
                      centerView === 'tags'
                        ? 'border-slate-300 bg-white text-slate-900'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    HMI Tags
                  </button>
                  <button
                    type="button"
                    onClick={() => setCenterView('fkeys')}
                    className={`whitespace-nowrap rounded-t border-x border-t px-3 py-1 text-xs font-bold ${
                      centerView === 'fkeys'
                        ? 'border-slate-300 bg-white text-slate-900'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Function Keys (F1–F8)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCenterView('alarms')}
                    className={`whitespace-nowrap rounded-t border-x border-t px-3 py-1 text-xs font-bold ${
                      centerView === 'alarms'
                        ? 'border-slate-300 bg-white text-slate-900'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Alarms {activeAlarmCount > 0 ? `(${activeAlarmCount})` : ''}
                  </button>
                </div>
                <span className="hidden text-[11px] text-slate-500 xl:inline">
                  اسحب العنصر لتحريكه · اسحب المربع الأزرق بالزاوية لتغيير الحجم · اضغط F1–F8 لبرمجتها
                </span>
              </div>

              {centerView === 'screen' && (
                <div className="flex flex-1 flex-col items-center justify-center bg-white p-3 sm:p-5">
                  {renderHardwareBezel('max-w-[660px]')}
                </div>
              )}

              {centerView === 'tags' && (
                <div className="flex flex-1 flex-col bg-white p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="relative w-full max-w-xs">
                      <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={tagSearch}
                        onChange={(e) => setTagSearch(e.target.value)}
                        placeholder="ابحث باسم التاج (I2.0, MW0, HMI_5...)"
                        className="h-8 w-full rounded border border-slate-300 bg-white pr-8 pl-2 text-xs text-slate-900 focus:border-[#007a87] focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1 rounded border border-slate-300 bg-slate-100 p-0.5 text-xs">
                      {(
                        [
                          ['all', 'الكل'],
                          ['bit', 'Bool (بت)'],
                          ['num', 'Int / Real (أرقام)'],
                        ] as const
                      ).map(([k, lbl]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setTagFilter(k)}
                          className={`rounded-[3px] px-2.5 py-1 font-semibold ${
                            tagFilter === k
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 overflow-auto rounded border border-slate-200">
                    <table className="w-full border-collapse text-right text-xs">
                      <thead className="sticky top-0 bg-slate-100 text-[11px] font-bold text-slate-700">
                        <tr className="border-b border-slate-200">
                          <th className="px-3 py-2">عنوان PLC (Tag)</th>
                          <th className="px-3 py-2">النوع</th>
                          <th className="px-3 py-2">المجموعة</th>
                          <th className="px-3 py-2">الوصف</th>
                          <th className="px-3 py-2">الصلاحية</th>
                          <th className="px-3 py-2">القيمة الحالية</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {tagTableRows.map((row) => (
                          <tr key={row.tag} className="hover:bg-slate-50">
                            <td className="px-3 py-1.5 font-mono-tech font-bold text-slate-900" dir="ltr">
                              {row.tag}
                            </td>
                            <td className="px-3 py-1.5 font-mono-tech text-slate-600" dir="ltr">
                              {row.type}
                            </td>
                            <td className="px-3 py-1.5 text-slate-600">{row.group}</td>
                            <td className="px-3 py-1.5 text-slate-700">{row.desc}</td>
                            <td className="px-3 py-1.5">
                              <span
                                className={
                                  row.writable
                                    ? 'font-semibold text-[#007a87]'
                                    : 'text-slate-500'
                                }
                              >
                                {row.writable ? 'قراءة وكتابة' : 'قراءة فقط'}
                              </span>
                            </td>
                            <td
                              className={`px-3 py-1.5 font-mono-tech font-bold tabular-nums ${
                                row.isTrue ? 'text-emerald-700' : 'text-slate-700'
                              }`}
                              dir="ltr"
                            >
                              {row.liveValue}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {centerView === 'fkeys' && (
                <div className="flex flex-1 flex-col bg-white p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        برمجة الأزرار الفعلية الثمانية (F1–F8) — الشاشة الحالية: {screen.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        الأزرار من بره على جسم الشاشة تبقى نظيفة طبق الأصل، وهنا تختار وظيفة كل زر (عام Global على كل الشاشات أو محلي Local للشاشة دي بس).
                      </p>
                    </div>
                  </div>

                  <div className="overflow-auto rounded border border-slate-200">
                    <table className="w-full border-collapse text-right text-xs">
                      <thead className="bg-slate-100 text-[11px] font-bold text-slate-700">
                        <tr className="border-b border-slate-200">
                          <th className="px-3 py-2">الزر</th>
                          <th className="px-3 py-2">النطاق (Scope)</th>
                          <th className="px-3 py-2">الوظيفة (Event)</th>
                          <th className="px-3 py-2">الهدف / التاج</th>
                          <th className="px-3 py-2">الاسم الداخلي</th>
                          <th className="px-3 py-2">حماية</th>
                          <th className="px-3 py-2">تعديل</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {HMI_FKEY_ORDER.map((fkKey) => {
                          const { config, isLocal } = resolveEffectiveFKey(project, screen, fkKey);
                          const targetScr =
                            config.action === 'screen'
                              ? project.screens.find((s) => s.id === config.targetScreenId)?.name || '—'
                              : config.tag || '—';
                          return (
                            <tr
                              key={fkKey}
                              onClick={() => {
                                setSelectedWidgetId(null);
                                setSelectedFKey(fkKey);
                                setInspectorTab('properties');
                              }}
                              className={`cursor-pointer ${
                                selectedFKey === fkKey ? 'bg-[#e6f4f5]' : 'hover:bg-slate-50'
                              }`}
                            >
                              <td className="px-3 py-2 font-mono-tech font-bold text-slate-900">
                                {fkKey}
                              </td>
                              <td className="px-3 py-2 font-semibold text-slate-700">
                                {isLocal ? 'Local (هذه الشاشة)' : 'Global (كل الشاشات)'}
                              </td>
                              <td className="px-3 py-2 font-mono-tech text-slate-700" dir="ltr">
                                {config.action}
                              </td>
                              <td className="px-3 py-2 font-mono-tech font-semibold text-[#007a87]" dir="ltr">
                                {config.action === 'none' ? '—' : targetScr}
                              </td>
                              <td className="px-3 py-2 text-slate-700">{config.label || '—'}</td>
                              <td className="px-3 py-2 text-slate-600">
                                {config.passcode ? 'محمي بكلمة سر' : 'مفتوح'}
                              </td>
                              <td className="px-3 py-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedWidgetId(null);
                                    setSelectedFKey(fkKey);
                                    setInspectorTab('properties');
                                  }}
                                  className="text-xs font-bold text-[#007a87] hover:underline"
                                >
                                  خصائص
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {centerView === 'alarms' && (
                <div className="flex flex-1 flex-col bg-white p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        سجل الإنذارات والأعطال (WinCC Alarm Buffer)
                      </h3>
                      <p className="text-xs text-slate-500">
                        يعرض الإنذارات النشطة من عناصر Alarm View المرتبطة بالـ PLC مع وقت الحدوث وحالة التأكيد (ACK).
                      </p>
                    </div>
                    {alarmLog.length > 0 && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            industrialAudio.playButtonClick();
                            setAlarmLog((prev) => prev.map((a) => ({ ...a, acked: true })));
                          }}
                          className="rounded border border-[#007a87] bg-[#007a87] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#006670]"
                        >
                          تأكيد الكل (ACK All)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setAlarmLog((prev) => prev.filter((a) => a.active))
                          }
                          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          مسح المنتهي
                        </button>
                      </div>
                    )}
                  </div>

                  {alarmLog.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center rounded border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                      لا توجد إنذارات مسجلة حالياً. عند تفعيل أي تاج مربوط بـ Alarm View في وضع التشغيل سيظهر هنا بالوقت والتاريخ.
                    </div>
                  ) : (
                    <div className="overflow-auto rounded border border-slate-200">
                      <table className="w-full border-collapse text-right text-xs">
                        <thead className="bg-slate-100 text-[11px] font-bold text-slate-700">
                          <tr className="border-b border-slate-200">
                            <th className="px-3 py-2">الوقت</th>
                            <th className="px-3 py-2">التاج</th>
                            <th className="px-3 py-2">نص الإنذار</th>
                            <th className="px-3 py-2">الشاشة</th>
                            <th className="px-3 py-2">الحالة</th>
                            <th className="px-3 py-2">إجراء</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {alarmLog.map((a) => (
                            <tr
                              key={a.id}
                              className={a.active ? 'bg-rose-50/70' : 'bg-white'}
                            >
                              <td className="px-3 py-2 font-mono-tech tabular-nums text-slate-600" dir="ltr">
                                {a.time}
                              </td>
                              <td className="px-3 py-2 font-mono-tech font-bold text-slate-900" dir="ltr">
                                {a.tag}
                              </td>
                              <td className="px-3 py-2 font-semibold text-slate-800">{a.text}</td>
                              <td className="px-3 py-2 font-mono-tech text-slate-600" dir="ltr">
                                {a.screenName}
                              </td>
                              <td className="px-3 py-2 font-bold">
                                <span
                                  className={
                                    a.active
                                      ? 'text-rose-700'
                                      : a.acked
                                        ? 'text-emerald-700'
                                        : 'text-amber-700'
                                  }
                                >
                                  {a.active ? 'نشط (Incoming)' : a.acked ? 'مؤكد (ACK)' : 'منتهي (Outgoing)'}
                                </span>
                              </td>
                              <td className="px-3 py-2">
                                {!a.acked && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAlarmLog((prev) =>
                                        prev.map((item) =>
                                          item.id === a.id ? { ...item, acked: true } : item,
                                        ),
                                      )
                                    }
                                    className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:border-[#007a87]"
                                  >
                                    ACK
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </main>

            {/* LEFT IN RTL (END): WINCC BASIC TOOLBOX (صندوق الأدوات) */}
            <aside className="flex w-full shrink-0 flex-col border-t border-slate-300 bg-white lg:w-[215px] lg:overflow-y-auto lg:border-r lg:border-t-0">
              <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700">
                صندوق الأدوات (Toolbox)
              </div>

              <div className="space-y-3 p-2.5">
                <div>
                  <div className="mb-1.5 text-[11px] font-bold text-slate-500">
                    عناصر أساسية (Basic Objects)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => addWidget('text')}
                      className="flex flex-col items-center gap-1 rounded border border-slate-200 bg-slate-50 p-2 text-[11px] font-semibold text-slate-800 hover:border-[#007a87] hover:bg-[#e6f4f5]/50"
                    >
                      <span className="font-serif text-sm font-black text-[#007a87]">Aa</span>
                      <span>نص ثابت</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => addWidget('graphic')}
                      className="flex flex-col items-center gap-1 rounded border border-slate-200 bg-slate-50 p-2 text-[11px] font-semibold text-slate-800 hover:border-[#007a87] hover:bg-[#e6f4f5]/50"
                    >
                      <SiemensSvgIcon icon="motor" color="#007a87" className="h-4 w-4" />
                      <span>رمز معدة</span>
                    </button>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-[11px] font-bold text-slate-500">
                    أدوات التحكم (Elements)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['button', 'زر لمس', 'play'],
                        ['switch', 'مفتاح ON/OFF', 'power'],
                        ['io_field', 'خانة أرقام', 'target_bars'],
                        ['lamp', 'لمبة بيان', 'lamp'],
                        ['bar', 'مقياس بار', 'up'],
                      ] as Array<[WorkshopHmiWidgetKind, string, WorkshopHmiIconId]>
                    ).map(([kind, label, ic]) => (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => addWidget(kind)}
                        className="flex flex-col items-center gap-1 rounded border border-slate-200 bg-slate-50 p-2 text-[11px] font-semibold text-slate-800 hover:border-[#007a87] hover:bg-[#e6f4f5]/50"
                      >
                        <SiemensSvgIcon icon={ic} color="#007a87" className="h-4 w-4" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-[11px] font-bold text-slate-500">
                    عناصر مراقبة (Controls)
                  </div>
                  <button
                    type="button"
                    onClick={() => addWidget('alarm_banner')}
                    className="flex w-full items-center justify-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-2 text-[11px] font-semibold text-slate-800 hover:border-rose-400 hover:bg-rose-50"
                  >
                    <SiemensSvgIcon icon="alarm" color="#b91c1c" className="h-4 w-4" />
                    <span>شريط إنذار (Alarm View)</span>
                  </button>
                </div>
              </div>
            </aside>
          </div>

          {/* BOTTOM WINDOWS INSPECTOR: PROPERTIES & COMPILE DIAGNOSTICS */}
          <section className="flex h-[225px] shrink-0 flex-col border-t border-slate-300 bg-white sm:h-[235px]">
            {/* Bottom Panel Header Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#eef1f5] px-3">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setInspectorTab('properties')}
                  className={`flex items-center gap-1.5 border-b-2 px-3 py-1.5 text-xs font-bold ${
                    inspectorTab === 'properties'
                      ? 'border-[#007a87] bg-white text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Sliders className="h-3.5 w-3.5" />
                  <span>
                    الخصائص:{' '}
                    {selectedWidget
                      ? selectedWidget.label || selectedWidget.kind
                      : selectedFKey
                        ? `المفتاح الفعلي ${selectedFKey}`
                        : `إعدادات الشاشة (${screen.name})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectorTab('diagnostics')}
                  className={`flex items-center gap-1.5 border-b-2 px-3 py-1.5 text-xs font-bold ${
                    inspectorTab === 'diagnostics'
                      ? 'border-[#007a87] bg-white text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span>نتائج الفحص (Info / Compile)</span>
                  <span
                    className={`font-mono-tech text-[11px] ${
                      errorCount > 0
                        ? 'text-rose-700'
                        : warningCount > 0
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    ({errorCount} خطأ · {warningCount} تحذير)
                  </span>
                </button>
              </div>

              {inspectorTab === 'properties' && selectedWidget && (
                <div className="flex items-center gap-1 py-1">
                  {(
                    [
                      ['general', 'عام'],
                      ...(selectedWidget.kind === 'button' ? ([['events', 'الأحداث']] as const) : []),
                      ['animations', 'الظهور والوميض'],
                      ...(selectedWidget.kind === 'button' ||
                      selectedWidget.kind === 'switch' ||
                      selectedWidget.kind === 'io_field'
                        ? ([['security', 'الصلاحيات']] as const)
                        : []),
                      ['layout', 'المكان والحجم'],
                    ] as Array<[PropSubTab, string]>
                  ).map(([sub, lbl]) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setPropSubTab(sub)}
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                        propSubTab === sub
                          ? 'bg-[#007a87] text-white'
                          : 'bg-white text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => duplicateWidget(selectedWidget)}
                    title="نسخ العنصر"
                    className="mr-1 rounded border border-slate-300 bg-white p-1 text-slate-700 hover:bg-slate-100"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteWidget(selectedWidget.id)}
                    title="حذف العنصر"
                    className="rounded border border-rose-200 bg-rose-50 p-1 text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {inspectorTab === 'diagnostics' && compileIssues.some((i) => i.fixable) && (
                <button
                  type="button"
                  onClick={handleAutoFix}
                  className="my-1 rounded border border-[#007a87] bg-[#007a87] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#006670]"
                >
                  إصلاح تلقائي للأخطاء
                </button>
              )}
            </div>

            {/* Bottom Panel Content */}
            <div className="flex-1 overflow-y-auto p-3">
              {inspectorTab === 'diagnostics' ? (
                compileIssues.length === 0 ? (
                  <div className="flex h-full items-center justify-center gap-2 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>المشروع سليم تماماً — 0 أخطاء، 0 تحذيرات. جاهز للتحميل على شاشة KTP700.</span>
                  </div>
                ) : (
                  <table className="w-full border-collapse text-right text-xs">
                    <thead className="bg-slate-50 text-[11px] font-bold text-slate-600">
                      <tr className="border-b border-slate-200">
                        <th className="px-2 py-1">النوع</th>
                        <th className="px-2 py-1">الموقع</th>
                        <th className="px-2 py-1">الوصف</th>
                        <th className="px-2 py-1">انتقال</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {compileIssues.map((iss) => (
                        <tr
                          key={iss.id}
                          onClick={() => jumpToIssue(iss)}
                          className="cursor-pointer hover:bg-slate-50"
                        >
                          <td className="px-2 py-1.5 font-bold">
                            <span
                              className={
                                iss.severity === 'error' ? 'text-rose-700' : 'text-amber-700'
                              }
                            >
                              {iss.severity === 'error' ? 'خطأ' : 'تحذير'}
                            </span>
                          </td>
                          <td className="px-2 py-1.5 font-mono-tech text-slate-700" dir="ltr">
                            {iss.location}
                          </td>
                          <td className="px-2 py-1.5 text-slate-800">{iss.message}</td>
                          <td className="px-2 py-1.5 font-bold text-[#007a87]">تحديد ←</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              ) : selectedWidget ? (
                /* SELECTED WIDGET PROPERTIES */
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {propSubTab === 'general' && (
                    <>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-slate-600">
                          النص (Text)
                        </label>
                        <input
                          type="text"
                          value={selectedWidget.label}
                          onChange={(e) =>
                            updateWidget(selectedWidget.id, { label: e.target.value.slice(0, 28) })
                          }
                          className="h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-900 focus:border-[#007a87] focus:outline-none"
                        />
                      </div>

                      {/* Tag Selector tailored to widget type */}
                      {selectedWidget.kind === 'button' && selectedWidget.action === 'screen' ? (
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            الشاشة المطلوب فتحها (ActivateScreen)
                          </label>
                          <select
                            value={selectedWidget.targetScreenId || project.screens[0].id}
                            onChange={(e) =>
                              updateWidget(selectedWidget.id, { targetScreenId: e.target.value })
                            }
                            className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs font-semibold text-slate-900"
                            dir="ltr"
                          >
                            {project.screens.map((sc) => (
                              <option key={sc.id} value={sc.id}>
                                {sc.name} — {sc.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : selectedWidget.kind === 'button' || selectedWidget.kind === 'switch' ? (
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            تاج الكتابة في الـ PLC (Writable Bit)
                          </label>
                          <select
                            value={selectedWidget.tag || 'HMI_1'}
                            onChange={(e) =>
                              updateWidget(selectedWidget.id, { tag: e.target.value })
                            }
                            className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs font-semibold text-slate-900"
                            dir="ltr"
                          >
                            {HMI_WRITABLE_BIT_TAGS.map((t) => (
                              <option key={t.tag} value={t.tag}>
                                {t.tag} — {t.desc}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : selectedWidget.kind === 'io_field' || selectedWidget.kind === 'bar' ? (
                        <>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-slate-600">
                              التاج الرقمي (PLC Word / Analog)
                            </label>
                            <select
                              value={selectedWidget.tag || 'MW0'}
                              onChange={(e) => {
                                const nextTag = e.target.value;
                                const meta = HMI_NUM_TAG_OPTIONS.find((t) => t.tag === nextTag);
                                updateWidget(selectedWidget.id, {
                                  tag: nextTag,
                                  ioMode: meta && !meta.writable ? 'output' : selectedWidget.ioMode,
                                });
                              }}
                              className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs font-semibold text-slate-900"
                              dir="ltr"
                            >
                              {HMI_NUM_TAG_OPTIONS.map((t) => (
                                <option key={t.tag} value={t.tag}>
                                  {t.tag} — {t.desc} {t.writable ? '' : '(قراءة فقط)'}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5">
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                Min
                              </label>
                              <input
                                type="number"
                                value={selectedWidget.min ?? 0}
                                onChange={(e) =>
                                  updateWidget(selectedWidget.id, { min: Number(e.target.value) })
                                }
                                className="h-8 w-full rounded border border-slate-300 bg-white px-1.5 font-mono-tech text-xs text-slate-900"
                                dir="ltr"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                Max
                              </label>
                              <input
                                type="number"
                                value={selectedWidget.max ?? 100}
                                onChange={(e) =>
                                  updateWidget(selectedWidget.id, { max: Number(e.target.value) })
                                }
                                className="h-8 w-full rounded border border-slate-300 bg-white px-1.5 font-mono-tech text-xs text-slate-900"
                                dir="ltr"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                الوحدة
                              </label>
                              <input
                                type="text"
                                value={selectedWidget.unit || ''}
                                onChange={(e) =>
                                  updateWidget(selectedWidget.id, {
                                    unit: e.target.value.slice(0, 5),
                                  })
                                }
                                placeholder="%, V, s"
                                className="h-8 w-full rounded border border-slate-300 bg-white px-1.5 font-mono-tech text-xs text-slate-900"
                                dir="ltr"
                              />
                            </div>
                          </div>

                          {selectedWidget.kind === 'io_field' && (
                            <div className="grid grid-cols-2 gap-1.5">
                              <div>
                                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                  Mode
                                </label>
                                <select
                                  value={selectedWidget.ioMode || 'input_output'}
                                  onChange={(e) =>
                                    updateWidget(selectedWidget.id, {
                                      ioMode: e.target.value as 'input_output' | 'output',
                                    })
                                  }
                                  className="h-8 w-full rounded border border-slate-300 bg-white px-1.5 text-xs font-semibold text-slate-900"
                                >
                                  <option value="input_output">Input/Output</option>
                                  <option value="output">Output فقط</option>
                                </select>
                              </div>
                              <div>
                                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                  عشري
                                </label>
                                <select
                                  value={selectedWidget.decimals ?? 0}
                                  onChange={(e) =>
                                    updateWidget(selectedWidget.id, {
                                      decimals: Number(e.target.value),
                                    })
                                  }
                                  className="h-8 w-full rounded border border-slate-300 bg-white px-1.5 font-mono-tech text-xs text-slate-900"
                                  dir="ltr"
                                >
                                  <option value={0}>0 (123)</option>
                                  <option value={1}>1 (12.3)</option>
                                </select>
                              </div>
                            </div>
                          )}
                        </>
                      ) : selectedWidget.kind !== 'text' ? (
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            عنوان البت في الـ PLC (Bit Tag)
                          </label>
                          <select
                            value={selectedWidget.tag || 'Q0.0'}
                            onChange={(e) =>
                              updateWidget(selectedWidget.id, { tag: e.target.value })
                            }
                            className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs font-semibold text-slate-900"
                            dir="ltr"
                          >
                            {HMI_BIT_TAG_OPTIONS.map((t) => (
                              <option key={t.tag} value={t.tag}>
                                {t.tag} — {t.desc}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : null}

                      {/* Color Picker */}
                      {selectedWidget.kind !== 'io_field' && (
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            اللون الصناعي
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {(Object.keys(HMI_COLOR_STYLES) as WorkshopHmiColor[]).map((ck) => {
                              const st = HMI_COLOR_STYLES[ck];
                              const active = (selectedWidget.color || 'siemens_blue') === ck;
                              return (
                                <button
                                  key={ck}
                                  type="button"
                                  title={st.labelAr}
                                  onClick={() => updateWidget(selectedWidget.id, { color: ck })}
                                  className={`h-7 w-7 rounded border-2 ${
                                    active
                                      ? 'scale-105 border-slate-900 ring-2 ring-[#007a87]/40'
                                      : 'border-slate-300'
                                  }`}
                                  style={{ backgroundColor: st.bg }}
                                />
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Icon Picker for Button / Graphic */}
                      {(selectedWidget.kind === 'button' || selectedWidget.kind === 'graphic') && (
                        <div className="sm:col-span-2 lg:col-span-4">
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            أيقونة WinCC الصناعية
                          </label>
                          <div className="flex flex-wrap gap-1">
                            {SIEMENS_HMI_ICONS.map((ic) => {
                              const active = (selectedWidget.icon || 'none') === ic.id;
                              return (
                                <button
                                  key={ic.id}
                                  type="button"
                                  title={`${ic.labelAr} (${ic.labelEn})`}
                                  onClick={() => updateWidget(selectedWidget.id, { icon: ic.id })}
                                  className={`flex h-8 min-w-[34px] items-center justify-center rounded border px-1.5 text-[10px] font-bold ${
                                    active
                                      ? 'border-[#007a87] bg-[#e6f4f5] text-[#005f69]'
                                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400'
                                  }`}
                                >
                                  {ic.id === 'none' ? (
                                    'بدون'
                                  ) : (
                                    <SiemensSvgIcon
                                      icon={ic.id}
                                      color={active ? '#005f69' : '#334155'}
                                      className="h-4 w-4"
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {propSubTab === 'events' && selectedWidget.kind === 'button' && (
                    <>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-slate-600">
                          نوع الحدث عند الضغط (Event)
                        </label>
                        <select
                          value={selectedWidget.action || 'momentary'}
                          onChange={(e) => {
                            const nextAct = e.target.value as WorkshopHmiButtonAction;
                            updateWidget(selectedWidget.id, {
                              action: nextAct,
                              ...(nextAct === 'screen' && !selectedWidget.targetScreenId
                                ? { targetScreenId: project.screens[0]?.id }
                                : {}),
                              ...(nextAct !== 'screen' && !selectedWidget.tag
                                ? { tag: 'HMI_1' }
                                : {}),
                            });
                          }}
                          className="h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-900"
                        >
                          <option value="momentary">SetBitWhileKeyPressed (لحظي)</option>
                          <option value="toggle">InvertBit (تبديل ON/OFF)</option>
                          <option value="set">SetBit (= 1)</option>
                          <option value="reset">ResetBit (= 0)</option>
                          <option value="screen">ActivateScreen (فتح شاشة)</option>
                        </select>
                      </div>

                      {selectedWidget.action === 'screen' ? (
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            الشاشة الهدف
                          </label>
                          <select
                            value={selectedWidget.targetScreenId || project.screens[0].id}
                            onChange={(e) =>
                              updateWidget(selectedWidget.id, { targetScreenId: e.target.value })
                            }
                            className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs font-semibold text-slate-900"
                            dir="ltr"
                          >
                            {project.screens.map((sc) => (
                              <option key={sc.id} value={sc.id}>
                                {sc.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            التاج المستهدف
                          </label>
                          <select
                            value={selectedWidget.tag || 'HMI_1'}
                            onChange={(e) =>
                              updateWidget(selectedWidget.id, { tag: e.target.value })
                            }
                            className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs font-semibold text-slate-900"
                            dir="ltr"
                          >
                            {HMI_WRITABLE_BIT_TAGS.map((t) => (
                              <option key={t.tag} value={t.tag}>
                                {t.tag} — {t.desc}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </>
                  )}

                  {propSubTab === 'animations' && (
                    <>
                      <div>
                        <label className="mb-1 flex items-center gap-1 text-[11px] font-bold text-slate-600">
                          <Eye className="h-3.5 w-3.5 text-[#007a87]" />
                          <span>شرط الظهور (Visibility Tag)</span>
                        </label>
                        <select
                          value={selectedWidget.visibilityTag || ''}
                          onChange={(e) =>
                            updateWidget(selectedWidget.id, {
                              visibilityTag: e.target.value || undefined,
                            })
                          }
                          className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs text-slate-900"
                          dir="ltr"
                        >
                          <option value="">Always Visible (ظاهر دائماً)</option>
                          {HMI_BIT_TAG_OPTIONS.map((t) => (
                            <option key={t.tag} value={t.tag}>
                              {t.tag} — {t.desc}
                            </option>
                          ))}
                        </select>
                      </div>

                      {selectedWidget.visibilityTag && (
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            يظهر عندما يكون التاج
                          </label>
                          <select
                            value={selectedWidget.visibilityWhen || 'on'}
                            onChange={(e) =>
                              updateWidget(selectedWidget.id, {
                                visibilityWhen: e.target.value as 'on' | 'off',
                              })
                            }
                            className="h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-900"
                          >
                            <option value="on">1 (Active / ON)</option>
                            <option value="off">0 (Inactive / OFF)</option>
                          </select>
                        </div>
                      )}

                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-slate-600">
                          تاج الوميض (Flashing Tag)
                        </label>
                        <select
                          value={selectedWidget.flashTag || ''}
                          onChange={(e) =>
                            updateWidget(selectedWidget.id, {
                              flashTag: e.target.value || undefined,
                            })
                          }
                          className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs text-slate-900"
                          dir="ltr"
                        >
                          <option value="">بدون وميض إضافي</option>
                          {HMI_BIT_TAG_OPTIONS.map((t) => (
                            <option key={t.tag} value={t.tag}>
                              {t.tag} — {t.desc}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-end">
                        <label className="flex h-8 cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={Boolean(selectedWidget.blink)}
                            onChange={(e) =>
                              updateWidget(selectedWidget.id, { blink: e.target.checked })
                            }
                            className="h-4 w-4 accent-[#007a87]"
                          />
                          <span>وميض تلقائي عند التفعيل (Blink)</span>
                        </label>
                      </div>
                    </>
                  )}

                  {propSubTab === 'security' && (
                    <div className="sm:col-span-2">
                      <label className="mb-1 flex items-center gap-1 text-[11px] font-bold text-slate-600">
                        <Lock className="h-3.5 w-3.5 text-[#007a87]" />
                        <span>كلمة مرور التشغيل (Runtime Authorization Passcode)</span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={selectedWidget.passcode || ''}
                        onChange={(e) =>
                          updateWidget(selectedWidget.id, {
                            passcode: e.target.value.replace(/[^0-9]/g, '').slice(0, 6) || undefined,
                          })
                        }
                        placeholder="اتركه فارغاً بدون حماية (مثلاً: 1234)"
                        className="h-8 w-full max-w-xs rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs font-semibold text-slate-900"
                        dir="ltr"
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        عند إدخال رقم سري هنا، تطلب الشاشة إدخال الرقم عبر لوحة أرقام سيمنز قبل تنفيذ الأمر أو تعديل القيمة.
                      </p>
                    </div>
                  )}

                  {propSubTab === 'layout' && (
                    <>
                      {(
                        [
                          ['x', 'العمود X (0..11)', 0, 12 - selectedWidget.w],
                          ['y', 'الصف Y (0..7)', 0, 8 - selectedWidget.h],
                          ['w', 'العرض W (1..12)', 1, 12],
                          ['h', 'الارتفاع H (1..8)', 1, 8],
                        ] as const
                      ).map(([field, label, min, max]) => (
                        <div key={field}>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            {label}
                          </label>
                          <input
                            type="number"
                            min={min}
                            max={max}
                            value={selectedWidget[field]}
                            onChange={(e) =>
                              updateWidget(selectedWidget.id, { [field]: Number(e.target.value) })
                            }
                            className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs font-bold text-slate-900"
                            dir="ltr"
                          />
                        </div>
                      ))}
                    </>
                  )}
                </div>
              ) : selectedFKey && resolvedSelectedFKey ? (
                /* PHYSICAL F1..F8 HARDWARE KEY INSPECTOR (GLOBAL OR LOCAL PER-SCREEN) */
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      نطاق البرمجة ({selectedFKey})
                    </label>
                    <select
                      value={resolvedSelectedFKey.isLocal ? 'local' : 'global'}
                      onChange={(e) => toggleLocalFKey(selectedFKey, e.target.value === 'local')}
                      className="h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-900"
                    >
                      <option value="global">Global (كل الشاشات)</option>
                      <option value="local">Local ({screen.name} فقط)</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      وظيفة الزر (Event)
                    </label>
                    <select
                      value={resolvedSelectedFKey.config.action}
                      onChange={(e) => {
                        const act = e.target.value as WorkshopHmiFKeyConfig['action'];
                        if (resolvedSelectedFKey.isLocal) {
                          updateLocalFKey(selectedFKey, { action: act });
                        } else {
                          updateGlobalFKey(selectedFKey, { action: act });
                        }
                      }}
                      className="h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-900"
                    >
                      <option value="none">غير مفعّل (None)</option>
                      <option value="screen">فتح شاشة (ActivateScreen)</option>
                      <option value="momentary">لحظي (Press=1 / Release=0)</option>
                      <option value="toggle">تبديل (InvertBit)</option>
                      <option value="set">تشغيل (SetBit)</option>
                      <option value="reset">تصفير (ResetBit)</option>
                    </select>
                  </div>

                  {resolvedSelectedFKey.config.action === 'screen' ? (
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        الشاشة المطلوبة
                      </label>
                      <select
                        value={resolvedSelectedFKey.config.targetScreenId || project.screens[0].id}
                        onChange={(e) =>
                          resolvedSelectedFKey.isLocal
                            ? updateLocalFKey(selectedFKey, { targetScreenId: e.target.value })
                            : updateGlobalFKey(selectedFKey, { targetScreenId: e.target.value })
                        }
                        className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs font-semibold text-slate-900"
                        dir="ltr"
                      >
                        {project.screens.map((sc) => (
                          <option key={sc.id} value={sc.id}>
                            {sc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : resolvedSelectedFKey.config.action !== 'none' ? (
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        تاج الـ PLC (Writable Bit)
                      </label>
                      <select
                        value={resolvedSelectedFKey.config.tag || `HMI_${HMI_FKEY_ORDER.indexOf(selectedFKey) + 1}`}
                        onChange={(e) =>
                          resolvedSelectedFKey.isLocal
                            ? updateLocalFKey(selectedFKey, { tag: e.target.value })
                            : updateGlobalFKey(selectedFKey, { tag: e.target.value })
                        }
                        className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs font-semibold text-slate-900"
                        dir="ltr"
                      >
                        {HMI_WRITABLE_BIT_TAGS.map((t) => (
                          <option key={t.tag} value={t.tag}>
                            {t.tag} — {t.desc}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="flex items-end text-[11px] text-slate-500">
                      اختر وظيفة للزر {selectedFKey} لتفعيله في Runtime.
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      الاسم الداخلي (للـ Soft-Key Bar)
                    </label>
                    <input
                      type="text"
                      value={resolvedSelectedFKey.config.label}
                      onChange={(e) => {
                        const val = e.target.value.slice(0, 10);
                        if (resolvedSelectedFKey.isLocal) {
                          updateLocalFKey(selectedFKey, { label: val });
                        } else {
                          updateGlobalFKey(selectedFKey, { label: val });
                        }
                      }}
                      placeholder="اختياري (لا يظهر على البلاستيك)"
                      className="h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      رقم سري (اختياري)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={resolvedSelectedFKey.config.passcode || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 6) || undefined;
                        if (resolvedSelectedFKey.isLocal) {
                          updateLocalFKey(selectedFKey, { passcode: val });
                        } else {
                          updateGlobalFKey(selectedFKey, { passcode: val });
                        }
                      }}
                      placeholder="بدون حماية"
                      className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs text-slate-900"
                      dir="ltr"
                    />
                  </div>
                </div>
              ) : (
                /* ACTIVE SCREEN PROPERTIES */
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      اسم الشاشة (Screen Name)
                    </label>
                    <input
                      type="text"
                      value={screen.name}
                      onChange={(e) =>
                        mutateScreen((sc) => ({ ...sc, name: e.target.value.slice(0, 20) }))
                      }
                      className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tech text-xs font-bold text-slate-900"
                      dir="ltr"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      عنوان الشريط العلوي للـ LCD
                    </label>
                    <input
                      type="text"
                      value={screen.title}
                      onChange={(e) =>
                        mutateScreen((sc) => ({ ...sc, title: e.target.value.slice(0, 34) }))
                      }
                      className="h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      خلفية شاشة الـ LCD
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        Object.keys(HMI_BG_STYLES) as Array<
                          NonNullable<WorkshopHmiScreen['bgStyle']>
                        >
                      ).map((k) => {
                        const st = HMI_BG_STYLES[k];
                        const active = (screen.bgStyle || 'wincc_ice') === k;
                        return (
                          <button
                            key={k}
                            type="button"
                            title={st.labelAr}
                            onClick={() => mutateScreen((sc) => ({ ...sc, bgStyle: k }))}
                            className={`flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] font-semibold ${
                              active
                                ? 'border-[#007a87] bg-[#e6f4f5] text-[#005f69]'
                                : 'border-slate-300 bg-white text-slate-700'
                            }`}
                          >
                            <span
                              className="h-3.5 w-3.5 rounded-[2px] border border-slate-400"
                              style={{ backgroundColor: st.bg }}
                            />
                            <span>{st.labelAr.split(' ')[0]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-2">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(screen.showSoftKeyBar)}
                        onChange={(e) =>
                          mutateScreen((sc) => ({ ...sc, showSoftKeyBar: e.target.checked }))
                        }
                        className="h-4 w-4 accent-[#007a87]"
                      />
                      <span>إظهار شريط مسميات F1–F8 داخل الـ LCD</span>
                    </label>
                    <div className="text-[11px] text-slate-500">
                      ملاحظة: الأزرار الفيزيائية F1–F8 على جسم الشاشة تبقى نظيفة دائماً بدون كتابة خارجية.
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
