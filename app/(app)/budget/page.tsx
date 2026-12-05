"use client";

import { Check, GripVertical, Lock, RotateCcw, Shield, Sparkles } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button, ChannelMark, Delta } from "@/components/ui";
import { CHANNEL_IDS, CHANNELS, type ChannelId } from "@/lib/data";
import { optimize } from "@/lib/model";
import { cn, num, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

const PRESETS = [200_000, 450_000, 700_000, 1_000_000];
const MIN = 0.05;

type Alloc = Record<ChannelId, number>;

export default function BudgetPage() {
  const s = useStore();
  const [budget, setBudget] = useState(s.budget);
  const [alloc, setAlloc] = useState<Alloc>(s.allocation);
  const ai = useMemo(() => optimize(budget, s.profile.price), [budget, s.profile.price]);

  const changed = budget !== s.budget || CHANNEL_IDS.some((id) => Math.abs(alloc[id] - s.allocation[id]) > 0.004);
  const manual = CHANNEL_IDS.some((id) => Math.abs(alloc[id] - ai[id]) > 0.02);
  const k = (n: number) => Math.round(n / 1000) * 1000;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[26px] font-semibold tracking-tight">Бюджет</h1>
        {changed && (
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setBudget(s.budget);
                setAlloc(s.allocation);
              }}
            >
              Отменить
            </Button>
            <Button
              variant="ai"
              icon={<Check className="size-4" />}
              onClick={() => {
                s.applyBudget(budget, alloc);
                s.toast({ tone: "success", title: "Бюджет сохранён", body: `${tenge(budget)} в месяц` });
              }}
            >
              Сохранить
            </Button>
          </div>
        )}
      </div>

      {/* Сумма */}
      <div className="card p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[13px] text-muted">В месяц</div>
            <div className="mt-1 flex items-baseline gap-3">
              <input
                aria-label="Бюджет в месяц"
                value={num(budget)}
                onChange={(e) => {
                  const v = Math.min(5_000_000, parseInt(e.target.value.replace(/\D/g, "") || "0", 10));
                  setBudget(v);
                }}
                style={{ width: `${num(budget).length * 0.62 + 0.3}em` }}
                className="bg-transparent text-[40px] font-semibold tracking-tight outline-none tnum"
              />
              <span className="text-[24px] font-semibold text-faint">₸</span>
              {budget !== s.budget && budget > 0 && <Delta value={budget / s.budget - 1} className="text-[14px]" />}
            </div>
          </div>
          <div className="text-right text-[13px] text-muted">
            ≈ <b className="text-ink tnum">{tenge(Math.round(budget / 30 / 100) * 100)}</b> в день
            <br />
            списание по факту показов
          </div>
        </div>
        <input type="range" className="range mt-4 w-full" min={100_000} max={2_000_000} step={10_000} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p}
              onClick={() => setBudget(p)}
              className={cn("rounded-full border px-3 py-1 text-[12.5px] cursor-pointer", budget === p ? "border-brand bg-brand-50 text-brand" : "border-line text-ink-2 hover:bg-canvas")}
            >
              {tenge(p, { compact: true })}
            </button>
          ))}
        </div>
      </div>

      {/* Распределение */}
      <div className="card mt-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[16px] font-semibold">Распределение по каналам</div>
            <div className="mt-0.5 text-[13px] text-muted">Перетащите границы, чтобы поменять доли вручную</div>
          </div>
          {manual ? (
            <Button size="sm" variant="secondary" icon={<RotateCcw className="size-3.5" />} onClick={() => setAlloc(ai)}>
              Вернуть рекомендацию AI
            </Button>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-medium text-brand">
              <Sparkles className="size-3.5" /> Рекомендация AI
            </span>
          )}
        </div>

        <DragBar alloc={alloc} ai={ai} budget={budget} onChange={setAlloc} />

        <div className="mt-6 grid gap-3 md:grid-cols-3">
          {CHANNELS.map((c) => {
            const diff = alloc[c.id] - ai[c.id];
            const prot = s.protectedChannels.includes(c.id);
            return (
              <div key={c.id} className="rounded-xl border border-line p-4">
                <div className="flex items-center gap-2.5">
                  <ChannelMark id={c.id} size={26} />
                  <div className="flex-1">
                    <div className="text-[14px] font-medium">{c.short}</div>
                    <div className="text-[12px] text-muted">{c.role}</div>
                  </div>
                  {prot && (
                    <span title="Защищён: AI не уменьшает бюджет" className="text-brand">
                      <Shield className="size-4" />
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-[20px] font-semibold tnum">{tenge(k(budget * alloc[c.id]))}</span>
                  <span className="text-[13px] text-muted tnum">{Math.round(alloc[c.id] * 100)}%</span>
                </div>
                <div className={cn("mt-1 text-[12px]", Math.abs(diff) > 0.02 ? "text-warn" : "text-faint")}>
                  {Math.abs(diff) > 0.02
                    ? `AI советует ${Math.round(ai[c.id] * 100)}% (${diff > 0 ? "меньше" : "больше"} на ${tenge(k(Math.abs(diff) * budget))})`
                    : "Совпадает с рекомендацией AI"}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-canvas p-3.5 text-[12.5px] leading-relaxed text-muted">
          <Lock className="mt-0.5 size-3.5 shrink-0" />
          После запуска AI перераспределяет деньги внутри этой суммы по правилам автопилота. Защищённые каналы он не уменьшает: это настраивается в разделе «Решения».
        </div>
      </div>
    </>
  );
}

/** Сегментированная полоса с перетаскиваемыми границами между каналами. */
function DragBar({ alloc, ai, budget, onChange }: { alloc: Alloc; ai: Alloc; budget: number; onChange: (a: Alloc) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const ids = CHANNEL_IDS;
  const cum = ids.reduce<number[]>((a, id, i) => [...a, (a[i - 1] ?? 0) + alloc[id]], []);
  const aiCum = ids.reduce<number[]>((a, id, i) => [...a, (a[i - 1] ?? 0) + ai[id]], []);

  const move = (handle: number, clientX: number) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    let x = (clientX - box.left) / box.width;
    const lo = (handle === 0 ? 0 : cum[handle - 1]) + MIN;
    const hi = (handle + 1 < ids.length - 1 ? cum[handle + 1] : 1) - MIN;
    x = Math.min(hi, Math.max(lo, x));
    const prev = handle === 0 ? 0 : cum[handle - 1];
    const next = { ...alloc };
    next[ids[handle]] = x - prev;
    next[ids[handle + 1]] = cum[handle + 1] - x;
    onChange(next);
  };

  const nudge = (handle: number, d: number) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    move(handle, box.left + (cum[handle] + d) * box.width);
  };

  return (
    <div className="mt-6 select-none">
      <div ref={ref} className="relative h-16">
        <div className="absolute inset-0 flex overflow-hidden rounded-xl">
          {ids.map((id, i) => (
            <div key={id} className="flex h-full items-center px-3 text-white" style={{ width: `${alloc[id] * 100}%`, background: CHANNELS[i].color }}>
              {alloc[id] > 0.09 && (
                <div className="min-w-0 leading-tight">
                  <div className="truncate text-[12.5px] font-semibold">{CHANNELS[i].short}</div>
                  <div className="truncate text-[11.5px] opacity-80 tnum">{tenge(Math.round((budget * alloc[id]) / 1000) * 1000)}</div>
                </div>
              )}
            </div>
          ))}
        </div>
        {/* рекомендация AI */}
        {aiCum.slice(0, -1).map((x, i) => (
          <div key={`ai-${i}`} className="pointer-events-none absolute -bottom-2 -top-2 w-0 border-l-2 border-dashed border-ink/35" style={{ left: `${x * 100}%` }} />
        ))}
        {/* ручки */}
        {cum.slice(0, -1).map((x, i) => (
          <button
            key={i}
            type="button"
            role="slider"
            aria-label={`Граница ${CHANNELS[i].short} и ${CHANNELS[i + 1].short}`}
            aria-valuenow={Math.round(x * 100)}
            onPointerDown={(e) => {
              (e.target as HTMLElement).setPointerCapture(e.pointerId);
              setDrag(i);
            }}
            onPointerMove={(e) => drag === i && move(i, e.clientX)}
            onPointerUp={() => setDrag(null)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") nudge(i, -0.01);
              if (e.key === "ArrowRight") nudge(i, 0.01);
            }}
            className={cn(
              "absolute top-1/2 z-10 grid h-10 w-5 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize place-items-center rounded-md border border-line bg-white shadow-md transition-transform",
              drag === i && "scale-110 border-brand",
            )}
            style={{ left: `${x * 100}%` }}
          >
            <GripVertical className="size-3.5 text-muted" />
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11.5px] text-muted">
        <span className="inline-block h-3 w-0 border-l-2 border-dashed border-ink/35" /> рекомендация AI
      </div>
    </div>
  );
}
