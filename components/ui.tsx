"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowDownRight, ArrowUpRight, LoaderCircle, X } from "lucide-react";
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { CH, type ChannelId, type CreativeStatus } from "@/lib/data";
import { cn } from "@/lib/format";

export function initials(name: string) {
  const caps = name.match(/[A-ZА-ЯЁ]/g);
  if (caps && caps.length >= 2) return caps.slice(0, 2).join("");
  const words = name.trim().split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}

export function Logo({ size = 28, withText = true }: { size?: number; withText?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="ai-gradient grid place-items-center rounded-[9px] shadow-sm shadow-brand/30" style={{ width: size, height: size }}>
        <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none">
          <path d="M4 19 11 5l3 6" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8.5 14.5h5" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M18 9.5l.9 2.1 2.1.9-2.1.9L18 15.5l-.9-2.1-2.1-.9 2.1-.9z" fill="white" />
        </svg>
      </div>
      {withText && <span className="text-[17px] font-semibold tracking-tight">Addwise</span>}
    </div>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "ai" | "danger";

export function Button({
  variant = "secondary",
  size = "md",
  loading,
  icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg"; loading?: boolean; icon?: ReactNode }) {
  const v: Record<Variant, string> = {
    primary: "bg-ink text-white hover:bg-ink/90 shadow-sm",
    secondary: "bg-white text-ink border border-line hover:bg-canvas shadow-[0_1px_2px_rgba(15,23,42,.04)]",
    ghost: "text-ink-2 hover:bg-line-2",
    ai: "ai-gradient text-white shadow-md shadow-brand/25 hover:brightness-110",
    danger: "bg-white text-bad border border-line hover:bg-bad-soft",
  };
  const s = { sm: "h-8 px-3 text-[13px] gap-1.5 rounded-lg", md: "h-9 px-3.5 text-sm gap-2 rounded-[10px]", lg: "h-11 px-5 text-[15px] gap-2 rounded-xl" }[size];
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={cn(
        "inline-flex items-center justify-center font-medium whitespace-nowrap transition-all active:scale-[.98] disabled:opacity-60 disabled:pointer-events-none cursor-pointer",
        v[variant],
        s,
        className,
      )}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

export function Badge({ tone = "neutral", children, className, dot }: { tone?: "neutral" | "good" | "bad" | "warn" | "brand" | "dark"; children: ReactNode; className?: string; dot?: boolean }) {
  const t = {
    neutral: "bg-line-2 text-ink-2",
    good: "bg-good-soft text-good",
    bad: "bg-bad-soft text-bad",
    warn: "bg-warn-soft text-warn",
    brand: "bg-brand-soft text-brand",
    dark: "bg-ink text-white",
  }[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap", t, className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function ChannelMark({ id, size = 28, className }: { id: ChannelId; size?: number; className?: string }) {
  const c = CH[id];
  const dark = id === "tiktok";
  return (
    <span
      className={cn("inline-grid shrink-0 place-items-center rounded-[8px] font-semibold", className)}
      style={{ width: size, height: size, background: dark ? "#0F172A" : c.soft, color: dark ? "#fff" : c.color, fontSize: size * 0.44 }}
    >
      {c.mark}
    </span>
  );
}

export function ChannelChip({ id }: { id: ChannelId }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-2">
      <ChannelMark id={id} size={18} />
      {CH[id].short}
    </span>
  );
}

export function Delta({ value, invert, className }: { value: number; invert?: boolean; className?: string }) {
  const good = invert ? value < 0 : value > 0;
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[12px] font-medium tnum", good ? "text-good" : "text-bad", className)}>
      <Icon className="size-3.5" />
      {Math.abs(Math.round(value * 100))}%
    </span>
  );
}

export function Toggle({ on, onChange, size = "md" }: { on: boolean; onChange: (v: boolean) => void; size?: "sm" | "md" }) {
  const w = size === "sm" ? "w-8 h-[18px]" : "w-10 h-[22px]";
  const k = size === "sm" ? "size-3.5" : "size-[18px]";
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className={cn("relative shrink-0 rounded-full transition-colors cursor-pointer", w, on ? "bg-brand" : "bg-[#d5d9e0]")}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        className={cn("absolute top-[2px] rounded-full bg-white shadow", k)}
        style={{ left: on ? undefined : 2, right: on ? 2 : undefined }}
      />
    </button>
  );
}

export function Sparkline({ data, color = "#5b4cf0", width = 84, height = 26 }: { data: number[]; color?: string; width?: number; height?: number }) {
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const pts = data.map((v, i) => [(i / (data.length - 1)) * width, height - 2 - ((v - min) / (max - min || 1)) * (height - 4)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const id = `sg-${color.replace("#", "")}`;
  return (
    <svg width={width} height={height} className="overflow-visible">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".18" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L${width},${height} L0,${height} Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function Modal({ open, onClose, children, width = 640 }: { open: boolean; onClose: () => void; children: ReactNode; width?: number }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-ink/30 p-4 backdrop-blur-[3px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={onClose}
        >
          <motion.div
            className="relative max-h-[90vh] w-full overflow-auto rounded-2xl bg-white shadow-2xl"
            style={{ maxWidth: width }}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <button onClick={onClose} className="absolute right-3 top-3 z-10 grid size-8 place-items-center rounded-lg text-muted hover:bg-line-2 cursor-pointer">
              <X className="size-4" />
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[26px] font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-[14px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AiAvatar({ size = 30, thinking }: { size?: number; thinking?: boolean }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {thinking && <div className="ai-gradient absolute -inset-1 animate-pulse rounded-[12px] opacity-30 blur-[6px]" />}
      <div className="ai-gradient relative grid h-full w-full place-items-center rounded-[10px]">
        <svg width={size * 0.52} height={size * 0.52} viewBox="0 0 24 24" fill="white">
          <path d="M12 2l2.2 5.6L20 10l-5.8 2.4L12 18l-2.2-5.6L4 10l5.8-2.4z" />
          <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" opacity=".8" />
        </svg>
      </div>
    </div>
  );
}

export const STATUS_META: Record<CreativeStatus, { label: string; tone: "good" | "brand" | "warn" | "neutral" | "dark" }> = {
  draft: { label: "Черновик", tone: "neutral" },
  review: { label: "На проверке", tone: "warn" },
  active: { label: "Активен", tone: "good" },
  paused: { label: "Остановлен", tone: "neutral" },
};

export function Counter({ value, format }: { value: number; format?: (n: number) => string }) {
  return (
    <motion.span key={value} initial={{ opacity: 0.4, y: -4 }} animate={{ opacity: 1, y: 0 }} className="tnum inline-block">
      {format ? format(value) : value}
    </motion.span>
  );
}
