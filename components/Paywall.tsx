"use client";

import { Check, Coins } from "lucide-react";
import { useState } from "react";
import { FORMATS, PACKAGES, STRATEGY_COST, type CreativeFormat } from "@/lib/data";
import { cn, num, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Button, Modal } from "./ui";

export function Paywall() {
  const s = useStore();
  const [pick, setPick] = useState("growth");
  const need = s.paywall?.need ?? 0;

  return (
    <Modal open={!!s.paywall} onClose={s.closePaywall} width={720}>
      <div className="p-7">
        <div className="flex items-start gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
            <Coins className="size-5" />
          </div>
          <div>
            <div className="text-[19px] font-semibold tracking-tight">Пополните кредиты</div>
            <div className="mt-0.5 text-[13.5px] text-muted">
              {need > 0
                ? `${s.paywall?.what ? `${s.paywall.what}: нужно` : "Нужно"} ${need} ${need === 1 ? "кредит" : "кредитов"}, на балансе ${s.credits}.`
                : "Кредиты тратятся на генерацию креативов. Чат с AI-директором бесплатный."}
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {PACKAGES.map((p) => (
            <button
              key={p.id}
              onClick={() => setPick(p.id)}
              className={cn(
                "relative rounded-xl border p-4 text-left transition cursor-pointer",
                pick === p.id ? "border-brand ring-4 ring-brand/10" : "border-line hover:border-faint",
              )}
            >
              {p.popular && <span className="absolute -top-2.5 left-4 rounded-full bg-ink px-2 py-0.5 text-[11px] font-medium text-white">Выбирают чаще</span>}
              <div className="text-[24px] font-semibold tracking-tight tnum">{num(p.credits)}</div>
              <div className="text-[12.5px] text-muted">кредитов</div>
              <div className="mt-3 text-[15px] font-semibold tnum">{tenge(p.price)}</div>
              <div className="mt-0.5 text-[12px] text-muted">{p.note}</div>
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-xl bg-canvas p-4">
          <div className="text-[13px] font-medium">Сколько стоит</div>
          <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-3">
            {(Object.keys(FORMATS) as CreativeFormat[]).map((f) => (
              <div key={f} className="flex justify-between">
                <span className="text-muted">{FORMATS[f].label}</span>
                <span className="tnum">{FORMATS[f].cost} кр.</span>
              </div>
            ))}
            <div className="flex justify-between">
              <span className="text-muted">Новая стратегия</span>
              <span className="tnum">{STRATEGY_COST} кр.</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Чат с AI</span>
              <span className="flex items-center gap-1 text-good">
                <Check className="size-3.5" /> бесплатно
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            onClick={() => {
              s.closePaywall();
              s.openCheckout();
            }}
            className="text-left text-[12.5px] text-brand hover:underline cursor-pointer"
          >
            В тарифах кредиты включены: от 100 в месяц
          </button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={s.closePaywall}>
              Не сейчас
            </Button>
            <Button
              variant="primary"
              onClick={() => s.toast({ tone: "info", title: "Оплата пока недоступна", body: "Приём платежей подключаем. Скоро можно будет пополнить баланс." })}
            >
              Оплатить {tenge(PACKAGES.find((p) => p.id === pick)!.price)}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function CreditsBadge({ compact }: { compact?: boolean }) {
  const s = useStore();
  return (
    <button
      onClick={() => s.openPaywall()}
      className={cn(
        "flex items-center gap-2 rounded-[10px] border border-line bg-white text-[13px] hover:bg-canvas cursor-pointer",
        compact ? "h-8 px-2.5" : "w-full px-3 py-2.5",
      )}
    >
      <Coins className="size-4 text-brand" />
      <span className="font-semibold tnum">{num(s.credits)}</span>
      <span className="text-muted">кредитов</span>
      {!compact && <span className="ml-auto text-[12.5px] font-medium text-brand">Пополнить</span>}
    </button>
  );
}
