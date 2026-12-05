"use client";

import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button, ChannelMark, PageHeader, Panel } from "@/components/ui";
import { CHANNELS, type Strategy } from "@/lib/data";
import { postJSON } from "@/lib/director";
import { cn, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

export default function PlanPage() {
  const s = useStore();
  const [loading, setLoading] = useState(false);
  const st = s.strategy;

  const rebuild = async () => {
    setLoading(true);
    try {
      const r = await postJSON<{ strategy: Strategy }>("/api/strategy", { profile: s.profile, budget: s.budget });
      s.set({ strategy: r.strategy });
      s.toast({ tone: "success", title: "Стратегия пересобрана" });
    } catch (e) {
      s.toast({ tone: "info", title: "Не удалось пересобрать", body: (e as Error).message });
    }
    setLoading(false);
  };

  return (
    <>
      <PageHeader
        title="Стратегия"
        actions={
          <Button loading={loading} icon={<RefreshCw className="size-3.5" strokeWidth={1.75} />} onClick={rebuild}>
            Пересобрать
          </Button>
        }
      />

      {!st ? (
        <div className="panel p-10 text-center text-muted">Стратегия ещё не составлена</div>
      ) : (
        <div className={cn("space-y-5 transition-opacity", loading && "opacity-50")}>
          <section className="panel p-6">
            <p className="max-w-[720px] text-[20px] font-medium leading-snug tracking-[-0.01em]">{st.positioning}</p>
            <dl className="mt-6 grid gap-x-8 gap-y-4 border-t border-line-2 pt-5 sm:grid-cols-3">
              <div>
                <dt className="text-[12.5px] text-muted">Оффер</dt>
                <dd className="mt-0.5 text-[13.5px] font-medium">{st.offer}</dd>
              </div>
              {st.segments.map((g) => (
                <div key={g.name}>
                  <dt className="text-[12.5px] text-muted">{g.name}</dt>
                  <dd className="mt-0.5 text-[13.5px]">{g.note}</dd>
                </div>
              ))}
            </dl>
          </section>

          <Panel title="Каналы" bodyClass="p-0">
            <div className="divide-y divide-line-2">
              {CHANNELS.map((c) => {
                const p = st.channels[c.id];
                return (
                  <div key={c.id} className="grid gap-4 px-4 py-4 md:grid-cols-[200px_1fr_140px]">
                    <div className="flex items-start gap-2.5">
                      <ChannelMark id={c.id} size={20} className="mt-0.5" />
                      <div>
                        <div className="text-[13.5px] font-medium">{c.name}</div>
                        <div className="text-[12.5px] text-muted">{p.format}</div>
                      </div>
                    </div>
                    <div>
                      <p className="text-[13.5px] leading-relaxed">{p.why}</p>
                      <p className="mt-1 text-[12.5px] text-muted">Аудитория: {p.audience}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-[14px] font-medium tnum">{tenge(Math.round((s.budget * s.allocation[c.id]) / 1000) * 1000)}</div>
                      <div className="text-[12px] text-muted tnum">{Math.round(s.allocation[c.id] * 100)}% бюджета</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          <div className="grid gap-5 lg:grid-cols-3">
            <Panel title="Запросы в Google">
              <ul className="space-y-1.5 text-[13px]">
                {(st.keywords ?? []).map((k) => (
                  <li key={k} className="text-ink-2">
                    {k}
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Тесты в первый месяц">
              <ul className="list-disc space-y-2 pl-4 text-[13px] leading-snug marker:text-faint">
                {(st.tests ?? []).map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </Panel>
            <Panel title="Первая неделя">
              <ol className="list-decimal space-y-2 pl-4 text-[13px] leading-snug marker:text-faint">
                {st.firstSteps.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}
