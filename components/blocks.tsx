"use client";

import { motion } from "motion/react";
import { ArrowRight, Check, Undo2, X } from "lucide-react";
import { useState } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CH, CHANNELS, SERIES, type ChannelId, type Creative, type Decision } from "@/lib/data";
import { cn, num, pct, tenge } from "@/lib/format";
import { forecast } from "@/lib/model";
import { Badge, Button, ChannelMark, Delta, STATUS_META } from "./ui";

// ---------- KPI ----------

const totals = CHANNELS.reduce(
  (a, c) => ({ spend: a.spend + c.spend, leads: a.leads + c.leads, trials: a.trials + c.trials, sales: a.sales + c.sales }),
  { spend: 0, leads: 0, trials: 0, sales: 0 },
);
export const TOTALS = { ...totals, cpl: totals.spend / totals.leads, revenue: totals.sales * 45_000, roas: (totals.sales * 45_000) / totals.spend };

export function KpiStrip({ compact, leadsBonus = 0 }: { compact?: boolean; leadsBonus?: number }) {
  const items = [
    { label: "Заявки", value: num(TOTALS.leads + leadsBonus), delta: 0.24, hint: "за 30 дней" },
    { label: "Цена заявки", value: tenge(TOTALS.cpl), delta: -0.18, invert: true, hint: "CPL" },
    { label: "Пробные занятия", value: num(TOTALS.trials), delta: 0.31, hint: `${pct(TOTALS.trials / TOTALS.leads)} доходимость` },
    { label: "Оплаты", value: num(TOTALS.sales), delta: 0.38, hint: tenge(TOTALS.revenue, { compact: true }) },
    { label: "Окупаемость", value: `${TOTALS.roas.toFixed(1).replace(".", ",")}x`, delta: 0.21, hint: "ROAS" },
  ];
  return (
    <div className={cn("grid gap-3", compact ? "grid-cols-2 sm:grid-cols-5" : "grid-cols-2 lg:grid-cols-5")}>
      {items.map((k, i) => (
        <motion.div
          key={k.label}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          className={cn("card", compact ? "p-3" : "p-4")}
        >
          <div className="text-[12.5px] text-muted">{k.label}</div>
          <div className={cn("mt-1 font-semibold tracking-tight tnum", compact ? "text-[18px]" : "text-[24px]")}>{k.value}</div>
          <div className="mt-1 flex items-center gap-1.5">
            <Delta value={k.delta} invert={k.invert} />
            <span className="truncate text-[11.5px] text-faint">{k.hint}</span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// ---------- График ----------

type Metric = "leads" | "spend" | "cpl";

export function LeadsChart({ height = 280, controls = true }: { height?: number; controls?: boolean }) {
  const [metric, setMetric] = useState<Metric>("leads");
  return (
    <div>
      {controls && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-[10px] bg-line-2 p-0.5 text-[13px]">
            {(
              [
                ["leads", "Заявки по каналам"],
                ["spend", "Расход"],
                ["cpl", "Цена заявки"],
              ] as [Metric, string][]
            ).map(([m, l]) => (
              <button
                key={m}
                onClick={() => setMetric(m)}
                className={cn("rounded-lg px-3 py-1.5 transition-all cursor-pointer", metric === m ? "bg-white font-medium shadow-sm" : "text-muted hover:text-ink")}
              >
                {l}
              </button>
            ))}
          </div>
          {metric === "leads" && (
            <div className="flex flex-wrap gap-3">
              {CHANNELS.map((c) => (
                <span key={c.id} className="flex items-center gap-1.5 text-[12px] text-muted">
                  <span className="size-2 rounded-full" style={{ background: c.color }} />
                  {c.short}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={SERIES} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
            <defs>
              {CHANNELS.map((c) => (
                <linearGradient key={c.id} id={`g-${c.id}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor={c.color} stopOpacity={0.35} />
                  <stop offset="1" stopColor={c.color} stopOpacity={0.08} />
                </linearGradient>
              ))}
              <linearGradient id="g-brand" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#5b4cf0" stopOpacity={0.25} />
                <stop offset="1" stopColor="#5b4cf0" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#eef0f4" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} interval={4} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "#94a3b8" }}
              tickFormatter={(v: number) => (metric === "leads" ? String(v) : `${Math.round(v / 1000)}к`)}
            />
            <Tooltip content={<ChartTip metric={metric} />} cursor={{ stroke: "#cbd2dc", strokeDasharray: "3 3" }} />
            <ReferenceLine
              x="2 дек"
              stroke="#5b4cf0"
              strokeDasharray="4 4"
              label={{ value: "AI: YouTube → Meta", position: "insideTopRight", fill: "#5b4cf0", fontSize: 11, fontWeight: 500 }}
            />
            {metric === "leads" ? (
              CHANNELS.map((c) => (
                <Area key={c.id} type="monotone" dataKey={c.id} stackId="1" stroke={c.color} strokeWidth={1.5} fill={`url(#g-${c.id})`} animationDuration={700} />
              ))
            ) : (
              <Area type="monotone" dataKey={metric} stroke="#5b4cf0" strokeWidth={2} fill="url(#g-brand)" animationDuration={700} />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

interface TipProps {
  active?: boolean;
  label?: string;
  metric: Metric;
  payload?: { dataKey: string; value: number; payload: Record<string, number> }[];
}
function ChartTip({ active, payload, label, metric }: TipProps) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-white p-3 text-[12.5px] shadow-lg">
      <div className="mb-1.5 font-semibold">{label}</div>
      {metric === "leads" ? (
        <>
          {CHANNELS.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-6">
              <span className="flex items-center gap-1.5 text-muted">
                <span className="size-2 rounded-full" style={{ background: c.color }} />
                {c.short}
              </span>
              <span className="tnum font-medium">{p[c.id]}</span>
            </div>
          ))}
          <div className="mt-1.5 flex justify-between border-t border-line pt-1.5 font-semibold">
            <span>Всего</span>
            <span className="tnum">{p.leads}</span>
          </div>
        </>
      ) : (
        <div className="tnum font-medium">{metric === "spend" ? tenge(p.spend) : tenge(p.cpl)}</div>
      )}
    </div>
  );
}

// ---------- Распределение бюджета ----------

export function AllocationCompare({
  budget,
  alloc,
  prevBudget,
  prevAlloc,
}: {
  budget: number;
  alloc: Record<ChannelId, number>;
  prevBudget: number;
  prevAlloc: Record<ChannelId, number>;
}) {
  const max = Math.max(...CHANNELS.map((c) => Math.max(budget * alloc[c.id], prevBudget * prevAlloc[c.id])));
  const nf = forecast(budget, alloc);
  const of = forecast(prevBudget, prevAlloc);
  return (
    <div>
      <div className="space-y-3">
        {CHANNELS.map((c, i) => {
          const now = budget * alloc[c.id];
          const was = prevBudget * prevAlloc[c.id];
          const d = was ? now / was - 1 : 0;
          return (
            <div key={c.id} className="flex items-center gap-3">
              <ChannelMark id={c.id} size={26} />
              <div className="w-[76px] shrink-0 text-[13px] font-medium">{c.short}</div>
              <div className="relative h-7 flex-1 overflow-hidden rounded-lg bg-line-2">
                <div className="absolute inset-y-0 left-0 rounded-lg border-r-2 border-dashed border-faint/60" style={{ width: `${(was / max) * 100}%` }} />
                <motion.div
                  className="absolute inset-y-1 left-0 rounded-md"
                  style={{ background: c.color, opacity: 0.85 }}
                  initial={{ width: `${(was / max) * 100}%` }}
                  animate={{ width: `${(now / max) * 100}%` }}
                  transition={{ delay: 0.15 + i * 0.07, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
                />
              </div>
              <div className="w-[92px] shrink-0 text-right text-[13px] font-semibold tnum">{tenge(Math.round(now / 1000) * 1000)}</div>
              <div className="w-[54px] shrink-0 text-right">{Math.abs(d) > 0.005 ? <Delta value={d} /> : <span className="text-[12px] text-faint">—</span>}</div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-canvas p-3 text-[12.5px]">
        <Fc label="Заявок / мес" was={of.leads} now={nf.leads} fmt={(n) => num(n)} />
        <Fc label="Цена заявки" was={of.cpl} now={nf.cpl} fmt={(n) => tenge(n)} invert />
        <Fc label="Оплат / мес" was={of.sales} now={nf.sales} fmt={(n) => num(n)} />
      </div>
    </div>
  );
}

function Fc({ label, was, now, fmt, invert }: { label: string; was: number; now: number; fmt: (n: number) => string; invert?: boolean }) {
  return (
    <div>
      <div className="text-muted">{label}</div>
      <div className="mt-0.5 flex items-baseline gap-1.5">
        <span className="text-[15px] font-semibold tnum">{fmt(now)}</span>
        {Math.abs(now / was - 1) > 0.005 && <Delta value={now / was - 1} invert={invert} />}
      </div>
    </div>
  );
}

// ---------- Креатив ----------

export function CreativeCard({ c, onOpen, compact }: { c: Creative; onOpen?: () => void; compact?: boolean }) {
  const st = STATUS_META[c.status];
  const vertical = c.channel === "tiktok";
  return (
    <motion.div
      layout
      initial={c.isNew ? { opacity: 0, y: 10, scale: 0.98 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      onClick={onOpen}
      className={cn("card group flex flex-col overflow-hidden transition-shadow", onOpen && "cursor-pointer hover:shadow-md")}
    >
      <div className={cn("relative overflow-hidden bg-line-2", compact ? "aspect-[4/3]" : "aspect-[4/3]")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.image} alt="" className={cn("h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]", vertical && "object-top")} />
        <div className={cn("absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-white/95 p-0.5 text-[11.5px] font-medium shadow-sm", !compact && "pr-2")}>
          <ChannelMark id={c.channel} size={18} />
          {!compact && CH[c.channel].short}
        </div>
        <div className="absolute right-2.5 top-2.5">
          <Badge tone={st.tone} dot className="bg-white/95 shadow-sm">
            {st.label}
          </Badge>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-3.5">
        <div className={cn("font-semibold leading-snug", compact ? "line-clamp-2 text-[13px]" : "line-clamp-2 text-[14px]")}>{c.headline}</div>
        {!compact && <div className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-muted">{c.text}</div>}
        <div className="mt-auto flex items-center gap-3 pt-3 text-[12px]">
          <div>
            <span className="text-muted">{c.metricLabel} </span>
            <span className="font-semibold tnum">{c.metric}</span>
          </div>
          {c.cpl && (
            <div>
              <span className="text-muted">{c.isNew ? "Прогноз CPL " : "CPL "}</span>
              <span className="font-semibold tnum">{tenge(c.cpl)}</span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ---------- Решение ----------

export function DecisionCard({
  d,
  onApprove,
  onReject,
  onRevert,
  compact,
}: {
  d: Decision;
  onApprove?: () => void;
  onReject?: () => void;
  onRevert?: () => void;
  compact?: boolean;
}) {
  const pending = d.status === "pending";
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("card overflow-hidden", pending && "border-brand/40 ring-4 ring-brand/8")}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          {d.from && d.to ? (
            <div className="flex shrink-0 items-center gap-1 rounded-xl bg-canvas p-1.5">
              <ChannelMark id={d.from} size={26} />
              <ArrowRight className="size-3.5 text-faint" />
              <ChannelMark id={d.to} size={26} />
            </div>
          ) : d.to ? (
            <div className="rounded-xl bg-canvas p-1.5">
              <ChannelMark id={d.to} size={26} />
            </div>
          ) : null}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[14.5px] font-semibold">{d.title}</span>
              {pending && <Badge tone="brand" dot>Ждёт одобрения</Badge>}
              {d.status === "reverted" && <Badge>Откачено</Badge>}
              {d.status === "rejected" && <Badge>Отклонено</Badge>}
            </div>
            <div className="mt-0.5 text-[12px] text-faint">
              {d.date}
              {d.time && ` · ${d.time}`} · уверенность {Math.round(d.confidence * 100)}%
            </div>
          </div>
        </div>
        <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">{d.reason}</p>
        {!compact && (
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {d.evidence.map((e) => (
              <div key={e.label} className="rounded-lg bg-canvas px-3 py-2">
                <div className="text-[11.5px] text-muted">{e.label}</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[13px] tnum">
                  <span className={e.after !== "—" ? "text-faint line-through decoration-faint/50" : "font-semibold"}>{e.before}</span>
                  {e.after !== "—" && (
                    <>
                      <ArrowRight className="size-3 text-faint" />
                      <span className={cn("font-semibold", e.good && "text-good")}>{e.after}</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className={cn("flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5", pending ? "bg-brand-50" : "bg-canvas/60")}>
        <div className="text-[12.5px] font-medium text-good">{d.impact}</div>
        {pending && onApprove && (
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" icon={<X className="size-3.5" />} onClick={onReject}>
              Отклонить
            </Button>
            <Button size="sm" variant="ai" icon={<Check className="size-3.5" />} onClick={onApprove}>
              Одобрить
            </Button>
          </div>
        )}
        {d.status === "applied" && onRevert && (
          <Button size="sm" variant="ghost" icon={<Undo2 className="size-3.5" />} onClick={onRevert}>
            Откатить
          </Button>
        )}
      </div>
    </motion.div>
  );
}
