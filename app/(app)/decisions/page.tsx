"use client";

import { useState } from "react";
import { ChannelMark, PageHeader, Panel, Toggle } from "@/components/ui";
import { CHANNELS, type ChannelId } from "@/lib/data";
import { cn, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

const PLAN = [
  { when: "Каждый день", title: "Слежу за расходом", body: "Чтобы бюджет не закончился раньше конца месяца" },
  { when: "День 3", title: "Чищу креативы", body: "Слабые отключаю, вместо них пишу новые" },
  { when: "День 7", title: "Перераспределяю бюджет", body: "Деньги переходят туда, где заявка дешевле" },
  { when: "День 14", title: "Считаю до оплаты", body: "Смотрю, какой канал приводит учеников, а не просто заявки" },
  { when: "Раз в неделю", title: "Присылаю отчёт", body: "Что сделано, почему и что дальше" },
];

export default function DecisionsPage() {
  const s = useStore();
  const [auto, setAuto] = useState(true);
  const [notify, setNotify] = useState(true);
  const [protectedCh, setProtectedCh] = useState<ChannelId[]>([]);

  return (
    <>
      <PageHeader title="Решения" />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Panel title="Журнал" bodyClass="py-10 text-center">
            <div className="text-[14px] font-medium">Решений пока нет</div>
            <div className="mx-auto mt-1 max-w-[380px] text-[13px] text-muted">
              {s.launched ? "Первые появятся через несколько дней, когда накопятся данные." : "Они появятся после запуска рекламы."} Любое решение можно будет отменить.
            </div>
          </Panel>

          <Panel title="Распорядок AI" bodyClass="p-0">
            <ul>
              {PLAN.map((x) => (
                <li key={x.when} className="grid grid-cols-[110px_1fr] gap-4 border-b border-line-2 px-4 py-3 last:border-0">
                  <span className="text-[13px] text-muted">{x.when}</span>
                  <div>
                    <div className="text-[13.5px] font-medium">{x.title}</div>
                    <div className="text-[13px] text-muted">{x.body}</div>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <Panel title="Правила" className="h-fit">
          <div className="space-y-4 text-[13px]">
            <label className="flex items-center justify-between gap-3">
              <span>AI меняет бюджет сам</span>
              <Toggle on={auto} onChange={setAuto} />
            </label>
            <div className={cn(!auto && "opacity-40")}>
              <div className="flex justify-between">
                <span>Без согласования до</span>
                <span className="font-medium tnum">{tenge(s.approvalLimit)}</span>
              </div>
              <input
                type="range"
                aria-label="Лимит без согласования"
                className="range mt-2.5 w-full"
                min={5000}
                max={100000}
                step={5000}
                value={s.approvalLimit}
                disabled={!auto}
                onChange={(e) => s.set({ approvalLimit: Number(e.target.value) })}
              />
              <p className="mt-1.5 text-[12px] text-muted">Изменения дороже этой суммы ждут вашего согласия</p>
            </div>
            <label className="flex items-center justify-between gap-3 border-t border-line-2 pt-4">
              <span>Сообщать о каждом решении</span>
              <Toggle on={notify} onChange={setNotify} />
            </label>
          </div>
          <div className="mt-4 border-t border-line-2 pt-4">
            <div className="text-[13px]">Не уменьшать бюджет</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {CHANNELS.map((c) => {
                const on = protectedCh.includes(c.id);
                return (
                  <button
                    key={c.id}
                    aria-pressed={on}
                    onClick={() => setProtectedCh((p) => (on ? p.filter((x) => x !== c.id) : [...p, c.id]))}
                    className={cn("flex h-7 items-center gap-1.5 rounded-md border px-2 text-[12.5px] cursor-pointer", on ? "border-ink text-ink" : "border-line text-muted hover:text-ink")}
                  >
                    <ChannelMark id={c.id} size={14} />
                    {c.short}
                  </button>
                );
              })}
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}
