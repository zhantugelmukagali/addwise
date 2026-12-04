"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUp, Check, Mic, Paperclip, Plus, Rocket, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AllocationCompare, DecisionCard, KpiStrip, LeadsChart, CreativeCard } from "@/components/blocks";
import { ThinkingSteps, useTypewriter } from "@/components/Thinking";
import { AiAvatar, Button, ChannelMark, Counter } from "@/components/ui";
import { CHANNELS } from "@/lib/data";
import { respond, STARTER_PROMPTS, welcome, type Block, type ChatMessage } from "@/lib/director";
import { cn, tenge } from "@/lib/format";
import { nowTime, uid, useStore } from "@/lib/store";

interface Pending {
  id: string;
  thinking: string[];
  blocks: Block[];
  phase: "thinking" | "writing";
}

export default function DirectorPage() {
  const s = useStore();
  const [pending, setPending] = useState<Pending | null>(null);
  const [input, setInput] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const scrollDown = useCallback(() => {
    requestAnimationFrame(() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" }));
  }, []);

  // Приветствие при первом открытии
  useEffect(() => {
    if (!s.hydrated || started.current) return;
    started.current = true;
    if (s.chat.length === 0) {
      setPending({ id: uid("m"), thinking: ["Собираю данные из 5 рекламных кабинетов", "Сверяю заявки с CRM", "Готовлю утреннюю сводку"], blocks: welcome(s.budget), phase: "thinking" });
    }
  }, [s.hydrated, s.chat.length, s.budget]);

  useEffect(scrollDown, [s.chat.length, pending?.phase, scrollDown]);

  const send = (text: string) => {
    const t = text.trim();
    if (!t || pending) return;
    const user: ChatMessage = { id: uid("m"), role: "user", blocks: [{ type: "text", text: t }], time: nowTime() };
    s.setChat((m) => [...m, user]);
    setInput("");
    const reply = respond(t, { budget: s.budget, allocation: s.allocation, decisions: s.decisions });
    setTimeout(() => setPending({ id: uid("m"), thinking: reply.thinking, blocks: reply.blocks, phase: "thinking" }), 350);
  };

  const finish = useCallback(() => {
    setPending((p) => {
      if (p) {
        const msg: ChatMessage = { id: p.id, role: "ai", blocks: p.blocks, thinking: p.thinking, time: nowTime() };
        s.setChat((m) => [...m, msg]);
      }
      return null;
    });
  }, [s]);

  const updateBlock = (msgId: string, idx: number, patch: Partial<Block>) =>
    s.setChat((m) => m.map((x) => (x.id === msgId ? { ...x, blocks: x.blocks.map((b, i) => (i === idx ? ({ ...b, ...patch } as Block) : b)) } : x)));

  const newChat = () => {
    if (pending) return;
    s.setChat(() => []);
    started.current = false;
    setTimeout(() => {
      started.current = true;
      setPending({ id: uid("m"), thinking: ["Готовлю сводку"], blocks: welcome(s.budget), phase: "thinking" });
    }, 50);
  };

  const busy = !!pending;

  return (
    <div className="flex h-full">
      {/* Чат */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-line bg-white px-6 py-3">
          <div className="flex items-center gap-3">
            <AiAvatar size={34} thinking={busy} />
            <div>
              <div className="text-[14.5px] font-semibold">AI-директор по маркетингу</div>
              <div className="flex items-center gap-1.5 text-[12px] text-muted">
                <span className="size-1.5 rounded-full bg-good" />
                {busy ? <span className="shimmer">анализирует данные…</span> : "Управляет 5 каналами · видит все данные в реальном времени"}
              </div>
            </div>
          </div>
          <Button size="sm" variant="ghost" icon={<Plus className="size-4" />} onClick={newChat}>
            Новый диалог
          </Button>
        </div>

        <div ref={scroller} className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[820px] space-y-7 px-6 py-8">
            {s.chat.map((m) => (
              <MessageView key={m.id} m={m} animate={false} send={send} updateBlock={updateBlock} />
            ))}
            {pending && (
              <div className="flex gap-3.5">
                <AiAvatar size={30} thinking />
                <div className="min-w-0 flex-1 pt-1">
                  {pending.phase === "thinking" ? (
                    <div className="card inline-block min-w-[340px] px-4 py-3.5">
                      <ThinkingSteps steps={pending.thinking} stepMs={850} onDone={() => setPending((p) => (p ? { ...p, phase: "writing" } : p))} />
                    </div>
                  ) : (
                    <AiBlocks blocks={pending.blocks} animate onDone={finish} onProgress={scrollDown} msgId={pending.id} send={send} updateBlock={updateBlock} />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Ввод */}
        <div className="border-t border-line bg-white/90 px-6 pb-5 pt-3 backdrop-blur">
          <div className="mx-auto max-w-[820px]">
            {s.chat.length === 0 && !busy && (
              <div className="mb-2.5 flex flex-wrap gap-1.5">
                {STARTER_PROMPTS.slice(0, 4).map((p) => (
                  <button key={p} onClick={() => send(p)} className="rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] text-ink-2 hover:border-brand/40 hover:bg-brand-50 hover:text-brand cursor-pointer">
                    {p}
                  </button>
                ))}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-end gap-2 rounded-2xl border border-line bg-white p-2 shadow-[0_4px_20px_-6px_rgba(15,23,42,.1)] transition focus-within:border-brand/50 focus-within:ring-4 focus-within:ring-brand/10"
            >
              <button type="button" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-line-2 cursor-pointer" title="Прикрепить файл">
                <Paperclip className="size-4" />
              </button>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                rows={1}
                placeholder="Спросите что угодно: «увеличь бюджет до 600 000», «сделай креативы под Новый год»…"
                className="max-h-40 min-h-9 flex-1 resize-none bg-transparent py-2 text-[14.5px] outline-none placeholder:text-faint"
              />
              <button type="button" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-line-2 cursor-pointer" title="Голосом">
                <Mic className="size-4" />
              </button>
              <button
                type="submit"
                disabled={!input.trim() || busy}
                className="ai-gradient grid size-9 place-items-center rounded-[10px] text-white shadow-md shadow-brand/25 transition disabled:opacity-40 cursor-pointer"
              >
                <ArrowUp className="size-4" strokeWidth={2.5} />
              </button>
            </form>
            <div className="mt-2 text-center text-[11.5px] text-faint">AI-директор принимает решения по правилам автопилота. Крупные изменения всегда ждут вашего одобрения.</div>
          </div>
        </div>
      </div>

      <ContextPanel />
    </div>
  );
}

function MessageView({
  m,
  animate,
  send,
  updateBlock,
}: {
  m: ChatMessage;
  animate: boolean;
  send: (t: string) => void;
  updateBlock: (id: string, i: number, p: Partial<Block>) => void;
}) {
  if (m.role === "user") {
    const b = m.blocks[0];
    return (
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
        <div className="max-w-[75%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-[14.5px] leading-relaxed text-white">{b.type === "text" ? b.text : ""}</div>
      </motion.div>
    );
  }
  return (
    <div className="flex gap-3.5">
      <AiAvatar size={30} />
      <div className="min-w-0 flex-1 pt-1">
        {m.thinking && (
          <div className="mb-2 flex items-center gap-1.5 text-[12px] text-faint">
            <Check className="size-3.5 text-good" />
            Проанализировал: {m.thinking.length} {m.thinking.length < 5 ? "шага" : "шагов"} · {m.time}
          </div>
        )}
        <AiBlocks blocks={m.blocks} animate={animate} msgId={m.id} send={send} updateBlock={updateBlock} />
      </div>
    </div>
  );
}

function AiBlocks({
  blocks,
  animate,
  onDone,
  onProgress,
  msgId,
  send,
  updateBlock,
}: {
  blocks: Block[];
  animate: boolean;
  onDone?: () => void;
  onProgress?: () => void;
  msgId: string;
  send: (t: string) => void;
  updateBlock: (id: string, i: number, p: Partial<Block>) => void;
}) {
  const [k, setK] = useState(animate ? 0 : blocks.length);
  const doneRef = useRef(false);

  useEffect(() => {
    onProgress?.();
    if (!animate) return;
    if (k >= blocks.length) {
      if (!doneRef.current) {
        doneRef.current = true;
        onDone?.();
      }
      return;
    }
    if (blocks[k].type !== "text") {
      const t = setTimeout(() => setK((x) => x + 1), blocks[k].type === "suggest" ? 150 : 650);
      return () => clearTimeout(t);
    }
  }, [k, animate, blocks, onDone, onProgress]);

  return (
    <div className="space-y-3.5">
      {blocks.slice(0, Math.min(k + 1, blocks.length)).map((b, i) => (
        <BlockView key={i} b={b} typing={animate && i === k} onTyped={() => setK((x) => Math.max(x, i + 1))} msgId={msgId} idx={i} send={send} updateBlock={updateBlock} interactive={!animate} />
      ))}
    </div>
  );
}

function BlockView({
  b,
  typing,
  onTyped,
  msgId,
  idx,
  send,
  updateBlock,
  interactive,
}: {
  b: Block;
  typing: boolean;
  onTyped: () => void;
  msgId: string;
  idx: number;
  send: (t: string) => void;
  updateBlock: (id: string, i: number, p: Partial<Block>) => void;
  interactive: boolean;
}) {
  const s = useStore();
  const [launching, setLaunching] = useState(false);

  switch (b.type) {
    case "text":
      return <TypedText text={b.text} typing={typing} onDone={onTyped} />;
    case "kpis":
      return (
        <Appear>
          <KpiStrip compact />
        </Appear>
      );
    case "chart":
      return (
        <Appear>
          <div className="card p-4">
            <div className="mb-2 text-[13px] font-semibold">Заявки по дням и каналам</div>
            <LeadsChart height={200} controls={false} />
          </div>
        </Appear>
      );
    case "allocation":
      return (
        <Appear>
          <div className="card p-4">
            <div className="mb-4 flex items-center justify-between">
              <div className="text-[13px] font-semibold">
                Новый медиаплан: {tenge(b.budget)} / мес
                <span className="ml-2 font-normal text-muted">было {tenge(b.prevBudget)}</span>
              </div>
            </div>
            <AllocationCompare budget={b.budget} alloc={b.alloc} prevBudget={b.prevBudget} prevAlloc={b.prevAlloc} />
            <div className="mt-4 flex items-center justify-end gap-2">
              {b.applied ? (
                <div className="flex items-center gap-1.5 text-[13px] font-medium text-good">
                  <Check className="size-4" /> Применено, кампании обновлены
                </div>
              ) : (
                <>
                  <Link href="/budget" className="text-[13px] text-muted hover:text-ink">
                    Настроить вручную
                  </Link>
                  <Button
                    size="sm"
                    variant="ai"
                    disabled={!interactive}
                    icon={<Check className="size-3.5" />}
                    onClick={() => {
                      s.applyBudget(b.budget, b.alloc);
                      updateBlock(msgId, idx, { applied: true });
                      s.toast({ tone: "success", title: "Медиаплан применён", body: `Бюджет ${tenge(b.budget)} распределён по 5 каналам. Изменения вступят в силу в течение часа.` });
                    }}
                  >
                    Применить
                  </Button>
                </>
              )}
            </div>
          </div>
        </Appear>
      );
    case "creatives":
      return (
        <Appear>
          <div className="grid gap-3 sm:grid-cols-3">
            {b.items.map((c) => (
              <CreativeCard key={c.id} c={{ ...c, isNew: false, status: b.launched ? "moderation" : c.status }} compact />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            {b.launched ? (
              <Link href="/creatives" className="flex items-center gap-1.5 text-[13px] font-medium text-good">
                <Check className="size-4" /> Отправлены на модерацию площадок · открыть креативы <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <>
                <Button size="sm" variant="secondary" disabled={!interactive} onClick={() => send("Сделай ещё варианты, смелее")}>
                  Ещё варианты
                </Button>
                <Button
                  size="sm"
                  variant="ai"
                  loading={launching}
                  disabled={!interactive}
                  icon={<Rocket className="size-3.5" />}
                  onClick={() => {
                    setLaunching(true);
                    setTimeout(() => {
                      setLaunching(false);
                      s.addCreatives(b.items.map((c) => ({ ...c, status: "moderation", isNew: true })));
                      updateBlock(msgId, idx, { launched: true });
                      s.toast({ tone: "success", title: "3 креатива отправлены", body: "Meta, TikTok и Google проверят их за 10–30 минут. A/B-тест стартует автоматически." });
                      setTimeout(() => b.items.forEach((c) => s.updateCreative(c.id, { status: "test" })), 9000);
                    }, 1400);
                  }}
                >
                  Запустить A/B-тест
                </Button>
              </>
            )}
          </div>
        </Appear>
      );
    case "decision": {
      const d = s.decisions.find((x) => x.id === b.id);
      return d ? (
        <Appear>
          <DecisionCard d={d} compact />
        </Appear>
      ) : null;
    }
    case "steps":
      return (
        <Appear>
          <div className="card divide-y divide-line-2">
            {b.items.map((it, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.12 }} className="flex gap-3 p-3.5">
                <div className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-[12px] font-semibold text-brand">{i + 1}</div>
                <div>
                  <div className="text-[14px] font-semibold">{it.title}</div>
                  <div className="mt-0.5 text-[13px] leading-relaxed text-muted">{it.body}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </Appear>
      );
    case "suggest":
      return interactive ? (
        <Appear>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {b.items.map((p) => (
              <button key={p} onClick={() => send(p)} className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] text-ink-2 hover:border-brand/40 hover:bg-brand-50 hover:text-brand cursor-pointer">
                <Sparkles className="size-3 text-brand" />
                {p}
              </button>
            ))}
          </div>
        </Appear>
      ) : null;
  }
}

function Appear({ children }: { children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}

function TypedText({ text, typing, onDone }: { text: string; typing: boolean; onDone: () => void }) {
  const { shown, done } = useTypewriter(text, typing, 16, onDone);
  return (
    <div className={cn("text-[14.5px] leading-[1.65] text-ink", typing && !done && "caret")}>
      <Rich text={typing ? shown : text} />
    </div>
  );
}

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, li, arr) => (
        <span key={li}>
          {line.split(/(\*\*[^*]+\*\*?)/g).map((part, pi) =>
            part.startsWith("**") ? (
              <strong key={pi} className="font-semibold">
                {part.replace(/\*/g, "")}
              </strong>
            ) : (
              <span key={pi}>{part.replace(/\*/g, "")}</span>
            ),
          )}
          {li < arr.length - 1 && <br />}
        </span>
      ))}
    </>
  );
}

function ContextPanel() {
  const s = useStore();
  const pending = s.decisions.find((d) => d.status === "pending");
  return (
    <aside className="hidden w-[320px] shrink-0 overflow-y-auto border-l border-line bg-white p-5 xl:block">
      <div className="text-[12px] font-medium uppercase tracking-wide text-faint">Сегодня</div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-canvas p-3">
          <div className="text-[12px] text-muted">Заявки</div>
          <div className="text-[22px] font-semibold">
            <Counter value={s.leadsToday} />
          </div>
        </div>
        <div className="rounded-xl bg-canvas p-3">
          <div className="text-[12px] text-muted">Потрачено</div>
          <div className="text-[22px] font-semibold tnum">{Math.round((s.budget / 30) * 0.58 / 1000)}к ₸</div>
        </div>
      </div>

      <AnimatePresence>
        {pending && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-5 rounded-xl border border-brand/30 bg-brand-50 p-3.5">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-brand">
                <span className="pulse-dot size-1.5 rounded-full bg-brand text-brand" /> Нужно ваше решение
              </div>
              <div className="mt-1.5 text-[13.5px] font-semibold leading-snug">{pending.title}</div>
              <div className="mt-1 text-[12.5px] text-muted">{pending.impact}</div>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="secondary" className="flex-1" onClick={() => s.rejectDecision(pending.id)}>
                  Нет
                </Button>
                <Button size="sm" variant="ai" className="flex-1" onClick={() => s.approveDecision(pending.id)}>
                  Одобрить
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-6 flex items-center justify-between">
        <div className="text-[12px] font-medium uppercase tracking-wide text-faint">Бюджет по каналам</div>
        <Link href="/budget" className="text-[12px] text-brand hover:underline">
          Изменить
        </Link>
      </div>
      <div className="mt-2 flex h-2.5 overflow-hidden rounded-full">
        {CHANNELS.map((c) => (
          <motion.div key={c.id} animate={{ width: `${s.allocation[c.id] * 100}%` }} style={{ background: c.color }} />
        ))}
      </div>
      <div className="mt-3 space-y-2">
        {CHANNELS.map((c) => (
          <div key={c.id} className="flex items-center gap-2 text-[13px]">
            <ChannelMark id={c.id} size={20} />
            <span className="flex-1 text-ink-2">{c.short}</span>
            <span className="tnum font-medium">{tenge(Math.round((s.budget * s.allocation[c.id]) / 1000) * 1000)}</span>
          </div>
        ))}
      </div>

      <div className="mt-6 text-[12px] font-medium uppercase tracking-wide text-faint">Последние заявки</div>
      <div className="mt-2 space-y-1">
        <AnimatePresence initial={false}>
          {s.leads.slice(0, 5).map((l) => (
            <motion.div key={l.id} layout initial={{ opacity: 0, x: -8, backgroundColor: "#f2f0ff" }} animate={{ opacity: 1, x: 0, backgroundColor: "#ffffff" }} transition={{ duration: 0.8 }} className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5">
              <ChannelMark id={l.channel} size={22} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12.5px] font-medium">{l.name}</div>
                <div className="truncate text-[11.5px] text-muted">
                  {l.course} · {l.age} лет
                </div>
              </div>
              <div className="shrink-0 text-[11px] text-faint">{l.time}</div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </aside>
  );
}
