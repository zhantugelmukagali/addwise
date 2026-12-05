"use client";

import { ArrowRightLeft } from "lucide-react";
import { useState } from "react";
import { ChannelMark, Toggle } from "@/components/ui";
import { CHANNELS, type ChannelId } from "@/lib/data";
import { cn, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

const PLAN = [
  { when: "Каждый день", title: "Слежу за расходом", body: "Чтобы бюджет не закончился раньше конца месяца" },
  { when: "День 3", title: "Чищу креативы", body: "Слабые отключаю, вместо них пишу новые" },
  { when: "День 7", title: "Перераспределяю бюджет", body: "Деньги туда, где заявка дешевле" },
  { when: "День 14", title: "Смотрю до оплаты", body: "Какой канал приводит учеников, а не просто заявки" },
  { when: "Раз в неделю", title: "Отчёт вам", body: "Что сделал, почему и что дальше" },
];

export default function DecisionsPage() {
  const s = useStore();
  const [auto, setAuto] = useState(true);
  const [notify, setNotify] = useState(true);
  const [protectedCh, setProtectedCh] = useState<ChannelId[]>([]);

  return (
    <>
      <h1 className="mb-6 text-[26px] font-semibold tracking-tight">Решения AI</h1>
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="card p-6">
          <div className="text-[15px] font-semibold">Как AI будет вести рекламу</div>
          <div className="mt-5 space-y-1">
            {PLAN.map((x) => (
              <div key={x.when} className="flex gap-4 rounded-xl px-1 py-3">
                <div className="w-[92px] shrink-0 text-[12.5px] font-medium text-brand">{x.when}</div>
                <div>
                  <div className="text-[14px] font-semibold">{x.title}</div>
                  <div className="mt-0.5 text-[13px] leading-snug text-muted">{x.body}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-line p-4">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
              <ArrowRightLeft className="size-4" />
            </div>
            <div className="text-[13px] text-muted">
              {s.launched ? "Первые решения появятся здесь через несколько дней." : "Решения появятся здесь после запуска рекламы."} Каждое можно будет откатить.
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="text-[15px] font-semibold">Правила</div>
          <div className="mt-5 space-y-4 text-[13.5px]">
            <Line label="AI меняет бюджет сам">
              <Toggle on={auto} onChange={setAuto} />
            </Line>
            <div>
              <div className="flex justify-between">
                <span className="text-ink-2">Без одобрения до</span>
                <span className="font-semibold tnum">{tenge(s.approvalLimit)}</span>
              </div>
              <input
                type="range"
                className="range mt-2.5 w-full"
                min={5000}
                max={100000}
                step={5000}
                value={s.approvalLimit}
                disabled={!auto}
                onChange={(e) => s.set({ approvalLimit: Number(e.target.value) })}
              />
            </div>
            <Line label="Сообщать о каждом решении">
              <Toggle size="sm" on={notify} onChange={setNotify} />
            </Line>
          </div>
          <div className="mt-6 text-[13.5px] text-ink-2">Не уменьшать бюджет</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {CHANNELS.map((c) => {
              const on = protectedCh.includes(c.id);
              return (
                <button
                  key={c.id}
                  onClick={() => setProtectedCh((p) => (on ? p.filter((x) => x !== c.id) : [...p, c.id]))}
                  className={cn("flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-[12.5px] cursor-pointer", on ? "border-brand bg-brand-50 text-brand" : "border-line text-ink-2")}
                >
                  <ChannelMark id={c.id} size={18} />
                  {c.short}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-ink-2">{label}</span>
      {children}
    </div>
  );
}
