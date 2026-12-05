"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRightLeft, CalendarRange, ChevronsUpDown, CreditCard, CircleCheck, Crosshair, Image as ImageIcon, Info, LayoutDashboard, RotateCcw, Sparkles, Swords, Target, Wallet, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/format";
import { initials, Logo } from "./ui";
import { CreditsBadge, Paywall } from "./Paywall";
import { PLANS } from "@/lib/data";
import { Checkout } from "./Checkout";

const NAV = [
  { href: "/director", label: "AI-директор", icon: Sparkles },
  { href: "/dashboard", label: "Обзор", icon: LayoutDashboard },
  { href: "/plan", label: "Стратегия", icon: Target },
  { href: "/targeting", label: "Таргет", icon: Crosshair },
  { href: "/competitors", label: "Конкуренты", icon: Swords },
  { href: "/creatives", label: "Креативы", icon: ImageIcon },
  { href: "/calendar", label: "Календарь", icon: CalendarRange },
  { href: "/budget", label: "Бюджет", icon: Wallet },
  { href: "/decisions", label: "Решения AI", icon: ArrowRightLeft },
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const s = useStore();
  const isChat = path === "/director";

  useEffect(() => {
    if (s.hydrated && !s.onboarded) router.replace("/onboarding");
  }, [s.hydrated, s.onboarded, router]);

  if (!s.hydrated || !s.onboarded) return <div className="h-screen bg-canvas" />;

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="hidden w-[232px] shrink-0 flex-col border-r border-line bg-white md:flex">
        <div className="px-5 pt-5 pb-6">
          <Logo />
        </div>
        <nav className="flex-1 space-y-0.5 px-3">
          {NAV.map((n) => {
            const active = path === n.href;
            const Icon = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "group flex items-center gap-3 rounded-[10px] px-3 py-2 text-[14px] transition-colors",
                  active ? "bg-brand-soft font-medium text-brand" : "text-ink-2 hover:bg-line-2",
                )}
              >
                <Icon className={cn("size-[18px]", active ? "text-brand" : "text-muted group-hover:text-ink-2")} />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="px-3 pb-3">
          <CreditsBadge />
        </div>
        <ProfileMenu />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[56px] shrink-0 items-center border-b border-line bg-white px-6 md:hidden">
          <Logo size={24} />
        </header>
        <main className={cn("flex-1", isChat ? "overflow-hidden" : "overflow-y-auto")}>
          {isChat ? children : <div className="mx-auto max-w-[1160px] px-6 py-7 lg:px-8">{children}</div>}
        </main>
      </div>
      <Toasts />
      <Paywall />
      <Checkout />
    </div>
  );
}

function Toasts() {
  const { toasts, dismiss } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[340px] flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: 30 }}
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-line bg-white p-3.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,.18)]"
          >
            <div className={cn("grid size-8 shrink-0 place-items-center rounded-[10px]", t.tone === "success" ? "bg-good-soft text-good" : "bg-line-2 text-ink-2")}>
              {t.tone === "success" ? <CircleCheck className="size-4" /> : <Info className="size-4" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] font-semibold">{t.title}</div>
              {t.body && <div className="mt-0.5 text-[12.5px] text-muted">{t.body}</div>}
            </div>
            <button onClick={() => dismiss(t.id)} className="text-faint hover:text-ink cursor-pointer">
              <X className="size-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function ProfileMenu() {
  const s = useStore();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const plan = PLANS.find((p) => p.id === s.plan);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  useEffect(() => setOpen(false), [path]);

  return (
    <div ref={ref} className="relative border-t border-line p-2">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.12 }}
            className="absolute bottom-full left-2 right-2 mb-2 overflow-hidden rounded-xl border border-line bg-white shadow-[0_12px_32px_-8px_rgba(15,23,42,.2)]"
          >
            <div className="border-b border-line px-3.5 py-3">
              <div className="text-[13.5px] font-semibold">{s.profile.name}</div>
              <div className="text-[12px] text-muted">
                {s.profile.city} · {plan ? `тариф «${plan.name}»` : "бесплатный доступ"}
              </div>
            </div>
            <div className="p-1">
              <Link href="/billing" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] hover:bg-line-2">
                <CreditCard className="size-4 text-muted" />
                Тариф и оплата
              </Link>
              <button
                onClick={() => {
                  setOpen(false);
                  s.openPaywall();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13.5px] hover:bg-line-2 cursor-pointer"
              >
                <Sparkles className="size-4 text-muted" />
                Купить кредиты
              </button>
            </div>
            <div className="border-t border-line p-1">
              <button
                onClick={() => {
                  s.reset();
                  router.replace("/onboarding");
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13.5px] text-bad hover:bg-bad-soft cursor-pointer"
              >
                <RotateCcw className="size-4" />
                Начать заново
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn("flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left hover:bg-line-2 cursor-pointer", (open || path === "/billing") && "bg-line-2")}
      >
        <div className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-semibold text-white">{initials(s.profile.name)}</div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium">{s.profile.name}</div>
          <div className="truncate text-[11.5px] text-muted">{plan ? `Тариф «${plan.name}»` : "Бесплатный доступ"}</div>
        </div>
        <ChevronsUpDown className="size-4 text-faint" />
      </button>
    </div>
  );
}
