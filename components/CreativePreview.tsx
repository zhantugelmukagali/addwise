"use client";

import { Bookmark, Heart, MessageCircle, MoreHorizontal, Music2, Pause, Play, Send, Share2, Sparkles } from "lucide-react";
import { CH, type Creative } from "@/lib/data";
import { cn, tenge } from "@/lib/format";
import { Badge, Button, ChannelMark, Modal, STATUS_META } from "./ui";

export function CreativePreview({
  c,
  onClose,
  onToggle,
  onVariants,
}: {
  c: Creative | null;
  onClose: () => void;
  onToggle?: (c: Creative) => void;
  onVariants?: (c: Creative) => void;
}) {
  return (
    <Modal open={!!c} onClose={onClose} width={940}>
      {c && (
        <div className="grid md:grid-cols-[1fr_340px]">
          <div className="grid min-h-[520px] place-items-center bg-canvas p-8">
            <Placement c={c} />
          </div>
          <div className="flex flex-col border-l border-line p-6">
            <div className="flex items-center gap-2">
              <ChannelMark id={c.channel} size={24} />
              <span className="text-[13px] font-medium">{CH[c.channel].name}</span>
              <Badge tone={STATUS_META[c.status].tone} dot className="ml-auto mr-8">
                {STATUS_META[c.status].label}
              </Badge>
            </div>
            <div className="mt-5 text-[11.5px] font-medium uppercase tracking-wide text-faint">Заголовок</div>
            <div className="mt-1 text-[15px] font-semibold leading-snug">{c.headline}</div>
            <div className="mt-4 text-[11.5px] font-medium uppercase tracking-wide text-faint">Текст</div>
            <div className="mt-1 text-[13.5px] leading-relaxed text-ink-2">{c.text}</div>
            <div className="mt-4 text-[11.5px] font-medium uppercase tracking-wide text-faint">Кнопка</div>
            <div className="mt-1 text-[13.5px]">{c.cta}</div>

            <div className="mt-5 grid grid-cols-3 gap-2">
              <Stat label={c.metricLabel} value={c.metric} />
              <Stat label={c.isNew ? "Прогноз CPL" : "CPL"} value={c.cpl ? tenge(c.cpl) : "—"} />
              <Stat label="Заявки" value={c.leads ? String(c.leads) : "—"} />
            </div>

            <div className="mt-5 rounded-xl border border-brand/20 bg-brand-50 p-3 text-[12.5px] leading-relaxed text-ink-2">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-brand">
                <Sparkles className="size-3.5" />
                Комментарий AI
              </div>
              {c.status === "best"
                ? "Лучший креатив месяца. Сильнее всего работает первая строка: боль родителя плюс конкретный результат. Беру его за основу новых вариантов."
                : c.isNew
                  ? "Новый вариант. Предлагаю запустить его как A/B-тест на 15% бюджета канала и через 4–5 дней оставить победителя."
                  : c.status === "test"
                    ? "Досматривают хорошо, но заявок мало. Работает на узнаваемость; оцениваю его по росту заявок в Instagram."
                    : "Работает стабильно. Выгорания пока нет, CTR держится на уровне первой недели."}
            </div>

            <div className="mt-auto flex gap-2 pt-6">
              <Button variant="secondary" className="flex-1" icon={<Sparkles className="size-4" />} onClick={() => onVariants?.(c)}>
                Вариации
              </Button>
              <Button
                variant={c.status === "paused" || c.status === "draft" ? "primary" : "secondary"}
                className="flex-1"
                icon={c.status === "paused" || c.status === "draft" ? <Play className="size-4" /> : <Pause className="size-4" />}
                onClick={() => onToggle?.(c)}
                disabled={c.status === "moderation"}
              >
                {c.status === "paused" || c.status === "draft" ? "Запустить" : c.status === "moderation" ? "На модерации" : "Остановить"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-canvas px-2.5 py-2">
      <div className="truncate text-[11px] text-muted">{label}</div>
      <div className="text-[14px] font-semibold tnum">{value}</div>
    </div>
  );
}

function Avatar() {
  return <div className="grid size-8 place-items-center rounded-full bg-ink text-[10px] font-bold text-white ring-2 ring-white">TD</div>;
}

export function Placement({ c }: { c: Creative }) {
  if (c.channel === "meta")
    return (
      <div className="w-[340px] overflow-hidden rounded-[22px] border border-line bg-white shadow-xl">
        <div className="flex items-center gap-2.5 px-3 py-2.5">
          <Avatar />
          <div className="flex-1 leading-tight">
            <div className="text-[13px] font-semibold">teendev.kz</div>
            <div className="text-[11px] text-muted">Реклама</div>
          </div>
          <MoreHorizontal className="size-4" />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.image} alt="" className="aspect-square w-full object-cover" />
        <div className="flex items-center justify-between bg-[#eef2ff] px-3 py-2.5 text-[13px] font-semibold text-[#2563eb]">
          {c.cta}
          <span>›</span>
        </div>
        <div className="flex items-center gap-3.5 px-3 pt-2.5">
          <Heart className="size-5" />
          <MessageCircle className="size-5" />
          <Send className="size-5" />
          <Bookmark className="ml-auto size-5" />
        </div>
        <div className="px-3 pb-3 pt-2 text-[12.5px] leading-snug">
          <span className="font-semibold">teendev.kz </span>
          {c.headline}
        </div>
      </div>
    );

  if (c.channel === "google")
    return (
      <div className="w-[520px] rounded-2xl border border-line bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[13px] text-ink-2">
          курсы программирования для детей астана
        </div>
        <div className="text-[12px] font-semibold">Спонсорская реклама</div>
        <div className="mt-2 flex items-center gap-2">
          <div className="grid size-7 place-items-center rounded-full bg-line-2 text-[9px] font-bold">TD</div>
          <div className="leading-tight">
            <div className="text-[13px]">TeenDev</div>
            <div className="text-[12px] text-muted">https://teendev.kz › probnoe</div>
          </div>
        </div>
        <div className="mt-2 text-[19px] leading-snug text-[#1a0dab]">{c.headline}</div>
        <div className="mt-1 text-[13.5px] leading-snug text-ink-2">{c.text}</div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13.5px] text-[#1a0dab]">
          <span>Расписание</span>
          <span>Цены</span>
          <span>Преподаватели</span>
          <span>{c.cta}</span>
        </div>
        <div className="mt-6 space-y-2 opacity-40">
          <div className="h-3 w-40 rounded bg-line" />
          <div className="h-4 w-80 rounded bg-line" />
          <div className="h-3 w-96 rounded bg-line" />
        </div>
      </div>
    );

  if (c.channel === "tiktok")
    return (
      <div className="relative aspect-[9/16] w-[270px] overflow-hidden rounded-[26px] bg-black shadow-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/70" />
        <div className="absolute right-2.5 bottom-24 flex flex-col items-center gap-4 text-white">
          <Avatar />
          <Heart className="size-6" fill="white" />
          <MessageCircle className="size-6" />
          <Share2 className="size-6" />
        </div>
        <div className="absolute inset-x-3 bottom-3 text-white">
          <div className="pr-12">
          <div className="text-[13px] font-semibold">teendev.kz</div>
          <div className="mt-1 text-[12.5px] leading-snug">{c.headline}</div>
          <div className="mt-1 flex items-center gap-1 text-[11px] opacity-80">
            <Music2 className="size-3" /> Оригинальный звук · Реклама
          </div>
          </div>
          <div className="mt-2.5 rounded-md bg-[#fe2c55] py-2 text-center text-[13px] font-semibold">{c.cta}</div>
        </div>
      </div>
    );

  if (c.channel === "youtube")
    return (
      <div className="w-[520px] overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="relative aspect-video bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.image} alt="" className="h-full w-full object-cover opacity-90" />
          <div className="absolute left-3 top-3 rounded bg-black/70 px-1.5 py-0.5 text-[11px] font-medium text-white">Реклама · 0:05</div>
          <div className="absolute bottom-6 right-0 rounded-l bg-black/75 px-3 py-2 text-[12px] text-white">Пропустить через 10</div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/30">
            <div className="h-full w-1/3 bg-[#facc15]" />
          </div>
        </div>
        <div className="flex items-center gap-3 p-3">
          <Avatar />
          <div className="flex-1 leading-tight">
            <div className="text-[13.5px] font-semibold">{c.headline}</div>
            <div className="text-[12px] text-muted">Реклама · teendev.kz</div>
          </div>
          <div className="rounded-full bg-[#2563eb] px-3.5 py-1.5 text-[12.5px] font-semibold text-white">{c.cta}</div>
        </div>
      </div>
    );

  // листовка
  return (
    <div className="relative w-[330px] rotate-[-1.5deg] overflow-hidden rounded-md bg-white shadow-[0_20px_40px_-12px_rgba(15,23,42,.35)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={c.image} alt="" className="aspect-[4/3] w-full object-cover" />
      <div className="p-5">
        <div className="text-[11px] font-bold uppercase tracking-[.15em] text-warn">TeenDev · Астана</div>
        <div className="mt-1.5 text-[20px] font-bold leading-tight">{c.headline}</div>
        <div className="mt-2 text-[12.5px] leading-snug text-ink-2">Python, веб и геймдев для 12–17 лет. Группы до 8 человек. Первое занятие бесплатно.</div>
        <div className="mt-4 flex items-end justify-between">
          <div className="text-[12px] text-muted">
            <div className="font-semibold text-ink">{c.cta}</div>
            teendev.kz
          </div>
          <QR />
        </div>
      </div>
    </div>
  );
}

function QR() {
  const n = 21;
  const cells: boolean[] = [];
  let x = 7;
  for (let i = 0; i < n * n; i++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    cells.push((x >> 16) % 2 === 0);
  }
  const finder = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  return (
    <svg width="78" height="78" viewBox={`0 0 ${n} ${n}`} className="rounded bg-white">
      {cells.map((on, i) => {
        const r = Math.floor(i / n);
        const c = i % n;
        if (finder(r, c)) return null;
        return on ? <rect key={i} x={c} y={r} width="1" height="1" fill="#0b1220" /> : null;
      })}
      {[
        [0, 0],
        [0, n - 7],
        [n - 7, 0],
      ].map(([r, c]) => (
        <g key={`${r}-${c}`}>
          <rect x={c} y={r} width="7" height="7" fill="#0b1220" />
          <rect x={c + 1} y={r + 1} width="5" height="5" fill="white" />
          <rect x={c + 2} y={r + 2} width="3" height="3" fill="#0b1220" />
        </g>
      ))}
    </svg>
  );
}

export function PlacementThumb({ c, className }: { c: Creative; className?: string }) {
  return <div className={cn("pointer-events-none origin-top-left", className)}>{<Placement c={c} />}</div>;
}
