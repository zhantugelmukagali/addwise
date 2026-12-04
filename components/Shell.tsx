"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRightLeft,
  Bell,
  CalendarDays,
  ChevronsUpDown,
  Image as ImageIcon,
  LayoutDashboard,
  RotateCcw,
  Sparkles,
  Target,
  Wallet,
  X,
  CircleCheck,
  Info,
  UserPlus,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { cn, tenge } from "@/lib/format";
import { AiAvatar, ChannelMark, Logo, Toggle } from "./ui";

const NAV = [
  { href: "/director", label: "AI-директор", icon: Sparkles },
  { href: "/dashboard", label: "Обзор", icon: LayoutDashboard },
  { href: "/plan", label: "Стратегия и каналы", icon: Target },
  { href: "/creatives", label: "Креативы", icon: ImageIcon },
  { href: "/decisions", label: "Решения AI", icon: ArrowRightLeft, badge: true },
  { href: "/budget", label: "Бюджет", icon: Wallet },
];

const TITLES: Record<string, string> = {
  "/director": "AI-директор",
  "/dashboard": "Обзор",
  "/plan": "Стратегия и каналы",
  "/creatives": "Креативы",
  "/decisions": "Решения AI",
  "/budget": "Бюджет",
};

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const s = useStore();
  const [bell, setBell] = useState(false);

  useEffect(() => {
    if (s.hydrated && !s.onboarded) s.set({ onboarded: true });
  }, [s]);

  const spentShare = 72_900 / s.budget;
  const isChat = path === "/director";

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="hidden w-[252px] shrink-0 flex-col border-r border-line bg-white md:flex">
        <div className="px-5 pt-5 pb-4">
          <Logo />
        </div>

        <button className="mx-3 mb-3 flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-left hover:bg-canvas cursor-pointer">
          <div className="grid size-8 place-items-center rounded-lg bg-ink text-[12px] font-bold text-white">TD</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13.5px] font-semibold">TeenDev</div>
            <div className="truncate text-[12px] text-muted">Астана · школа IT</div>
          </div>
          <ChevronsUpDown className="size-4 text-faint" />
        </button>

        <nav className="flex-1 space-y-0.5 px-3">
          {NAV.map((n) => {
            const active = path === n.href;
            const Icon = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "group relative flex items-center gap-3 rounded-[10px] px-3 py-2 text-[14px] transition-colors",
                  active ? "bg-brand-soft font-medium text-brand" : "text-ink-2 hover:bg-line-2",
                )}
              >
                <Icon className={cn("size-[18px]", active ? "text-brand" : "text-muted group-hover:text-ink-2")} />
                <span className="flex-1">{n.label}</span>
                {n.badge && s.pendingCount > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-semibold text-white">{s.pendingCount}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="m-3 rounded-xl border border-line bg-gradient-to-b from-brand-50 to-white p-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[13px] font-semibold">
              <span className={cn("size-2 rounded-full", s.autopilot ? "pulse-dot bg-good text-good" : "bg-faint")} />
              Автопилот
            </div>
            <Toggle size="sm" on={s.autopilot} onChange={(v) => s.set({ autopilot: v })} />
          </div>
          <p className="mt-1.5 text-[12px] leading-snug text-muted">
            {s.autopilot ? `AI сам перераспределяет бюджет. Решения дороже ${tenge(s.approvalLimit)} ждут вашего одобрения.` : "AI только предлагает. Все изменения — после вашего одобрения."}
          </p>
          <div className="mt-3">
            <div className="flex justify-between text-[11.5px] text-muted">
              <span>Бюджет декабря</span>
              <span className="tnum">{Math.round(spentShare * 100)}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
              <div className="ai-gradient h-full rounded-full" style={{ width: `${spentShare * 100}%` }} />
            </div>
            <div className="mt-1 text-[11.5px] text-muted tnum">
              {tenge(s.budget * spentShare)} из {tenge(s.budget)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 border-t border-line px-4 py-3">
          <div className="grid size-8 place-items-center rounded-full bg-[#fde7d4] text-[12px] font-semibold text-[#9a4a12]">ВК</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium">Владелец TeenDev</div>
            <div className="text-[11.5px] text-muted">Тариф Growth</div>
          </div>
          <button title="Сбросить демо" onClick={s.reset} className="grid size-7 place-items-center rounded-md text-faint hover:bg-line-2 hover:text-ink cursor-pointer">
            <RotateCcw className="size-3.5" />
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[60px] shrink-0 items-center gap-3 border-b border-line bg-white/80 px-6 backdrop-blur">
          <div className="text-[15px] font-semibold md:hidden">
            <Logo size={24} />
          </div>
          <div className="hidden text-[14px] text-muted md:block">
            TeenDev <span className="mx-1.5 text-faint">/</span>
            <span className="font-medium text-ink">{TITLES[path] ?? ""}</span>
          </div>
          <div className="flex-1" />
          <div className="hidden items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] text-ink-2 lg:flex">
            <span className="size-1.5 rounded-full bg-good" />
            Данные обновлены 2 мин назад
          </div>
          <button className="hidden items-center gap-2 rounded-[10px] border border-line bg-white px-3 py-1.5 text-[13px] text-ink-2 hover:bg-canvas sm:flex cursor-pointer">
            <CalendarDays className="size-4 text-muted" />6 ноя — 5 дек
          </button>
          <div className="relative">
            <button
              onClick={() => setBell((b) => !b)}
              className="relative grid size-9 place-items-center rounded-[10px] border border-line bg-white hover:bg-canvas cursor-pointer"
            >
              <Bell className="size-4 text-ink-2" />
              {s.pendingCount > 0 && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-white bg-brand" />}
            </button>
            <AnimatePresence>{bell && <Notifications onClose={() => setBell(false)} />}</AnimatePresence>
          </div>
          {!isChat && (
            <Link href="/director" className="ai-gradient hidden h-9 items-center gap-2 rounded-[10px] px-3.5 text-[13.5px] font-medium text-white shadow-md shadow-brand/20 hover:brightness-110 sm:flex">
              <Sparkles className="size-4" />
              Спросить AI
            </Link>
          )}
        </header>

        <main className={cn("flex-1", isChat ? "overflow-hidden" : "overflow-y-auto")}>
          {isChat ? children : <div className="mx-auto max-w-[1240px] px-6 py-7 lg:px-8">{children}</div>}
        </main>
      </div>

      <Toasts />
    </div>
  );
}

function Notifications({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const pending = s.decisions.filter((d) => d.status === "pending");
  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        className="card absolute right-0 top-11 z-40 w-[360px] overflow-hidden p-0 shadow-xl"
      >
        <div className="border-b border-line px-4 py-3 text-[14px] font-semibold">Уведомления</div>
        <div className="max-h-[380px] overflow-y-auto">
          {pending.map((d) => (
            <Link key={d.id} href="/decisions" onClick={onClose} className="flex gap-3 border-b border-line-2 px-4 py-3 hover:bg-canvas">
              <AiAvatar size={28} />
              <div>
                <div className="text-[13px] font-medium">Нужно одобрение</div>
                <div className="text-[12.5px] text-muted">{d.title}</div>
              </div>
            </Link>
          ))}
          {s.leads.slice(0, 5).map((l) => (
            <div key={l.id} className="flex gap-3 border-b border-line-2 px-4 py-3">
              <ChannelMark id={l.channel} size={28} />
              <div className="min-w-0">
                <div className="text-[13px] font-medium">Новая заявка</div>
                <div className="truncate text-[12.5px] text-muted">
                  {l.name} · {l.course}
                </div>
              </div>
              <div className="ml-auto shrink-0 text-[11.5px] text-faint">{l.time}</div>
            </div>
          ))}
        </div>
      </motion.div>
    </>
  );
}

function Toasts() {
  const { toasts, dismiss } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[360px] flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const inner = (
            <div className="flex items-start gap-3">
              {t.tone === "lead" && t.channel ? (
                <div className="relative">
                  <ChannelMark id={t.channel} size={32} />
                  <span className="absolute -bottom-1 -right-1 grid size-4 place-items-center rounded-full bg-good text-white ring-2 ring-white">
                    <UserPlus className="size-2.5" />
                  </span>
                </div>
              ) : t.tone === "ai" ? (
                <AiAvatar size={32} />
              ) : t.tone === "success" ? (
                <div className="grid size-8 place-items-center rounded-[10px] bg-good-soft text-good">
                  <CircleCheck className="size-4" />
                </div>
              ) : (
                <div className="grid size-8 place-items-center rounded-[10px] bg-line-2 text-ink-2">
                  <Info className="size-4" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-semibold">{t.title}</div>
                {t.body && <div className="mt-0.5 text-[12.5px] leading-snug text-muted">{t.body}</div>}
              </div>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  dismiss(t.id);
                }}
                className="text-faint hover:text-ink cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
          );
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="pointer-events-auto rounded-2xl border border-line bg-white p-3.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,.18)]"
            >
              {t.href ? (
                <Link href={t.href} onClick={() => dismiss(t.id)}>
                  {inner}
                </Link>
              ) : (
                inner
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
