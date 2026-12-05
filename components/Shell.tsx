"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRightLeft, Check, Image as ImageIcon, LayoutGrid, MessageSquare, RotateCcw, Target, Wallet, X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/format";
import { initials, Logo } from "./ui";

const NAV = [
  { href: "/dashboard", label: "Обзор", icon: LayoutGrid },
  { href: "/director", label: "AI-директор", icon: MessageSquare },
  { href: "/plan", label: "Стратегия", icon: Target },
  { href: "/creatives", label: "Креативы", icon: ImageIcon },
  { href: "/budget", label: "Бюджет", icon: Wallet },
  { href: "/decisions", label: "Решения", icon: ArrowRightLeft },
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
      <aside className="hidden w-[216px] shrink-0 flex-col border-r border-line bg-white md:flex">
        <div className="flex h-14 items-center px-4">
          <Logo />
        </div>
        <div className="mx-3 mb-3 flex items-center gap-2.5 rounded-md border border-line px-2.5 py-2">
          <div className="grid size-6 place-items-center rounded bg-ink text-[10px] font-semibold text-white">{initials(s.profile.name)}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium leading-tight">{s.profile.name}</div>
            <div className="truncate text-[11.5px] leading-tight text-muted">{s.profile.city}</div>
          </div>
        </div>
        <nav className="flex-1 space-y-px px-2">
          {NAV.map((n) => {
            const active = path === n.href;
            const Icon = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13.5px] transition-colors",
                  active ? "bg-line-2 font-medium text-ink" : "text-muted hover:bg-line-2/60 hover:text-ink",
                )}
              >
                <Icon className="size-4" strokeWidth={1.75} />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-line p-2">
          <button
            onClick={() => {
              s.reset();
              router.replace("/onboarding");
            }}
            className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[13px] text-muted hover:bg-line-2/60 hover:text-ink cursor-pointer"
          >
            <RotateCcw className="size-4" strokeWidth={1.75} />
            Начать заново
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center border-b border-line bg-white px-4 md:hidden">
          <Logo size={20} />
        </header>
        <main className={cn("flex-1", isChat ? "overflow-hidden" : "overflow-y-auto")}>
          {isChat ? children : <div className="mx-auto max-w-[1120px] px-6 py-7 lg:px-10">{children}</div>}
        </main>
      </div>
      <Toasts />
    </div>
  );
}

function Toasts() {
  const { toasts, dismiss } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[320px] flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="pointer-events-auto flex items-start gap-2.5 rounded-lg bg-ink p-3 text-white shadow-lg"
          >
            <Check className="mt-0.5 size-4 shrink-0 text-sky" />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium">{t.title}</div>
              {t.body && <div className="mt-0.5 text-[12px] text-white/65">{t.body}</div>}
            </div>
            <button onClick={() => dismiss(t.id)} aria-label="Закрыть" className="text-white/50 hover:text-white cursor-pointer">
              <X className="size-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
