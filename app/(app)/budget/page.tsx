"use client";

import { Lock, LockOpen } from "lucide-react";
import { useMemo, useState } from "react";
import { AllocationBar } from "@/components/blocks";
import { Button, ChannelMark, PageHeader, Panel } from "@/components/ui";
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
      <PageHeader
        title="Бюджет"
        actions={
          changed && (
            <>
              <Button
                onClick={() => {
                  setDraft(s.budget);
                  setLocks({});
                }}
              >
                Отменить
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  s.applyBudget(draft, alloc);
                  setLocks({});
                  s.toast({ tone: "success", title: "Бюджет изменён", body: `${tenge(draft)} в месяц` });
                }}
              >
                Сохранить
              </Button>
            </>
          )
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="space-y-5">
          <Panel title="Сумма в месяц">
            <div className="flex items-baseline gap-2">
              <input
                aria-label="Бюджет в месяц"
                value={num(draft)}
                onChange={(e) => setDraft(Math.min(5_000_000, parseInt(e.target.value.replace(/\D/g, "") || "0", 10)))}
                style={{ width: `${num(draft).length * 0.6 + 0.2}em` }}
                className="bg-transparent text-[34px] font-semibold tracking-[-0.02em] outline-none tnum"
              />
              <span className="text-[20px] font-medium text-faint">₸</span>
            </div>
            <input type="range" aria-label="Бюджет" className="range mt-4 w-full" min={100_000} max={2_000_000} step={10_000} value={draft} onChange={(e) => setDraft(Number(e.target.value))} />
            <div className="mt-3 flex gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  onClick={() => setDraft(p)}
                  className={cn("rounded border px-2 py-0.5 text-[12px] tnum cursor-pointer", draft === p ? "border-ink text-ink" : "border-line text-muted hover:text-ink")}
                >
                  {tenge(p, { compact: true })}
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Распределение по каналам" bodyClass="p-0">
            <div className="px-4 pt-4 pb-3">
              <AllocationBar alloc={alloc} height={10} />
            </div>
            <table className="w-full text-[13.5px]">
              <tbody>
                {CHANNELS.map((c) => {
                  const locked = locks[c.id] !== undefined;
                  return (
                    <tr key={c.id} className="border-t border-line-2">
                      <td className="py-2.5 pl-4">
                        <span className="flex items-center gap-2.5">
                          <ChannelMark id={c.id} size={18} />
                          <span className="font-medium">{c.short}</span>
                        </span>
                      </td>
                      <td className="hidden py-2.5 text-muted sm:table-cell">{c.role}</td>
                      <td className="w-14 py-2.5 text-right text-muted tnum">{Math.round(alloc[c.id] * 100)}%</td>
                      <td className="w-28 py-2.5 text-right font-medium tnum">{tenge(Math.round((draft * alloc[c.id]) / 1000) * 1000)}</td>
                      <td className="w-12 py-2.5 pr-3 text-right">
                        <button
                          aria-label={locked ? "Открепить долю" : "Закрепить долю"}
                          title={locked ? "Открепить долю" : "Закрепить долю"}
                          onClick={() =>
                            setLocks((l) => {
                              const n = { ...l };
                              if (locked) delete n[c.id];
                              else n[c.id] = alloc[c.id];
                              return n;
                            })
                          }
                          className={cn("inline-grid size-7 place-items-center rounded-md cursor-pointer", locked ? "bg-ink text-white" : "text-faint hover:bg-line-2 hover:text-ink")}
                        >
                          {locked ? <Lock className="size-3.5" /> : <LockOpen className="size-3.5" />}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Panel>
        </div>

        <Panel title="Как это работает" className="h-fit">
          <dl className="space-y-3 text-[13px]">
            <div className="flex justify-between">
              <dt className="text-muted">В день</dt>
              <dd className="font-medium tnum">≈ {tenge(Math.round(draft / 30 / 100) * 100)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Списание</dt>
              <dd>по факту показов</dd>
            </div>
          </dl>
          <p className="mt-4 border-t border-line-2 pt-4 text-[13px] leading-relaxed text-muted">
            После запуска AI перекладывает деньги между каналами в рамках этой суммы. Закреплённые каналы он не трогает.
          </p>
        </Panel>
      </div>
    </>
  );
}
