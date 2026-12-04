"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Sparkles } from "lucide-react";
import { AiAvatar, ChannelMark, Logo } from "@/components/ui";
import { CHANNELS } from "@/lib/data";
import { useStore } from "@/lib/store";

export default function Home() {
  const s = useStore();
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="ai-gradient pointer-events-none absolute -top-[380px] left-1/2 size-[760px] -translate-x-1/2 rounded-full opacity-[.13] blur-3xl" />
      <header className="relative flex items-center justify-between px-8 py-5">
        <Logo />
        <Link href="/director" className="text-[14px] font-medium text-ink-2 hover:text-ink">
          Войти
        </Link>
      </header>

      <main className="relative mx-auto flex max-w-[860px] flex-col items-center px-6 pt-20 pb-16 text-center">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[13px] text-ink-2 shadow-sm">
          <Sparkles className="size-3.5 text-brand" /> AI-директор по маркетингу для малого бизнеса
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mt-6 text-[52px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[64px]">
          Задайте бюджет.
          <br />
          <span className="ai-text">Остальное сделает Addwise.</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-5 max-w-[600px] text-[17px] leading-relaxed text-muted">
          Выбирает каналы, делает креативы, запускает рекламу и каждый день перераспределяет деньги туда, откуда приходят клиенты.
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href="/onboarding" className="ai-gradient flex h-12 items-center gap-2 rounded-xl px-6 text-[15px] font-medium text-white shadow-lg shadow-brand/25 hover:brightness-110">
            Подключить бизнес <ArrowRight className="size-4" />
          </Link>
          <Link href="/director" className="flex h-12 items-center gap-2 rounded-xl border border-line bg-white px-6 text-[15px] font-medium hover:bg-canvas">
            {s.onboarded ? "Открыть кабинет TeenDev" : "Демо-кабинет TeenDev"}
          </Link>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="card mt-16 w-full max-w-[620px] p-5 text-left shadow-[0_24px_60px_-20px_rgba(15,23,42,.2)]">
          <div className="flex gap-3">
            <AiAvatar size={30} />
            <div className="text-[14.5px] leading-relaxed">
              Перенёс <b>38 000 ₸ из YouTube в Instagram</b>: заявка там стоит 1 690 ₸ вместо 4 180 ₸. За 3 дня заявок стало <b>на 27% больше</b> при том же бюджете.
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-3.5">
            <div className="flex -space-x-1">
              {CHANNELS.map((c) => (
                <ChannelMark key={c.id} id={c.id} size={24} className="ring-2 ring-white" />
              ))}
            </div>
            <span className="text-[12.5px] text-muted">Meta · Google · TikTok · YouTube · листовки</span>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
