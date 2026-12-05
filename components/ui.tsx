"use client";

import { AnimatePresence, motion } from "motion/react";
import { LoaderCircle, X } from "lucide-react";
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { CH, type ChannelId, type CreativeStatus } from "@/lib/data";
import { cn } from "@/lib/format";

export function initials(name: string) {
  const caps = name.match(/[A-ZА-ЯЁ]/g);
  if (caps && caps.length >= 2) return caps.slice(0, 2).join("");
  const words = name.trim().split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}

export function Logo({ size = 24, withText = true }: { size?: number; withText?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Addwise" width={size} height={size} style={{ width: size, height: size }} />
      {withText && <span className="text-[16px] font-semibold tracking-[-0.01em]">Addwise</span>}
    </div>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "danger";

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
    primary: "bg-ink text-white hover:bg-[#142463]",
    secondary: "bg-white text-ink border border-line hover:border-[#cdd3dc] hover:bg-canvas",
    ghost: "text-ink-2 hover:bg-line-2",
    danger: "bg-white text-bad border border-line hover:bg-bad-soft",
  };
  const s = { sm: "h-7 px-2.5 text-[12.5px] gap-1.5", md: "h-8 px-3 text-[13px] gap-1.5", lg: "h-10 px-4 text-[14px] gap-2" }[size];
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
        v[variant],
        s,
        className,
      )}
    >
      {loading ? <LoaderCircle className="size-3.5 animate-spin" /> : icon}
      {children}
    </button>
  );
}

export function Badge({ tone = "neutral", children, className }: { tone?: "neutral" | "good" | "bad" | "warn" | "brand"; children: ReactNode; className?: string }) {
  const t = {
    neutral: "bg-line-2 text-ink-2",
    good: "bg-good-soft text-good",
    bad: "bg-bad-soft text-bad",
    warn: "bg-warn-soft text-warn",
    brand: "bg-brand-soft text-brand-600",
  }[tone];
  return <span className={cn("inline-flex h-5 items-center rounded px-1.5 text-[11.5px] font-medium whitespace-nowrap", t, className)}>{children}</span>;
}

/** Квадратная метка канала. */
export function ChannelMark({ id, size = 20, className }: { id: ChannelId; size?: number; className?: string }) {
  const c = CH[id];
  return (
    <span
      className={cn("inline-grid shrink-0 place-items-center rounded-[5px] font-semibold text-white", className)}
      style={{ width: size, height: size, background: c.color, fontSize: size * 0.5 }}
    >
      {c.mark}
    </span>
  );
}

export function Delta({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("text-[12px] font-medium tnum", value >= 0 ? "text-good" : "text-bad", className)}>
      {value >= 0 ? "+" : "−"}
      {Math.abs(Math.round(value * 100))}%
    </span>
  );
}

export function Toggle({ on, onChange, size = "md" }: { on: boolean; onChange: (v: boolean) => void; size?: "sm" | "md" }) {
  const w = size === "sm" ? "w-7 h-4" : "w-8 h-[18px]";
  const k = size === "sm" ? "size-3" : "size-3.5";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={cn("relative shrink-0 rounded-full transition-colors cursor-pointer", w, on ? "bg-ink" : "bg-[#cdd3dc]")}
    >
      <span className={cn("absolute top-[2px] rounded-full bg-white transition-all", k, on ? "right-[2px]" : "left-[2px]")} />
    </button>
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
          className="fixed inset-0 z-50 grid place-items-center bg-[#0a1648]/25 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onMouseDown={onClose}
        >
          <motion.div
            className="relative max-h-[90vh] w-full overflow-auto rounded-lg border border-line bg-white shadow-[0_16px_48px_-12px_rgba(10,22,72,.25)]"
            style={{ maxWidth: width }}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <button onClick={onClose} aria-label="Закрыть" className="absolute right-3 top-3 z-10 grid size-7 place-items-center rounded-md text-muted hover:bg-line-2 cursor-pointer">
              <X className="size-4" />
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Заголовок страницы. */
export function PageHeader({ title, meta, actions }: { title: string; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
      <div className="flex items-center gap-3">
        <h1 className="text-[22px] font-semibold tracking-[-0.015em]">{title}</h1>
        {meta}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Панель с заголовком. */
export function Panel({ title, action, children, className, bodyClass }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn("panel", className)}>
      {title && (
        <div className="flex h-11 items-center justify-between border-b border-line px-4">
          <h2 className="text-[13.5px] font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className={bodyClass ?? "p-4"}>{children}</div>
    </section>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="text-[12.5px] font-medium text-brand hover:text-brand-600 hover:underline">
      {children}
    </a>
  );
}

/** Метка AI-директора в чате. */
export function AiAvatar({ size = 24 }: { size?: number; thinking?: boolean }) {
  return (
    <div className="grid shrink-0 place-items-center rounded-md border border-line bg-white" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="" style={{ width: size * 0.66, height: size * 0.66 }} />
    </div>
  );
}

export const STATUS_META: Record<CreativeStatus, { label: string; tone: "good" | "brand" | "warn" | "neutral" }> = {
  draft: { label: "Черновик", tone: "neutral" },
  review: { label: "На проверке", tone: "warn" },
  active: { label: "Активен", tone: "good" },
  paused: { label: "Остановлен", tone: "neutral" },
};
