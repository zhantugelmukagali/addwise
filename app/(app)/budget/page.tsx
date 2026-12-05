"use client";

import { motion } from "motion/react";
import { Check, Lock, LockOpen } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, ChannelMark, Delta } from "@/components/ui";
import { CHANNELS, type ChannelId } from "@/lib/data";
import { optimize } from "@/lib/model";
import { cn, num, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

const PRESETS = [200_000, 450_000, 700_000, 1_000_000];

export default function BudgetPage() {
  const s = useStore();
  const [draft, setDraft] = useState(s.budget);
  const [locks, setLocks] = useState<Partial<Record<ChannelId, number>>>({});

  const changed = draft !== s.budget || Object.keys(locks).length > 0;
  const alloc = useMemo(() => (changed ? optimize(draft, s.profile.price, locks) : s.allocation), [changed, draft, locks, s.profile.price, s.allocation]);

  return (
    <>
      <h1 className="mb-6 text-[26px] font-semibold tracking-tight">Бюджет</h1>

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="card p-6">
          <div className="text-[13px] text-muted">В месяц</div>
          <div className="mt-1 flex items-baseline gap-3">
            <input
              value={num(draft)}
              onChange={(e) => setDraft(Math.min(5_000_000, parseInt(e.target.value.replace(/\D/g, "") || "0", 10)))}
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

          <div className="mt-8 mb-3 text-[15px] font-semibold">Распределение</div>
          <div className="space-y-2">
            {CHANNELS.map((c) => {
              const share = alloc[c.id];
              const locked = locks[c.id] !== undefined;
              return (
                <div key={c.id} className="flex items-center gap-3 rounded-xl border border-line-2 px-3 py-2.5">
                  <ChannelMark id={c.id} size={28} />
                  <div className="w-[90px] shrink-0 text-[13.5px] font-medium">{c.short}</div>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-line-2">
                    <motion.div className="h-full rounded-full" style={{ background: c.color }} animate={{ width: `${share * 100}%` }} transition={{ duration: 0.5 }} />
                  </div>
                  <div className="w-10 text-right text-[12.5px] text-muted tnum">{Math.round(share * 100)}%</div>
                  <div className="w-[92px] text-right text-[13.5px] font-semibold tnum">{tenge(Math.round((draft * share) / 1000) * 1000)}</div>
                  <button
                    title={locked ? "Открепить" : "Закрепить долю"}
                    onClick={() =>
                      setLocks((l) => {
                        const n = { ...l };
                        if (locked) delete n[c.id];
                        else n[c.id] = alloc[c.id];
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

        <div className="card h-fit p-6">
          <div className="text-[15px] font-semibold">Итого</div>
          <div className="mt-4 space-y-2.5 text-[13.5px]">
            <div className="flex justify-between">
              <span className="text-muted">В месяц</span>
              <span className="font-semibold tnum">{tenge(draft)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">В день</span>
              <span className="font-semibold tnum">≈ {tenge(Math.round(draft / 30 / 100) * 100)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Списание</span>
              <span className="font-medium">по факту показов</span>
            </div>
          </div>
          <div className="mt-4 rounded-xl bg-canvas p-3 text-[12.5px] leading-relaxed text-muted">
            После запуска AI будет перекладывать деньги между каналами в рамках этой суммы.
          </div>
          {changed && (
            <div className="mt-5 flex gap-2">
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
                  s.applyBudget(draft, alloc);
                  setLocks({});
                  s.toast({ tone: "success", title: "Бюджет обновлён", body: `${tenge(draft)} в месяц` });
                }}
              >
                Применить
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
