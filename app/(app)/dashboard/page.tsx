"use client";

import Link from "next/link";
import { Check, Rocket } from "lucide-react";
import { useState } from "react";
import { CreativeCard, PlanTable } from "@/components/blocks";
import { Badge, Button, Modal, PageHeader, Panel, TextLink } from "@/components/ui";
import { CHANNELS } from "@/lib/data";
import { cn, plural, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

function dateIn(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}

const TIMELINE = [
  { d: 0, title: "Проверка объявлений", body: "Instagram, Google и TikTok проверяют креативы, обычно несколько часов" },
  { d: 2, title: "Первые заявки", body: "Видно, какие креативы цепляют, а какие нет" },
  { d: 3, title: "Чистка креативов", body: "Слабые отключаю, вместо них добавляю новые" },
  { d: 7, title: "Первое перераспределение", body: "Деньги переходят в каналы с более дешёвой заявкой" },
  { d: 14, title: "Первые выводы", body: "Понятно, какой канал приводит учеников, а не просто заявки" },
];

export default function DashboardPage() {
  const s = useStore();
  const [confirm, setConfirm] = useState(false);
  const insights = s.strategy?.insights ?? [];

  const checks = [
    { label: "Стратегия", value: s.strategy ? "Готова" : "Не составлена", ok: !!s.strategy, href: "/plan" },
    { label: "Креативы", value: `${s.creatives.length} ${plural(s.creatives.length, "креатив", "креатива", "креативов")}`, ok: s.creatives.length > 0, href: "/creatives" },
    { label: "Рекламные кабинеты", value: `${s.profile.connected.length} из ${CHANNELS.length} подключено`, ok: s.profile.connected.length > 0, href: "/plan" },
    { label: "Бюджет", value: `${tenge(s.budget)} в месяц`, ok: true, href: "/budget" },
  ];

  return (
    <>
      <PageHeader
        title="Обзор"
        meta={<Badge tone={s.launched ? "warn" : "neutral"}>{s.launched ? "На проверке" : "Не запущена"}</Badge>}
      />

      {/* Статус */}
      <section className="overflow-hidden rounded-lg bg-ink text-white">
        <div className="flex flex-wrap items-center justify-between gap-5 px-6 pt-6 pb-5">
          <div>
            <div className="text-[20px] font-semibold tracking-[-0.01em]">{s.launched ? "Объявления на проверке у площадок" : "Реклама готова к запуску"}</div>
            <div className="mt-1 text-[13.5px] text-white/60">
              {s.launched
                ? `Первые данные появятся около ${dateIn(2)}`
                : `${CHANNELS.length} канала, ${s.creatives.length} ${plural(s.creatives.length, "креатив", "креатива", "креативов")}, ${tenge(s.budget)} в месяц`}
            </div>
          </div>
          {!s.launched && (
            <button
              onClick={() => setConfirm(true)}
              className="flex h-10 items-center gap-2 rounded-md bg-white px-4 text-[14px] font-medium text-ink transition-colors hover:bg-[#e9eef5] cursor-pointer"
            >
              <Rocket className="size-4" strokeWidth={1.75} />
              Запустить рекламу
            </button>
          )}
        </div>
        <div className="grid border-t border-white/10 sm:grid-cols-3">
          {CHANNELS.map((c, i) => (
            <div key={c.id} className={cn("px-6 py-4", i > 0 && "sm:border-l sm:border-white/10")}>
              <div className="flex items-center gap-2 text-[12.5px] text-white/60">
                <span className="size-2 rounded-[2px]" style={{ background: c.id === "tiktok" ? "#74bedf" : c.color }} />
                {c.short}
              </div>
              <div className="mt-1 text-[17px] font-medium tnum">{tenge(Math.round((s.budget * s.allocation[c.id]) / 1000) * 1000)}</div>
              <div className="text-[12px] text-white/45">{s.launched ? "На проверке" : `${Math.round(s.allocation[c.id] * 100)}% бюджета`}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Готовность" bodyClass="p-0">
          <ul>
            {checks.map((c) => (
              <li key={c.label} className="border-b border-line-2 last:border-0">
                <Link href={c.href} className="flex items-center gap-3 px-4 py-2.5 hover:bg-canvas">
                  <span className={cn("grid size-4 place-items-center rounded-full", c.ok ? "bg-good text-white" : "border border-line")}>
                    {c.ok && <Check className="size-2.5" strokeWidth={3.5} />}
                  </span>
                  <span className="flex-1 text-[13.5px]">{c.label}</span>
                  <span className="text-[13px] text-muted tnum">{c.value}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Медиаплан" action={<TextLink href="/budget">Изменить</TextLink>} bodyClass="px-4 py-1">
          <PlanTable budget={s.budget} alloc={s.allocation} />
        </Panel>
      </div>

      <Panel title={s.launched ? "Что дальше" : "Что будет после запуска"} className="mt-5" bodyClass="p-0">
        <ol>
          {TIMELINE.map((t, i) => (
            <li key={t.title} className="grid grid-cols-[120px_1fr] gap-4 border-b border-line-2 px-4 py-3 last:border-0 sm:grid-cols-[140px_220px_1fr]">
              <span className={cn("text-[13px] tnum", s.launched && i === 0 ? "font-medium text-brand" : "text-muted")}>
                {s.launched ? (i === 0 ? "Сейчас" : dateIn(t.d)) : t.d === 0 ? "День запуска" : `Через ${t.d} ${plural(t.d, "день", "дня", "дней")}`}
              </span>
              <span className="text-[13.5px] font-medium">{t.title}</span>
              <span className="col-span-2 text-[13px] text-muted sm:col-span-1">{t.body}</span>
            </li>
          ))}
        </ol>
      </Panel>

      {insights.length > 0 && (
        <Panel title="Что важно учесть" action={<TextLink href="/director">Обсудить с AI</TextLink>} className="mt-5" bodyClass="p-0">
          <div className="grid md:grid-cols-3">
            {insights.map((x, i) => (
              <div key={x.title} className={cn("px-4 py-4", i > 0 && "border-t border-line-2 md:border-t-0 md:border-l")}>
                <div className="text-[13.5px] font-medium leading-snug">{x.title}</div>
                <div className="mt-1.5 text-[13px] leading-relaxed text-muted">{x.body}</div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="Креативы" action={<TextLink href="/creatives">Все креативы</TextLink>} className="mt-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {s.creatives.slice(0, 6).map((c) => (
            <CreativeCard key={c.id} c={c} compact />
          ))}
        </div>
      </Panel>

      <Modal open={confirm} onClose={() => setConfirm(false)} width={420}>
        <div className="p-5">
          <div className="text-[16px] font-semibold">Запустить рекламу?</div>
          <p className="mt-1 text-[13px] text-muted">Объявления уйдут на проверку площадкам. Деньги списываются по факту показов.</p>
          <dl className="mt-4 divide-y divide-line-2 rounded-md border border-line text-[13px]">
            <div className="flex justify-between px-3 py-2">
              <dt className="text-muted">Бюджет</dt>
              <dd className="font-medium tnum">{tenge(s.budget)} в месяц</dd>
            </div>
            <div className="flex justify-between px-3 py-2">
              <dt className="text-muted">Каналы</dt>
              <dd className="font-medium">{CHANNELS.map((c) => c.short).join(", ")}</dd>
            </div>
            <div className="flex justify-between px-3 py-2">
              <dt className="text-muted">Креативы</dt>
              <dd className="font-medium tnum">{s.creatives.length}</dd>
            </div>
          </dl>
          <div className="mt-5 flex justify-end gap-2">
            <Button onClick={() => setConfirm(false)}>Отмена</Button>
            <Button
              variant="primary"
              onClick={() => {
                s.launch();
                setConfirm(false);
                s.toast({ tone: "success", title: "Реклама запущена", body: "Объявления на проверке у площадок" });
              }}
            >
              Запустить
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
