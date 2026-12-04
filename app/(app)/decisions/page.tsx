"use client";

import { AnimatePresence } from "motion/react";
import { ShieldCheck, Sparkles } from "lucide-react";
import { useState } from "react";
import { DecisionCard } from "@/components/blocks";
import { Badge, Button, ChannelMark, Modal, PageHeader, Toggle } from "@/components/ui";
import { CHANNELS, type ChannelId } from "@/lib/data";
import { cn, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

export default function DecisionsPage() {
  const s = useStore();
  const [filter, setFilter] = useState<"all" | "move" | "creative" | "other">("all");
  const [confirm, setConfirm] = useState<string | null>(null);
  const [protectedCh, setProtectedCh] = useState<ChannelId[]>(["google"]);

  const pending = s.decisions.filter((d) => d.status === "pending");
  const history = s.decisions
    .filter((d) => d.status !== "pending")
    .filter((d) => filter === "all" || (filter === "move" ? d.kind === "move" : filter === "creative" ? d.kind === "creative" : !["move", "creative"].includes(d.kind)));

  return (
    <>
      <PageHeader title="Решения AI" subtitle="Каждое изменение в рекламе: что сделано, почему и что это дало. Любое решение можно откатить." />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        {[
          { l: "Решений за месяц", v: "23" },
          { l: "Сэкономлено", v: tenge(s.aiSavings) },
          { l: "Доп. заявок от решений", v: "+41" },
          { l: "Откатов владельцем", v: String(s.decisions.filter((d) => d.status === "reverted").length) },
        ].map((x) => (
          <div key={x.l} className="card p-4">
            <div className="text-[12.5px] text-muted">{x.l}</div>
            <div className="mt-1 text-[24px] font-semibold tracking-tight tnum">{x.v}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div>
          <AnimatePresence>
            {pending.length > 0 && (
              <div className="mb-7">
                <div className="mb-3 flex items-center gap-2 text-[15px] font-semibold">
                  <span className="pulse-dot size-2 rounded-full bg-brand text-brand" />
                  Ждут вашего одобрения
                </div>
                <div className="space-y-3">
                  {pending.map((d) => (
                    <DecisionCard key={d.id} d={d} onApprove={() => s.approveDecision(d.id)} onReject={() => s.rejectDecision(d.id)} />
                  ))}
                </div>
              </div>
            )}
          </AnimatePresence>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-[15px] font-semibold">Журнал решений</div>
            <div className="flex rounded-[10px] bg-line-2 p-0.5 text-[13px]">
              {(
                [
                  ["all", "Все"],
                  ["move", "Бюджет"],
                  ["creative", "Креативы"],
                  ["other", "Ставки и аудитории"],
                ] as const
              ).map(([k, l]) => (
                <button key={k} onClick={() => setFilter(k)} className={cn("rounded-lg px-3 py-1.5 cursor-pointer", filter === k ? "bg-white font-medium shadow-sm" : "text-muted hover:text-ink")}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="relative space-y-3 before:absolute before:bottom-4 before:left-[-14px] before:top-4 before:w-px before:bg-line lg:ml-4">
            {history.map((d) => (
              <div key={d.id} className="relative">
                <span className={cn("absolute -left-[18px] top-6 size-2 rounded-full ring-4 ring-canvas", d.status === "applied" ? "bg-good" : "bg-faint")} />
                <DecisionCard d={d} onRevert={() => setConfirm(d.id)} />
              </div>
            ))}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-2 text-[15px] font-semibold">
              <ShieldCheck className="size-4 text-brand" /> Правила автопилота
            </div>
            <div className="mt-1 text-[12.5px] text-muted">В этих рамках AI действует сам. Всё, что выходит за них, ждёт вашего одобрения.</div>

            <div className="mt-5 flex items-center justify-between">
              <span className="text-[13.5px] font-medium">Автопилот</span>
              <Toggle on={s.autopilot} onChange={(v) => s.set({ autopilot: v })} />
            </div>

            <div className="mt-5">
              <div className="flex justify-between text-[13px]">
                <span className="text-ink-2">Без одобрения — до</span>
                <span className="font-semibold tnum">{tenge(s.approvalLimit)}</span>
              </div>
              <input
                type="range"
                className="range mt-2.5 w-full"
                min={5000}
                max={100000}
                step={5000}
                value={s.approvalLimit}
                onChange={(e) => s.set({ approvalLimit: Number(e.target.value) })}
              />
              <div className="mt-1 flex justify-between text-[11px] text-faint">
                <span>5 000 ₸</span>
                <span>100 000 ₸</span>
              </div>
            </div>

            <div className="mt-5 space-y-3 text-[13px]">
              <Rule label="Не трогать бюджет 5 дней после запуска" on />
              <Rule label="Минимум 30 заявок для вывода по каналу" on />
              <Rule label="Писать мне в WhatsApp о каждом решении" />
            </div>

            <div className="mt-5">
              <div className="text-[13px] font-medium">Защищённые каналы</div>
              <div className="mt-0.5 text-[12px] text-muted">AI не будет уменьшать их бюджет</div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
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

          <div className="card p-5">
            <div className="flex items-center gap-2 text-[14px] font-semibold">
              <Sparkles className="size-4 text-brand" /> Как AI принимает решения
            </div>
            <ol className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-ink-2">
              <li><b>1. Сбор.</b> Каждые 15 минут данные из кабинетов и CRM.</li>
              <li><b>2. Оценка.</b> Считает цену не клика, а ученика: до оплаты.</li>
              <li><b>3. Прогноз.</b> Моделирует эффект изменения на 30 дней вперёд.</li>
              <li><b>4. Действие.</b> Применяет в рамках правил или просит одобрение.</li>
              <li><b>5. Проверка.</b> Через 3–5 дней сверяет факт с прогнозом.</li>
            </ol>
            <Badge tone="good" className="mt-3">
              Точность прогнозов за месяц: 87%
            </Badge>
          </div>
        </aside>
      </div>

      <Modal open={!!confirm} onClose={() => setConfirm(null)} width={440}>
        <div className="p-6">
          <div className="text-[17px] font-semibold">Откатить решение?</div>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            Настройки вернутся к состоянию до решения. По прогнозу AI это снизит число заявок, но вы всегда можете применить решение снова.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Отмена
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (confirm) s.revertDecision(confirm);
                setConfirm(null);
              }}
            >
              Откатить
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

function Rule({ label, on: initial }: { label: string; on?: boolean }) {
  const [on, setOn] = useState(!!initial);
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-ink-2">{label}</span>
      <Toggle size="sm" on={on} onChange={setOn} />
    </div>
  );
}
