"use client";

import { motion } from "motion/react";
import { CH, CHANNELS, type ChannelId, type Creative } from "@/lib/data";
import { cn, tenge } from "@/lib/format";
import { forecast, range } from "@/lib/model";
import { Badge, ChannelMark, Delta, STATUS_META } from "./ui";

const k = (n: number) => Math.round(n / 1000) * 1000;

export function AllocationCompare({
  budget,
  alloc,
  prevBudget,
  prevAlloc,
  price,
}: {
  budget: number;
  alloc: Record<ChannelId, number>;
  prevBudget: number;
  prevAlloc: Record<ChannelId, number>;
  price: number;
}) {
  const max = Math.max(...CHANNELS.map((c) => Math.max(budget * alloc[c.id], prevBudget * prevAlloc[c.id])));
  const nf = forecast(budget, alloc, price);
  return (
    <div>
      <div className="space-y-2.5">
        {CHANNELS.map((c, i) => {
          const now = budget * alloc[c.id];
          const was = prevBudget * prevAlloc[c.id];
          const d = was ? now / was - 1 : 0;
          return (
            <div key={c.id} className="flex items-center gap-3">
              <ChannelMark id={c.id} size={26} />
              <div className="w-[76px] shrink-0 text-[13px] font-medium">{c.short}</div>
              <div className="relative h-7 flex-1 overflow-hidden rounded-lg bg-line-2">
                <div className="absolute inset-y-0 left-0 rounded-lg border-r-2 border-dashed border-faint/60" style={{ width: `${(was / max) * 100}%` }} />
                <motion.div
                  className="absolute inset-y-1 left-0 rounded-md"
                  style={{ background: c.color, opacity: 0.85 }}
                  initial={{ width: `${(was / max) * 100}%` }}
                  animate={{ width: `${(now / max) * 100}%` }}
                  transition={{ delay: 0.1 + i * 0.07, duration: 0.6 }}
                />
              </div>
              <div className="w-[92px] shrink-0 text-right text-[13px] font-semibold tnum">{tenge(k(now))}</div>
              <div className="w-[50px] shrink-0 text-right">{Math.abs(d) > 0.005 ? <Delta value={d} /> : <span className="text-[12px] text-faint">—</span>}</div>
            </div>
          );
        })}
      </div>
      <ForecastRow f={nf} className="mt-4" />
    </div>
  );
}

export function ForecastRow({ f, className }: { f: ReturnType<typeof forecast>; className?: string }) {
  return (
    <div className={cn("grid grid-cols-3 gap-2 rounded-xl bg-canvas p-3", className)}>
      <Fc label="Заявок в месяц" value={range(f.leads)} />
      <Fc label="Цена заявки" value={`${range(f.cpl)} ₸`} />
      <Fc label="Учеников" value={range(f.sales)} />
    </div>
  );
}

function Fc({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[12px] text-muted">{label}</div>
      <div className="mt-0.5 text-[15px] font-semibold tnum">{value}</div>
    </div>
  );
}

export function PlanTable({ budget, alloc, price }: { budget: number; alloc: Record<ChannelId, number>; price: number }) {
  const f = forecast(budget, alloc, price);
  return (
    <div className="divide-y divide-line-2">
      {CHANNELS.map((c) => (
        <div key={c.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
          <ChannelMark id={c.id} size={30} />
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-medium">{c.short}</div>
            <div className="truncate text-[12.5px] text-muted">{c.role}</div>
          </div>
          <div className="w-[110px] text-right">
            <div className="text-[14px] font-semibold tnum">{tenge(k(budget * alloc[c.id]))}</div>
            <div className="text-[12px] text-muted tnum">{Math.round(alloc[c.id] * 100)}%</div>
          </div>
          <div className="hidden w-[110px] text-right sm:block">
            <div className="text-[14px] font-semibold tnum">{range(f.per[c.id].leads)}</div>
            <div className="text-[12px] text-muted">заявок</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function CreativeCard({ c, onOpen, compact }: { c: Creative; onOpen?: () => void; compact?: boolean }) {
  const st = STATUS_META[c.status];
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={onOpen}
      className={cn("card group flex flex-col overflow-hidden", onOpen && "cursor-pointer transition-shadow hover:shadow-md")}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-line-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.image} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        <div className={cn("absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-white/95 p-0.5 text-[11.5px] font-medium shadow-sm", !compact && "pr-2")}>
          <ChannelMark id={c.channel} size={18} />
          {!compact && CH[c.channel].short}
        </div>
        {!compact && (
          <div className="absolute right-2.5 top-2.5">
            <Badge tone={st.tone} dot className="bg-white/95 shadow-sm">
              {st.label}
            </Badge>
          </div>
        )}
      </div>
      <div className="p-3.5">
        <div className={cn("line-clamp-2 font-semibold leading-snug", compact ? "text-[13px]" : "text-[14px]")}>{c.headline}</div>
        {!compact && <div className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-muted">{c.text}</div>}
      </div>
    </motion.div>
  );
}
