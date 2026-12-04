"use client";

import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, FlaskConical, MapPin, RefreshCw, Sparkles, Target, Users } from "lucide-react";
import { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { ThinkingSteps } from "@/components/Thinking";
import { Badge, Button, ChannelMark, Modal, PageHeader } from "@/components/ui";
import { BUSINESS, CHANNELS } from "@/lib/data";
import { forecast } from "@/lib/model";
import { cn, num, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

const STATUS = {
  active: { label: "Активен", tone: "good" as const },
  learning: { label: "Обучение", tone: "warn" as const },
  limited: { label: "Минимум", tone: "neutral" as const },
};

const TESTS = [
  { name: "Оффер «Пробное + мини-игра в подарок»", channel: "Meta", status: "running", result: "3 из 5 дней · CTR +18%" },
  { name: "Поле «номер родителя» в лид-форме TikTok", channel: "TikTok", status: "running", result: "1 из 7 дней · мало данных" },
  { name: "Ретаргет родителей после заявки подростка", channel: "Meta", status: "planned", result: "Старт 8 дек" },
  { name: "Листовки у ЖК вместо школ", channel: "Листовки", status: "won", result: "Победил: сканов QR в 2,3 раза больше" },
  { name: "Широкая аудитория Meta по всей Астане", channel: "Meta", status: "lost", result: "Проиграл: доходимость 31% против 44%" },
];

export default function PlanPage() {
  const s = useStore();
  const [recalc, setRecalc] = useState(false);
  const [updated, setUpdated] = useState("сегодня в 09:14");
  const f = forecast(s.budget, s.allocation);

  const pie = CHANNELS.map((c) => ({ name: c.short, value: s.allocation[c.id], color: c.color }));

  return (
    <>
      <PageHeader
        title="Стратегия и каналы"
        subtitle={`AI составил стратегию по данным сайта, конкурентов и рекламных кабинетов · обновлено ${updated}`}
        actions={
          <Button variant="ai" icon={<RefreshCw className="size-4" />} onClick={() => setRecalc(true)}>
            Пересобрать стратегию
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="card p-6">
          <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide text-brand">
            <Sparkles className="size-3.5" /> Позиционирование
          </div>
          <div className="mt-2 text-[21px] font-semibold leading-snug tracking-tight">
            «Ваш подросток не просто сидит в телефоне, а создаёт свои игры и сайты. Рядом с домом, в группе до 8 человек»
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <Info icon={<Target className="size-4" />} label="Цель" value={BUSINESS.goal} sub={`Оффер: ${BUSINESS.offer.toLowerCase()}`} />
            <Info icon={<Users className="size-4" />} label="Кто решает" value="Родители 30–48 лет" sub="Подростки 12–17 запускают интерес" />
            <Info icon={<MapPin className="size-4" />} label="География" value="Астана, Есиль и Нура" sub="68% учеников живут в 3 км от школы" />
          </div>
          <div className="mt-6 rounded-xl bg-canvas p-4">
            <div className="text-[13px] font-semibold">Как работает связка каналов</div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
              {[
                ["tiktok", "Подросток видит ролик"],
                ["youtube", "Родитель узнаёт бренд"],
                ["meta", "Родитель оставляет заявку"],
                ["google", "Ищущие находят нас первыми"],
                ["mail", "Листовка у дома закрепляет"],
              ].map(([id, t], i, arr) => (
                <div key={id} className="flex items-center gap-2">
                  <div className="flex items-center gap-2 rounded-lg border border-line bg-white px-2.5 py-1.5">
                    <ChannelMark id={id as (typeof CHANNELS)[number]["id"]} size={20} />
                    {t}
                  </div>
                  {i < arr.length - 1 && <span className="text-faint">→</span>}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="text-[15px] font-semibold">Медиаплан на декабрь</div>
          <div className="text-[12.5px] text-muted">{tenge(s.budget)} в месяц</div>
          <div className="relative mx-auto my-3 h-[190px] w-[190px]">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pie} dataKey="value" innerRadius={62} outerRadius={90} paddingAngle={2} stroke="none" animationDuration={700}>
                  {pie.map((p) => (
                    <Cell key={p.name} fill={p.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <div className="text-[22px] font-semibold tnum">{num(f.leads)}</div>
                <div className="text-[11.5px] text-muted">заявок / мес</div>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            {CHANNELS.map((c) => (
              <div key={c.id} className="flex items-center gap-2 text-[13px]">
                <span className="size-2.5 rounded-sm" style={{ background: c.color }} />
                <span className="flex-1 text-ink-2">{c.short}</span>
                <span className="w-10 text-right text-muted tnum">{Math.round(s.allocation[c.id] * 100)}%</span>
                <span className="w-[86px] text-right font-medium tnum">{tenge(Math.round((s.budget * s.allocation[c.id]) / 1000) * 1000)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8 mb-3 flex items-end justify-between">
        <div>
          <div className="text-[17px] font-semibold">Каналы</div>
          <div className="text-[13px] text-muted">Почему AI выбрал каждый канал и чего от него ждёт</div>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {CHANNELS.map((c, i) => {
          const cf = f.per[c.id];
          return (
            <motion.div key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="card flex flex-col p-5">
              <div className="flex items-center gap-3">
                <ChannelMark id={c.id} size={36} />
                <div className="flex-1">
                  <div className="text-[15px] font-semibold">{c.name}</div>
                  <div className="text-[12.5px] text-muted">{c.role}</div>
                </div>
                <Badge tone={STATUS[c.status].tone} dot>
                  {STATUS[c.status].label}
                </Badge>
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-ink-2">{c.why}</p>
              <dl className="mt-3 space-y-1.5 text-[12.5px]">
                <div className="flex gap-2">
                  <dt className="w-[74px] shrink-0 text-muted">Формат</dt>
                  <dd>{c.format}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-[74px] shrink-0 text-muted">Аудитория</dt>
                  <dd>{c.audience}</dd>
                </div>
              </dl>
              <div className="mt-auto grid grid-cols-3 gap-2 pt-4">
                <Mini label="Бюджет" value={tenge(Math.round(cf.spend / 1000) * 1000, { compact: true })} />
                <Mini label="Прогноз заявок" value={num(cf.leads)} />
                <Mini label="Цена заявки" value={tenge(cf.cpl)} />
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-[12px] text-good">
                <CheckCircle2 className="size-3.5" /> Подключён · данные синхронизируются каждые 15 мин
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="card mt-8 overflow-hidden">
        <div className="flex items-center gap-2 px-5 pt-5 pb-3">
          <FlaskConical className="size-4 text-brand" />
          <div className="text-[15px] font-semibold">Гипотезы и тесты</div>
          <span className="text-[12.5px] text-muted">AI постоянно тестирует, что работает лучше</span>
        </div>
        <div className="divide-y divide-line-2 border-t border-line">
          {TESTS.map((t) => (
            <div key={t.name} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <Badge tone={t.status === "running" ? "brand" : t.status === "won" ? "good" : t.status === "lost" ? "bad" : "neutral"} dot>
                {{ running: "Идёт тест", planned: "Запланирован", won: "Победил", lost: "Проиграл" }[t.status]}
              </Badge>
              <div className="flex-1 text-[13.5px] font-medium">{t.name}</div>
              <div className="text-[12.5px] text-muted">{t.channel}</div>
              <div className={cn("w-full text-[12.5px] sm:w-[300px] sm:text-right", t.status === "won" ? "text-good" : "text-ink-2")}>{t.result}</div>
            </div>
          ))}
        </div>
      </div>

      <Modal open={recalc} onClose={() => setRecalc(false)} width={480}>
        <div className="p-7">
          <div className="text-[17px] font-semibold">Пересобираю стратегию</div>
          <div className="mb-5 text-[13px] text-muted">Учитываю свежие данные за последние 7 дней</div>
          <AnimatePresence>
            {recalc && (
              <ThinkingSteps
                title="Анализирую"
                steps={[
                  "Загружаю статистику из 5 кабинетов",
                  "Сверяю заявки и оплаты из CRM",
                  "Проверяю офферы 9 конкурентов в Астане",
                  "Оцениваю насыщение аудиторий",
                  "Пересчитываю медиаплан",
                  "Проверяю итог на правила автопилота",
                ]}
                stepMs={800}
                onDone={() => {
                  setRecalc(false);
                  setUpdated("только что");
                  s.toast({ tone: "ai", title: "Стратегия актуальна", body: "Существенных изменений нет. Одно новое предложение по TikTok уже в разделе «Решения»." });
                }}
              />
            )}
          </AnimatePresence>
        </div>
      </Modal>
    </>
  );
}

function Info({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-[12px] text-muted">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-[14px] font-semibold">{value}</div>
      <div className="text-[12.5px] text-muted">{sub}</div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-canvas px-2.5 py-2">
      <div className="truncate text-[11px] text-muted">{label}</div>
      <div className="text-[13.5px] font-semibold tnum">{value}</div>
    </div>
  );
}
