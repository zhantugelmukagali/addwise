"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, LoaderCircle, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CreativeCard, PlanTable } from "@/components/blocks";
import { useTypewriter } from "@/components/Thinking";
import { AiAvatar, Button, ChannelMark, Logo } from "@/components/ui";
import { CHANNELS, DEFAULT_BUDGET, DEFAULT_PROFILE, type ChannelId, type Creative, type Strategy } from "@/lib/data";
import { postJSON, toCreatives } from "@/lib/director";
import { cn, num, tenge } from "@/lib/format";
import { forecast, optimize, range } from "@/lib/model";
import type { RawCreative } from "@/lib/prompts";
import { useStore } from "@/lib/store";

const PRODUCTS = ["Python", "Веб-разработка", "Геймдев на Unity", "Робототехника", "Scratch для младших"];
const GOALS = ["Заявки на пробное занятие", "Продажи абонементов", "Узнаваемость"];
const AUDIENCE = ["Родители 30–48", "Подростки 12–17", "Студенты"];
const CITIES = ["Астана", "Алматы", "Шымкент"];

const Q = [
  "Расскажите о бизнесе",
  "Что продаёте?",
  "Какой результат главный?",
  "Кому и где продаём?",
  "Сколько готовы тратить в месяц?",
  "Подключите рекламные кабинеты",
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

  const connect = (id: ChannelId) =>
    new Promise<void>((res) => {
      setConnecting(id);
      setTimeout(() => {
        setP((x) => ({ ...x, connected: x.connected.includes(id) ? x.connected : [...x.connected, id] }));
        setConnecting(null);
        res();
      }, 900);
    });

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

  if (phase === "building") return <Building />;
  if (phase === "done" && result)
    return (
      <Done
        budget={budget}
        price={p.price}
        creatives={result.creatives}
        positioning={result.strategy.positioning}
        onOpen={() => {
          s.set({
            onboarded: true,
            profile: p,
            budget,
            allocation: optimize(budget, p.price),
            strategy: result.strategy,
            creatives: result.creatives,
            launched: false,
            chat: [],
          });
          router.push("/dashboard");
        }}
      />
    );

  const last = step === Q.length - 1;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-8 py-5">
        <Logo />
        <div className="flex gap-1">
          {Q.map((_, i) => (
            <div key={i} className={cn("h-1.5 rounded-full transition-all", i <= step ? "ai-gradient w-6" : "w-3 bg-line")} />
          ))}
        </div>
      </header>

      <div className="mx-auto w-full max-w-[640px] flex-1 px-6 pb-12 pt-10">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            <Question text={Q[step]} />

            <div className="mt-7 pl-[50px]">
              {step === 0 && (
                <div className="space-y-3">
                  <Input value={p.name} onChange={(v) => setP({ ...p, name: v })} placeholder="Название" />
                  <textarea
                    value={p.about}
                    onChange={(e) => setP({ ...p, about: e.target.value })}
                    rows={4}
                    placeholder="Чем занимаетесь, чем отличаетесь"
                    className="w-full resize-none rounded-xl border border-line bg-white px-3.5 py-3 text-[15px] leading-relaxed outline-none focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
                  />
                </div>
              )}

              {step === 1 && (
                <div>
                  <Chips options={PRODUCTS} value={p.products} onChange={(v) => setP({ ...p, products: v })} />
                  <div className="mt-6 mb-2 text-[13px] text-muted">Цена в месяц</div>
                  <div className="flex w-[220px] items-center gap-2 rounded-xl border border-line bg-white px-3.5">
                    <input
                      value={num(p.price)}
                      onChange={(e) => setP({ ...p, price: parseInt(e.target.value.replace(/\D/g, "") || "0", 10) })}
                      className="h-11 flex-1 bg-transparent text-[16px] font-medium outline-none tnum"
                    />
                    <span className="text-faint">₸</span>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="grid gap-2">
                  {GOALS.map((g) => (
                    <button
                      key={g}
                      onClick={() => setP({ ...p, goal: g })}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border bg-white px-4 py-3.5 text-left text-[15px] transition cursor-pointer",
                        p.goal === g ? "border-brand ring-4 ring-brand/10" : "border-line hover:border-faint",
                      )}
                    >
                      <span className={cn("grid size-5 place-items-center rounded-full border-2", p.goal === g ? "border-brand bg-brand" : "border-line")}>
                        {p.goal === g && <Check className="size-3 text-white" strokeWidth={3} />}
                      </span>
                      {g}
                    </button>
                  ))}
                </div>
              )}

              {step === 3 && (
                <div>
                  <Chips options={AUDIENCE} value={p.audience} onChange={(v) => setP({ ...p, audience: v })} />
                  <div className="mt-6 mb-2 text-[13px] text-muted">Город</div>
                  <div className="flex flex-wrap gap-2">
                    {CITIES.map((c) => (
                      <button
                        key={c}
                        onClick={() => setP({ ...p, city: c })}
                        className={cn("rounded-xl border px-3.5 py-2 text-[14px] cursor-pointer", p.city === c ? "border-brand bg-brand-50 font-medium text-brand" : "border-line bg-white hover:border-faint")}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[44px] font-semibold tracking-tight tnum">{num(budget)}</span>
                    <span className="text-[22px] font-semibold text-faint">₸</span>
                  </div>
                  <input type="range" className="range mt-3 w-full" min={100_000} max={2_000_000} step={10_000} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />
                  {(() => {
                    const f = forecast(budget, optimize(budget, p.price), p.price);
                    return (
                      <div className="mt-5 grid grid-cols-2 gap-2.5">
                        <Est label="Заявок в месяц" value={range(f.leads)} />
                        <Est label="Цена заявки" value={`${range(f.cpl)} ₸`} />
                      </div>
                    );
                  })()}
                </div>
              )}

              {step === 5 && (
                <div className="card divide-y divide-line-2">
                  {CHANNELS.map((c) => {
                    const on = p.connected.includes(c.id);
                    return (
                      <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                        <ChannelMark id={c.id} size={32} />
                        <div className="flex-1 text-[14px] font-medium">{c.name}</div>
                        {on ? (
                          <span className="flex items-center gap-1 text-[13px] font-medium text-good">
                            <Check className="size-4" /> Подключено
                          </span>
                        ) : (
                          <Button size="sm" variant="secondary" onClick={() => connect(c.id)} disabled={!!connecting} icon={connecting === c.id ? <LoaderCircle className="size-3.5 animate-spin" /> : undefined}>
                            Подключить
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {error && <div className="mt-4 text-[13px] text-bad">{error}</div>}

              <div className="mt-9 flex items-center gap-3">
                {step > 0 && (
                  <Button variant="ghost" icon={<ArrowLeft className="size-4" />} onClick={() => setStep(step - 1)}>
                    Назад
                  </Button>
                )}
                <Button size="lg" variant={last ? "ai" : "primary"} disabled={!canNext} onClick={() => (last ? build() : setStep(step + 1))}>
                  {last ? (
                    <>
                      <Sparkles className="size-4" /> Составить стратегию
                    </>
                  ) : (
                    <>
                      Дальше <ArrowRight className="size-4" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function Question({ text }: { text: string }) {
  const { shown, done } = useTypewriter(text, true, 14);
  return (
    <div className="flex items-center gap-4">
      <AiAvatar size={34} thinking={!done} />
      <div className={cn("text-[24px] font-semibold tracking-tight", !done && "caret")}>{shown}</div>
    </div>
  );
}

function Input({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="h-12 w-full rounded-xl border border-line bg-white px-3.5 text-[16px] font-medium outline-none focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
    />
  );
}

function Chips({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button
            key={o}
            onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
            className={cn("flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-[14px] transition cursor-pointer", on ? "border-brand bg-brand-50 font-medium text-brand" : "border-line bg-white hover:border-faint")}
          >
            {on && <Check className="size-3.5" strokeWidth={3} />}
            {o}
          </button>
        );
      })}
    </div>
  );
}

function Est({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-white p-3">
      <div className="text-[12px] text-muted">{label}</div>
      <div className="mt-0.5 text-[17px] font-semibold tnum">{value}</div>
    </div>
  );
}

const BUILD_STEPS = ["Изучаю бизнес и аудиторию", "Выбираю роли каналов", "Распределяю бюджет", "Пишу креативы"];

function Building() {
  const [i, setI] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (i >= BUILD_STEPS.length - 1) return;
    timer.current = setTimeout(() => setI((x) => x + 1), 1600);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [i]);
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <div className="w-full max-w-[420px]">
        <div className="flex flex-col items-center text-center">
          <AiAvatar size={56} thinking />
          <div className="mt-6 text-[22px] font-semibold tracking-tight">Составляю стратегию</div>
        </div>
        <div className="mt-8 space-y-3">
          {BUILD_STEPS.map((t, k) => (
            <div key={t} className={cn("flex items-center gap-3 text-[14.5px] transition-opacity", k > i && "opacity-30")}>
              <span className={cn("grid size-5 place-items-center rounded-full", k < i ? "bg-good-soft text-good" : "text-brand")}>
                {k < i ? <Check className="size-3" strokeWidth={3} /> : k === i ? <LoaderCircle className="size-4 animate-spin" /> : <span className="size-1.5 rounded-full bg-faint" />}
              </span>
              <span className={k === i ? "font-medium" : "text-muted"}>{t}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Done({ budget, price, creatives, positioning, onOpen }: { budget: number; price: number; creatives: Creative[]; positioning: string; onOpen: () => void }) {
  const alloc = optimize(budget, price);
  return (
    <div className="min-h-screen px-6 py-12">
      <div className="mx-auto max-w-[960px]">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-good-soft text-good">
            <Check className="size-6" strokeWidth={2.5} />
          </div>
          <h1 className="mt-4 text-[30px] font-semibold tracking-tight">Стратегия готова</h1>
          <p className="mx-auto mt-2 max-w-[600px] text-[15px] text-muted">{positioning}</p>
        </motion.div>

        <div className="mt-10 grid gap-5 md:grid-cols-[1fr_1.25fr]">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card p-6">
            <div className="mb-4 text-[15px] font-semibold">Медиаплан · {tenge(budget)}</div>
            <PlanTable budget={budget} alloc={alloc} price={price} />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card p-6">
            <div className="mb-4 text-[15px] font-semibold">Креативы</div>
            <div className="grid grid-cols-3 gap-3">
              {creatives.map((c) => (
                <CreativeCard key={c.id} c={c} compact />
              ))}
            </div>
          </motion.div>
        </div>

        <div className="mt-8 flex justify-center">
          <Button size="lg" variant="ai" onClick={onOpen}>
            Открыть кабинет <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
