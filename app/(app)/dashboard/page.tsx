"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Check, Clock, Lightbulb, Rocket } from "lucide-react";
import { useState } from "react";
import { CreativeCard, PlanTable } from "@/components/blocks";
import { Badge, Button, ChannelMark, Modal } from "@/components/ui";
import { CHANNELS, planFor } from "@/lib/data";
import { cn, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

function addDays(d: number) {
  const x = new Date();
  x.setDate(x.getDate() + d);
  return x.toLocaleDateString("ru-RU", { day: "numeric", month: "short" }).replace(".", "");
}

const TIMELINE = [
  { d: 0, title: "Проверка площадками", body: "Instagram, Google и TikTok проверяют объявления" },
  { d: 2, title: "Первые заявки", body: "Смотрю, какие креативы цепляют" },
  { d: 3, title: "Чистка креативов", body: "Отключаю слабые, добавляю новые варианты" },
  { d: 7, title: "Первое перераспределение", body: "Деньги туда, где заявка дешевле" },
  { d: 14, title: "Первые выводы", body: "Понятно, какой канал приводит учеников" },
];

export default function DashboardPage() {
  const s = useStore();
  const [confirm, setConfirm] = useState(false);
  const insights = s.strategy?.insights ?? [];

  const checks = [
    { label: "Стратегия", value: s.strategy ? "Готова" : "Нет", ok: !!s.strategy, href: "/plan" },
    { label: "Креативы", value: `${s.creatives.length} шт.`, ok: s.creatives.length > 0, href: "/creatives" },
    { label: "Каналы", value: `${s.profile.connected.length} из ${CHANNELS.length}`, ok: s.profile.connected.length > 0, href: "/plan" },
    { label: "Бюджет", value: `${tenge(s.budget)} / мес`, ok: true, href: "/budget" },
  ];


  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <div className="text-[13px] text-muted">{s.profile.name}</div>
          <h1 className="text-[26px] font-semibold tracking-tight">Обзор</h1>
        </div>
        <Badge tone={s.launched ? "warn" : "neutral"} dot className="mb-1.5">
          {s.launched ? "Кампании на проверке" : "Реклама не запущена"}
        </Badge>
      </div>

      {!s.launched ? (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="card relative overflow-hidden p-6">
          <div className="ai-gradient pointer-events-none absolute -right-24 -top-28 size-72 rounded-full opacity-[.1] blur-2xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div>
              <div className="text-[19px] font-semibold">Всё готово к запуску</div>
              <div className="mt-1 text-[14px] text-muted">
                {CHANNELS.length} канала · {s.creatives.length} креативов · {tenge(s.budget)} в месяц
              </div>
            </div>
            <Button size="lg" variant="ai" icon={<Rocket className="size-4" />} onClick={() => (s.plan ? setConfirm(true) : s.openCheckout({ plan: planFor(s.budget).id, reason: "launch" }))}>
              Запустить рекламу
            </Button>
          </div>
          <div className="relative mt-6 grid gap-3 sm:grid-cols-4">
            {checks.map((c) => (
              <Link key={c.label} href={c.href} className="flex items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-3 hover:bg-canvas">
                <span className={cn("grid size-6 shrink-0 place-items-center rounded-full", c.ok ? "bg-good-soft text-good" : "bg-line-2 text-faint")}>
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
                <div className="min-w-0">
                  <div className="text-[12px] text-muted">{c.label}</div>
                  <div className="truncate text-[13.5px] font-medium tnum">{c.value}</div>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-warn-soft text-warn">
              <Clock className="size-5" />
            </div>
            <div>
              <div className="text-[18px] font-semibold">Кампании на проверке</div>
              <div className="text-[13.5px] text-muted">Первые данные появятся через 2–3 дня</div>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {CHANNELS.map((c) => (
              <div key={c.id} className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-3">
                <ChannelMark id={c.id} size={28} />
                <div className="flex-1 text-[13.5px] font-medium">{c.short}</div>
                <Badge tone="warn" dot>
                  На проверке
                </Badge>
              </div>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {["Показы", "Клики", "Заявки", "Потрачено"].map((l) => (
              <div key={l} className="rounded-xl bg-canvas p-3.5">
                <div className="text-[12px] text-muted">{l}</div>
                <div className="mt-0.5 text-[20px] font-semibold text-faint">{l === "Потрачено" ? "0 ₸" : "0"}</div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Таймлайн */}
      <div className="card mt-5 p-6">
        <div className="text-[15px] font-semibold">{s.launched ? "Что происходит" : "Что будет после запуска"}</div>
        <div className="relative mt-6 grid gap-6 sm:grid-cols-5 sm:gap-3">
          <div className="absolute left-[11px] right-[11px] top-[11px] hidden h-px bg-line sm:block" />
          {TIMELINE.map((t, i) => {
            const active = s.launched && i === 0;
            return (
              <div key={t.title} className="relative">
                <div
                  className={cn(
                    "relative grid size-[22px] place-items-center rounded-full border-2 bg-white",
                    active ? "border-brand" : "border-line",
                  )}
                >
                  <span className={cn("size-2 rounded-full", active ? "pulse-dot bg-brand text-brand" : "bg-line")} />
                </div>
                <div className="mt-3 text-[12px] font-medium text-brand">{s.launched ? addDays(t.d) : t.d === 0 ? "День запуска" : `+${t.d} ${t.d === 2 || t.d === 3 ? "дня" : "дней"}`}</div>
                <div className="mt-0.5 text-[14px] font-semibold">{t.title}</div>
                <div className="mt-0.5 text-[12.5px] leading-snug text-muted">{t.body}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_400px]">
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-[15px] font-semibold">Медиаплан</div>
            <Link href="/budget" className="text-[13px] font-medium text-brand hover:underline">
              Изменить
            </Link>
          </div>
          <PlanTable budget={s.budget} alloc={s.allocation} />
        </div>

        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-[15px] font-semibold">Креативы</div>
            <Link href="/creatives" className="text-[13px] font-medium text-brand hover:underline">
              Все {s.creatives.length}
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {s.creatives.slice(0, 3).map((c) => (
              <CreativeCard key={c.id} c={c} compact />
            ))}
          </div>
        </div>
      </div>

      {insights.length > 0 && (
        <div className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-[15px] font-semibold">На что я обратил внимание</div>
            <Link href="/director" className="flex items-center gap-1 text-[13px] font-medium text-brand hover:underline">
              Обсудить <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {insights.map((x, i) => (
              <motion.div key={x.title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="card p-5">
                <div className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand">
                  <Lightbulb className="size-4" />
                </div>
                <div className="mt-3 text-[14.5px] font-semibold leading-snug">{x.title}</div>
                <div className="mt-1 text-[13px] leading-relaxed text-muted">{x.body}</div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <Modal open={confirm} onClose={() => setConfirm(false)} width={440}>
        <div className="p-6">
          <div className="text-[18px] font-semibold">Запустить рекламу?</div>
          <div className="mt-4 space-y-2 rounded-xl bg-canvas p-4 text-[13.5px]">
            <div className="flex justify-between">
              <span className="text-muted">Бюджет</span>
              <span className="font-medium tnum">{tenge(s.budget)} / мес</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Каналы</span>
              <span className="font-medium">{CHANNELS.map((c) => c.short).join(", ")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Креативы</span>
              <span className="font-medium">{s.creatives.length}</span>
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Отмена
            </Button>
            <Button
              variant="ai"
              icon={<Rocket className="size-4" />}
              onClick={() => {
                s.launch();
                setConfirm(false);
                s.toast({ tone: "success", title: "Реклама отправлена на проверку", body: "Обычно площадки проверяют за несколько часов" });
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
