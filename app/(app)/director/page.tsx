"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUp, Check, Plus, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AllocationCompare, CreativeCard, ForecastRow } from "@/components/blocks";
import { AiAvatar, Badge, Button, ChannelMark } from "@/components/ui";
import { CHANNEL_IDS, CHANNELS, type ChannelId } from "@/lib/data";
import { buildContext, streamDirector, toApiMessages, toCreatives, type Block, type ChatMessage } from "@/lib/director";
import { cn, tenge } from "@/lib/format";
import { forecast, optimize, range } from "@/lib/model";
import type { RawCreative } from "@/lib/prompts";
import { uid, useStore } from "@/lib/store";

const STARTERS = ["Объясни стратегию", "Сделай креативы под Новый год", "Что будет при 600 000 ₸?", "Сколько заявок ждать?"];

interface Pending {
  id: string;
  text: string;
  blocks: Block[];
  started: boolean;
}

export default function DirectorPage() {
  const s = useStore();
  const [pending, setPending] = useState<Pending | null>(null);
  const [input, setInput] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  const busy = !!pending;

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [s.chat.length, pending?.text.length, pending?.blocks.length]);

  const toolBlock = (name: string, args: unknown): Block | null => {
    const a = (args ?? {}) as Record<string, unknown>;
    if (name === "propose_budget") {
      const budget = Math.round(Math.min(10_000_000, Math.max(50_000, Number(a.budget) || 0)) / 1000) * 1000;
      if (!budget) return null;
      return { type: "allocation", budget, alloc: optimize(budget, s.profile.price), prevBudget: s.budget, prevAlloc: s.allocation };
    }
    if (name === "create_creatives") {
      const items = (Array.isArray(a.items) ? a.items : []) as Partial<RawCreative>[];
      const ok = items.filter((x) => CHANNEL_IDS.includes(x.channel as ChannelId) && x.headline).slice(0, 3) as RawCreative[];
      return ok.length ? { type: "creatives", items: toCreatives(ok) } : null;
    }
    if (name === "show_forecast") return { type: "forecast", budget: s.budget, alloc: s.allocation };
    return null;
  };

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    const user: ChatMessage = { id: uid("m"), role: "user", blocks: [{ type: "text", text }] };
    const history = [...s.chat, user];
    s.setChat(() => history);
    setInput("");
    const p: Pending = { id: uid("m"), text: "", blocks: [], started: false };
    setPending(p);
    const ctrl = new AbortController();
    abort.current = ctrl;
    let acc = "";
    const blocks: Block[] = [];
    let failed = false;
    try {
      await streamDirector(
        { messages: toApiMessages(history), context: buildContext(s) },
        (e) => {
          if (e.type === "text") acc += e.delta;
          else if (e.type === "tool") {
            const b = toolBlock(e.name, e.args);
            if (b) blocks.push(b);
          } else if (e.type === "error") failed = true;
          setPending({ id: p.id, text: acc, blocks: [...blocks], started: true });
        },
        ctrl.signal,
      );
    } catch (err) {
      if ((err as Error).name !== "AbortError") failed = true;
    }
    const final: Block[] = [];
    if (acc.trim()) final.push({ type: "text", text: acc.trim() });
    final.push(...blocks);
    if (!final.length || (failed && !acc.trim())) {
      s.setChat((m) => [...m, { id: p.id, role: "ai", error: true, blocks: [{ type: "text", text: "Не получилось ответить. Попробуйте ещё раз." }] }]);
    } else {
      s.setChat((m) => [...m, { id: p.id, role: "ai", blocks: final }]);
    }
    setPending(null);
    abort.current = null;
  };

  const updateBlock = (msgId: string, idx: number, patch: Partial<Block>) =>
    s.setChat((m) => m.map((x) => (x.id === msgId ? { ...x, blocks: x.blocks.map((b, i) => (i === idx ? ({ ...b, ...patch } as Block) : b)) } : x)));

  const welcome = s.launched
    ? `Реклама запущена, кампании на проверке у площадок. Первые данные появятся через 2–3 дня. Пока могу поменять бюджет или подготовить новые креативы.`
    : `Стратегия для **${s.profile.name}** готова. Реклама ещё не запущена: можно обсудить план, поменять бюджет или сделать новые креативы.`;

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-line bg-white px-6 py-3">
          <div className="flex items-center gap-3">
            <AiAvatar size={32} thinking={busy} />
            <div className="text-[14.5px] font-semibold">AI-директор</div>
          </div>
          {s.chat.length > 0 && (
            <Button size="sm" variant="ghost" icon={<Plus className="size-4" />} disabled={busy} onClick={() => s.setChat(() => [])}>
              Новый диалог
            </Button>
          )}
        </div>

        <div ref={scroller} className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[780px] space-y-7 px-6 py-8">
            <AiRow>
              <Rich text={welcome} />
            </AiRow>

            {s.chat.map((m) =>
              m.role === "user" ? (
                <UserRow key={m.id} text={m.blocks[0]?.type === "text" ? m.blocks[0].text : ""} />
              ) : (
                <AiRow key={m.id}>
                  {m.blocks.map((b, i) => (
                    <BlockView key={i} b={b} interactive onUpdate={(patch) => updateBlock(m.id, i, patch)} error={m.error} />
                  ))}
                </AiRow>
              ),
            )}

            {pending && (
              <AiRow thinking>
                {!pending.started ? (
                  <div className="shimmer pt-0.5 text-[14px] font-medium">Думаю…</div>
                ) : (
                  <>
                    {pending.text && (
                      <div className="caret">
                        <Rich text={pending.text} />
                      </div>
                    )}
                    {pending.blocks.map((b, i) => (
                      <BlockView key={i} b={b} interactive={false} onUpdate={() => {}} />
                    ))}
                  </>
                )}
              </AiRow>
            )}
          </div>
        </div>

        <div className="border-t border-line bg-white px-6 pb-5 pt-3">
          <div className="mx-auto max-w-[780px]">
            {s.chat.length === 0 && !busy && (
              <div className="mb-2.5 flex flex-wrap gap-1.5">
                {STARTERS.map((p) => (
                  <button
                    key={p}
                    onClick={() => send(p)}
                    className="rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] text-ink-2 hover:border-brand/40 hover:bg-brand-50 hover:text-brand cursor-pointer"
                  >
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
              className="flex items-end gap-2 rounded-2xl border border-line bg-white p-2 pl-4 shadow-[0_4px_20px_-6px_rgba(15,23,42,.1)] focus-within:border-brand/50 focus-within:ring-4 focus-within:ring-brand/10"
            >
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
                placeholder="Напишите сообщение…"
                className="max-h-40 min-h-9 flex-1 resize-none bg-transparent py-2 text-[14.5px] outline-none placeholder:text-faint"
              />
              {busy ? (
                <button type="button" onClick={() => abort.current?.abort()} className="grid size-9 place-items-center rounded-[10px] bg-ink text-white cursor-pointer" title="Остановить">
                  <Square className="size-3.5" fill="white" />
                </button>
              ) : (
                <button type="submit" disabled={!input.trim()} className="ai-gradient grid size-9 place-items-center rounded-[10px] text-white transition disabled:opacity-40 cursor-pointer">
                  <ArrowUp className="size-4" strokeWidth={2.5} />
                </button>
              )}
            </form>
          </div>
        </div>
      </div>
      <ContextPanel />
    </div>
  );
}

function AiRow({ children, thinking }: { children: React.ReactNode; thinking?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3.5">
      <AiAvatar size={30} thinking={thinking} />
      <div className="min-w-0 flex-1 space-y-3.5 pt-1">{children}</div>
    </motion.div>
  );
}

function UserRow({ text }: { text: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
      <div className="max-w-[75%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-[14.5px] leading-relaxed text-white">{text}</div>
    </motion.div>
  );
}

function BlockView({ b, interactive, onUpdate, error }: { b: Block; interactive: boolean; onUpdate: (p: Partial<Block>) => void; error?: boolean }) {
  const s = useStore();
  switch (b.type) {
    case "text":
      return (
        <div className={error ? "text-muted" : undefined}>
          <Rich text={b.text} />
        </div>
      );
    case "allocation":
      return (
        <Card>
          <div className="mb-4 text-[13px] font-semibold">
            Медиаплан на {tenge(b.budget)} <span className="font-normal text-muted">· сейчас {tenge(b.prevBudget)}</span>
          </div>
          <AllocationCompare budget={b.budget} alloc={b.alloc} prevBudget={b.prevBudget} prevAlloc={b.prevAlloc} price={s.profile.price} />
          <div className="mt-4 flex justify-end">
            {b.applied ? (
              <span className="flex items-center gap-1.5 text-[13px] font-medium text-good">
                <Check className="size-4" /> Применено
              </span>
            ) : (
              <Button
                size="sm"
                variant="ai"
                disabled={!interactive}
                onClick={() => {
                  s.applyBudget(b.budget, b.alloc);
                  onUpdate({ applied: true });
                  s.toast({ tone: "success", title: "Бюджет обновлён", body: `${tenge(b.budget)} в месяц` });
                }}
              >
                Применить
              </Button>
            )}
          </div>
        </Card>
      );
    case "creatives":
      return (
        <div>
          <div className="grid gap-3 sm:grid-cols-3">
            {b.items.map((c) => (
              <CreativeCard key={c.id} c={c} compact />
            ))}
          </div>
          <div className="mt-3 flex justify-end">
            {b.saved ? (
              <Link href="/creatives" className="flex items-center gap-1.5 text-[13px] font-medium text-good">
                <Check className="size-4" /> Добавлены в креативы
              </Link>
            ) : (
              <Button
                size="sm"
                variant="ai"
                disabled={!interactive}
                onClick={() => {
                  s.addCreatives(b.items.map((c) => ({ ...c, status: s.launched ? "review" : "draft" })));
                  onUpdate({ saved: true });
                  s.toast({ tone: "success", title: s.launched ? "Отправлены на проверку" : "Добавлены в креативы" });
                }}
              >
                {s.launched ? "Запустить" : "Добавить в креативы"}
              </Button>
            )}
          </div>
        </div>
      );
    case "forecast": {
      const f = forecast(b.budget, b.alloc, s.profile.price);
      return (
        <Card>
          <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold">
            Прогноз на месяц · {tenge(b.budget)}
            <Badge>оценка по нише</Badge>
          </div>
          <ForecastRow f={f} />
        </Card>
      );
    }
    default:
      return null;
  }
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-4">
      {children}
    </motion.div>
  );
}

function Rich({ text }: { text: string }) {
  return (
    <div className="text-[14.5px] leading-[1.65] text-ink">
      {text.split("\n").map((line, li) =>
        line.trim() === "" ? (
          <div key={li} className="h-2.5" />
        ) : (
          <p key={li}>
            {line.split(/(\*\*[^*]+\*\*)/g).map((part, pi) =>
              part.startsWith("**") && part.endsWith("**") ? (
                <strong key={pi} className="font-semibold">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                <span key={pi}>{part.replace(/\*\*/g, "")}</span>
              ),
            )}
          </p>
        ),
      )}
    </div>
  );
}

function ContextPanel() {
  const s = useStore();
  const f = forecast(s.budget, s.allocation, s.profile.price);
  return (
    <aside className="hidden w-[300px] shrink-0 overflow-y-auto border-l border-line bg-white p-5 xl:block">
      <div className="flex items-center justify-between">
        <span className="text-[13px] text-muted">Статус</span>
        <Badge tone={s.launched ? "warn" : "neutral"} dot>
          {s.launched ? "На проверке" : "Не запущена"}
        </Badge>
      </div>

      <div className="mt-6 flex items-baseline justify-between">
        <span className="text-[13px] text-muted">Бюджет</span>
        <span className="text-[15px] font-semibold tnum">{tenge(s.budget)}</span>
      </div>
      <div className="mt-3 flex h-2 overflow-hidden rounded-full">
        {CHANNELS.map((c) => (
          <motion.div key={c.id} animate={{ width: `${s.allocation[c.id] * 100}%` }} style={{ background: c.color }} />
        ))}
      </div>
      <div className="mt-3 space-y-2">
        {CHANNELS.map((c) => (
          <div key={c.id} className="flex items-center gap-2 text-[13px]">
            <ChannelMark id={c.id} size={20} />
            <span className="flex-1 text-ink-2">{c.short}</span>
            <span className="font-medium tnum">{tenge(Math.round((s.budget * s.allocation[c.id]) / 1000) * 1000)}</span>
          </div>
        ))}
      </div>

      <div className="mt-6 space-y-2 border-t border-line pt-5">
        <Row label="Заявок в месяц" value={range(f.leads)} />
        <Row label="Цена заявки" value={`${range(f.cpl)} ₸`} />
        <Row label="Учеников" value={range(f.sales)} />
      </div>

      {!s.launched && (
        <Link href="/dashboard" className={cn("mt-6 flex h-10 items-center justify-center rounded-xl bg-ink text-[13.5px] font-medium text-white hover:bg-ink/90")}>
          Перейти к запуску
        </Link>
      )}
    </aside>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-[13px]">
      <span className="text-muted">{label}</span>
      <span className="font-medium tnum">{value}</span>
    </div>
  );
}
