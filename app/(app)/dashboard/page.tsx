"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Download, Sparkles } from "lucide-react";
import { KpiStrip, LeadsChart, TOTALS } from "@/components/blocks";
import { AiAvatar, Badge, Button, ChannelMark, Counter, PageHeader, Sparkline } from "@/components/ui";
import { CHANNELS, COURSE_PRICE, SERIES } from "@/lib/data";
import { cn, num, pct, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

const VERDICT = {
  scale: { label: "Масштабировать", tone: "good" as const },
  hold: { label: "Держать", tone: "neutral" as const },
  cut: { label: "Сокращать", tone: "bad" as const },
};

export default function DashboardPage() {
  const s = useStore();
  const bonus = Math.max(0, s.leadsToday - 9);
  const funnel = [
    { label: "Показы", value: CHANNELS.reduce((a, c) => a + c.impressions, 0) },
    { label: "Клики", value: CHANNELS.reduce((a, c) => a + c.clicks, 0) },
    { label: "Заявки", value: TOTALS.leads + bonus },
    { label: "Пробное занятие", value: TOTALS.trials },
    { label: "Оплата", value: TOTALS.sales },
  ];

  return (
    <>
      <PageHeader
        title="Обзор"
        subtitle="Все каналы TeenDev в одном месте · последние 30 дней"
        actions={
          <Button variant="secondary" icon={<Download className="size-4" />}>
            Отчёт PDF
          </Button>
        }
      />

      {/* AI-инсайт */}
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="card relative mb-5 overflow-hidden p-5">
        <div className="ai-gradient pointer-events-none absolute -right-20 -top-24 size-64 rounded-full opacity-[.08] blur-2xl" />
        <div className="flex flex-wrap items-start gap-4">
          <AiAvatar size={38} />
          <div className="min-w-[280px] flex-1">
            <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide">
              <span className="ai-text">Сводка AI-директора</span>
            </div>
            <p className="mt-1.5 max-w-[760px] text-[15px] leading-relaxed text-ink">
              За месяц реклама принесла <b>{num(TOTALS.leads + bonus)} заявок</b> и <b>{TOTALS.sales} оплат</b> на {tenge(TOTALS.revenue, { compact: true })}.
              Я сделал <b>23 изменения</b> в кампаниях и сэкономил <b>{tenge(s.aiSavings)}</b>: столько стоили бы те же заявки при старых настройках.
              Главный рост дал Instagram после сужения аудитории до районов рядом со школой.
            </p>
          </div>
          <Link href="/director" className="flex items-center gap-1.5 self-center rounded-[10px] bg-brand-soft px-3.5 py-2 text-[13px] font-medium text-brand hover:bg-brand/15">
            Обсудить <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </motion.div>

      <KpiStrip leadsBonus={bonus} />

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="card p-5">
          <LeadsChart height={290} />
        </div>

        <div className="card flex flex-col p-5">
          <div className="flex items-center justify-between">
            <div className="text-[15px] font-semibold">Заявки в реальном времени</div>
            <span className="flex items-center gap-1.5 text-[12px] text-good">
              <span className="pulse-dot size-1.5 rounded-full bg-good text-good" /> live
            </span>
          </div>
          <div className="mt-1 text-[12.5px] text-muted">
            Сегодня: <Counter value={s.leadsToday} /> заявок
          </div>
          <div className="mt-3 flex-1 space-y-1 overflow-hidden">
            <AnimatePresence initial={false}>
              {s.leads.slice(0, 7).map((l) => (
                <motion.div
                  key={l.id}
                  layout
                  initial={{ opacity: 0, y: -10, backgroundColor: "#f2f0ff" }}
                  animate={{ opacity: 1, y: 0, backgroundColor: "rgba(255,255,255,0)" }}
                  transition={{ duration: 0.9 }}
                  className="flex items-center gap-3 rounded-lg px-2 py-2"
                >
                  <ChannelMark id={l.channel} size={28} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium">{l.name}</div>
                    <div className="truncate text-[12px] text-muted">
                      {l.course} · {l.age} лет
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge tone={l.stage === "paid" ? "good" : l.stage === "trial" ? "brand" : "neutral"}>
                      {l.stage === "paid" ? "Оплатил" : l.stage === "trial" ? "Пробное" : "Новая"}
                    </Badge>
                    <span className="text-[11px] text-faint">{l.time}</span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Каналы */}
      <div className="card mt-5 overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <div>
            <div className="text-[15px] font-semibold">Эффективность каналов</div>
            <div className="text-[12.5px] text-muted">Считаем до оплаты, а не до клика: так видно, какой канал реально приводит учеников</div>
          </div>
          <Link href="/plan" className="text-[13px] font-medium text-brand hover:underline">
            Стратегия →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-[13.5px]">
            <thead>
              <tr className="border-y border-line bg-canvas/70 text-left text-[12px] text-muted">
                <th className="px-5 py-2.5 font-medium">Канал</th>
                <th className="px-3 py-2.5 text-right font-medium">Расход</th>
                <th className="px-3 py-2.5 text-right font-medium">Заявки</th>
                <th className="px-3 py-2.5 text-right font-medium">Цена заявки</th>
                <th className="px-3 py-2.5 text-right font-medium">Дошли до пробного</th>
                <th className="px-3 py-2.5 text-right font-medium">Оплаты</th>
                <th className="px-3 py-2.5 text-right font-medium">Цена ученика</th>
                <th className="px-3 py-2.5 text-right font-medium">ROAS</th>
                <th className="px-3 py-2.5 font-medium">Динамика</th>
                <th className="px-5 py-2.5 font-medium">Оценка AI</th>
              </tr>
            </thead>
            <tbody>
              {CHANNELS.map((c) => {
                const roas = (c.sales * COURSE_PRICE) / c.spend;
                return (
                  <tr key={c.id} className="border-b border-line-2 last:border-0 hover:bg-canvas/50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <ChannelMark id={c.id} size={28} />
                        <div>
                          <div className="font-medium">{c.name}</div>
                          <div className="text-[12px] text-muted">{c.role}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right tnum">{tenge(c.spend)}</td>
                    <td className="px-3 py-3 text-right font-medium tnum">{c.leads}</td>
                    <td className="px-3 py-3 text-right tnum">{tenge(c.spend / c.leads)}</td>
                    <td className="px-3 py-3 text-right tnum">{pct(c.trials / c.leads)}</td>
                    <td className="px-3 py-3 text-right font-medium tnum">{c.sales}</td>
                    <td className="px-3 py-3 text-right tnum">{tenge(c.spend / c.sales)}</td>
                    <td className={cn("px-3 py-3 text-right font-semibold tnum", roas >= 2.5 ? "text-good" : roas < 1.2 ? "text-bad" : "")}>
                      {roas.toFixed(1).replace(".", ",")}x
                    </td>
                    <td className="px-3 py-3">
                      <Sparkline data={SERIES.map((p) => p[c.id])} color={c.color} />
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={VERDICT[c.verdict].tone} dot>
                        {VERDICT[c.verdict].label}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Воронка */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="card p-5">
          <div className="text-[15px] font-semibold">Воронка: от показа до оплаты</div>
          <div className="mt-5 space-y-2.5">
            {funnel.map((f, i) => {
              const w = Math.max(6, (Math.log10(f.value) / Math.log10(funnel[0].value)) * 100);
              const conv = i ? f.value / funnel[i - 1].value : null;
              return (
                <div key={f.label} className="flex items-center gap-4">
                  <div className="w-[130px] shrink-0 text-[13px] text-ink-2">{f.label}</div>
                  <div className="h-9 flex-1">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${w}%` }}
                      transition={{ delay: i * 0.08, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
                      className="flex h-full items-center rounded-lg px-3 text-[13px] font-semibold text-white"
                      style={{ background: `color-mix(in oklab, #5b4cf0 ${100 - i * 14}%, #c4b5fd)` }}
                    >
                      <span className="tnum">{num(f.value)}</span>
                    </motion.div>
                  </div>
                  <div className="w-[64px] shrink-0 text-right text-[12.5px] text-muted tnum">{conv !== null ? pct(conv, conv < 0.1 ? 1 : 0) : ""}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 text-[15px] font-semibold">
            <Sparkles className="size-4 text-brand" />
            Где теряем учеников
          </div>
          <div className="mt-4 space-y-4">
            {[
              { t: "55% заявок не доходят на пробное", b: "Добавить WhatsApp-напоминание за день до занятия. Ожидаемо +10–15 п.п. доходимости.", tag: "Самый большой эффект" },
              { t: "TikTok: пишут подростки без родителей", b: "Тестирую поле «номер родителя» в лид-форме.", tag: "В работе" },
              { t: "В выходные заявок в 2 раза меньше", b: "Снизить ставки в сб–вс на 30%, деньги перенести на пн–вт.", tag: "Предложение" },
            ].map((x) => (
              <div key={x.t}>
                <div className="flex items-center gap-2">
                  <span className="text-[13.5px] font-semibold">{x.t}</span>
                </div>
                <div className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{x.b}</div>
                <Badge tone="brand" className="mt-1.5">
                  {x.tag}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
