"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Check, Clock, Rocket } from "lucide-react";
import { useState } from "react";
import { ForecastRow, PlanTable } from "@/components/blocks";
import { Badge, Button, ChannelMark, Modal } from "@/components/ui";
import { CHANNELS } from "@/lib/data";
import { tenge } from "@/lib/format";
import { forecast } from "@/lib/model";
import { useStore } from "@/lib/store";

export default function DashboardPage() {
  const s = useStore();
  const [confirm, setConfirm] = useState(false);
  const f = forecast(s.budget, s.allocation, s.profile.price);
  const drafts = s.creatives.filter((c) => c.status === "draft").length;

  const checks = [
    { label: "Стратегия", value: s.strategy ? "Готова" : "Нет", ok: !!s.strategy, href: "/plan" },
    { label: "Креативы", value: `${s.creatives.length} шт.`, ok: s.creatives.length > 0, href: "/creatives" },
    { label: "Каналы", value: `${s.profile.connected.length} из ${CHANNELS.length}`, ok: s.profile.connected.length > 0, href: "/plan" },
    { label: "Бюджет", value: `${tenge(s.budget)} / мес`, ok: true, href: "/budget" },
  ];

  return (
    <>
      <h1 className="mb-6 text-[26px] font-semibold tracking-tight">Обзор</h1>

      {!s.launched ? (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <div className="text-[18px] font-semibold">Всё готово к запуску</div>
              <div className="mt-1 text-[13.5px] text-muted">Проверьте и запускайте</div>
            </div>
            <Button size="lg" variant="ai" icon={<Rocket className="size-4" />} onClick={() => setConfirm(true)}>
              Запустить рекламу
            </Button>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-4">
            {checks.map((c) => (
              <Link key={c.label} href={c.href} className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-3 hover:bg-canvas">
                <span className={`grid size-6 shrink-0 place-items-center rounded-full ${c.ok ? "bg-good-soft text-good" : "bg-line-2 text-faint"}`}>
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

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_400px]">
        <div className="card p-6">
          <div className="mb-4 text-[15px] font-semibold">Медиаплан</div>
          <PlanTable budget={s.budget} alloc={s.allocation} price={s.profile.price} />
        </div>
        <div className="card p-6">
          <div className="flex items-center gap-2 text-[15px] font-semibold">
            Прогноз на месяц <Badge>±30%</Badge>
          </div>
          <ForecastRow f={f} className="mt-4" />
          <div className="mt-3 text-[12.5px] text-muted">Оценка по нише. Точнее станет через 7–10 дней после запуска.</div>
        </div>
      </div>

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
              <span className="font-medium">{drafts || s.creatives.length}</span>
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
