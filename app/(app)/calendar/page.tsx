"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, LoaderCircle, MessageSquare, RefreshCw, Wand2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge, Button, ChannelMark, Modal } from "@/components/ui";
import { CALENDAR_COST, CH, CHANNELS, FORMATS, OCCASIONS, type CalendarPost, type Occasion } from "@/lib/data";
import { cn } from "@/lib/format";
import { useStore } from "@/lib/store";

const MONTHS = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
const WD = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

const OCC_STYLE: Record<Occasion["kind"], { band: string; chip: string }> = {
  school: { band: "bg-[#e7f3fb]", chip: "bg-[#d6ecf8] text-[#1d5f8f]" },
  holiday: { band: "bg-[#fdf1f4]", chip: "bg-[#fbe0e8] text-[#a3284f]" },
  business: { band: "bg-good-soft", chip: "bg-[#d3f0df] text-good" },
};

export default function CalendarPage() {
  const s = useStore();
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<CalendarPost | null>(null);
  const asked = useRef(false);

  const from = iso(today);
  const to = iso(addDays(today, 45));

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: s.profile, strategy: s.strategy, from, to }),
      });
      const r = (await res.json()) as { posts?: Omit<CalendarPost, "id">[]; error?: string };
      if (!res.ok || !r.posts) throw new Error(r.error || "Не удалось составить календарь");
      s.set({ calendar: r.posts.map((p, i) => ({ ...p, id: `cal-${Date.now().toString(36)}-${i}` })) });
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  }, [s, from, to]);

  // Первый календарь — бесплатно и сразу.
  useEffect(() => {
    if (s.hydrated && !s.calendar && !asked.current) {
      asked.current = true;
      load();
    }
  }, [s.hydrated, s.calendar, load]);

  const posts = useMemo(() => s.calendar ?? [], [s.calendar]);
  const byDate = useMemo(() => {
    const m = new Map<string, CalendarPost[]>();
    for (const p of posts) m.set(p.date, [...(m.get(p.date) ?? []), p]);
    return m;
  }, [posts]);

  // сетка месяца с понедельника
  const first = new Date(cursor);
  const startOffset = (first.getDay() + 6) % 7;
  const gridStart = addDays(first, -startOffset);
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const weeks = days[35].getMonth() !== cursor.getMonth() ? 5 : 6;

  const monthStart = iso(first);
  const monthEnd = iso(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0));
  const occInMonth = OCCASIONS.filter((o) => (o.end ?? o.start) >= monthStart && o.start <= monthEnd);
  const monthPosts = posts.filter((p) => p.date >= monthStart && p.date <= monthEnd);

  const occFor = (d: string) => OCCASIONS.filter((o) => d >= o.start && d <= (o.end ?? o.start));

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight">Контент-календарь</h1>
          <p className="mt-1 text-[13.5px] text-muted">Публикации и реклама на 6 недель, привязанные к поводам</p>
        </div>
        {s.calendar && (
          <Button
            variant="secondary"
            loading={loading}
            icon={<RefreshCw className="size-4" />}
            onClick={() => (s.spend(CALENDAR_COST) ? load() : s.openPaywall({ need: CALENDAR_COST, what: "Новый контент-план" }))}
          >
            Пересобрать · {CALENDAR_COST} кр.
          </Button>
        )}
      </div>

      {/* Поводы месяца */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {occInMonth.map((o) => (
          <div key={o.id} className="card p-4">
            <span className={cn("inline-flex rounded-md px-2 py-0.5 text-[11.5px] font-medium", OCC_STYLE[o.kind].chip)}>{fmtRange(o)}</span>
            <div className="mt-2 text-[14px] font-semibold">{o.title}</div>
            <div className="mt-0.5 text-[12.5px] leading-snug text-muted">{o.note}</div>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" aria-label="Предыдущий месяц" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
              <ChevronLeft className="size-4" />
            </Button>
            <div className="min-w-[150px] text-center text-[15px] font-semibold">
              {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
            </div>
            <Button size="sm" variant="ghost" aria-label="Следующий месяц" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
              <ChevronRight className="size-4" />
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[12px] text-muted">
            {loading && (
              <span className="flex items-center gap-1.5 text-brand">
                <LoaderCircle className="size-3.5 animate-spin" /> Составляю план
              </span>
            )}
            <span>{monthPosts.length} публикаций</span>
            {CHANNELS.map((c) => (
              <span key={c.id} className="flex items-center gap-1">
                <ChannelMark id={c.id} size={14} />
                {posts.filter((p) => p.channel === c.id && p.date >= monthStart && p.date <= monthEnd).length}
              </span>
            ))}
          </div>
        </div>

        {error && (
          <div className="flex items-center justify-between gap-3 border-b border-line bg-bad-soft px-5 py-2.5 text-[13px] text-bad">
            {error}
            <Button size="sm" onClick={load}>
              Повторить
            </Button>
          </div>
        )}

        <div className="grid grid-cols-7 border-b border-line bg-canvas text-[12px] text-muted">
          {WD.map((d) => (
            <div key={d} className="px-3 py-2">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.slice(0, weeks * 7).map((d, i) => {
            const k = iso(d);
            const inMonth = d.getMonth() === cursor.getMonth();
            const isToday = k === iso(today);
            const occ = occFor(k);
            const list = byDate.get(k) ?? [];
            return (
              <div
                key={k}
                className={cn(
                  "min-h-[124px] border-b border-r border-line-2 p-1.5",
                  (i + 1) % 7 === 0 && "border-r-0",
                  !inMonth && "bg-canvas/50",
                  inMonth && occ[0] && OCC_STYLE[occ[0].kind].band,
                )}
              >
                <div className="flex items-center justify-between px-1">
                  <span className={cn("grid size-6 place-items-center rounded-full text-[12px] tnum", isToday ? "bg-ink font-semibold text-white" : inMonth ? "text-ink-2" : "text-faint")}>
                    {d.getDate()}
                  </span>
                </div>
                {inMonth &&
                  occ
                    .filter((o) => o.start === k || (d.getDay() === 1 && k > o.start))
                    .map((o) => (
                      <div key={o.id} className={cn("mx-0.5 mt-1 truncate rounded px-1.5 py-0.5 text-[10.5px] font-medium", OCC_STYLE[o.kind].chip)}>
                        {o.title}
                      </div>
                    ))}
                <div className="mt-1 space-y-1">
                  {loading && !s.calendar && inMonth && i % 3 === 0 && <div className="skeleton mx-0.5 h-6 rounded-md" />}
                  {list.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setOpen(p)}
                      className="flex w-full items-center gap-1.5 rounded-md border border-line bg-white px-1.5 py-1 text-left text-[11.5px] leading-tight shadow-[0_1px_1px_rgba(15,23,42,.04)] hover:border-brand/40 cursor-pointer"
                    >
                      <ChannelMark id={p.channel} size={14} />
                      <span className="line-clamp-2">{p.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <PostModal p={open} onClose={() => setOpen(null)} />
    </>
  );
}

function fmtRange(o: Occasion) {
  const f = (x: string) => new Date(x + "T00:00:00").toLocaleDateString("ru-RU", { day: "numeric", month: "short" }).replace(".", "");
  return o.end ? `${f(o.start)} – ${f(o.end)}` : f(o.start);
}

function PostModal({ p, onClose }: { p: CalendarPost | null; onClose: () => void }) {
  const s = useStore();
  const occ = p?.occasion ? OCCASIONS.find((o) => o.id === p.occasion) : undefined;
  return (
    <Modal open={!!p} onClose={onClose} width={480}>
      {p && (
        <div className="p-6">
          <div className="flex items-center gap-2 text-[12.5px] text-muted">
            <ChannelMark id={p.channel} size={20} />
            {CH[p.channel].short} · {FORMATS[p.format].label} ·{" "}
            {new Date(p.date + "T00:00:00").toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" })}
          </div>
          <div className="mt-3 text-[18px] font-semibold leading-snug">{p.title}</div>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{p.idea}</p>
          {occ && (
            <Badge tone="brand" className="mt-3">
              Повод: {occ.title}
            </Badge>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Link href="/director" className="flex h-9 items-center gap-2 rounded-[10px] px-3.5 text-[13.5px] font-medium text-ink-2 hover:bg-line-2">
              <MessageSquare className="size-4" /> Обсудить с AI
            </Link>
            <Button
              variant="ai"
              icon={<Wand2 className="size-4" />}
              onClick={() => {
                const cost = FORMATS[p.format].cost * 2;
                s.addJob({ channel: p.channel, format: p.format, count: 2, brief: p.title, cost });
                s.toast({
                  tone: "success",
                  title: s.credits >= cost ? "Генерация запущена" : "Задача добавлена",
                  body: s.credits >= cost ? "2 варианта для A/B-теста в «Креативах»" : `Ждёт пополнения: нужно ${cost} кр.`,
                });
                onClose();
              }}
            >
              Сделать креатив A/B · {FORMATS[p.format].cost * 2} кр.
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
