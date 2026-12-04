"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, Lock, LockOpen, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Area, ComposedChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AllocationCompare } from "@/components/blocks";
import { ThinkingSteps } from "@/components/Thinking";
import { Button, ChannelMark, Delta, PageHeader } from "@/components/ui";
import { CHANNELS, type ChannelId } from "@/lib/data";
import { forecast, optimize } from "@/lib/model";
import { cn, num, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

const PRESETS = [300_000, 450_000, 600_000, 1_000_000];

export default function BudgetPage() {
  const s = useStore();
  const [draft, setDraft] = useState(s.budget);
  const [locks, setLocks] = useState<Partial<Record<ChannelId, number>>>({});
  const [phase, setPhase] = useState<"idle" | "thinking" | "ready">("idle");
  const [proposal, setProposal] = useState<Record<ChannelId, number> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const changed = draft !== s.budget || Object.keys(locks).length > 0;

  // пересчёт с задержкой после изменения
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!changed) {
      setPhase("idle");
      setProposal(null);
      return;
    }
    timer.current = setTimeout(() => setPhase("thinking"), 500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [draft, locks, changed]);

  const cur = forecast(s.budget, s.allocation);

  const pacing = useMemo(() => {
    const days = 31;
    const spentPerDay = [13_900, 15_200, 14_100, 14_800, 14_900];
    const cum = spentPerDay.map((_, i) => spentPerDay.slice(0, i + 1).reduce((a, b) => a + b, 0));
    const spent = cum[cum.length - 1];
    const n = spentPerDay.length;
    return Array.from({ length: days }, (_, i) => ({
      day: `${i + 1}`,
      plan: Math.round((s.budget / days) * (i + 1)),
      fact: i < n ? cum[i] : undefined,
      forecast: i >= n - 1 ? Math.round(spent + ((s.budget - spent) / (days - n)) * (i + 1 - n)) : undefined,
    }));
  }, [s.budget]);

  return (
    <>
      <PageHeader title="Бюджет" subtitle="Вы задаёте сумму на месяц. AI сам распределяет её между каналами и следит за темпом расхода." />

      <div className="grid gap-5 lg:grid-cols-[1fr_400px]">
        <div className="card p-6">
          <div className="text-[13px] text-muted">Бюджет на месяц</div>
          <div className="mt-1 flex items-baseline gap-3">
            <input
              value={num(draft)}
              onChange={(e) => {
                const v = parseInt(e.target.value.replace(/\D/g, "") || "0", 10);
                setDraft(Math.min(5_000_000, v));
              }}
              style={{ width: `${num(draft).length * 0.62 + 0.3}em` }}
              className="bg-transparent text-[40px] font-semibold tracking-tight outline-none tnum"
            />
            <span className="text-[24px] font-semibold text-faint">₸</span>
            {draft !== s.budget && draft > 0 && <Delta value={draft / s.budget - 1} className="text-[14px]" />}
          </div>
          <input type="range" className="range mt-4 w-full" min={100_000} max={2_000_000} step={10_000} value={draft} onChange={(e) => setDraft(Number(e.target.value))} />
          <div className="mt-3 flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => setDraft(p)}
                className={cn("rounded-full border px-3 py-1 text-[12.5px] cursor-pointer", draft === p ? "border-brand bg-brand-50 text-brand" : "border-line text-ink-2 hover:bg-canvas")}
              >
                {tenge(p, { compact: true })}
              </button>
            ))}
          </div>

          <div className="mt-7 flex items-center justify-between">
            <div className="text-[15px] font-semibold">Распределение по каналам</div>
            <div className="text-[12px] text-muted">Закрепите долю канала, если не хотите, чтобы AI её менял</div>
          </div>

          <div className="mt-4 space-y-2">
            {CHANNELS.map((c) => {
              const share = proposal?.[c.id] ?? s.allocation[c.id];
              const locked = locks[c.id] !== undefined;
              return (
                <div key={c.id} className="flex items-center gap-3 rounded-xl border border-line-2 px-3 py-2.5">
                  <ChannelMark id={c.id} size={28} />
                  <div className="w-[120px] shrink-0">
                    <div className="text-[13.5px] font-medium">{c.short}</div>
                    <div className="text-[11.5px] text-muted">{c.role}</div>
                  </div>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-line-2">
                    <motion.div className="h-full rounded-full" style={{ background: c.color }} animate={{ width: `${share * 100}%` }} transition={{ duration: 0.6 }} />
                  </div>
                  <div className="w-10 text-right text-[12.5px] text-muted tnum">{Math.round(share * 100)}%</div>
                  <div className="w-[92px] text-right text-[13.5px] font-semibold tnum">{tenge(Math.round((draft * share) / 1000) * 1000)}</div>
                  <button
                    title={locked ? "Снять закрепление" : "Закрепить долю"}
                    onClick={() =>
                      setLocks((l) => {
                        const n = { ...l };
                        if (locked) delete n[c.id];
                        else n[c.id] = s.allocation[c.id];
                        return n;
                      })
                    }
                    className={cn("grid size-7 place-items-center rounded-md cursor-pointer", locked ? "bg-brand-soft text-brand" : "text-faint hover:bg-line-2")}
                  >
                    {locked ? <Lock className="size-3.5" /> : <LockOpen className="size-3.5" />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-5">
          <div className="card relative overflow-hidden p-5">
            <div className="flex items-center gap-2 text-[15px] font-semibold">
              <Sparkles className="size-4 text-brand" /> Прогноз на месяц
            </div>
            <AnimatePresence mode="wait">
              {phase === "thinking" ? (
                <motion.div key="t" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4">
                  <ThinkingSteps
                    compact
                    title="Пересчитываю медиаплан"
                    stepMs={600}
                    steps={["Оцениваю отдачу каждого канала", "Учитываю потолок спроса в Google", "Распределяю бюджет"]}
                    onDone={() => {
                      setProposal(optimize(draft, locks));
                      setPhase("ready");
                    }}
                  />
                </motion.div>
              ) : phase === "ready" && proposal ? (
                <motion.div key="r" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
                  <AllocationCompare budget={draft} alloc={proposal} prevBudget={s.budget} prevAlloc={s.allocation} />
                  <div className="mt-4 flex gap-2">
                    <Button
                      variant="secondary"
                      className="flex-1"
                      onClick={() => {
                        setDraft(s.budget);
                        setLocks({});
                      }}
                    >
                      Сбросить
                    </Button>
                    <Button
                      variant="ai"
                      className="flex-1"
                      icon={<Check className="size-4" />}
                      onClick={() => {
                        s.applyBudget(draft, proposal);
                        setLocks({});
                        s.toast({ tone: "success", title: "Бюджет обновлён", body: `${tenge(draft)} в месяц. Кампании обновятся в течение часа.` });
                      }}
                    >
                      Применить
                    </Button>
                  </div>
                </motion.div>
              ) : (
                <motion.div key="i" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 grid grid-cols-2 gap-2.5">
                  <Big label="Заявки" value={num(cur.leads)} />
                  <Big label="Цена заявки" value={tenge(cur.cpl)} />
                  <Big label="Оплаты" value={num(cur.sales)} />
                  <Big label="Окупаемость" value={`${cur.roas.toFixed(1).replace(".", ",")}x`} />
                  <div className="col-span-2 text-[12px] leading-relaxed text-muted">
                    Двигайте ползунок, и AI покажет, как изменится распределение и результат. Ничего не меняется, пока вы не нажмёте «Применить».
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <div className="text-[15px] font-semibold">Темп расхода · декабрь</div>
              <span className="rounded-full bg-good-soft px-2 py-0.5 text-[11.5px] font-medium text-good">По плану</span>
            </div>
            <div className="mt-3 h-[170px]">
              <ResponsiveContainer>
                <ComposedChart data={pacing} margin={{ top: 4, right: 4, left: -14, bottom: 0 }}>
                  <defs>
                    <linearGradient id="pf" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0" stopColor="#5b4cf0" stopOpacity={0.3} />
                      <stop offset="1" stopColor="#5b4cf0" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#eef0f4" />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} interval={5} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} tickFormatter={(v: number) => `${Math.round(v / 1000)}к`} />
                  <Tooltip formatter={(v) => tenge(Number(v))} labelFormatter={(l) => `${l} декабря`} contentStyle={{ borderRadius: 12, border: "1px solid #e7e9ee", fontSize: 12 }} />
                  <Line dataKey="plan" name="План" stroke="#cbd2dc" strokeDasharray="4 4" dot={false} strokeWidth={1.5} />
                  <Line dataKey="forecast" name="Прогноз" stroke="#a5a0f5" strokeDasharray="2 3" dot={false} strokeWidth={1.5} />
                  <Area dataKey="fact" name="Факт" stroke="#5b4cf0" fill="url(#pf)" strokeWidth={2} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 text-[12px] text-muted">Потрачено {tenge(72_900)} за 5 дней. AI выравнивает расход, чтобы бюджет не закончился раньше конца месяца.</div>
          </div>
        </div>
      </div>
    </>
  );
}

function Big({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-canvas p-3">
      <div className="text-[12px] text-muted">{label}</div>
      <div className="text-[20px] font-semibold tracking-tight tnum">{value}</div>
    </div>
  );
}
