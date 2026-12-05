"use client";

import { motion } from "motion/react";
import { ArrowRight, Check, MessageSquareWarning, RefreshCw, Sparkles, Target } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AUDIENCE_COST, CH, CHANNELS, type AudiencePack, type ChannelId } from "@/lib/data";
import { postJSON } from "@/lib/director";
import { cn } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Button, ChannelMark } from "./ui";

const AVATAR_BG = ["#fde7d4", "#dbeafe", "#dcfce7"];
const AVATAR_FG = ["#9a4a12", "#1e40af", "#166534"];

export function AudienceSection() {
  const s = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const asked = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await postJSON<{ audience: AudiencePack }>("/api/audience", { profile: s.profile, strategy: s.strategy });
      s.set({ audience: r.audience });
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  }, [s]);

  // Первый разбор аудитории — бесплатно и автоматически.
  useEffect(() => {
    if (s.hydrated && !s.audience && !asked.current) {
      asked.current = true;
      load();
    }
  }, [s.hydrated, s.audience, load]);

  const a = s.audience;

  return (
    <section className="space-y-5">
      <div className="flex items-end justify-between gap-4 pt-3">
        <div>
          <h2 className="text-[19px] font-semibold tracking-tight">Аудитория</h2>
          <p className="text-[13px] text-muted">Кому продаём, что их останавливает и что говорить в каждом канале</p>
        </div>
        {a && (
          <Button
            size="sm"
            variant="secondary"
            loading={loading}
            icon={<RefreshCw className="size-3.5" />}
            onClick={() => (s.spend(AUDIENCE_COST) ? load() : s.openPaywall({ need: AUDIENCE_COST, what: "Новый разбор аудитории" }))}
          >
            Обновить · {AUDIENCE_COST} кр.
          </Button>
        )}
      </div>

      {!a ? (
        <div className="card p-6">
          {error ? (
            <div className="flex items-center justify-between gap-4 text-[13.5px]">
              <span className="text-bad">{error}</span>
              <Button size="sm" onClick={load}>
                Повторить
              </Button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 text-[14px] font-medium">
                <Sparkles className="size-4 animate-pulse text-brand" /> Разбираю аудиторию…
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="space-y-2 rounded-xl border border-line p-4">
                    <div className="skeleton h-9 w-9 rounded-full" />
                    <div className="skeleton h-3 w-2/3 rounded" />
                    <div className="skeleton h-3 w-full rounded" />
                    <div className="skeleton h-3 w-5/6 rounded" />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className={cn("space-y-5 transition-opacity", loading && "opacity-50")}>
          {/* Портреты */}
          <div className="grid gap-4 lg:grid-cols-3">
            {a.personas.map((p, i) => (
              <motion.div key={p.name} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="card flex flex-col p-5">
                <div className="flex items-center gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-full text-[14px] font-semibold" style={{ background: AVATAR_BG[i % 3], color: AVATAR_FG[i % 3] }}>
                    {p.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14.5px] font-semibold leading-tight">{p.name}</div>
                    <div className="mt-1 flex gap-1">
                      {p.channels.map((c) => (
                        <ChannelMark key={c} id={c} size={16} />
                      ))}
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-ink-2">{p.who}</p>
                <List title="Боли" items={p.pains} tone="bad" />
                <List title="Возражения" items={p.objections} tone="warn" icon={<MessageSquareWarning className="size-3.5" />} />
                <List title="Что цепляет" items={p.hooks} tone="good" icon={<Check className="size-3.5" />} />
              </motion.div>
            ))}
          </div>

          {/* Матрица */}
          <div className="card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-line px-5 py-3.5">
              <Target className="size-4 text-brand" />
              <div className="text-[15px] font-semibold">Что говорить и где</div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-[13px]">
                <thead>
                  <tr className="bg-canvas text-left">
                    <th className="w-[180px] px-5 py-2.5 text-[12px] font-medium text-muted">Сегмент</th>
                    {CHANNELS.map((c) => (
                      <th key={c.id} className="px-4 py-2.5 font-medium">
                        <span className="flex items-center gap-2">
                          <ChannelMark id={c.id} size={18} />
                          {c.short}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {a.matrix.map((r) => (
                    <tr key={r.segment} className="border-t border-line-2 align-top">
                      <td className="px-5 py-3 font-semibold">{r.segment}</td>
                      {(["meta", "google", "tiktok"] as ChannelId[]).map((c) => (
                        <td key={c} className={cn("px-4 py-3 leading-snug", r[c] === "—" || !r[c] ? "text-faint" : "text-ink-2")}>
                          {r[c] && r[c] !== "—" ? `«${r[c]}»` : "Не показываем"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Воронка */}
          <div className="card p-5">
            <div className="text-[15px] font-semibold">Путь клиента: от первого касания до оплаты</div>
            <div className="mt-5 grid gap-3 lg:grid-cols-5">
              {a.funnel.map((f, i) => (
                <div key={f.stage} className="relative">
                  <div
                    className="flex h-11 items-center justify-center rounded-lg px-2 text-center text-[13px] font-semibold text-white"
                    style={{ background: `color-mix(in oklab, #0a1648 ${100 - i * 15}%, #6fbde0)` }}
                  >
                    {i + 1}. {f.stage}
                  </div>
                  {i < a.funnel.length - 1 && <ArrowRight className="absolute -right-[11px] top-[14px] z-10 hidden size-4 rounded-full bg-white text-faint lg:block" />}
                  <div className="mt-3 space-y-2.5 px-1 text-[12.5px] leading-snug">
                    <div className="text-ink">{f.goal}</div>
                    {f.channels.length > 0 ? (
                      <div className="flex items-center gap-1">
                        {f.channels.map((c) => (
                          <span key={c} className="flex items-center gap-1 rounded-md bg-canvas px-1.5 py-0.5 text-[11.5px]">
                            <ChannelMark id={c} size={13} />
                            {CH[c].short}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[11.5px] text-faint">Офлайн / WhatsApp</div>
                    )}
                    <div className="text-muted">«{f.message}»</div>
                    <div className="rounded-lg bg-brand-50 px-2.5 py-2 text-brand">
                      <span className="font-medium">AI: </span>
                      {f.ai}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function List({ title, items, tone, icon }: { title: string; items: string[]; tone: "bad" | "warn" | "good"; icon?: React.ReactNode }) {
  const c = { bad: "text-bad", warn: "text-warn", good: "text-good" }[tone];
  return (
    <div className="mt-4">
      <div className={cn("flex items-center gap-1.5 text-[12px] font-semibold", c)}>
        {icon}
        {title}
      </div>
      <ul className="mt-1.5 space-y-1">
        {items.map((x) => (
          <li key={x} className="flex gap-2 text-[13px] leading-snug text-ink-2">
            <span className={cn("mt-[7px] size-1 shrink-0 rounded-full bg-current", c)} />
            {x}
          </li>
        ))}
      </ul>
    </div>
  );
}
