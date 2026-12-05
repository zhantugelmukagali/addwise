"use client";

import { motion } from "motion/react";
import { FlaskConical, RefreshCw } from "lucide-react";
import { useState } from "react";
import { AudienceSection } from "@/components/Audience";
import { Button, ChannelMark } from "@/components/ui";
import { CHANNELS, STRATEGY_COST, type Strategy } from "@/lib/data";
import { postJSON } from "@/lib/director";
import { tenge } from "@/lib/format";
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
      s.toast({ tone: "success", title: "Стратегия обновлена" });
    } catch (e) {
      s.toast({ tone: "info", title: "Не получилось", body: (e as Error).message });
    }
    setLoading(false);
  };

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-[26px] font-semibold tracking-tight">Стратегия</h1>
        <Button variant="secondary" loading={loading} icon={<RefreshCw className="size-4" />} onClick={() => (s.credits < STRATEGY_COST ? s.openPaywall({ need: STRATEGY_COST, what: "Новая стратегия" }) : (s.spend(STRATEGY_COST), rebuild()))}>
          Пересобрать
        </Button>
      </div>

      {!st ? (
        <div className="card p-10 text-center text-muted">Стратегии пока нет</div>
      ) : (
        <motion.div key={st.positioning} initial={{ opacity: 0 }} animate={{ opacity: loading ? 0.5 : 1 }} className="space-y-5">
          <div className="card p-6">
            <div className="text-[12px] font-medium uppercase tracking-wide text-brand">Позиционирование</div>
            <div className="mt-2 text-[20px] font-semibold leading-snug tracking-tight">{st.positioning}</div>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <Item label="Оффер" value={st.offer} />
              {st.segments.map((g) => (
                <Item key={g.name} label={g.name} value={g.note} />
              ))}
            </div>
          </div>

          <AudienceSection />

          <h2 className="pt-3 text-[19px] font-semibold tracking-tight">Каналы</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {CHANNELS.map((c) => {
              const p = st.channels[c.id];
              return (
                <div key={c.id} className="card flex flex-col p-5">
                  <div className="flex items-center gap-3">
                    <ChannelMark id={c.id} size={34} />
                    <div>
                      <div className="text-[15px] font-semibold">{c.short}</div>
                      <div className="text-[12.5px] text-muted">{p.format}</div>
                    </div>
                  </div>
                  <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">{p.why}</p>
                  <p className="mt-2 text-[12.5px] text-muted">{p.audience}</p>
                  <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                    <Mini label="Бюджет" value={tenge(Math.round((s.budget * s.allocation[c.id]) / 1000) * 1000)} />
                    <Mini label="Доля" value={`${Math.round(s.allocation[c.id] * 100)}%`} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="card p-6">
              <div className="flex items-center gap-2 text-[15px] font-semibold">
                <ChannelMark id="google" size={22} /> Запросы в Google
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {(st.keywords ?? []).map((k) => (
                  <span key={k} className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-[13px] text-ink-2">
                    {k}
                  </span>
                ))}
              </div>
            </div>
            <div className="card p-6">
              <div className="flex items-center gap-2 text-[15px] font-semibold">
                <FlaskConical className="size-4 text-brand" /> Тесты в первый месяц
              </div>
              <ul className="mt-4 space-y-3">
                {(st.tests ?? []).map((x) => (
                  <li key={x} className="flex gap-2.5 text-[13.5px] leading-snug">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand" />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
            <div className="card p-6">
              <div className="text-[15px] font-semibold">Первая неделя</div>
              <ol className="mt-4 space-y-3">
                {st.firstSteps.map((x, i) => (
                  <li key={i} className="flex gap-3 text-[13.5px] leading-snug">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-brand-soft text-[11px] font-semibold text-brand">{i + 1}</span>
                    {x}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </motion.div>
      )}
    </>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[12px] text-muted">{label}</div>
      <div className="mt-0.5 text-[14px] font-medium">{value}</div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-canvas px-2.5 py-2">
      <div className="text-[11.5px] text-muted">{label}</div>
      <div className="text-[13.5px] font-semibold tnum">{value}</div>
    </div>
  );
}
