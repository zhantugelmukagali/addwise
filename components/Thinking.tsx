"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/format";

/** Пошаговое «размышление» AI: шаги появляются по очереди, затем вызывается onDone. */
export function ThinkingSteps({
  steps,
  stepMs = 900,
  onDone,
  compact,
  title = "Думаю",
}: {
  steps: string[];
  stepMs?: number;
  onDone?: () => void;
  compact?: boolean;
  title?: string;
}) {
  const [i, setI] = useState(0);
  const done = useRef(false);
  const cb = useRef(onDone);
  useEffect(() => {
    cb.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (i < steps.length) {
      const jitter = 0.75 + ((i * 37) % 10) / 20;
      const t = setTimeout(() => setI((x) => x + 1), stepMs * jitter);
      return () => clearTimeout(t);
    }
    if (!done.current) {
      done.current = true;
      const t = setTimeout(() => cb.current?.(), 250);
      return () => clearTimeout(t);
    }
  }, [i, steps.length, stepMs]);

  return (
    <div className={cn("space-y-1.5", compact && "text-[13px]")}>
      <div className="mb-2 flex items-center gap-2 text-[13px] font-medium">
        <span className={i < steps.length ? "shimmer" : "text-muted"}>{i < steps.length ? `${title}…` : "Готово"}</span>
      </div>
      <AnimatePresence initial={false}>
        {steps.slice(0, Math.min(i + 1, steps.length)).map((s, k) => {
          const finished = k < i;
          return (
            <motion.div
              key={s}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2.5 text-[13.5px]"
            >
              <span className={cn("grid size-4 place-items-center rounded-full", finished ? "bg-good-soft text-good" : "text-brand")}>
                {finished ? <Check className="size-3" strokeWidth={3} /> : <LoaderCircle className="size-3.5 animate-spin" />}
              </span>
              <span className={finished ? "text-muted" : "text-ink"}>{s}</span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

/** Текст, который «печатается» по словам. */
export function useTypewriter(text: string, enabled: boolean, speed = 18, onDone?: () => void) {
  const [n, setN] = useState(enabled ? 0 : text.length);
  const cb = useRef(onDone);
  useEffect(() => {
    cb.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (!enabled) return;
    if (n >= text.length) {
      cb.current?.();
      return;
    }
    const t = setTimeout(() => setN((x) => Math.min(text.length, x + 2 + Math.floor(Math.random() * 4))), speed);
    return () => clearTimeout(t);
  }, [n, text.length, enabled, speed]);
  return { shown: text.slice(0, n), done: n >= text.length };
}
