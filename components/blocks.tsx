"use client";

import { CH, CHANNELS, type ChannelId, type Creative } from "@/lib/data";
import { cn, tenge } from "@/lib/format";
import { Badge, ChannelMark, Delta, STATUS_META } from "./ui";

const k = (n: number) => Math.round(n / 1000) * 1000;

/** Сегментированная полоса распределения бюджета. */
export function AllocationBar({ alloc, height = 8 }: { alloc: Record<ChannelId, number>; height?: number }) {
  return (
    <div className="flex gap-[2px] overflow-hidden rounded-sm" style={{ height }}>
      {CHANNELS.map((c) => (
        <div key={c.id} className="transition-[width] duration-500" style={{ width: `${alloc[c.id] * 100}%`, background: c.color }} />
      ))}
    </div>
  );
}

export function AllocationCompare({
  budget,
  alloc,
  prevBudget,
  prevAlloc,
}: {
  budget: number;
  alloc: Record<ChannelId, number>;
  prevBudget: number;
  prevAlloc: Record<ChannelId, number>;
}) {
  return (
    <table className="w-full text-[13px]">
      <thead>
        <tr className="text-left text-[12px] text-muted">
          <th className="pb-2 font-normal">Канал</th>
          <th className="pb-2 text-right font-normal">Сейчас</th>
          <th className="pb-2 text-right font-normal">Будет</th>
          <th className="w-14 pb-2 text-right font-normal" />
        </tr>
      </thead>
      <tbody>
        {CHANNELS.map((c) => {
          const now = budget * alloc[c.id];
          const was = prevBudget * prevAlloc[c.id];
          const d = was ? now / was - 1 : 0;
          return (
            <tr key={c.id} className="border-t border-line-2">
              <td className="py-2">
                <span className="flex items-center gap-2">
                  <ChannelMark id={c.id} size={18} />
                  {c.short}
                </span>
              </td>
              <td className="py-2 text-right text-muted tnum">{tenge(k(was))}</td>
              <td className="py-2 text-right font-medium tnum">{tenge(k(now))}</td>
              <td className="py-2 text-right">{Math.abs(d) > 0.005 ? <Delta value={d} /> : <span className="text-faint">—</span>}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function PlanTable({ budget, alloc }: { budget: number; alloc: Record<ChannelId, number> }) {
  return (
    <table className="w-full text-[13.5px]">
      <tbody>
        {CHANNELS.map((c) => (
          <tr key={c.id} className="border-b border-line-2 last:border-0">
            <td className="py-2.5">
              <span className="flex items-center gap-2.5">
                <ChannelMark id={c.id} size={20} />
                <span className="font-medium">{c.short}</span>
              </span>
            </td>
            <td className="hidden py-2.5 text-muted sm:table-cell">{c.role}</td>
            <td className="w-14 py-2.5 text-right text-muted tnum">{Math.round(alloc[c.id] * 100)}%</td>
            <td className="w-28 py-2.5 text-right font-medium tnum">{tenge(k(budget * alloc[c.id]))}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function CreativeCard({ c, onOpen, compact }: { c: Creative; onOpen?: () => void; compact?: boolean }) {
  const st = STATUS_META[c.status];
  const Tag = onOpen ? "button" : "div";
  return (
    <Tag
      onClick={onOpen}
      className={cn("panel flex w-full flex-col overflow-hidden text-left", onOpen && "cursor-pointer transition-colors hover:border-[#c6cdd7]")}
    >
      <div className="relative aspect-[4/3] bg-line-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="flex items-center gap-1.5 text-[12px] text-muted">
          <ChannelMark id={c.channel} size={14} />
          {CH[c.channel].short}
          {!compact && (
            <Badge tone={st.tone} className="ml-auto">
              {st.label}
            </Badge>
          )}
        </div>
        <div className={cn("line-clamp-2 font-medium leading-snug", compact ? "text-[12.5px]" : "text-[13.5px]")}>{c.headline}</div>
        {!compact && <div className="line-clamp-2 text-[12.5px] leading-snug text-muted">{c.text}</div>}
      </div>
    </Tag>
  );
}
