"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Globe, LoaderCircle, Sparkles } from "lucide-react";
import { useState, type ReactNode } from "react";
import { CreativeCard } from "@/components/blocks";
import { ThinkingSteps, useTypewriter } from "@/components/Thinking";
import { AiAvatar, Button, ChannelMark, Logo } from "@/components/ui";
import { CHANNELS, CREATIVES, type ChannelId } from "@/lib/data";
import { forecast, optimize } from "@/lib/model";
import { cn, num, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

const PRODUCTS = ["Python", "Веб-разработка", "Геймдев на Unity", "Робототехника", "Scratch для младших", "Подготовка к олимпиадам"];
const GOALS = [
  { id: "Заявки на пробное занятие", d: "Люди оставляют контакт и приходят на бесплатный урок" },
  { id: "Продажи абонементов", d: "Сразу покупают курс на сайте" },
  { id: "Узнаваемость школы", d: "Больше людей в городе знают о вас" },
];
const AUDIENCE = ["Родители 30–48", "Подростки 12–17", "Школьные учителя", "Студенты"];

const QUESTIONS = [
  "Привет! Я ваш AI-директор по маркетингу. Начнём с главного: где о вас можно почитать? Дайте сайт или Instagram.",
  "Нашёл! Офлайн-школа программирования для подростков в Астане. Что именно продаёте и сколько стоит?",
  "Какой результат для вас главный?",
  "Кому продаём и где?",
  "Сколько готовы тратить на рекламу в месяц? Я сам распределю деньги между каналами.",
  "Последний шаг: подключите рекламные кабинеты, чтобы я мог запускать рекламу и видеть результаты.",
];

export default function Onboarding() {
  const router = useRouter();
  const s = useStore();
  const [step, setStep] = useState(0);
  const [site, setSite] = useState("teendev.kz");
  const [scanning, setScanning] = useState(false);
  const [products, setProducts] = useState<string[]>(["Python", "Веб-разработка", "Геймдев на Unity"]);
  const [price, setPrice] = useState(45_000);
  const [goal, setGoal] = useState(GOALS[0].id);
  const [audience, setAudience] = useState<string[]>(["Родители 30–48", "Подростки 12–17"]);
  const [budget, setBudget] = useState(450_000);
  const [connected, setConnected] = useState<ChannelId[]>([]);
  const [connecting, setConnecting] = useState<ChannelId | null>(null);
  const [phase, setPhase] = useState<"form" | "building" | "done">("form");

  const connect = (id: ChannelId) =>
    new Promise<void>((res) => {
      setConnecting(id);
      setTimeout(() => {
        setConnected((c) => (c.includes(id) ? c : [...c, id]));
        setConnecting(null);
        res();
      }, 900 + Math.random() * 500);
    });

  const connectAll = async () => {
    for (const c of CHANNELS) if (!connected.includes(c.id)) await connect(c.id);
  };

  const next = () => {
    if (step === 0) {
      setScanning(true);
      return;
    }
    if (step < QUESTIONS.length - 1) setStep(step + 1);
    else setPhase("building");
  };

  const canNext = [site.trim().length > 3, products.length > 0, !!goal, audience.length > 0, budget >= 100_000, connected.length >= 2][step];

  if (phase === "building") return <Building budget={budget} onDone={() => setPhase("done")} />;
  if (phase === "done")
    return (
      <Done
        budget={budget}
        onOpen={() => {
          const alloc = optimize(budget);
          s.set({ onboarded: true, budget, allocation: alloc, chat: [], profile: { site, products, goal, city: "Астана", budget, connected } });
          router.push("/director");
        }}
      />
    );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-8 py-5">
        <Logo />
        <div className="flex items-center gap-3 text-[13px] text-muted">
          Шаг {step + 1} из {QUESTIONS.length}
          <div className="flex gap-1">
            {QUESTIONS.map((_, i) => (
              <div key={i} className={cn("h-1.5 rounded-full transition-all", i <= step ? "ai-gradient w-6" : "w-3 bg-line")} />
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[1100px] flex-1 gap-10 px-6 pb-10 pt-6 lg:grid-cols-[1fr_340px]">
        <div>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
              <Question text={QUESTIONS[step]} />

              <div className="mt-7 pl-[50px]">
                {step === 0 && (
                  <div>
                    <div className="flex items-center gap-2 rounded-2xl border border-line bg-white p-2 pl-4 shadow-sm focus-within:border-brand/50 focus-within:ring-4 focus-within:ring-brand/10">
                      <Globe className="size-4 text-faint" />
                      <input value={site} onChange={(e) => setSite(e.target.value)} className="h-10 flex-1 bg-transparent text-[16px] outline-none" placeholder="сайт или @instagram" />
                    </div>
                    {scanning && (
                      <div className="card mt-4 p-4">
                        <ThinkingSteps
                          title="Изучаю ваш бизнес"
                          stepMs={750}
                          steps={[`Открываю ${site}`, "Читаю описание, цены и направления", "Нахожу Instagram и отзывы", "Определяю нишу и конкурентов"]}
                          onDone={() => {
                            setScanning(false);
                            setStep(1);
                          }}
                        />
                      </div>
                    )}
                  </div>
                )}

                {step === 1 && (
                  <div>
                    <Label>Направления</Label>
                    <Chips options={PRODUCTS} value={products} onChange={setProducts} />
                    <Label className="mt-6">Цена абонемента в месяц</Label>
                    <div className="flex w-[240px] items-center gap-2 rounded-xl border border-line bg-white px-3.5">
                      <input value={num(price)} onChange={(e) => setPrice(parseInt(e.target.value.replace(/\D/g, "") || "0", 10))} className="h-11 flex-1 bg-transparent text-[16px] font-medium outline-none tnum" />
                      <span className="text-faint">₸</span>
                    </div>
                    <Hint>Нашёл на сайте, проверьте, пожалуйста.</Hint>
                  </div>
                )}

                {step === 2 && (
                  <div className="grid gap-2.5">
                    {GOALS.map((g) => (
                      <button
                        key={g.id}
                        onClick={() => setGoal(g.id)}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl border bg-white p-4 text-left transition cursor-pointer",
                          goal === g.id ? "border-brand ring-4 ring-brand/10" : "border-line hover:border-faint",
                        )}
                      >
                        <span className={cn("grid size-5 place-items-center rounded-full border-2", goal === g.id ? "border-brand bg-brand" : "border-line")}>
                          {goal === g.id && <Check className="size-3 text-white" strokeWidth={3} />}
                        </span>
                        <div>
                          <div className="text-[15px] font-medium">{g.id}</div>
                          <div className="text-[13px] text-muted">{g.d}</div>
                        </div>
                        {g.id === GOALS[0].id && <span className="ml-auto rounded-full bg-brand-soft px-2 py-0.5 text-[11.5px] font-medium text-brand">Рекомендую</span>}
                      </button>
                    ))}
                  </div>
                )}

                {step === 3 && (
                  <div>
                    <Label>Аудитория</Label>
                    <Chips options={AUDIENCE} value={audience} onChange={setAudience} />
                    <Label className="mt-6">Город</Label>
                    <div className="flex flex-wrap gap-2">
                      {["Астана", "Алматы", "Шымкент", "Вся страна"].map((c) => (
                        <span key={c} className={cn("rounded-xl border px-3.5 py-2 text-[14px]", c === "Астана" ? "border-brand bg-brand-50 font-medium text-brand" : "border-line bg-white text-muted")}>
                          {c}
                        </span>
                      ))}
                    </div>
                    <Hint>Школа офлайн, поэтому покажу рекламу только в радиусе, откуда реально ездят на занятия.</Hint>
                  </div>
                )}

                {step === 4 && (
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-[44px] font-semibold tracking-tight tnum">{num(budget)}</span>
                      <span className="text-[24px] font-semibold text-faint">₸ / мес</span>
                    </div>
                    <input type="range" className="range mt-3 w-full" min={100_000} max={2_000_000} step={10_000} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />
                    <div className="mt-1.5 flex justify-between text-[12px] text-faint">
                      <span>100 тыс</span>
                      <span>2 млн</span>
                    </div>
                    <div className="mt-5 grid grid-cols-3 gap-2.5">
                      {(() => {
                        const f = forecast(budget, optimize(budget));
                        return (
                          <>
                            <Est label="Заявок в месяц" value={`~${num(f.leads)}`} />
                            <Est label="Цена заявки" value={`~${tenge(f.cpl)}`} />
                            <Est label="Новых учеников" value={`~${num(f.sales)}`} />
                          </>
                        );
                      })()}
                    </div>
                    <Hint>Для школ вашего размера в Астане оптимально 400–600 тыс ₸: дальше заявки заметно дорожают.</Hint>
                  </div>
                )}

                {step === 5 && (
                  <div>
                    <div className="card divide-y divide-line-2">
                      {CHANNELS.map((c) => {
                        const on = connected.includes(c.id);
                        const busy = connecting === c.id;
                        return (
                          <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                            <ChannelMark id={c.id} size={32} />
                            <div className="flex-1">
                              <div className="text-[14px] font-medium">{c.name}</div>
                              <div className="text-[12.5px] text-muted">{on ? (c.id === "mail" ? "Партнёр по печати и доставке: подключён" : "Рекламный кабинет TeenDev · доступ получен") : c.role}</div>
                            </div>
                            {on ? (
                              <span className="flex items-center gap-1 text-[13px] font-medium text-good">
                                <Check className="size-4" /> Подключено
                              </span>
                            ) : (
                              <Button size="sm" variant="secondary" onClick={() => connect(c.id)} disabled={!!connecting} icon={busy ? <LoaderCircle className="size-3.5 animate-spin" /> : undefined}>
                                {busy ? "Подключаю" : "Подключить"}
                              </Button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {connected.length < CHANNELS.length && (
                      <button onClick={connectAll} disabled={!!connecting} className="mt-3 text-[13px] font-medium text-brand hover:underline disabled:opacity-50 cursor-pointer">
                        Подключить все
                      </button>
                    )}
                    <Hint>Нет кабинета? Создам его за вас и привяжу к вашей карте.</Hint>
                  </div>
                )}

                <div className="mt-9 flex items-center gap-3">
                  {step > 0 && (
                    <Button variant="ghost" icon={<ArrowLeft className="size-4" />} onClick={() => setStep(step - 1)}>
                      Назад
                    </Button>
                  )}
                  <Button size="lg" variant={step === QUESTIONS.length - 1 ? "ai" : "primary"} onClick={next} disabled={!canNext || scanning}>
                    {step === QUESTIONS.length - 1 ? (
                      <>
                        <Sparkles className="size-4" /> Создать стратегию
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

        {/* Профиль */}
        <aside className="hidden lg:block">
          <div className="card sticky top-6 p-5">
            <div className="text-[12px] font-medium uppercase tracking-wide text-faint">Что я знаю о бизнесе</div>
            <div className="mt-4 space-y-4 text-[13.5px]">
              <Fact show={step >= 1} label="Бизнес" value="TeenDev · школа программирования для подростков" />
              <Fact show={step >= 2} label="Продукты" value={`${products.join(", ")} · ${tenge(price)}/мес`} />
              <Fact show={step >= 3} label="Цель" value={goal} />
              <Fact show={step >= 4} label="Аудитория" value={`${audience.join(", ")} · Астана`} />
              <Fact show={step >= 5} label="Бюджет" value={`${tenge(budget)} в месяц`} />
              <Fact show={connected.length > 0} label="Каналы" value={`${connected.length} из ${CHANNELS.length} подключено`} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Question({ text }: { text: string }) {
  const { shown, done } = useTypewriter(text, true, 14);
  return (
    <div className="flex gap-4">
      <AiAvatar size={34} thinking={!done} />
      <div className={cn("pt-0.5 text-[22px] font-semibold leading-snug tracking-tight", !done && "caret")}>{shown}</div>
    </div>
  );
}

function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mb-2 text-[13px] font-medium text-ink-2", className)}>{children}</div>;
}

function Hint({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3 flex items-start gap-2 text-[13px] text-muted">
      <Sparkles className="mt-0.5 size-3.5 shrink-0 text-brand" />
      {children}
    </div>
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
      <div className="mt-0.5 text-[18px] font-semibold tnum">{value}</div>
    </div>
  );
}

function Fact({ show, label, value }: { show: boolean; label: string; value: string }) {
  return (
    <div>
      <div className="text-[12px] text-muted">{label}</div>
      {show ? (
        <motion.div initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} className="mt-0.5 font-medium">
          {value}
        </motion.div>
      ) : (
        <div className="skeleton mt-1.5 h-3 w-3/4 rounded" />
      )}
    </div>
  );
}

function Building({ budget, onDone }: { budget: number; onDone: () => void }) {
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <div className="w-full max-w-[560px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="relative">
            <div className="ai-gradient absolute -inset-6 animate-pulse rounded-full opacity-20 blur-2xl" />
            <AiAvatar size={64} thinking />
          </div>
          <div className="mt-6 text-[26px] font-semibold tracking-tight">Собираю маркетинговую стратегию</div>
          <div className="mt-1 text-[14px] text-muted">Обычно это занимает меньше минуты</div>
        </div>
        <div className="card p-6">
          <ThinkingSteps
            title="Работаю"
            stepMs={1150}
            onDone={onDone}
            steps={[
              "Анализирую сайт и оффер TeenDev",
              "Изучаю 9 конкурентов в Астане: офферы, цены, рекламу",
              "Оцениваю аудиторию в каждом канале",
              `Распределяю ${tenge(budget)} между 5 каналами`,
              "Пишу тексты и подбираю визуал для 5 креативов",
              "Настраиваю отслеживание заявок до оплаты",
              "Проверяю всё по правилам площадок",
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function Done({ budget, onOpen }: { budget: number; onOpen: () => void }) {
  const alloc = optimize(budget);
  const f = forecast(budget, alloc);
  return (
    <div className="min-h-screen px-6 py-12">
      <div className="mx-auto max-w-[980px]">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-good-soft text-good">
            <Check className="size-7" strokeWidth={2.5} />
          </div>
          <h1 className="mt-5 text-[32px] font-semibold tracking-tight">Стратегия готова</h1>
          <p className="mx-auto mt-2 max-w-[560px] text-[15px] text-muted">
            Я запущу рекламу в 5 каналах сразу после вашего подтверждения. Дальше буду каждый день перераспределять бюджет туда, откуда приходят ученики.
          </p>
        </motion.div>

        <div className="mt-10 grid gap-5 md:grid-cols-[1fr_1.3fr]">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="card p-6">
            <div className="text-[15px] font-semibold">Медиаплан на месяц</div>
            <div className="mt-4 space-y-3">
              {CHANNELS.map((c, i) => (
                <div key={c.id} className="flex items-center gap-3">
                  <ChannelMark id={c.id} size={26} />
                  <div className="w-[74px] text-[13px] font-medium">{c.short}</div>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-line-2">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${(alloc[c.id] / 0.5) * 100}%` }} transition={{ delay: 0.3 + i * 0.08, duration: 0.6 }} className="h-full rounded-full" style={{ background: c.color }} />
                  </div>
                  <div className="w-[86px] text-right text-[13px] font-semibold tnum">{tenge(Math.round((budget * alloc[c.id]) / 1000) * 1000)}</div>
                </div>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-3 gap-2">
              <Est label="Заявок / мес" value={num(f.leads)} />
              <Est label="Цена заявки" value={tenge(f.cpl)} />
              <Est label="Учеников" value={num(f.sales)} />
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="card p-6">
            <div className="text-[15px] font-semibold">Первые креативы</div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {CREATIVES.slice(0, 3).map((c) => (
                <CreativeCard key={c.id} c={{ ...c, status: "draft" }} compact />
              ))}
            </div>
          </motion.div>
        </div>

        <div className="mt-8 flex justify-center">
          <Button size="lg" variant="ai" onClick={onOpen}>
            <Sparkles className="size-4" /> Запустить и открыть кабинет
          </Button>
        </div>
      </div>
    </div>
  );
}
