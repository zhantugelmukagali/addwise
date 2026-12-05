"use client";

import { useRouter } from "next/navigation";
import { Check, LoaderCircle } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { CreativeCard, PlanTable } from "@/components/blocks";
import { Button, ChannelMark, Logo } from "@/components/ui";
import { CHANNELS, DEFAULT_BUDGET, DEFAULT_PROFILE, type ChannelId, type Creative, type Strategy } from "@/lib/data";
import { postJSON, toCreatives } from "@/lib/director";
import { cn, num, tenge } from "@/lib/format";
import { optimize } from "@/lib/model";
import type { RawCreative } from "@/lib/prompts";
import { useStore } from "@/lib/store";

const PRODUCTS = ["Python", "Веб-разработка", "Геймдев на Unity", "Робототехника", "Scratch для младших"];
const GOALS = [
  { id: "Заявки на пробное занятие", hint: "Человек оставляет контакт и приходит на бесплатный урок" },
  { id: "Продажи абонементов", hint: "Человек сразу покупает курс на сайте" },
  { id: "Узнаваемость", hint: "О школе узнаёт больше людей в городе" },
];
const AUDIENCE = ["Родители 30–48", "Подростки 12–17", "Студенты"];
const CITIES = ["Астана", "Алматы", "Шымкент"];

const STEPS = [
  { title: "Бизнес", q: "Расскажите о бизнесе", sub: "AI возьмёт это за основу стратегии и текстов" },
  { title: "Продукты", q: "Что вы продаёте", sub: "Направления и цена в месяц" },
  { title: "Цель", q: "Какой результат нужен", sub: "От этого зависит, как настраивать кампании" },
  { title: "Аудитория", q: "Кому и где продаём", sub: "Можно выбрать несколько групп" },
  { title: "Бюджет", q: "Бюджет на рекламу", sub: "Сумма в месяц. Изменить можно в любой момент" },
  { title: "Кабинеты", q: "Рекламные кабинеты", sub: "Через них AI запускает рекламу и видит результаты" },
];

export default function Onboarding() {
  const router = useRouter();
  const s = useStore();
  const [step, setStep] = useState(0);
  const [p, setP] = useState(DEFAULT_PROFILE);
  const [budget, setBudget] = useState(DEFAULT_BUDGET);
  const [connecting, setConnecting] = useState<ChannelId | null>(null);
  const [phase, setPhase] = useState<"form" | "building" | "done">("form");
  const [result, setResult] = useState<{ strategy: Strategy; creatives: Creative[] } | null>(null);
  const [error, setError] = useState("");

  const connect = (id: ChannelId) => {
    setConnecting(id);
    setTimeout(() => {
      setP((x) => ({ ...x, connected: x.connected.includes(id) ? x.connected : [...x.connected, id] }));
      setConnecting(null);
    }, 900);
  };

  const build = async () => {
    setPhase("building");
    setError("");
    try {
      const r = await postJSON<{ strategy: Strategy; creatives: RawCreative[] }>("/api/strategy", { profile: p, budget });
      setResult({ strategy: r.strategy, creatives: toCreatives(r.creatives) });
      setPhase("done");
    } catch (e) {
      setError((e as Error).message);
      setPhase("form");
    }
  };

  const canNext = [p.name.trim().length > 1 && p.about.trim().length > 10, p.products.length > 0 && p.price > 0, !!p.goal, p.audience.length > 0, budget >= 100_000, p.connected.length > 0][step];
  const last = step === STEPS.length - 1;

  if (phase === "done" && result) {
    return (
      <Done
        name={p.name}
        budget={budget}
        price={p.price}
        strategy={result.strategy}
        creatives={result.creatives}
        onOpen={() => {
          s.set({ onboarded: true, profile: p, budget, allocation: optimize(budget, p.price), strategy: result.strategy, creatives: result.creatives, launched: false, chat: [] });
          router.push("/dashboard");
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-[280px] shrink-0 flex-col border-r border-line bg-white px-6 py-6 md:flex">
        <Logo />
        <ol className="mt-12 space-y-1">
          {STEPS.map((x, i) => {
            const done = i < step || phase === "building";
            const cur = i === step && phase === "form";
            return (
              <li key={x.title} className={cn("flex h-9 items-center gap-3 rounded-md px-2 text-[13.5px]", cur ? "bg-line-2 font-medium text-ink" : done ? "text-ink-2" : "text-faint")}>
                <span
                  className={cn(
                    "grid size-5 place-items-center rounded-full border text-[11px] tnum",
                    done ? "border-ink bg-ink text-white" : cur ? "border-ink text-ink" : "border-line",
                  )}
                >
                  {done ? <Check className="size-3" strokeWidth={3} /> : i + 1}
                </span>
                {x.title}
              </li>
            );
          })}
        </ol>
        <div className="mt-auto text-[12px] text-faint">Займёт около двух минут</div>
      </aside>

      <main className="flex flex-1 flex-col">
        {phase === "building" ? (
          <Building />
        ) : (
          <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col px-6 py-16">
            <div className="text-[12.5px] text-muted tnum md:hidden">
              Шаг {step + 1} из {STEPS.length}
            </div>
            <h1 className="text-[24px] font-semibold tracking-[-0.015em]">{STEPS[step].q}</h1>
            <p className="mt-1 text-[14px] text-muted">{STEPS[step].sub}</p>

            <div className="mt-8">
              {step === 0 && (
                <div className="space-y-4">
                  <Field label="Название">
                    <input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} className={inputCls} />
                  </Field>
                  <Field label="Описание">
                    <textarea value={p.about} onChange={(e) => setP({ ...p, about: e.target.value })} rows={4} className={cn(inputCls, "h-auto resize-none py-2 leading-relaxed")} />
                  </Field>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  <Field label="Направления">
                    <Chips options={PRODUCTS} value={p.products} onChange={(v) => setP({ ...p, products: v })} />
                  </Field>
                  <Field label="Цена в месяц">
                    <div className="relative w-[200px]">
                      <input value={num(p.price)} onChange={(e) => setP({ ...p, price: parseInt(e.target.value.replace(/\D/g, "") || "0", 10) })} className={cn(inputCls, "pr-8 tnum")} />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-faint">₸</span>
                    </div>
                  </Field>
                </div>
              )}

              {step === 2 && (
                <div className="overflow-hidden rounded-md border border-line bg-white">
                  {GOALS.map((g) => (
                    <label key={g.id} className={cn("flex cursor-pointer items-start gap-3 border-b border-line-2 px-4 py-3 last:border-0", p.goal === g.id && "bg-brand-50")}>
                      <input type="radio" name="goal" checked={p.goal === g.id} onChange={() => setP({ ...p, goal: g.id })} className="mt-1 accent-[#0a1648]" />
                      <span>
                        <span className="block text-[14px] font-medium">{g.id}</span>
                        <span className="block text-[13px] text-muted">{g.hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <Field label="Аудитория">
                    <Chips options={AUDIENCE} value={p.audience} onChange={(v) => setP({ ...p, audience: v })} />
                  </Field>
                  <Field label="Город">
                    <select value={p.city} onChange={(e) => setP({ ...p, city: e.target.value })} className={cn(inputCls, "w-[200px]")}>
                      {CITIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </Field>
                </div>
              )}

              {step === 4 && (
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[34px] font-semibold tracking-[-0.02em] tnum">{num(budget)}</span>
                    <span className="text-[18px] text-faint">₸ в месяц</span>
                  </div>
                  <input type="range" aria-label="Бюджет" className="range mt-4 w-full" min={100_000} max={2_000_000} step={10_000} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />
                  <div className="mt-1.5 flex justify-between text-[12px] text-faint tnum">
                    <span>100 000 ₸</span>
                    <span>2 000 000 ₸</span>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="overflow-hidden rounded-md border border-line bg-white">
                  {CHANNELS.map((c) => {
                    const on = p.connected.includes(c.id);
                    return (
                      <div key={c.id} className="flex items-center gap-3 border-b border-line-2 px-4 py-3 last:border-0">
                        <ChannelMark id={c.id} size={24} />
                        <div className="flex-1">
                          <div className="text-[14px] font-medium">{c.name}</div>
                          <div className="text-[12.5px] text-muted">{on ? "Подключён" : "Не подключён"}</div>
                        </div>
                        {on ? (
                          <Check className="size-4 text-good" />
                        ) : (
                          <Button size="sm" disabled={!!connecting} loading={connecting === c.id} onClick={() => connect(c.id)}>
                            Подключить
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {error && <div className="mt-4 rounded-md bg-bad-soft px-3 py-2 text-[13px] text-bad">{error}</div>}
            </div>

            <div className="mt-10 flex items-center justify-between border-t border-line pt-5">
              <Button variant="ghost" onClick={() => setStep(step - 1)} className={cn(step === 0 && "invisible")}>
                Назад
              </Button>
              <Button size="lg" variant="primary" disabled={!canNext} onClick={() => (last ? build() : setStep(step + 1))}>
                {last ? "Составить стратегию" : "Продолжить"}
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const inputCls = "h-9 w-full rounded-md border border-line bg-white px-3 text-[14px] outline-none focus:border-[#b9c3d0]";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[13px] font-medium">{label}</div>
      {children}
    </div>
  );
}

function Chips({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button
            key={o}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
            className={cn("flex h-8 items-center gap-1.5 rounded-md border px-3 text-[13.5px] cursor-pointer", on ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-2 hover:border-[#c6cdd7]")}
          >
            {on && <Check className="size-3.5" strokeWidth={2.5} />}
            {o}
          </button>
        );
      })}
    </div>
  );
}

const BUILD_STEPS = ["Изучаю бизнес и аудиторию", "Выбираю роли каналов", "Распределяю бюджет", "Пишу креативы"];

function Building() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (i >= BUILD_STEPS.length - 1) return;
    const t = setTimeout(() => setI((x) => x + 1), 1600);
    return () => clearTimeout(t);
  }, [i]);
  return (
    <div className="mx-auto w-full max-w-[560px] px-6 py-16">
      <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Составляю стратегию</h1>
      <p className="mt-1 text-[14px] text-muted">Обычно это меньше минуты</p>
      <ul className="mt-8 overflow-hidden rounded-md border border-line bg-white">
        {BUILD_STEPS.map((t, k) => (
          <li key={t} className="flex h-11 items-center gap-3 border-b border-line-2 px-4 text-[13.5px] last:border-0">
            <span className="grid size-4 place-items-center">
              {k < i ? <Check className="size-4 text-good" /> : k === i ? <LoaderCircle className="size-4 animate-spin text-ink" /> : <span className="size-1.5 rounded-full bg-line" />}
            </span>
            <span className={k > i ? "text-faint" : undefined}>{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Done({ name, budget, price, strategy, creatives, onOpen }: { name: string; budget: number; price: number; strategy: Strategy; creatives: Creative[]; onOpen: () => void }) {
  const alloc = optimize(budget, price);
  return (
    <div className="min-h-screen">
      <header className="flex h-14 items-center justify-between border-b border-line bg-white px-6">
        <Logo />
        <Button variant="primary" onClick={onOpen}>
          Открыть кабинет
        </Button>
      </header>
      <div className="mx-auto max-w-[960px] px-6 py-10">
        <div className="text-[13px] text-muted">Стратегия для {name}</div>
        <p className="mt-2 max-w-[720px] text-[22px] font-medium leading-snug tracking-[-0.015em]">{strategy.positioning}</p>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <section className="panel">
            <div className="flex h-11 items-center justify-between border-b border-line px-4 text-[13.5px] font-semibold">
              Медиаплан
              <span className="font-normal text-muted tnum">{tenge(budget)} в месяц</span>
            </div>
            <div className="px-4 py-1">
              <PlanTable budget={budget} alloc={alloc} />
            </div>
          </section>
          <section className="panel">
            <div className="flex h-11 items-center border-b border-line px-4 text-[13.5px] font-semibold">Первая неделя</div>
            <ol className="list-decimal space-y-2 py-4 pr-4 pl-8 text-[13.5px] marker:text-faint">
              {strategy.firstSteps.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
          </section>
        </div>

        <section className="panel mt-5">
          <div className="flex h-11 items-center border-b border-line px-4 text-[13.5px] font-semibold">Креативы</div>
          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
            {creatives.map((c) => (
              <CreativeCard key={c.id} c={c} compact />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
