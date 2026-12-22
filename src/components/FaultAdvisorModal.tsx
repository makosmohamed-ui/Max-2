import React, { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Loader2,
  MessageSquareText,
  RotateCcw,
  SendHorizontal,
  WifiOff,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { sanitizeFocusTarget, sanitizeSimFault } from '../data/kooshaFaultKnowledge';
import { diagnoseOffline } from '../engine/faultAdvisorOffline';
import type {
  AdvisorFocusTarget,
  AdvisorHistoryItem,
  AdvisorReply,
  AdvisorSimFault,
  AdvisorSimSnapshot,
} from '../types/faultAdvisor';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  reply?: AdvisorReply;
  apiError?: {
    message: string;
    originalPrompt: string;
  };
}

export interface FaultAdvisorModalProps {
  open: boolean;
  onClose: () => void;
  getSnapshot: () => AdvisorSimSnapshot;
  onFocusPart: (target: AdvisorFocusTarget) => void;
  onSimulateFault: (simFault: AdvisorSimFault) => void;
}

const WELCOME_MSG: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'اكتب المشكلة أو اللي شايفه على لوحة كاروسيل كوشا (لمبات، كونتاكتور K1، إنفرتر V20، شاشة KTP400، ستيشن، أو الموتور) وهقولك الأسباب المحتملة وتفحص إيه بالترتيب.',
};

const LIKELIHOOD_META: Record<
  'high' | 'medium' | 'low',
  { label: string; cls: string }
> = {
  high: {
    label: 'احتمال عالي',
    cls: 'border-rose-400/35 bg-rose-500/12 text-rose-200',
  },
  medium: {
    label: 'احتمال متوسط',
    cls: 'border-amber-400/35 bg-amber-500/12 text-amber-200',
  },
  low: {
    label: 'احتمال أقل',
    cls: 'border-slate-500/35 bg-slate-500/12 text-slate-300',
  },
};

function summarizeReplyForHistory(reply: AdvisorReply): string {
  const titles = reply.causes.map((c) => c.title).join(' | ');
  const fu = reply.followUp ? ` | سؤال: ${reply.followUp.question}` : '';
  return `${reply.summary}${titles ? ` (${titles})` : ''}${fu}`.slice(0, 900);
}

const CHAT_STORAGE_KEY = 'maxpower_fault_chat_v1';

function loadSavedMessages(): ChatMessage[] {
  try {
    const raw = window.sessionStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [WELCOME_MSG];
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      const clean = (parsed as ChatMessage[]).filter((m) => !m.apiError);
      return clean.length > 0 ? clean : [WELCOME_MSG];
    }
  } catch {
    // Ignore storage errors
  }
  return [WELCOME_MSG];
}

export const FaultAdvisorModal: React.FC<FaultAdvisorModalProps> = ({
  open,
  onClose,
  getSnapshot,
  onFocusPart,
  onSimulateFault,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(loadSavedMessages);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOfflineMode(false);
    const onOffline = () => setIsOfflineMode(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(t);
    };
  }, [open, onClose]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, loading, open]);

  useEffect(() => () => abortRef.current?.abort(), []);

  if (!open) return null;

  const buildHistory = (msgs: ChatMessage[]): AdvisorHistoryItem[] =>
    msgs
      .filter((m) => m.id !== 'welcome' && !m.apiError)
      .slice(-12)
      .map((m) => ({
        role: m.role,
        text: m.reply ? summarizeReplyForHistory(m.reply) : m.text,
      }));

  const runOfflineFallback = (
    promptText: string,
    baseMsgs: ChatMessage[],
    replaceId?: string,
  ) => {
    const snapshot = getSnapshot();
    const reply = diagnoseOffline(promptText, buildHistory(baseMsgs), snapshot);
    const botMsg: ChatMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: reply.summary,
      reply,
    };
    setMessages((prev) =>
      replaceId
        ? prev.map((m) => (m.id === replaceId ? botMsg : m))
        : [...prev, botMsg],
    );
  };

  const handleSend = async (explicitText?: string) => {
    const text = (explicitText ?? draft).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };

    const nextBase = [...messages, userMsg];
    setMessages(nextBase);
    if (!explicitText) setDraft('');

    // True offline: immediately use local Koosha troubleshooting engine
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOfflineMode(true);
      runOfflineFallback(text, messages);
      return;
    }

    setLoading(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const snapshot = getSnapshot();
      const historyPayload = buildHistory(nextBase);
      const res = await fetch('/api/fault-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: historyPayload, snapshot }),
        signal: controller.signal,
      });

      if (!res.ok) {
        let serverMsg = 'تعذر الوصول لمساعد الذكاء الاصطناعي حالياً.';
        try {
          const errJson = (await res.json()) as { message?: string };
          if (typeof errJson.message === 'string' && errJson.message.trim()) {
            serverMsg = errJson.message.trim();
          }
        } catch {
          // Non-JSON server error
        }

        // If the backend route itself isn't reachable (e.g. static offline build / 404), fall back locally
        if (res.status === 404) {
          setIsOfflineMode(true);
          runOfflineFallback(text, messages);
          return;
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text: serverMsg,
            apiError: {
              message: serverMsg,
              originalPrompt: text,
            },
          },
        ]);
        return;
      }

      const data = (await res.json()) as { reply?: AdvisorReply };
      if (!data.reply || !Array.isArray(data.reply.causes)) {
        runOfflineFallback(text, messages);
        return;
      }

      setIsOfflineMode(false);
      const cleanReply: AdvisorReply = {
        ...data.reply,
        mode: 'ai',
        causes: data.reply.causes.map((c) => ({
          ...c,
          focusTarget: sanitizeFocusTarget(c.focusTarget),
          simFault: sanitizeSimFault(c.simFault),
        })),
      };

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: cleanReply.summary,
          reply: cleanReply,
        },
      ]);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      // Network unreachable / offline -> seamless offline fallback
      setIsOfflineMode(true);
      runOfflineFallback(text, messages);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setLoading(false);
    setMessages([WELCOME_MSG]);
    setDraft('');
    try {
      window.sessionStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    inputRef.current?.focus();
  };

  const lastMessageId = messages[messages.length - 1]?.id;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="اسأل عن العطل"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-white/[0.1] bg-[#0b111c] text-slate-100 shadow-2xl sm:h-[82dvh] sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#101827] px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#e59a4b]/45 bg-[#e59a4b]/12 text-[#f0aa60]">
              <MessageSquareText className="h-[18px] w-[18px]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-sm font-bold text-slate-100 sm:text-base">
                  اسأل عن العطل
                </h2>
                {isOfflineMode && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-500/40 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                    <WifiOff className="h-3 w-3" />
                    محلي
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] text-slate-400">
                تشخيص عملي لأعطال لوحة كاروسيل كوشا بالأسلاك والمداخل
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              title="محادثة جديدة"
              aria-label="محادثة جديدة"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#162033] text-slate-300 transition hover:border-white/25 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="إغلاق"
              aria-label="إغلاق"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#162033] text-slate-300 transition hover:border-rose-400/50 hover:text-rose-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div
          ref={listRef}
          className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3.5 sm:px-4"
        >
          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm border border-[#e59a4b]/35 bg-[#e59a4b]/14 px-3.5 py-2.5 text-xs leading-relaxed text-[#fbe2c2] sm:text-sm">
                    {msg.text}
                  </div>
                </div>
              );
            }

            if (msg.apiError) {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="w-full max-w-[92%] space-y-2.5 rounded-2xl rounded-tl-sm border border-amber-500/35 bg-[#1b1610] px-3.5 py-3 text-xs text-amber-100 sm:text-sm">
                    <p className="leading-relaxed">{msg.apiError.message}</p>
                    <button
                      type="button"
                      onClick={() => runOfflineFallback(msg.apiError!.originalPrompt, messages, msg.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#2bb59e]/45 bg-[#2bb59e]/15 px-3 py-1.5 text-xs font-bold text-[#6be0cb] transition hover:bg-[#2bb59e]/25"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      <span>شغّل التشخيص المحلي الآن</span>
                    </button>
                  </div>
                </div>
              );
            }

            if (!msg.reply) {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-white/[0.08] bg-[#121b2b] px-3.5 py-2.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
                    {msg.text}
                  </div>
                </div>
              );
            }

            const { reply } = msg;
            const isLatest = msg.id === lastMessageId;

            return (
              <div key={msg.id} className="flex justify-end">
                <div className="w-full max-w-[96%] space-y-2.5 rounded-2xl rounded-tl-sm border border-white/[0.09] bg-[#111a29] p-3.5 text-xs text-slate-100 sm:text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold leading-relaxed text-slate-100">
                      {reply.summary}
                    </p>
                    {reply.mode === 'offline' && (
                      <span className="shrink-0 rounded-md border border-slate-600/40 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                        تشخيص محلي
                      </span>
                    )}
                  </div>

                  {/* Probable Causes */}
                  <div className="space-y-2">
                    {reply.causes.map((cause, idx) => {
                      const badge = LIKELIHOOD_META[cause.likelihood] ?? LIKELIHOOD_META.medium;
                      return (
                        <div
                          key={`${msg.id}-c-${idx}`}
                          className="rounded-xl border border-white/[0.07] bg-[#0c1320] p-3 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-bold text-[#f3ba78]">
                              {idx + 1}. {cause.title}
                            </span>
                            <span
                              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="text-[11px] font-semibold text-slate-400">
                              افحص بالترتيب:
                            </div>
                            <ul className="space-y-1 pr-3 text-slate-200">
                              {cause.checks.map((step, sIdx) => (
                                <li
                                  key={sIdx}
                                  className="list-disc leading-relaxed marker:text-[#2bb59e]"
                                >
                                  {step}
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="rounded-lg border border-[#2bb59e]/20 bg-[#2bb59e]/[0.07] px-2.5 py-2 leading-relaxed text-[#b9f3e8]">
                            <span className="font-bold text-[#55d3bd]">الحل العملي: </span>
                            {cause.fix}
                          </div>

                          {(cause.focusTarget || cause.simFault) && (
                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              {cause.focusTarget && (
                                <button
                                  type="button"
                                  onClick={() => onFocusPart(cause.focusTarget!)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-500/12 px-2.5 py-1.5 text-[11px] font-bold text-sky-200 transition hover:border-sky-400/65 hover:bg-sky-500/22 active:scale-[0.98]"
                                >
                                  <Crosshair className="h-3.5 w-3.5" />
                                  <span>
                                    ورّيني مكانه
                                    {cause.focusTarget.label ? ` (${cause.focusTarget.label})` : ''}
                                  </span>
                                </button>
                              )}
                              {cause.simFault && (
                                <button
                                  type="button"
                                  onClick={() => onSimulateFault(cause.simFault!)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e59a4b]/40 bg-[#e59a4b]/12 px-2.5 py-1.5 text-[11px] font-bold text-[#f3ba78] transition hover:border-[#e59a4b]/70 hover:bg-[#e59a4b]/22 active:scale-[0.98]"
                                >
                                  <Zap className="h-3.5 w-3.5" />
                                  <span>
                                    جرّب العطل
                                    {cause.simFault.label ? ` (${cause.simFault.label})` : ''}
                                  </span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Interactive Follow-Up Narrowing inside the message */}
                  {reply.followUp && isLatest && !loading && (
                    <div className="rounded-xl border border-white/[0.08] bg-[#142034] p-2.5 space-y-2">
                      <p className="text-xs font-semibold text-slate-200">
                        لتضييق السبب أكثر: {reply.followUp.question}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleSend(reply.followUp!.yesReply)}
                          className="rounded-lg border border-[#2bb59e]/45 bg-[#2bb59e]/14 px-3 py-1 text-xs font-bold text-[#6be0cb] transition hover:bg-[#2bb59e]/25"
                        >
                          نعم
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSend(reply.followUp!.noReply)}
                          className="rounded-lg border border-rose-400/40 bg-rose-500/12 px-3 py-1 text-xs font-bold text-rose-200 transition hover:bg-rose-500/22"
                        >
                          لا
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex justify-end">
              <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-white/[0.08] bg-[#121b2b] px-3.5 py-2.5 text-xs text-slate-300">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#e59a4b]" />
                <span>جاري تحليل العطل ومراجعة الدائرة...</span>
              </div>
            </div>
          )}
        </div>

        {/* Clean Input Bar — NO quick symptom buttons below the chat */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2 border-t border-white/[0.08] bg-[#101827] px-3 py-2.5 sm:px-4"
        >
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={1200}
            placeholder="اكتب المشكلة اللي قدامك في اللوحة أو الماكينة..."
            className="h-10 min-w-0 flex-1 rounded-xl border border-white/[0.1] bg-[#0b111c] px-3 text-xs text-slate-100 placeholder:text-slate-500 transition focus:border-[#e59a4b]/60 focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={loading || !draft.trim()}
            aria-label="إرسال"
            className="flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#e59a4b]/50 bg-[#e59a4b]/18 px-3.5 text-xs font-bold text-[#f5c78a] transition hover:bg-[#e59a4b]/28 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
          >
            <SendHorizontal className="h-4 w-4 rotate-180" />
            <span>إرسال</span>
          </button>
        </form>
      </div>
    </div>
  );
};
