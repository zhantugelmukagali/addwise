"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, ArrowUp, CalendarDays, Check, Download, FileText, Image as ImageIcon, LoaderCircle, Lock, Plus, Square, Wallet, Wand2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AllocationCompare } from "@/components/blocks";
import { MiniPlacement } from "@/components/CreativePreview";
import { CreditsBadge } from "@/components/Paywall";
import { WeeklyReport } from "@/components/WeeklyReport";
import { AiAvatar, Badge, Button, ChannelMark } from "@/components/ui";
import { CH, CHANNEL_IDS, CHANNELS, FORMATS, type ChannelId, type Creative, type CreativeFormat } from "@/lib/data";
import { buildContext, streamDirector, toApiMessages, toCreatives, type Block, type ChatMessage } from "@/lib/director";
import { cn, num, plural, tenge } from "@/lib/format";
import { optimize } from "@/lib/model";
import type { RawCreative } from "@/lib/prompts";
import { uid, useStore } from "@/lib/store";

const STARTERS = [
  { icon: Wand2, title: "Сгенерируй 5 сторис для Instagram", prompt: "Сгенерируй 5 сторис для Instagram про зимний интенсив" },
  { icon: ImageIcon, title: "Покажи, как будут выглядеть объявления", prompt: "Покажи, как будут выглядеть наши объявления в каждом канале" },
  { icon: CalendarDays, title: "Контент-план на 2 недели", prompt: "Сделай контент-план на ближайшие 2 недели" },
  { icon: FileText, title: "Какие отчёты я буду получать?", prompt: "Покажи, какой отчёт я буду получать каждую неделю" },
  { icon: Wallet, title: "Что если бюджет 600 000 ₸?", prompt: "Покажи медиаплан на 600 000 ₸" },
];

interface Pending {
  id: string;
  text: string;
  blocks: Block[];
  started: boolean;
}

const isFormat = (f: unknown): f is CreativeFormat => typeof f === "string" && f in FORMATS;
const isChannel = (c: unknown): c is ChannelId => CHANNEL_IDS.includes(c as ChannelId);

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
    if (name === "preview_ads" || name === "create_creatives") {
      const items = (Array.isArray(a.items) ? a.items : []) as Partial<RawCreative>[];
      const ok = items
        .filter((x) => isChannel(x.channel) && x.headline)
        .slice(0, 4)
        .map((x) => ({ ...x, format: isFormat(x.format) ? x.format : undefined })) as RawCreative[];
      return ok.length ? { type: "preview", items: toCreatives(ok) } : null;
    }
    if (name === "generate_creatives") {
      const channel = isChannel(a.channel) ? a.channel : "meta";
      const format = isFormat(a.format) ? a.format : "post";
      const count = Math.max(1, Math.min(20, Math.round(Number(a.count) || 3)));
      const brief = String(a.brief ?? "").slice(0, 200) || "Набор на пробное занятие";
      const cost = count * FORMATS[format].cost;
      const job = s.addJob({ channel, format, count, brief, cost });
      return { type: "job", jobId: job.id, channel, format, count, brief, cost };
    }
    if (name === "show_table") {
      const columns = (Array.isArray(a.columns) ? a.columns : []).map(String).slice(0, 8);
      const rows = (Array.isArray(a.rows) ? a.rows : []).filter(Array.isArray).map((r) => (r as unknown[]).map(String).slice(0, columns.length)).slice(0, 40);
      return columns.length && rows.length ? { type: "table", title: String(a.title ?? "Таблица").slice(0, 80), columns, rows } : null;
    }
    if (name === "show_weekly_report") return { type: "report" };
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
    let reason = "";
    try {
      await streamDirector(
        { messages: toApiMessages(history), context: buildContext(s) },
        (e) => {
          if (e.type === "text") acc += e.delta;
          else if (e.type === "tool") {
            const b = toolBlock(e.name, e.args);
            if (b) blocks.push(b);
          } else if (e.type === "error") {
            failed = true;
            reason = e.message;
          }
          setPending({ id, text: acc, blocks: [...blocks], started: true });
        },
        ctrl.signal,
      );
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        failed = true;
        reason = (err as Error).message;
      }
    }
    const final: Block[] = [];
    if (acc.trim()) final.push({ type: "text", text: acc.trim() });
    final.push(...blocks);
    s.setChat((m) => [
      ...m,
      !final.length || (failed && !acc.trim())
        ? { id, role: "ai", error: true, blocks: [{ type: "text", text: reason ? `Не получилось ответить. ${reason}` : "Не получилось ответить. Попробуйте ещё раз." }] }
        : { id, role: "ai", blocks: final },
    ]);
    setPending(null);
    abort.current = null;
  };

  const updateBlock = (msgId: string, idx: number, patch: Partial<Block>) =>
    s.setChat((m) => m.map((x) => (x.id === msgId ? { ...x, blocks: x.blocks.map((b, i) => (i === idx ? ({ ...b, ...patch } as Block) : b)) } : x)));

  const welcome = s.launched
    ? "Реклама запущена, объявления на проверке у площадок. Первые данные будут через 2–3 дня. Пока могу сделать креативы, контент-план или поменять бюджет."
    : `Стратегия для **${s.profile.name}** готова. Скажите, что сделать: креативы, контент-план, медиаплан. Я сделаю и покажу результат здесь.`;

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
          <div className="mx-auto max-w-[820px] space-y-7 px-6 py-8">
            <AiRow>
              <Md text={welcome} />
              {s.chat.length === 0 && !busy && (
                <div className="grid gap-2 pt-1 sm:grid-cols-2">
                  {STARTERS.map((x) => (
                    <button
                      key={x.title}
                      onClick={() => send(x.prompt)}
                      className="flex items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-3 text-left transition hover:border-brand/40 hover:bg-brand-50 cursor-pointer"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                        <x.icon className="size-4" />
                      </span>
                      <span className="text-[13.5px] font-medium">{x.title}</span>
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
              <AiRow thinking>
                {!pending.started ? (
                  <div className="flex items-center gap-2 pt-1 text-[13.5px] text-muted">
                    <LoaderCircle className="size-4 animate-spin text-brand" />
                    Думаю
                  </div>
                ) : (
                  <>
                    {pending.text && <Md text={pending.text} />}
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
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="mx-auto flex max-w-[820px] items-end gap-2 rounded-2xl border border-line bg-white p-2 pl-4 shadow-[0_4px_20px_-6px_rgba(15,23,42,.1)] focus-within:border-brand/50 focus-within:ring-4 focus-within:ring-brand/10"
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
              placeholder="Например: сгенерируй 5 сторис про зимний интенсив"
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
          <div className="mx-auto mt-2 max-w-[820px] text-center text-[11.5px] text-faint">Чат бесплатный. Генерация креативов списывает кредиты.</div>
        </div>
      </div>
      <ContextPanel />
    </div>
  );
}

function AiRow({ children, thinking }: { children: ReactNode; thinking?: boolean }) {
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

function Md({ text }: { text: string }) {
  return (
    <div className="md text-[14.5px] leading-[1.65] text-ink">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
    </div>
  );
}

function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("card overflow-hidden", className)}>
      {children}
    </motion.div>
  );
}

function CardHead({ icon, title, meta, children }: { icon?: ReactNode; title: ReactNode; meta?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-line px-4 py-3">
      {icon}
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13.5px] font-semibold">{title}</div>
        {meta && <div className="truncate text-[12px] text-muted">{meta}</div>}
      </div>
      {children}
    </div>
  );
}

function BlockView({ b, interactive, onUpdate, error }: { b: Block; interactive: boolean; onUpdate: (p: Partial<Block>) => void; error?: boolean }) {
  const s = useStore();
  switch (b.type) {
    case "text":
      return (
        <div className={error ? "text-muted" : undefined}>
          <Md text={b.text} />
        </div>
      );

    case "allocation":
      return (
        <Card>
          <CardHead icon={<Wallet className="size-4 text-brand" />} title={`Медиаплан на ${tenge(b.budget)}`} meta={`Сейчас ${tenge(b.prevBudget)} в месяц`}>
            {b.applied ? (
              <span className="flex items-center gap-1.5 text-[13px] font-medium text-good">
                <Check className="size-4" /> Применён
              </span>
            ) : (
              <Button
                size="sm"
                variant="ai"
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
          </CardHead>
          <div className="p-4">
            <AllocationCompare budget={b.budget} alloc={b.alloc} prevBudget={b.prevBudget} prevAlloc={b.prevAlloc} />
          </div>
        </Card>
      );

    case "creatives":
    case "preview":
      return <PreviewCard items={b.items} saved={b.saved} interactive={interactive} onSaved={() => onUpdate({ saved: true })} />;

    case "job":
      return <JobCard b={b} />;

    case "table":
      return (
        <Card>
          <CardHead icon={<CalendarDays className="size-4 text-brand" />} title={b.title} meta={`${b.rows.length} ${plural(b.rows.length, "строка", "строки", "строк")}`}>
            <Button size="sm" icon={<Download className="size-3.5" />} onClick={() => downloadCsv(b.title, b.columns, b.rows)}>
              CSV
            </Button>
          </CardHead>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-canvas text-left text-[12px] text-muted">
                  {b.columns.map((c) => (
                    <th key={c} className="px-4 py-2 font-medium">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((r, i) => (
                  <tr key={i} className="border-t border-line-2">
                    {r.map((cell, j) => (
                      <td key={j} className={cn("px-4 py-2.5 align-top", j === 0 && "whitespace-nowrap font-medium")}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      );

    case "report":
      return (
        <Card>
          <WeeklyReport />
        </Card>
      );
  }
}

function PreviewCard({ items, saved, interactive, onSaved }: { items: Creative[]; saved?: boolean; interactive: boolean; onSaved: () => void }) {
  const s = useStore();
  const groups = new Map<string, { channel: ChannelId; format: CreativeFormat; count: number }>();
  for (const c of items) {
    const f = c.format ?? (c.channel === "google" ? "search" : "post");
    const k = `${c.channel}:${f}`;
    groups.set(k, { channel: c.channel, format: f, count: (groups.get(k)?.count ?? 0) + 1 });
  }
  const cost = [...groups.values()].reduce((a, g) => a + g.count * FORMATS[g.format].cost, 0);

  return (
    <Card>
      <CardHead
        icon={<ImageIcon className="size-4 text-brand" />}
        title="Превью объявлений"
        meta={`${items.length} ${plural(items.length, "вариант", "варианта", "вариантов")}, тексты готовы, визуал по заглушке`}
      />
      <div className="flex gap-5 overflow-x-auto bg-canvas px-4 py-5">
        {items.map((c) => (
          <div key={c.id} className="shrink-0">
            <MiniPlacement c={c} />
            <div className="mt-2 flex items-center gap-1.5 text-[12px] text-muted">
              <ChannelMark id={c.channel} size={14} />
              {CH[c.channel].short} · {FORMATS[c.format ?? (c.channel === "google" ? "search" : "post")].label}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-4 py-3">
        {saved ? (
          <Link href="/creatives" className="mr-auto flex items-center gap-1.5 text-[13px] font-medium text-good">
            <Check className="size-4" /> Сохранены в креативы
          </Link>
        ) : (
          <Button
            size="sm"
            disabled={!interactive}
            onClick={() => {
              s.addCreatives(items.map((c) => ({ ...c, status: "draft" })));
              onSaved();
              s.toast({ tone: "success", title: "Тексты сохранены", body: "Черновики в разделе «Креативы»" });
            }}
          >
            Сохранить тексты
          </Button>
        )}
        <Button
          size="sm"
          variant="ai"
          disabled={!interactive}
          icon={<Wand2 className="size-3.5" />}
          onClick={() => {
            if (s.credits < cost) return s.openPaywall({ need: cost, what: "Генерация с визуалом" });
            for (const g of groups.values())
              s.addJob({ ...g, brief: items.find((c) => c.channel === g.channel)?.headline ?? "", cost: g.count * FORMATS[g.format].cost });
            s.toast({ tone: "success", title: "Генерация запущена", body: "Следите за ней в разделе «Креативы»" });
          }}
        >
          Сделать с визуалом · {cost} кр.
        </Button>
      </div>
    </Card>
  );
}

function JobCard({ b }: { b: Extract<Block, { type: "job" }> }) {
  const s = useStore();
  const job = s.jobs.find((j) => j.id === b.jobId);
  const status = job?.status ?? "awaiting";
  const lacking = Math.max(0, b.cost - s.credits);
  const f = FORMATS[b.format];

  return (
    <Card>
      <CardHead
        icon={<ChannelMark id={b.channel} size={28} />}
        title={`${b.count} ${plural(b.count, ...f.plural)} для ${CH[b.channel].short}`}
        meta={b.brief}
      >
        <Badge tone={status === "done" ? "good" : status === "generating" ? "brand" : "warn"} dot>
          {status === "done" ? "Готово" : status === "generating" ? "Генерируется" : "Ждёт кредитов"}
        </Badge>
      </CardHead>

      <div className="flex gap-2 overflow-x-auto px-4 py-4">
        {Array.from({ length: Math.min(b.count, 8) }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "relative grid shrink-0 place-items-center overflow-hidden rounded-lg border border-line",
              b.format === "story" || b.format === "reels" ? "h-[112px] w-[63px]" : b.format === "search" ? "h-[63px] w-[120px]" : "h-[84px] w-[84px]",
              status === "generating" ? "skeleton" : "bg-canvas",
            )}
          >
            {status === "awaiting" && <Lock className="size-3.5 text-faint" />}
            {status === "done" && <Check className="size-4 text-good" />}
          </div>
        ))}
        {b.count > 8 && <div className="grid w-12 shrink-0 place-items-center text-[12px] text-muted">+{b.count - 8}</div>}
      </div>

      {status === "generating" && (
        <div className="px-4 pb-4">
          <div className="h-1.5 overflow-hidden rounded-full bg-line-2">
            <div className="ai-gradient h-full rounded-full transition-[width] duration-700" style={{ width: `${job?.progress ?? 0}%` }} />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-line bg-canvas/60 px-4 py-3">
        <div className="mr-auto text-[12.5px] text-muted">
          Стоимость <b className="text-ink tnum">{b.cost} кр.</b>
          {status === "awaiting" && (
            <>
              {" "}
              · на балансе <b className="text-ink tnum">{num(s.credits)}</b>
            </>
          )}
        </div>
        <Link href="/creatives" className="flex items-center gap-1 text-[13px] font-medium text-brand hover:underline">
          В креативах <ArrowRight className="size-3.5" />
        </Link>
        {status === "awaiting" && (
          <Button size="sm" variant="ai" onClick={() => s.openPaywall({ need: lacking || b.cost, what: `${b.count} ${f.plural[2]}` })}>
            Пополнить
          </Button>
        )}
      </div>
    </Card>
  );
}

function downloadCsv(title: string, columns: string[], rows: string[][]) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const csv = "﻿" + [columns, ...rows].map((r) => r.map(esc).join(";")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${title}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function ContextPanel() {
  const s = useStore();
  const jobs = s.jobs.slice(0, 4);
  return (
    <aside className="hidden w-[300px] shrink-0 overflow-y-auto border-l border-line bg-white p-5 xl:block">
      <CreditsBadge />

      <div className="mt-6 flex items-center justify-between">
        <span className="text-[13px] text-muted">Реклама</span>
        <Badge tone={s.launched ? "warn" : "neutral"} dot>
          {s.launched ? "На проверке" : "Не запущена"}
        </Badge>
      </div>

      <div className="mt-5 flex items-baseline justify-between">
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

      {jobs.length > 0 && (
        <div className="mt-6 border-t border-line pt-5">
          <div className="mb-2.5 text-[13px] font-semibold">Генерации</div>
          <div className="space-y-2">
            {jobs.map((j) => (
              <Link key={j.id} href="/creatives" className="flex items-center gap-2.5 rounded-lg px-1 py-1 hover:bg-canvas">
                <ChannelMark id={j.channel} size={22} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-medium">
                    {j.count} {plural(j.count, ...FORMATS[j.format].plural)}
                  </div>
                  <div className="text-[11.5px] text-muted">{j.status === "done" ? "Готово" : j.status === "generating" ? `${Math.round(j.progress)}%` : "Ждёт кредитов"}</div>
                </div>
                {j.status === "awaiting" && <Lock className="size-3.5 text-faint" />}
              </Link>
            ))}
          </div>
        </div>
      )}

      {!s.launched && (
        <Link href="/dashboard" className="mt-6 flex h-10 items-center justify-center rounded-xl bg-ink text-[13.5px] font-medium text-white hover:bg-ink/90">
          Перейти к запуску
        </Link>
      )}
    </aside>
  );
}
