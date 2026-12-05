"use client";

import { motion } from "motion/react";
import { ExternalLink, Globe, LoaderCircle, RefreshCw, ShieldAlert, Trophy } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { COMPETITORS_COST, type CompetitorReport } from "@/lib/data";
import { postJSON } from "@/lib/director";
import { cn, num, plural } from "@/lib/format";
import { useStore } from "@/lib/store";

const STEPS = ["Ищу школы и курсы в городе", "Открываю сайты и страницы", "Сравниваю офферы и цены", "Ищу, где у вас преимущество"];

export default function CompetitorsPage() {
  const s = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const asked = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await postJSON<{ report: CompetitorReport }>("/api/competitors", { profile: s.profile });
      s.set({ competitors: r.report });
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  }, [s]);

  // Первый разбор — бесплатно и сразу.
  useEffect(() => {
    if (s.hydrated && !s.competitors && !asked.current) {
      asked.current = true;
      load();
    }
  }, [s.hydrated, s.competitors, load]);

  const r = s.competitors;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight">Конкуренты</h1>
          {r && (
            <p className="mt-1 text-[13.5px] text-muted">
              {r.competitors.length} {plural(r.competitors.length, "школа", "школы", "школ")} в городе {s.profile.city}
              {r.grounded ? `, ${r.sources.length} ${plural(r.sources.length, "источник", "источника", "источников")} из Google` : ""}
              {" · "}
              {new Date(r.updatedAt).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}
            </p>
          )}
        </div>
        {r && (
          <Button
            variant="secondary"
            loading={loading}
            icon={<RefreshCw className="size-4" />}
            onClick={() => (s.spend(COMPETITORS_COST) ? load() : s.openPaywall({ need: COMPETITORS_COST, what: "Новый разбор конкурентов" }))}
          >
            Обновить · {COMPETITORS_COST} кр.
          </Button>
        )}
      </div>

      {!r ? <Loading error={error} onRetry={load} /> : <Report r={r} dim={loading} />}
    </>
  );
}

function Loading({ error, onRetry }: { error: string; onRetry: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (error || i >= STEPS.length - 1) return;
    const t = setTimeout(() => setI((x) => x + 1), 2200);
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
    <div className="card p-6">
      <div className="space-y-3">
        {STEPS.map((t, k) => (
          <div key={t} className={cn("flex items-center gap-3 text-[14px]", k > i && "opacity-35")}>
            {k < i ? (
              <span className="grid size-5 place-items-center rounded-full bg-good-soft text-[11px] text-good">✓</span>
            ) : k === i ? (
              <LoaderCircle className="size-5 animate-spin text-brand" />
            ) : (
              <span className="grid size-5 place-items-center">
                <span className="size-1.5 rounded-full bg-faint" />
              </span>
            )}
            {t}
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {[0, 1, 2].map((k) => (
          <div key={k} className="space-y-2 rounded-xl border border-line p-4">
            <div className="skeleton h-4 w-1/2 rounded" />
            <div className="skeleton h-3 w-full rounded" />
            <div className="skeleton h-3 w-4/5 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Report({ r, dim }: { r: CompetitorReport; dim: boolean }) {
  const s = useStore();
  return (
    <div className={cn("space-y-5 transition-opacity", dim && "opacity-50")}>
      {!r.grounded && (
        <div className="rounded-xl border border-warn/30 bg-warn-soft px-4 py-3 text-[13px] text-warn">
          Разбор без поиска в интернете. Названия и цены нужно проверить.
        </div>
      )}

      {r.summary && (
        <div className="card relative overflow-hidden p-6">
          <div className="ai-gradient pointer-events-none absolute -right-20 -top-24 size-64 rounded-full opacity-[.08] blur-2xl" />
          <p className="relative max-w-[820px] text-[17px] font-medium leading-relaxed">{r.summary}</p>
        </div>
      )}

      {/* Сравнение */}
      <div className="card overflow-hidden">
        <div className="border-b border-line px-5 py-3.5 text-[15px] font-semibold">Сравнение</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-[13px]">
            <thead>
              <tr className="bg-canvas text-left text-[12px] text-muted">
                <th className="px-5 py-2.5 font-medium">Школа</th>
                <th className="px-3 py-2.5 font-medium">Формат</th>
                <th className="px-3 py-2.5 font-medium">Оффер</th>
                <th className="px-3 py-2.5 font-medium">Цена</th>
                <th className="px-3 py-2.5 font-medium">Возраст</th>
                <th className="px-5 py-2.5 font-medium">Где продвигаются</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-line-2 bg-brand-50/60 align-top">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2 font-semibold">
                    {s.profile.name}
                    <Badge tone="brand">Вы</Badge>
                  </div>
                </td>
                <td className="px-3 py-3">офлайн</td>
                <td className="px-3 py-3">{s.strategy?.offer ?? "—"}</td>
                <td className="px-3 py-3 tnum">{num(s.profile.price)} ₸/мес</td>
                <td className="px-3 py-3">12–17</td>
                <td className="px-5 py-3">Instagram, Google, TikTok</td>
              </tr>
              {r.competitors.map((c) => (
                <tr key={c.name} className="border-t border-line-2 align-top">
                  <td className="px-5 py-3">
                    <div className="font-semibold">{c.name}</div>
                    {c.url && <div className="mt-0.5 max-w-[200px] truncate text-[12px] text-muted">{c.url.replace(/^https?:\/\/(www\.)?/, "")}</div>}
                  </td>
                  <td className="px-3 py-3 text-ink-2">{c.format}</td>
                  <td className="px-3 py-3 text-ink-2">{c.offer}</td>
                  <td className={cn("px-3 py-3", c.price === "не указана" ? "text-faint" : "text-ink-2")}>{c.price}</td>
                  <td className="px-3 py-3 text-ink-2">{c.ages}</td>
                  <td className="px-5 py-3 text-ink-2">{c.channels.join(", ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Преимущества и риски */}
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="card p-5">
          <div className="flex items-center gap-2 text-[15px] font-semibold">
            <Trophy className="size-4 text-good" /> Где у вас преимущество
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {r.advantages.map((a, i) => (
              <motion.div key={a.title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="rounded-xl bg-good-soft/60 p-4">
                <div className="text-[14px] font-semibold leading-snug">{a.title}</div>
                <div className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{a.body}</div>
              </motion.div>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-[15px] font-semibold">
            <ShieldAlert className="size-4 text-warn" /> Чем рискуете
          </div>
          <ul className="mt-4 space-y-3">
            {r.risks.map((x) => (
              <li key={x} className="flex gap-2.5 text-[13px] leading-snug text-ink-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-warn" />
                {x}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Карточки конкурентов */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {r.competitors.map((c, i) => (
          <motion.div key={c.name} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="card flex flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[15px] font-semibold leading-snug">{c.name}</div>
                <div className="text-[12.5px] text-muted">
                  {c.format}
                  {c.ages !== "—" && `, ${c.ages}`}
                </div>
              </div>
              {c.url && (
                <a
                  href={c.url.startsWith("http") ? c.url : `https://${c.url}`}
                  target="_blank"
                  rel="noreferrer"
                  className="grid size-8 shrink-0 place-items-center rounded-lg border border-line text-muted hover:bg-canvas hover:text-ink"
                  title="Открыть сайт"
                >
                  <ExternalLink className="size-3.5" />
                </a>
              )}
            </div>
            <div className="mt-3 rounded-lg bg-canvas px-3 py-2 text-[13px]">
              <span className="text-muted">Оффер: </span>
              {c.offer}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <Col title="Сильные стороны" items={c.strengths} tone="text-good" />
              <Col title="Слабые места" items={c.weaknesses} tone="text-bad" />
            </div>
          </motion.div>
        ))}
      </div>

      {r.sources.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            <Globe className="size-4 text-brand" /> Источники
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {r.sources.map((x) => (
              <a
                key={x.url}
                href={x.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-[12.5px] text-ink-2 hover:bg-canvas"
              >
                {x.title || "источник"}
                <ExternalLink className="size-3 text-faint" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Col({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  return (
    <div>
      <div className={cn("text-[12px] font-semibold", tone)}>{title}</div>
      <ul className="mt-1.5 space-y-1.5">
        {items.map((x) => (
          <li key={x} className="text-[12.5px] leading-snug text-ink-2">
            {x}
          </li>
        ))}
      </ul>
    </div>
  );
}
