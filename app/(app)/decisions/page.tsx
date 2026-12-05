"use client";

import { ArrowDown, Bell, BellOff, Check, Clock, Database, Hand, Shield, Sparkles, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import { ChannelMark, Toggle } from "@/components/ui";
import { CHANNELS } from "@/lib/data";
import { cn, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

const PLAN = [
  { when: "Каждый день", title: "Слежу за расходом", body: "Чтобы бюджет не закончился раньше конца месяца" },
  { when: "День 3", title: "Чищу креативы", body: "Слабые отключаю, вместо них пишу новые" },
  { when: "День 7", title: "Перераспределяю бюджет", body: "Деньги переходят туда, где заявка дешевле" },
  { when: "День 14", title: "Считаю до оплаты", body: "Какой канал приводит учеников, а не просто заявки" },
  { when: "Раз в неделю", title: "Присылаю отчёт", body: "Что сделано, почему и что дальше" },
];

export default function DecisionsPage() {
  const s = useStore();
  const prot = CHANNELS.filter((c) => s.protectedChannels.includes(c.id));

  return (
    <>
      <h1 className="mb-6 text-[26px] font-semibold tracking-tight">Решения AI</h1>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        {/* Схема автопилота */}
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div className="text-[16px] font-semibold">Как работает автопилот</div>
            <span className={cn("rounded-full px-2.5 py-1 text-[12px] font-medium", s.autopilot ? "bg-good-soft text-good" : "bg-line-2 text-muted")}>
              {s.autopilot ? "Включён" : "Выключен: AI только предлагает"}
            </span>
          </div>

          <div className="mx-auto mt-6 max-w-[620px]">
            <Node icon={<Database className="size-4" />} title="Данные из кабинетов" body="Каждые 15 минут: расход, клики, заявки" />
            <Arrow />
            <Node icon={<Sparkles className="size-4" />} title="AI находит, что улучшить" body="Перенести деньги, отключить креатив, поменять ставку" tone="brand" />
            <Arrow />
            <Node
              icon={<Shield className="size-4" />}
              title="Проверка защищённых каналов"
              body={prot.length ? `Не уменьшаем: ${prot.map((c) => c.short).join(", ")}` : "Защищённых каналов нет"}
              aside={
                prot.length > 0 && (
                  <div className="flex gap-1">
                    {prot.map((c) => (
                      <ChannelMark key={c.id} id={c.id} size={20} />
                    ))}
                  </div>
                )
              }
            />
            <Arrow label={s.autopilot ? `Сумма изменения ≤ ${tenge(s.approvalLimit)}?` : undefined} />

            {s.autopilot ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Branch
                  label="Да"
                  tone="good"
                  steps={[
                    { icon: <Check className="size-3.5" />, text: "AI применяет сам" },
                    s.notify ? { icon: <Bell className="size-3.5" />, text: "Вам уведомление" } : { icon: <BellOff className="size-3.5" />, text: "Только в журнале" },
                    { icon: <Undo2 className="size-3.5" />, text: "Можно отменить в один клик" },
                  ]}
                />
                <Branch
                  label="Нет"
                  tone="warn"
                  steps={[
                    { icon: <Hand className="size-3.5" />, text: "Ждёт вашего одобрения" },
                    { icon: <Bell className="size-3.5" />, text: "Уведомление с причиной" },
                    { icon: <Clock className="size-3.5" />, text: "Без ответа 24 ч — не применяется" },
                  ]}
                />
              </div>
            ) : (
              <Branch
                label="Любое изменение"
                tone="warn"
                steps={[
                  { icon: <Hand className="size-3.5" />, text: "Ждёт вашего одобрения" },
                  { icon: <Bell className="size-3.5" />, text: "Уведомление с причиной" },
                ]}
              />
            )}
          </div>
        </div>

        {/* Правила */}
        <div className="card h-fit p-5">
          <div className="text-[15px] font-semibold">Правила</div>
          <div className="mt-5 space-y-5 text-[13.5px]">
            <label className="flex items-center justify-between gap-3">
              <span>AI меняет бюджет сам</span>
              <Toggle on={s.autopilot} onChange={(v) => s.set({ autopilot: v })} />
            </label>
            <div className={cn(!s.autopilot && "pointer-events-none opacity-40")}>
              <div className="flex justify-between">
                <span>Без одобрения до</span>
                <span className="font-semibold tnum">{tenge(s.approvalLimit)}</span>
              </div>
              <input
                type="range"
                aria-label="Лимит без одобрения"
                className="range mt-2.5 w-full"
                min={5000}
                max={100000}
                step={5000}
                value={s.approvalLimit}
                onChange={(e) => s.set({ approvalLimit: Number(e.target.value) })}
              />
            </div>
            <label className="flex items-center justify-between gap-3">
              <span>Сообщать о каждом решении</span>
              <Toggle size="sm" on={s.notify} onChange={(v) => s.set({ notify: v })} />
            </label>
            <div>
              <div>Не уменьшать бюджет</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {CHANNELS.map((c) => {
                  const on = s.protectedChannels.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      aria-pressed={on}
                      onClick={() => s.set({ protectedChannels: on ? s.protectedChannels.filter((x) => x !== c.id) : [...s.protectedChannels, c.id] })}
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
          <p className="mt-5 border-t border-line pt-4 text-[12.5px] leading-relaxed text-muted">Схема слева меняется вместе с правилами.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="card overflow-hidden">
          <div className="border-b border-line px-5 py-3.5 text-[15px] font-semibold">Распорядок AI после запуска</div>
          {PLAN.map((x) => (
            <div key={x.when} className="grid grid-cols-[120px_1fr] gap-4 border-b border-line-2 px-5 py-3 last:border-0">
              <span className="text-[13px] font-medium text-brand">{x.when}</span>
              <div>
                <div className="text-[13.5px] font-semibold">{x.title}</div>
                <div className="text-[13px] text-muted">{x.body}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="card grid place-items-center p-6 text-center">
          <div>
            <div className="text-[15px] font-semibold">Журнал решений пуст</div>
            <div className="mt-1 text-[13px] text-muted">
              {s.launched ? "Первые решения появятся через несколько дней, когда накопятся данные." : "Решения появятся после запуска рекламы."}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function Node({ icon, title, body, tone, aside }: { icon: ReactNode; title: string; body: string; tone?: "brand"; aside?: ReactNode }) {
  return (
    <div className={cn("flex items-center gap-3 rounded-xl border px-4 py-3", tone === "brand" ? "border-brand/30 bg-brand-50" : "border-line bg-white")}>
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", tone === "brand" ? "ai-gradient text-white" : "bg-canvas text-ink-2")}>{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] font-semibold">{title}</div>
        <div className="text-[12.5px] text-muted">{body}</div>
      </div>
      {aside}
    </div>
  );
}

function Arrow({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center py-1.5">
      <ArrowDown className="size-4 text-faint" />
      {label && <div className="my-1 rounded-full border border-line bg-white px-3 py-1 text-[12.5px] font-medium tnum">{label}</div>}
      {label && <ArrowDown className="size-4 text-faint" />}
    </div>
  );
}

function Branch({ label, tone, steps }: { label: string; tone: "good" | "warn"; steps: { icon: ReactNode; text: string }[] }) {
  return (
    <div className={cn("rounded-xl border p-4", tone === "good" ? "border-good/25 bg-good-soft/50" : "border-warn/25 bg-warn-soft/60")}>
      <div className={cn("text-[12px] font-semibold", tone === "good" ? "text-good" : "text-warn")}>{label}</div>
      <ul className="mt-2 space-y-2">
        {steps.map((x) => (
          <li key={x.text} className="flex items-center gap-2 text-[13px]">
            <span className={cn("grid size-6 place-items-center rounded-md bg-white", tone === "good" ? "text-good" : "text-warn")}>{x.icon}</span>
            {x.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
