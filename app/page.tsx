"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function Home() {
  const s = useStore();
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="ai-gradient pointer-events-none absolute -top-[380px] left-1/2 size-[760px] -translate-x-1/2 rounded-full opacity-[.12] blur-3xl" />
      <header className="relative px-8 py-5">
        <Logo />
      </header>
      <main className="relative mx-auto flex max-w-[760px] flex-col items-center px-6 pt-28 text-center">
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-[52px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[62px]">
          Задайте бюджет.
          <br />
          <span className="ai-text">Остальное сделает Addwise.</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="mt-5 text-[17px] text-muted">
          AI-директор по маркетингу для малого бизнеса
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mt-9">
          <Link
            href={s.hydrated && s.onboarded ? "/dashboard" : "/onboarding"}
            className="ai-gradient flex h-12 items-center gap-2 rounded-xl px-6 text-[15px] font-medium text-white shadow-lg shadow-brand/25 hover:brightness-110"
          >
            {s.hydrated && s.onboarded ? "Открыть кабинет" : "Начать"} <ArrowRight className="size-4" />
          </Link>
        </motion.div>
      </main>
    </div>
  );
}
