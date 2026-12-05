"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowDown, Ban, Check, ChevronRight, ClipboardList, Globe2, Languages, LayoutGrid, LoaderCircle, MapPin, MessageCircle, RefreshCw, Target, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Badge, Button, ChannelMark } from "@/components/ui";
import { CH, TARGET_COST, type Campaign, type TargetPlan } from "@/lib/data";
import { cn, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";

const STEPS = ["Собираю аудитории", "Делю бюджет между группами", "Готовлю лид-форму", "Составляю чек-лист запуска"];

export default function TargetingPage() {
  const s = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<string[]>([]);
  const asked = useRef(false);
  const monthly = useMemo(() => ({ meta: Math.round(s.budget * s.allocation.meta), tiktok: Math.round(s.budget * s.allocation.tiktok) }), [s.budget, s.allocation]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/targeting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: s.profile, strategy: s.strategy, budgets: monthly }),
      });
      const r = (await res.json()) as { plan?: TargetPlan; error?: string };
      if (!res.ok || !r.plan) throw new Error(r.error || "Не удалось собрать таргет");
      s.set({ target: r.plan });
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  }, [s, monthly]);

  useEffect(() => {
    if (s.hydrated && !s.target && !asked.current) {
      asked.current = true;
      load();
    }
  }, [s.hydrated, s.target, load]);

  const t = s.target;
  const daily = (m: number) => Math.round(m / 30 / 100) * 100;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight">Таргет</h1>
          <p className="mt-1 text-[13.5px] text-muted">Лиды через Instagram и TikTok в Казахстане: готовая структура для рекламного кабинета</p>
        </div>
        {t && (
          <Button
            variant="secondary"
            loading={loading}
            icon={<RefreshCw className="size-4" />}
            onClick={() => (s.spend(TARGET_COST, "Новая структура таргета") ? load() : s.openPaywall({ need: TARGET_COST, what: "Новая структура таргета" }))}
          >
            Пересобрать · {TARGET_COST} кр.
          </Button>
        )}
      </div>

      {/* Сводка */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={<Target className="size-4" />} label="Цель" value="Заявки через лид-форму" />
        <Stat icon={<MapPin className="size-4" />} label="Гео" value={`${s.profile.city} и радиус`} />
        <Stat icon={<Languages className="size-4" />} label="Языки" value="Русский и казахский" />
        <Stat icon={<Globe2 className="size-4" />} label="Бюджет на таргет" value={`${tenge(daily(monthly.meta + monthly.tiktok))} в день`} sub={`${tenge(monthly.meta + monthly.tiktok)} в месяц`} />
      </div>

      {!t ? (
        <Loading error={error} onRetry={load} />
      ) : (
        <div className={cn("space-y-5 transition-opacity", loading && "opacity-50")}>
          {/* Кампании */}
          {t.campaigns.map((c) => (
            <CampaignTree key={c.platform + c.name} c={c} monthly={c.platform === "meta" ? monthly.meta : monthly.tiktok} />
          ))}

          <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
            {/* Лид-форма */}
            <div className="card p-5">
              <SectionTitle icon={<ClipboardList className="size-4" />} title="Лид-форма" />
              <div className="mt-4 rounded-2xl border border-line bg-canvas p-4">
                <div className="mx-auto max-w-[340px] rounded-xl bg-white p-4 shadow-sm">
                  <div className="text-[15px] font-semibold leading-snug">{t.leadForm.title}</div>
                  <div className="mt-1 text-[12.5px] leading-snug text-muted">{t.leadForm.intro}</div>
                  <div className="mt-3 space-y-2">
                    {t.leadForm.fields.map((f) => (
                      <div key={f} className="rounded-lg border border-line px-3 py-2 text-[12.5px] text-faint">
                        {f}
                      </div>
                    ))}
                    {t.leadForm.questions.map((q) => (
                      <div key={q.q} className="pt-1">
                        <div className="text-[12.5px] font-medium">{q.q}</div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {q.options.map((o) => (
                            <span key={o} className="rounded-full border border-line px-2.5 py-1 text-[11.5px] text-ink-2">
                              {o}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 rounded-lg bg-[#2563eb] py-2 text-center text-[13px] font-semibold text-white">Отправить</div>
                </div>
                <div className="mx-auto mt-3 max-w-[340px] rounded-xl bg-white px-4 py-3 text-[12.5px] text-ink-2">
                  <span className="font-medium text-good">После отправки: </span>
                  {t.leadForm.thanks}
                </div>
              </div>
            </div>

            <div className="space-y-5">
              {/* Путь заявки */}
              <div className="card p-5">
                <SectionTitle icon={<MessageCircle className="size-4" />} title="Что происходит с заявкой" />
                <ol className="mt-4">
                  {t.leadFlow.map((x, i) => (
                    <li key={x} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-[12px] font-semibold text-brand">{i + 1}</span>
                        {i < t.leadFlow.length - 1 && <span className="my-1 w-px flex-1 bg-line" />}
                      </div>
                      <div className="pb-4 text-[13.5px] leading-snug">{x}</div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Исключения */}
              <div className="card p-5">
                <SectionTitle icon={<Ban className="size-4" />} title="Кому не показываем" />
                <ul className="mt-3 space-y-2">
                  {t.exclusions.map((x) => (
                    <li key={x} className="flex gap-2.5 text-[13.5px]">
                      <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-bad" />
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Чек-лист */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <SectionTitle icon={<Check className="size-4" />} title="Перед запуском" />
              <span className="text-[12.5px] text-muted tnum">
                {done.length} из {t.checklist.length}
              </span>
            </div>
            <div className="grid sm:grid-cols-2">
              {t.checklist.map((c, i) => (
                <button
                  key={c.title}
                  onClick={() => setDone((d) => (d.includes(c.title) ? d.filter((x) => x !== c.title) : [...d, c.title]))}
                  className={cn("flex gap-3 border-line-2 px-5 py-3.5 text-left hover:bg-canvas/60 cursor-pointer", i % 2 === 0 && "sm:border-r", i < t.checklist.length - (t.checklist.length % 2 === 0 ? 2 : 1) && "border-b")}
                >
                  <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border", done.includes(c.title) ? "border-good bg-good text-white" : "border-line")}>
                    {done.includes(c.title) && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                  <div className={done.includes(c.title) ? "opacity-60" : undefined}>
                    <div className={cn("text-[13.5px] font-medium", done.includes(c.title) && "line-through")}>{c.title}</div>
                    <div className="text-[12.5px] leading-snug text-muted">{c.note}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-50 px-5 py-4">
            <div className="text-[13.5px]">
              Креативы для групп объявлений — в разделе «Креативы», бюджет по каналам — в «Бюджете».
            </div>
            <div className="flex gap-2">
              <Link href="/creatives" className="flex h-9 items-center gap-1 rounded-[10px] border border-line bg-white px-3.5 text-[13.5px] font-medium hover:bg-canvas">
                Креативы <ChevronRight className="size-4" />
              </Link>
              <Link href="/budget" className="flex h-9 items-center gap-1 rounded-[10px] border border-line bg-white px-3.5 text-[13.5px] font-medium hover:bg-canvas">
                Бюджет <ChevronRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function CampaignTree({ c, monthly }: { c: Campaign; monthly: number }) {
  const daily = (m: number) => Math.round(m / 30 / 100) * 100;
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
        <ChannelMark id={c.platform} size={32} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-semibold">{c.name}</span>
            <Badge>Кампания</Badge>
          </div>
          <div className="text-[12.5px] text-muted">
            {CH[c.platform].name} · {c.objective}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[15px] font-semibold tnum">{tenge(daily(monthly))} в день</div>
          <div className="text-[12px] text-muted tnum">{tenge(Math.round(monthly / 1000) * 1000)} в месяц</div>
        </div>
      </div>

      <div className="flex justify-center py-1 text-faint">
        <ArrowDown className="size-4" />
      </div>

      <div className={cn("grid gap-3 px-5 pb-5", c.adsets.length >= 3 ? "lg:grid-cols-3" : "md:grid-cols-2")}>
        {c.adsets.map((a, i) => (
          <motion.div key={a.name} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="flex flex-col rounded-xl border border-line bg-canvas/50 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11.5px] text-muted">Группа объявлений</div>
                <div className="text-[14px] font-semibold leading-snug">{a.name}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-[13.5px] font-semibold tnum">{tenge(daily(monthly * a.share))}</div>
                <div className="text-[11.5px] text-muted tnum">{Math.round(a.share * 100)}% · в день</div>
              </div>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full" style={{ width: `${a.share * 100}%`, background: CH[c.platform].color }} />
            </div>
            <dl className="mt-3 space-y-1.5 text-[12.5px]">
              <Row icon={<Users className="size-3.5" />} k="Возраст" v={`${a.age}, ${a.gender}`} />
              <Row icon={<MapPin className="size-3.5" />} k="Гео" v={a.geo} />
              <Row icon={<Languages className="size-3.5" />} k="Языки" v={a.languages.join(", ") || "—"} />
              <Row icon={<LayoutGrid className="size-3.5" />} k="Места" v={a.placements.join(", ") || "—"} />
              <Row icon={<Target className="size-3.5" />} k="Оптимизация" v={a.optimization} />
            </dl>
            {a.interests.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1">
                {a.interests.map((x) => (
                  <span key={x} className="rounded-md bg-white px-2 py-0.5 text-[11.5px] text-ink-2 ring-1 ring-line">
                    {x}
                  </span>
                ))}
              </div>
            )}
            {a.creatives && <div className="mt-auto border-t border-line pt-3 text-[12px] leading-snug text-muted">Креативы: {a.creatives}</div>}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Row({ icon, k, v }: { icon: ReactNode; k: string; v: string }) {
  return (
    <div className="flex gap-2">
      <dt className="flex w-[100px] shrink-0 items-center gap-1.5 text-muted">
        {icon}
        {k}
      </dt>
      <dd className="min-w-0 text-ink-2">{v}</dd>
    </div>
  );
}

function Stat({ icon, label, value, sub }: { icon: ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-1.5 text-[12.5px] text-muted">
        <span className="text-brand">{icon}</span>
        {label}
      </div>
      <div className="mt-1 text-[14.5px] font-semibold tnum">{value}</div>
      {sub && <div className="text-[12px] text-muted tnum">{sub}</div>}
    </div>
  );
}

function SectionTitle({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2 text-[15px] font-semibold">
      <span className="text-brand">{icon}</span>
      {title}
    </div>
  );
}

function Loading({ error, onRetry }: { error: string; onRetry: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (error || i >= STEPS.length - 1) return;
    const t = setTimeout(() => setI((x) => x + 1), 1800);
    return () => clearTimeout(t);
  }, [i, error]);
  if (error)
    return (
      <div className="card flex items-center justify-between gap-4 p-6 text-[14px]">
        <span className="text-bad">{error}</span>
        <Button onClick={onRetry}>Повторить</Button>
      </div>
    );
  return (
    <div className="card space-y-3 p-6">
      {STEPS.map((x, k) => (
        <div key={x} className={cn("flex items-center gap-3 text-[14px]", k > i && "opacity-35")}>
          {k < i ? <Check className="size-5 text-good" /> : k === i ? <LoaderCircle className="size-5 animate-spin text-brand" /> : <span className="size-5" />}
          {x}
        </div>
      ))}
    </div>
  );
}
