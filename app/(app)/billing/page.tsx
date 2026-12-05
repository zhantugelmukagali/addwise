"use client";

import Link from "next/link";
import { Building2, Check, Coins, CreditCard, Receipt, Rocket, Smartphone, X } from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { FORMATS, PACKAGES, PLANS, STRATEGY_COST, planFor } from "@/lib/data";
import { cn, num, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

const FREE = ["Стратегия и медиаплан", "Портреты аудитории и воронка", "Разбор конкурентов", "Контент-календарь", "Чат с AI-директором"];

export default function BillingPage() {
  const s = useStore();
  const plan = PLANS.find((p) => p.id === s.plan) ?? null;
  const rec = planFor(s.budget);

  return (
    <>
      <h1 className="mb-6 text-[26px] font-semibold tracking-tight">Тариф и оплата</h1>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        {/* Текущий тариф */}
        <div className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-[13px] text-muted">Текущий тариф</div>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-[22px] font-semibold tracking-tight">{plan ? plan.name : "Бесплатный доступ"}</span>
                <Badge tone={plan ? "good" : "neutral"} dot>
                  {plan ? "Активен" : "До запуска рекламы"}
                </Badge>
              </div>
              <p className="mt-1 max-w-[460px] text-[13.5px] text-muted">
                {plan
                  ? `${tenge(plan.price)} в месяц, ${num(plan.credits)} кредитов каждый месяц.`
                  : "Всё, что нужно для подготовки, бесплатно. Платить нужно, когда запускаете рекламу."}
              </p>
            </div>
            {!plan && (
              <Button variant="ai" icon={<Rocket className="size-4" />} onClick={() => s.openCheckout({ plan: rec.id })}>
                Выбрать тариф
              </Button>
            )}
          </div>

          {!plan && (
            <div className="mt-5 grid gap-x-6 gap-y-2 border-t border-line pt-5 sm:grid-cols-2">
              {FREE.map((f) => (
                <div key={f} className="flex items-center gap-2 text-[13.5px]">
                  <Check className="size-4 text-good" />
                  {f}
                </div>
              ))}
              <div className="flex items-center gap-2 text-[13.5px] text-muted">
                <X className="size-4 text-faint" />
                Запуск рекламы и автопилот
              </div>
            </div>
          )}
        </div>

        {/* Кредиты */}
        <div className="card p-6">
          <div className="flex items-center gap-2 text-[13px] text-muted">
            <Coins className="size-4 text-brand" /> Кредиты
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[34px] font-semibold tracking-tight tnum">{num(s.credits)}</span>
            <span className="text-[13px] text-muted">на балансе</span>
          </div>
          <div className="mt-1 text-[12.5px] text-muted">
            {s.credits > 0
              ? `Хватит на ≈ ${Math.floor(s.credits / FORMATS.story.cost)} сторис или ${Math.floor(s.credits / FORMATS.reels.cost)} видео`
              : "Кредиты входят в тариф и продаются пакетами"}
          </div>
          <Button className="mt-4 w-full" variant="secondary" onClick={() => s.openPaywall()}>
            Купить пакет
          </Button>
        </div>
      </div>

      {/* Тарифы */}
      <div className="mt-8 mb-3 flex items-end justify-between">
        <div className="text-[17px] font-semibold">Тарифы</div>
        <div className="text-[12.5px] text-muted">Рекламный бюджет оплачивается площадкам напрямую</div>
      </div>
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13.5px]">
            <thead>
              <tr className="border-b border-line">
                <th className="w-[240px] px-5 py-4" />
                {PLANS.map((p) => (
                  <th key={p.id} className={cn("px-5 py-4 text-left align-top", p.id === rec.id && "bg-brand-50")}>
                    <div className="flex items-center gap-2">
                      <span className="text-[15px] font-semibold">{p.name}</span>
                      {p.id === rec.id && <Badge tone="brand">Под ваш бюджет</Badge>}
                    </div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-[22px] font-semibold tracking-tight tnum">{num(p.price)}</span>
                      <span className="text-[12.5px] font-normal text-muted">₸ / мес</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["Рекламный бюджет", (p: (typeof PLANS)[number]) => `до ${tenge(p.budgetCap, { compact: true })} / мес`],
                ["Каналы", (p: (typeof PLANS)[number]) => p.channels],
                ["Кредиты каждый месяц", (p: (typeof PLANS)[number]) => num(p.credits)],
              ].map(([label, get]) => (
                <tr key={label as string} className="border-b border-line-2">
                  <td className="px-5 py-3 text-muted">{label as string}</td>
                  {PLANS.map((p) => (
                    <td key={p.id} className={cn("px-5 py-3 font-medium tnum", p.id === rec.id && "bg-brand-50/60")}>
                      {(get as (p: (typeof PLANS)[number]) => string)(p)}
                    </td>
                  ))}
                </tr>
              ))}
              {[
                ["Стратегия, креативы, календарь", [true, true, true]],
                ["Перераспределение бюджета", [true, true, true]],
                ["Автопилот", [false, true, true]],
                ["Отчёты в WhatsApp", [false, true, true]],
                ["Конкуренты каждый месяц", [false, true, true]],
                ["Несколько филиалов", [false, false, true]],
                ["Приоритетная поддержка", [false, false, true]],
              ].map(([label, has]) => (
                <tr key={label as string} className="border-b border-line-2">
                  <td className="px-5 py-3 text-muted">{label as string}</td>
                  {PLANS.map((p, i) => (
                    <td key={p.id} className={cn("px-5 py-3", p.id === rec.id && "bg-brand-50/60")}>
                      {(has as boolean[])[i] ? <Check className="size-4 text-good" /> : <span className="text-faint">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className="px-5 py-4" />
                {PLANS.map((p) => (
                  <td key={p.id} className={cn("px-5 py-4", p.id === rec.id && "bg-brand-50/60")}>
                    <Button size="sm" variant={p.id === rec.id ? "ai" : "secondary"} onClick={() => s.openCheckout({ plan: p.id })}>
                      {s.plan === p.id ? "Текущий" : "Выбрать"}
                    </Button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {/* Цены кредитов */}
        <div className="card p-5">
          <div className="text-[15px] font-semibold">Сколько стоит генерация</div>
          <div className="mt-3 divide-y divide-line-2 text-[13.5px]">
            {Object.values(FORMATS).map((f) => (
              <div key={f.label} className="flex justify-between py-2">
                <span className="text-ink-2">{f.label}</span>
                <span className="font-medium tnum">{f.cost} кр.</span>
              </div>
            ))}
            <div className="flex justify-between py-2">
              <span className="text-ink-2">Новая стратегия</span>
              <span className="font-medium tnum">{STRATEGY_COST} кр.</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-ink-2">Чат с AI-директором</span>
              <span className="font-medium text-good">бесплатно</span>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {PACKAGES.map((p) => (
              <button key={p.id} onClick={() => s.openPaywall()} className="rounded-lg border border-line px-3 py-2 text-left hover:bg-canvas cursor-pointer">
                <div className="text-[14px] font-semibold tnum">{num(p.credits)} кр.</div>
                <div className="text-[12px] text-muted tnum">{tenge(p.price)}</div>
              </button>
            ))}
          </div>
        </div>

        {/* История */}
        <div className="card flex flex-col p-5">
          <div className="flex items-center justify-between">
            <div className="text-[15px] font-semibold">История</div>
            <Receipt className="size-4 text-faint" />
          </div>
          {s.ledger.length ? (
            <div className="mt-3 divide-y divide-line-2">
              {s.ledger.slice(0, 8).map((t) => (
                <div key={t.id} className="flex items-center justify-between py-2 text-[13px]">
                  <div>
                    <div>{t.title}</div>
                    <div className="text-[12px] text-faint">{new Date(t.at).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div>
                  </div>
                  <span className={cn("font-medium tnum", t.amount > 0 ? "text-good" : "text-ink")}>
                    {t.amount > 0 ? "+" : "−"}
                    {Math.abs(t.amount)} кр.
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid flex-1 place-items-center py-8 text-center text-[13px] text-muted">
              Платежей и списаний пока нет
            </div>
          )}
          <div className="mt-auto border-t border-line pt-4">
            <div className="text-[12.5px] font-medium">Способы оплаты</div>
            <div className="mt-2 flex flex-wrap gap-2 text-[12.5px] text-ink-2">
              <span className="flex items-center gap-1.5 rounded-lg bg-canvas px-2.5 py-1.5">
                <Smartphone className="size-3.5" /> Kaspi
              </span>
              <span className="flex items-center gap-1.5 rounded-lg bg-canvas px-2.5 py-1.5">
                <CreditCard className="size-3.5" /> Visa, Mastercard
              </span>
              <span className="flex items-center gap-1.5 rounded-lg bg-canvas px-2.5 py-1.5">
                <Building2 className="size-3.5" /> Счёт для ИП и ТОО
              </span>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-5 text-center text-[12.5px] text-muted">
        Вопросы по оплате — <Link href="/director" className="text-brand hover:underline">спросите AI-директора</Link>
      </p>
    </>
  );
}
