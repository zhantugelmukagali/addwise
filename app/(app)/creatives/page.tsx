"use client";

import { motion } from "motion/react";
import { Wand2 } from "lucide-react";
import { useState } from "react";
import { CreativeCard } from "@/components/blocks";
import { CreativePreview } from "@/components/CreativePreview";
import { Button, ChannelMark, Modal } from "@/components/ui";
import { CH, CHANNELS, type ChannelId, type Creative } from "@/lib/data";
import { postJSON, toCreatives } from "@/lib/director";
import { cn } from "@/lib/format";
import type { RawCreative } from "@/lib/prompts";
import { useStore } from "@/lib/store";

export default function CreativesPage() {
  const s = useStore();
  const [tab, setTab] = useState<ChannelId | "all">("all");
  const [open, setOpen] = useState<Creative | null>(null);
  const [gen, setGen] = useState(false);
  const list = s.creatives.filter((c) => tab === "all" || c.channel === tab);

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-[26px] font-semibold tracking-tight">Креативы</h1>
        <Button variant="ai" icon={<Wand2 className="size-4" />} onClick={() => setGen(true)}>
          Сгенерировать
        </Button>
      </div>

      <div className="mb-5 flex flex-wrap gap-1.5">
        {(["all", ...CHANNELS.map((c) => c.id)] as (ChannelId | "all")[]).map((id) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              "flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] transition cursor-pointer",
              tab === id ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-2 hover:bg-canvas",
            )}
          >
            {id !== "all" && <ChannelMark id={id} size={16} />}
            {id === "all" ? "Все" : CH[id].short}
          </button>
        ))}
      </div>

      {list.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <CreativeCard key={c.id} c={c} onOpen={() => setOpen(c)} />
          ))}
        </div>
      ) : (
        <div className="card p-10 text-center text-muted">Креативов пока нет</div>
      )}

      <CreativePreview
        c={open}
        onClose={() => setOpen(null)}
        onSave={(c) => {
          s.updateCreative(c.id, { headline: c.headline, text: c.text, cta: c.cta });
          setOpen(null);
          s.toast({ tone: "success", title: "Сохранено" });
        }}
        onDelete={(c) => {
          s.set({ creatives: s.creatives.filter((x) => x.id !== c.id) });
          setOpen(null);
        }}
      />

      <Modal open={gen} onClose={() => setGen(false)} width={820}>
        {gen && <Generate onClose={() => setGen(false)} />}
      </Modal>
    </>
  );
}

const IDEAS = ["Зимний интенсив на каникулах", "Новогодняя скидка", "Набор в новую группу"];
const TONES = ["Спокойно, для родителей", "Живо, для подростков"];

function Generate({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const [theme, setTheme] = useState("");
  const [tone, setTone] = useState(TONES[0]);
  const [phase, setPhase] = useState<"brief" | "loading" | "result">("brief");
  const [items, setItems] = useState<Creative[]>([]);
  const [error, setError] = useState("");

  const run = async () => {
    setPhase("loading");
    setError("");
    try {
      const r = await postJSON<{ creatives: RawCreative[] }>("/api/creatives", { profile: s.profile, strategy: s.strategy, theme, tone });
      setItems(toCreatives(r.creatives));
      setPhase("result");
    } catch (e) {
      setError((e as Error).message);
      setPhase("brief");
    }
  };

  if (phase === "brief")
    return (
      <div className="p-7">
        <div className="text-[18px] font-semibold">Новые креативы</div>
        <label className="mt-5 block text-[13px] font-medium">Повод</label>
        <input
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          placeholder="Необязательно"
          className="mt-1.5 h-11 w-full rounded-xl border border-line px-3.5 text-[14.5px] outline-none focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {IDEAS.map((p) => (
            <button key={p} onClick={() => setTheme(p)} className="rounded-full bg-line-2 px-2.5 py-1 text-[12px] text-ink-2 hover:bg-brand-soft hover:text-brand cursor-pointer">
              {p}
            </button>
          ))}
        </div>
        <label className="mt-5 block text-[13px] font-medium">Тон</label>
        <div className="mt-1.5 flex gap-2">
          {TONES.map((t) => (
            <button
              key={t}
              onClick={() => setTone(t)}
              className={cn("rounded-xl border px-3 py-2 text-[13px] cursor-pointer", tone === t ? "border-brand bg-brand-50 text-brand" : "border-line hover:bg-canvas")}
            >
              {t}
            </button>
          ))}
        </div>
        {error && <div className="mt-4 text-[13px] text-bad">{error}</div>}
        <div className="mt-7 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button variant="ai" icon={<Wand2 className="size-4" />} onClick={run}>
            Сгенерировать
          </Button>
        </div>
      </div>
    );

  if (phase === "loading")
    return (
      <div className="p-7">
        <div className="shimmer text-[15px] font-semibold">Пишу креативы…</div>
        <div className="mt-5 grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="overflow-hidden rounded-xl border border-line">
              <div className="skeleton aspect-[4/3]" />
              <div className="space-y-1.5 p-3">
                <div className="skeleton h-3 w-full rounded" />
                <div className="skeleton h-3 w-2/3 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );

  return (
    <div className="p-7">
      <div className="text-[18px] font-semibold">Готово</div>
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {items.map((c, i) => (
          <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12 }}>
            <CreativeCard c={c} />
          </motion.div>
        ))}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={run}>
          Ещё варианты
        </Button>
        <Button
          variant="ai"
          onClick={() => {
            s.addCreatives(items.map((c) => ({ ...c, status: s.launched ? "review" : "draft" })));
            s.toast({ tone: "success", title: s.launched ? "Отправлены на проверку" : "Добавлены" });
            onClose();
          }}
        >
          {s.launched ? "Запустить" : "Добавить"}
        </Button>
      </div>
    </div>
  );
}
