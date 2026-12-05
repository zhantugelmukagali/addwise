"use client";

import { FlaskConical, LoaderCircle, Pencil, RefreshCw, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CH, FORMATS, nextImage, type Creative, type CreativeFormat } from "@/lib/data";
import { cn } from "@/lib/format";
import type { RawCreative } from "@/lib/prompts";
import { useStore } from "@/lib/store";
import { PhoneMock } from "./PhoneMock";
import { Badge, Button, ChannelMark, STATUS_META } from "./ui";

const fmtOf = (c: Creative): CreativeFormat => c.format ?? (c.channel === "google" ? "search" : c.channel === "tiktok" ? "reels" : "post");

/** Разбивает креативы на A/B-пары и подтягивает гипотезы. Возвращает доску. */
export function AbBoard({ list, onOpen }: { list: Creative[]; onOpen: (c: Creative) => void }) {
  const s = useStore();
  const explained = useRef(new Set<string>());

  // 1. Пары: соседние креативы одного канала и формата без пары.
  useEffect(() => {
    const free = s.creatives.filter((c) => !c.pair);
    const groups = new Map<string, Creative[]>();
    for (const c of free) {
      const k = `${c.channel}:${fmtOf(c)}`;
      groups.set(k, [...(groups.get(k) ?? []), c]);
    }
    const patch = new Map<string, Partial<Creative>>();
    for (const g of groups.values())
      for (let i = 0; i + 1 < g.length; i += 2) {
        const pair = `pair-${g[i].id}`;
        patch.set(g[i].id, { pair, variant: "A" });
        patch.set(g[i + 1].id, { pair, variant: "B" });
      }
    if (patch.size) s.set({ creatives: s.creatives.map((c) => (patch.has(c.id) ? { ...c, ...patch.get(c.id) } : c)) });
  }, [s]);

  // 2. Гипотезы и «почему сработает» для новых пар — бесплатно, один раз.
  useEffect(() => {
    const byPair = new Map<string, Creative[]>();
    for (const c of s.creatives) if (c.pair) byPair.set(c.pair, [...(byPair.get(c.pair) ?? []), c]);
    const todo = [...byPair.entries()].filter(([id, cs]) => cs.length === 2 && !cs[0].hypothesis && !explained.current.has(id));
    if (!todo.length) return;
    todo.forEach(([id]) => explained.current.add(id));
    const pairs = todo.map(([, cs]) => {
      const [a, b] = [cs.find((c) => c.variant === "A") ?? cs[0], cs.find((c) => c.variant === "B") ?? cs[1]];
      return { channel: a.channel, a: { headline: a.headline, text: a.text }, b: { headline: b.headline, text: b.text }, ids: [a.id, b.id] };
    });
    fetch("/api/creatives/explain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: s.profile, pairs }),
    })
      .then((r) => r.json())
      .then((r: { pairs: { hypothesis: string; whyA: string; whyB: string }[] }) => {
        const patch = new Map<string, Partial<Creative>>();
        pairs.forEach((p, i) => {
          const x = r.pairs?.[i];
          if (!x) return;
          patch.set(p.ids[0], { hypothesis: x.hypothesis, why: x.whyA });
          patch.set(p.ids[1], { hypothesis: x.hypothesis, why: x.whyB });
        });
        s.set({ creatives: s.creatives.map((c) => (patch.has(c.id) ? { ...c, ...patch.get(c.id), why: c.why || patch.get(c.id)!.why } : c)) });
      })
      .catch(() => {});
  }, [s]);

  const { pairs, singles } = useMemo(() => {
    const map = new Map<string, Creative[]>();
    const singles: Creative[] = [];
    for (const c of list) {
      if (c.pair) map.set(c.pair, [...(map.get(c.pair) ?? []), c]);
      else singles.push(c);
    }
    const pairs: Creative[][] = [];
    for (const cs of map.values()) {
      if (cs.length === 2) pairs.push([...cs].sort((x, y) => (x.variant === "A" ? 0 : 1) - (y.variant === "A" ? 0 : 1)));
      else singles.push(...cs);
    }
    return { pairs, singles };
  }, [list]);

  if (!list.length) return <div className="card p-10 text-center text-muted">Креативов пока нет</div>;

  return (
    <div className="space-y-6">
      {pairs.length > 0 && (
        <div className="grid gap-5 2xl:grid-cols-2">
          {pairs.map((p) => (
            <PairCard key={p[0].pair} a={p[0]} b={p[1]} onOpen={onOpen} />
          ))}
        </div>
      )}
      {singles.length > 0 && (
        <div>
          {pairs.length > 0 && <div className="mb-3 text-[15px] font-semibold">Без пары</div>}
          <div className="card flex flex-wrap gap-6 p-5">
            {singles.map((c) => (
              <Variant key={c.id} c={c} onOpen={onOpen} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PairCard({ a, b, onOpen }: { a: Creative; b: Creative; onOpen: (c: Creative) => void }) {
  const st = STATUS_META[a.status];
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3.5">
        <ChannelMark id={a.channel} size={28} />
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-semibold">
            A/B-тест · {CH[a.channel].short} · {FORMATS[fmtOf(a)].label}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-2">
            <FlaskConical className="size-3.5 shrink-0 text-brand" />
            <span className="text-muted">Что проверяем:</span>
            {a.hypothesis ? <span className="font-medium">{a.hypothesis}</span> : <span className="skeleton inline-block h-3 w-40 rounded" />}
          </div>
        </div>
        <Badge tone={st.tone} dot>
          {st.label}
        </Badge>
      </div>
      <div className="grid grid-cols-1 bg-canvas/60 sm:grid-cols-[1fr_auto_1fr]">
        <Variant c={a} onOpen={onOpen} />
        <div className="hidden items-center sm:flex">
          <span className="grid size-8 place-items-center rounded-full border border-line bg-white text-[11px] font-semibold text-muted">vs</span>
        </div>
        <Variant c={b} onOpen={onOpen} />
      </div>
    </div>
  );
}

function Variant({ c, onOpen }: { c: Creative; onOpen: (c: Creative) => void }) {
  const s = useStore();
  const [busy, setBusy] = useState(false);
  const fmt = fmtOf(c);
  const cost = FORMATS[fmt].cost;

  const regenerate = async () => {
    if (!s.spend(cost)) return s.openPaywall({ need: cost, what: "Новый вариант креатива" });
    setBusy(true);
    try {
      const res = await fetch("/api/creatives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: s.profile,
          strategy: s.strategy,
          channel: c.channel,
          format: fmt,
          count: 1,
          theme: `Другой вариант вместо «${c.headline}».${c.hypothesis ? ` Тест проверяет: ${c.hypothesis}. Сохрани свою сторону теста (вариант ${c.variant}).` : ""}`,
        }),
      });
      const r = (await res.json()) as { creatives?: RawCreative[] };
      const n = r.creatives?.[0];
      if (n) s.updateCreative(c.id, { headline: n.headline, text: n.text, cta: n.cta, why: n.why || c.why, image: nextImage(), status: "draft" });
      s.toast({ tone: "success", title: `Вариант ${c.variant ?? ""} обновлён`.trim(), body: `Списано ${cost} кр.` });
    } catch {
      s.toast({ tone: "info", title: "Не удалось перегенерировать" });
    }
    setBusy(false);
  };

  return (
    <div className="flex flex-col items-center px-5 py-5">
      <div className="relative">
        {c.variant && (
          <span className="absolute -left-3 -top-3 z-10 grid size-8 place-items-center rounded-full bg-ink text-[13px] font-bold text-white ring-4 ring-white">{c.variant}</span>
        )}
        <div className={cn("transition-opacity", busy && "opacity-40")}>
          <PhoneMock c={c} width={220} />
        </div>
        {busy && (
          <div className="absolute inset-0 grid place-items-center">
            <span className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[12.5px] font-medium shadow">
              <LoaderCircle className="size-3.5 animate-spin text-brand" /> Пишу новый вариант
            </span>
          </div>
        )}
      </div>
      <div className="mt-4 w-[220px]">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-brand">
          <Sparkles className="size-3.5" /> Почему должно сработать
        </div>
        {c.why ? (
          <p className="mt-1 text-[12.5px] leading-snug text-ink-2">{c.why}</p>
        ) : (
          <div className="mt-1.5 space-y-1">
            <div className="skeleton h-2.5 w-full rounded" />
            <div className="skeleton h-2.5 w-3/4 rounded" />
          </div>
        )}
        <div className="mt-3 flex gap-1.5">
          <Button size="sm" variant="secondary" className="flex-1" loading={busy} icon={<RefreshCw className="size-3.5" />} onClick={regenerate}>
            Заново · {cost} кр.
          </Button>
          <Button size="sm" variant="ghost" icon={<Pencil className="size-3.5" />} onClick={() => onOpen(c)} aria-label="Изменить" />
        </div>
      </div>
    </div>
  );
}
