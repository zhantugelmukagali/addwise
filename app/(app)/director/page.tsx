"use client";

import Link from "next/link";
import { ArrowUp, Check, Square } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AllocationBar, AllocationCompare, CreativeCard } from "@/components/blocks";
import { AiAvatar, Badge, Button, ChannelMark } from "@/components/ui";
import { CHANNEL_IDS, CHANNELS, type ChannelId } from "@/lib/data";
import { buildContext, streamDirector, toApiMessages, toCreatives, type Block, type ChatMessage } from "@/lib/director";
import { cn, tenge } from "@/lib/format";
import { optimize } from "@/lib/model";
import type { RawCreative } from "@/lib/prompts";
import { uid, useStore } from "@/lib/store";

const STARTERS = [
  "Объясни стратегию простыми словами",
  "Сделай креативы под Новый год",
  "Покажи медиаплан на 600 000 ₸",
  "Что ты будешь делать в первую неделю после запуска?",
];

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
      return budget ? { type: "allocation", budget, alloc: optimize(budget, s.profile.price), prevBudget: s.budget, prevAlloc: s.allocation } : null;
    }
    if (name === "create_creatives") {
      const items = (Array.isArray(a.items) ? a.items : []) as Partial<RawCreative>[];
      const ok = items.filter((x) => CHANNEL_IDS.includes(x.channel as ChannelId) && x.headline).slice(0, 3) as RawCreative[];
      return ok.length ? { type: "creatives", items: toCreatives(ok) } : null;
    }
    return null;
  };

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    const user: ChatMessage = { id: uid("m"), role: "user", blocks: [{ type: "text", text }] };
    const history = [...s.chat, user];
    s.setChat(() => history);
    setInput("");
    const id = uid("m");
    setPending({ id, text: "", blocks: [], started: false });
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
          setPending({ id, text: acc, blocks: [...blocks], started: true });
        },
        ctrl.signal,
      );
    } catch (err) {
      if ((err as Error).name !== "AbortError") failed = true;
    }
    const final: Block[] = [];
    if (acc.trim()) final.push({ type: "text", text: acc.trim() });
    final.push(...blocks);
    s.setChat((m) => [
      ...m,
      !final.length || (failed && !acc.trim())
        ? { id, role: "ai", error: true, blocks: [{ type: "text", text: "Не удалось получить ответ. Отправьте сообщение ещё раз." }] }
        : { id, role: "ai", blocks: final },
    ]);
    setPending(null);
    abort.current = null;
  };

  const updateBlock = (msgId: string, idx: number, patch: Partial<Block>) =>
    s.setChat((m) => m.map((x) => (x.id === msgId ? { ...x, blocks: x.blocks.map((b, i) => (i === idx ? ({ ...b, ...patch } as Block) : b)) } : x)));

  const welcome = s.launched
    ? "Объявления на проверке у площадок, первые данные будут через 2–3 дня. Пока могу поменять бюджет или подготовить новые креативы."
    : `Стратегия для ${s.profile.name} готова, реклама ещё не запущена. Можно обсудить план, поменять бюджет или сделать новые креативы.`;

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-line px-6">
          <h1 className="text-[14px] font-semibold">AI-директор</h1>
          {s.chat.length > 0 && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => s.setChat(() => [])}>
              Новый диалог
            </Button>
          )}
        </div>

        <div ref={scroller} className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[720px] space-y-6 px-6 py-8">
            <AiRow>
              <Text text={welcome} />
              {s.chat.length === 0 && !busy && (
                <div className="mt-4 overflow-hidden rounded-md border border-line">
                  {STARTERS.map((x) => (
                    <button
                      key={x}
                      onClick={() => send(x)}
                      className="block w-full border-b border-line-2 px-3.5 py-2.5 text-left text-[13.5px] text-ink-2 last:border-0 hover:bg-canvas cursor-pointer"
                    >
                      {x}
                    </button>
                  ))}
                </div>
              )}
            </AiRow>

            {s.chat.map((m) =>
              m.role === "user" ? (
                <UserRow key={m.id} text={m.blocks[0]?.type === "text" ? m.blocks[0].text : ""} />
              ) : (
                <AiRow key={m.id}>
                  {m.blocks.map((b, i) => (
                    <BlockView key={i} b={b} interactive error={m.error} onUpdate={(patch) => updateBlock(m.id, i, patch)} />
                  ))}
                </AiRow>
              ),
            )}

            {pending && (
              <AiRow>
                {!pending.started ? (
                  <div className="dots pt-2" aria-label="Пишет">
                    <span />
                    <span />
                    <span />
                  </div>
                ) : (
                  <>
                    {pending.text && <Text text={pending.text} />}
                    {pending.blocks.map((b, i) => (
                      <BlockView key={i} b={b} interactive={false} onUpdate={() => {}} />
                    ))}
                  </>
                )}
              </AiRow>
            )}
          </div>
        </div>

        <div className="px-6 pb-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="mx-auto flex max-w-[720px] items-end gap-2 rounded-lg border border-line bg-white p-1.5 pl-3.5 focus-within:border-[#b9c3d0]"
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
              placeholder="Сообщение AI-директору"
              className="max-h-40 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-[14px] outline-none placeholder:text-faint"
            />
            {busy ? (
              <button type="button" onClick={() => abort.current?.abort()} aria-label="Остановить" className="grid size-8 place-items-center rounded-md bg-ink text-white cursor-pointer">
                <Square className="size-3" fill="white" />
              </button>
            ) : (
              <button type="submit" aria-label="Отправить" disabled={!input.trim()} className="grid size-8 place-items-center rounded-md bg-ink text-white transition-opacity disabled:opacity-30 cursor-pointer">
                <ArrowUp className="size-4" />
              </button>
            )}
          </form>
        </div>
      </div>
      <ContextPanel />
    </div>
  );
}

function AiRow({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <AiAvatar size={24} />
      <div className="min-w-0 flex-1 space-y-3 pt-0.5">{children}</div>
    </div>
  );
}

function UserRow({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[80%] whitespace-pre-wrap rounded-lg bg-line-2 px-3.5 py-2 text-[14px] leading-relaxed">{text}</div>
    </div>
  );
}

function BlockView({ b, interactive, onUpdate, error }: { b: Block; interactive: boolean; onUpdate: (p: Partial<Block>) => void; error?: boolean }) {
  const s = useStore();
  if (b.type === "text")
    return (
      <div className={error ? "text-muted" : undefined}>
        <Text text={b.text} />
      </div>
    );
  if (b.type === "allocation")
    return (
      <div className="rounded-md border border-line">
        <div className="flex h-10 items-center justify-between border-b border-line px-3.5 text-[13px]">
          <span className="font-medium">Медиаплан на {tenge(b.budget)}</span>
          {b.applied ? (
            <span className="flex items-center gap-1 text-[12.5px] text-good">
              <Check className="size-3.5" /> Применён
            </span>
          ) : (
            <Button
              size="sm"
              variant="primary"
              disabled={!interactive}
              onClick={() => {
                s.applyBudget(b.budget, b.alloc);
                onUpdate({ applied: true });
                s.toast({ tone: "success", title: "Бюджет изменён", body: `${tenge(b.budget)} в месяц` });
              }}
            >
              Применить
            </Button>
          )}
        </div>
        <div className="px-3.5 py-2.5">
          <AllocationCompare budget={b.budget} alloc={b.alloc} prevBudget={b.prevBudget} prevAlloc={b.prevAlloc} />
        </div>
      </div>
    );
  if (b.type === "creatives")
    return (
      <div>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {b.items.map((c) => (
            <CreativeCard key={c.id} c={c} compact />
          ))}
        </div>
        <div className="mt-2.5 flex justify-end">
          {b.saved ? (
            <Link href="/creatives" className="flex items-center gap-1 text-[12.5px] text-good hover:underline">
              <Check className="size-3.5" /> Добавлены в креативы
            </Link>
          ) : (
            <Button
              size="sm"
              variant="primary"
              disabled={!interactive}
              onClick={() => {
                s.addCreatives(b.items.map((c) => ({ ...c, status: s.launched ? "review" : "draft" })));
                onUpdate({ saved: true });
                s.toast({ tone: "success", title: "Креативы добавлены" });
              }}
            >
              Добавить в креативы
            </Button>
          )}
        </div>
      </div>
    );
  return null;
}

function Text({ text }: { text: string }) {
  return (
    <div className="space-y-2 text-[14px] leading-[1.65] text-ink">
      {text
        .split(/\n{2,}/)
        .map((para, pi) => (
          <p key={pi}>
            {para.split("\n").map((line, li, arr) => (
              <span key={li}>
                {line.split(/(\*\*[^*]+\*\*)/g).map((part, k) =>
                  part.startsWith("**") && part.endsWith("**") ? (
                    <strong key={k} className="font-semibold">
                      {part.slice(2, -2)}
                    </strong>
                  ) : (
                    <span key={k}>{part.replace(/\*\*/g, "")}</span>
                  ),
                )}
                {li < arr.length - 1 && <br />}
              </span>
            ))}
          </p>
        ))}
    </div>
  );
}

function ContextPanel() {
  const s = useStore();
  return (
    <aside className="hidden w-[280px] shrink-0 overflow-y-auto border-l border-line bg-canvas xl:block">
      <div className="flex h-12 items-center border-b border-line px-5 text-[13px] font-semibold">Контекст</div>
      <dl className="divide-y divide-line px-5 text-[13px]">
        <div className="flex items-center justify-between py-3">
          <dt className="text-muted">Реклама</dt>
          <dd>
            <Badge tone={s.launched ? "warn" : "neutral"}>{s.launched ? "На проверке" : "Не запущена"}</Badge>
          </dd>
        </div>
        <div className="py-3">
          <div className="flex justify-between">
            <dt className="text-muted">Бюджет в месяц</dt>
            <dd className="font-medium tnum">{tenge(s.budget)}</dd>
          </div>
          <div className="mt-3">
            <AllocationBar alloc={s.allocation} height={6} />
          </div>
          <ul className="mt-3 space-y-1.5">
            {CHANNELS.map((c) => (
              <li key={c.id} className="flex items-center gap-2">
                <ChannelMark id={c.id} size={14} />
                <span className="flex-1 text-ink-2">{c.short}</span>
                <span className="tnum">{tenge(Math.round((s.budget * s.allocation[c.id]) / 1000) * 1000)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex justify-between py-3">
          <dt className="text-muted">Креативов</dt>
          <dd className="tnum">{s.creatives.length}</dd>
        </div>
        {s.strategy && (
          <div className="py-3">
            <dt className="text-muted">Оффер</dt>
            <dd className="mt-0.5">{s.strategy.offer}</dd>
          </div>
        )}
      </dl>
      {!s.launched && (
        <div className="px-5 pt-2">
          <Link href="/dashboard" className={cn("flex h-8 items-center justify-center rounded-md border border-line bg-white text-[13px] font-medium hover:bg-line-2")}>
            Перейти к запуску
          </Link>
        </div>
      )}
    </aside>
  );
}
