"use client";

import { Building2, Check, CreditCard, Smartphone } from "lucide-react";
import { useState, type ReactNode } from "react";
import { PLANS, planFor, type PlanId } from "@/lib/data";
import { cn, num, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Button, Modal } from "./ui";

const YEAR_DISCOUNT = 0.15;

export function Checkout() {
  const s = useStore();
  return (
    <Modal open={!!s.checkout} onClose={s.closeCheckout} width={860}>
      {s.checkout && <Flow key={s.checkout.plan ?? "x"} initial={s.checkout.plan ?? planFor(s.budget).id} reason={s.checkout.reason} />}
    </Modal>
  );
}

function Flow({ initial, reason }: { initial: PlanId; reason?: string }) {
  const s = useStore();
  const [plan, setPlan] = useState<PlanId>(initial);
  const [year, setYear] = useState(false);
  const [step, setStep] = useState<"plan" | "pay">("plan");
  const [method, setMethod] = useState<"kaspi" | "card" | "invoice">("kaspi");
  const [company, setCompany] = useState({ name: "", bin: "", email: "" });
  const p = PLANS.find((x) => x.id === plan)!;
  const monthly = year ? Math.round((p.price * (1 - YEAR_DISCOUNT)) / 100) * 100 : p.price;
  const total = year ? monthly * 12 : p.price;
  const rec = planFor(s.budget).id;

  if (step === "plan")
    return (
      <div className="p-7">
        <div className="text-[20px] font-semibold tracking-tight">{reason === "launch" ? "Выберите тариф, чтобы запустить рекламу" : "Тарифы"}</div>
        <p className="mt-1 text-[13.5px] text-muted">
          Рекламный бюджет вы платите площадкам напрямую. Тариф — это работа AI-директора и кредиты на генерацию.
        </p>

        <div className="mt-5 inline-flex rounded-[10px] bg-line-2 p-0.5 text-[13px]">
          {[
            [false, "Помесячно"],
            [true, `На год −${YEAR_DISCOUNT * 100}%`],
          ].map(([v, l]) => (
            <button
              key={String(v)}
              onClick={() => setYear(v as boolean)}
              className={cn("rounded-lg px-3 py-1.5 cursor-pointer", year === v ? "bg-white font-medium shadow-sm" : "text-muted hover:text-ink")}
            >
              {l as string}
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {PLANS.map((x) => {
            const price = year ? Math.round((x.price * (1 - YEAR_DISCOUNT)) / 100) * 100 : x.price;
            const on = plan === x.id;
            return (
              <button
                key={x.id}
                onClick={() => setPlan(x.id)}
                className={cn("relative flex flex-col rounded-xl border p-5 text-left transition cursor-pointer", on ? "border-brand ring-4 ring-brand/10" : "border-line hover:border-faint")}
              >
                {x.id === rec && (
                  <span className="absolute -top-2.5 left-5 rounded-full bg-ink px-2 py-0.5 text-[11px] font-medium text-white">Под ваш бюджет</span>
                )}
                <div className="text-[15px] font-semibold">{x.name}</div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-[26px] font-semibold tracking-tight tnum">{num(price)}</span>
                  <span className="text-[13px] text-muted">₸ / мес</span>
                </div>
                <div className="mt-1 text-[12.5px] text-muted">
                  Бюджет до {tenge(x.budgetCap, { compact: true })} · {x.channels}
                </div>
                <div className="mt-3 rounded-lg bg-brand-50 px-2.5 py-1.5 text-[12.5px] font-medium text-brand">{num(x.credits)} кредитов каждый месяц</div>
                <ul className="mt-3 space-y-1.5">
                  {x.features.map((f) => (
                    <li key={f} className="flex gap-2 text-[12.5px] text-ink-2">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-good" />
                      {f}
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        {s.budget > p.budgetCap && (
          <div className="mt-4 rounded-lg bg-warn-soft px-3 py-2 text-[13px] text-warn">
            Ваш бюджет {tenge(s.budget)} больше лимита тарифа «{p.name}». Выберите тариф выше или уменьшите бюджет.
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5">
          <div className="text-[13px] text-muted">
            Итого: <b className="text-[15px] text-ink tnum">{tenge(total)}</b> {year ? "за год" : "в месяц"}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={s.closeCheckout}>
              Отмена
            </Button>
            <Button variant="ai" onClick={() => setStep("pay")} disabled={s.budget > p.budgetCap}>
              Продолжить
            </Button>
          </div>
        </div>
      </div>
    );

  return (
    <div className="grid md:grid-cols-[1fr_300px]">
      <div className="p-7">
        <button onClick={() => setStep("plan")} className="text-[13px] text-muted hover:text-ink cursor-pointer">
          ← Тарифы
        </button>
        <div className="mt-2 text-[20px] font-semibold tracking-tight">Способ оплаты</div>
        <div className="mt-5 space-y-2">
          <Method on={method === "kaspi"} onClick={() => setMethod("kaspi")} icon={<Smartphone className="size-4" />} title="Kaspi" body="Оплата в приложении Kaspi.kz" />
          <Method on={method === "card"} onClick={() => setMethod("card")} icon={<CreditCard className="size-4" />} title="Банковская карта" body="Visa, Mastercard. Автопродление каждый месяц" />
          <Method on={method === "invoice"} onClick={() => setMethod("invoice")} icon={<Building2 className="size-4" />} title="Счёт для ИП или ТОО" body="Оплата по безналу, закрывающие документы" />
        </div>

        {method === "invoice" && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Field label="Название компании" value={company.name} onChange={(v) => setCompany({ ...company, name: v })} placeholder="ИП или ТОО" />
            <Field label="БИН / ИИН" value={company.bin} onChange={(v) => setCompany({ ...company, bin: v.replace(/\D/g, "").slice(0, 12) })} placeholder="12 цифр" />
            <div className="sm:col-span-2">
              <Field label="Email для счёта" value={company.email} onChange={(v) => setCompany({ ...company, email: v })} placeholder="buh@company.kz" />
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col border-l border-line bg-canvas p-6">
        <div className="text-[13px] text-muted">Тариф</div>
        <div className="text-[16px] font-semibold">
          {p.name} · {year ? "на год" : "помесячно"}
        </div>
        <dl className="mt-4 space-y-2 text-[13px]">
          <Row k="Цена в месяц" v={tenge(monthly)} />
          {year && <Row k="Скидка" v={`−${tenge(p.price * 12 - total)}`} />}
          <Row k="Кредитов в месяц" v={num(p.credits)} />
          <Row k="Бюджет под управлением" v={`до ${tenge(p.budgetCap, { compact: true })}`} />
        </dl>
        <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
          <span className="text-[13px] text-muted">К оплате</span>
          <span className="text-[22px] font-semibold tracking-tight tnum">{tenge(total)}</span>
        </div>
        <Button
          variant="ai"
          size="lg"
          className="mt-5 w-full"
          disabled={method === "invoice" && (!company.name.trim() || company.bin.length !== 12 || !company.email.includes("@"))}
          onClick={() =>
            s.toast({
              tone: "info",
              title: method === "invoice" ? "Выставление счетов подключаем" : "Оплата пока недоступна",
              body: "Приём платежей подключается. Тариф можно будет оформить в ближайшее время.",
            })
          }
        >
          {method === "invoice" ? "Получить счёт" : `Оплатить ${tenge(total)}`}
        </Button>
        <p className="mt-3 text-center text-[11.5px] text-faint">Отменить подписку можно в любой момент</p>
      </div>
    </div>
  );
}

function Method({ on, onClick, icon, title, body }: { on: boolean; onClick: () => void; icon: ReactNode; title: string; body: string }) {
  return (
    <button onClick={onClick} className={cn("flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition cursor-pointer", on ? "border-brand bg-brand-50" : "border-line hover:bg-canvas")}>
      <span className={cn("grid size-9 place-items-center rounded-lg", on ? "bg-white text-brand" : "bg-canvas text-ink-2")}>{icon}</span>
      <span className="flex-1">
        <span className="block text-[14px] font-medium">{title}</span>
        <span className="block text-[12.5px] text-muted">{body}</span>
      </span>
      <span className={cn("grid size-5 place-items-center rounded-full border-2", on ? "border-brand bg-brand" : "border-line")}>{on && <Check className="size-3 text-white" strokeWidth={3} />}</span>
    </button>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className="text-[12.5px] font-medium">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 h-10 w-full rounded-lg border border-line bg-white px-3 text-[14px] outline-none focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
      />
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right font-medium tnum">{v}</dd>
    </div>
  );
}
