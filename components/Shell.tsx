"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRightLeft, CalendarRange, CreditCard, CircleCheck, Image as ImageIcon, Info, LayoutDashboard, RotateCcw, Sparkles, Swords, Target, Wallet, X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/format";
import { initials, Logo } from "./ui";
import { CreditsBadge, Paywall } from "./Paywall";
import { Checkout } from "./Checkout";

const NAV = [
  { href: "/director", label: "AI-директор", icon: Sparkles },
  { href: "/dashboard", label: "Обзор", icon: LayoutDashboard },
  { href: "/plan", label: "Стратегия", icon: Target },
  { href: "/competitors", label: "Конкуренты", icon: Swords },
  { href: "/creatives", label: "Креативы", icon: ImageIcon },
  { href: "/calendar", label: "Календарь", icon: CalendarRange },
  { href: "/budget", label: "Бюджет", icon: Wallet },
  { href: "/decisions", label: "Решения AI", icon: ArrowRightLeft },
  { href: "/billing", label: "Тариф и оплата", icon: CreditCard },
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
        <div className="flex items-center gap-2.5 border-t border-line px-4 py-3">
          <div className="grid size-8 place-items-center rounded-full bg-ink text-[11px] font-semibold text-white">{initials(s.profile.name)}</div>
          <div className="min-w-0 flex-1 truncate text-[13px] font-medium">{s.profile.name}</div>
          <button
            title="Начать заново"
            onClick={() => {
              s.reset();
              router.replace("/onboarding");
            }}
            className="grid size-7 place-items-center rounded-md text-faint hover:bg-line-2 hover:text-ink cursor-pointer"
          >
            <RotateCcw className="size-3.5" />
          </button>
        </div>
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
