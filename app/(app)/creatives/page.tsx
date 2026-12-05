"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { CreativeCard } from "@/components/blocks";
import { CreativePreview } from "@/components/CreativePreview";
import { Button, ChannelMark, Modal, PageHeader } from "@/components/ui";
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
      <PageHeader
        title="Креативы"
        actions={
          <Button variant="primary" icon={<Plus className="size-3.5" />} onClick={() => setGen(true)}>
            Новые креативы
          </Button>
        }
      />

      <div className="mb-5 flex gap-1 border-b border-line">
        {(["all", ...CHANNELS.map((c) => c.id)] as (ChannelId | "all")[]).map((id) => {
          const count = id === "all" ? s.creatives.length : s.creatives.filter((c) => c.channel === id).length;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                "-mb-px flex items-center gap-1.5 border-b-2 px-2.5 pb-2.5 text-[13px] cursor-pointer",
                tab === id ? "border-ink font-medium text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {id !== "all" && <ChannelMark id={id} size={14} />}
              {id === "all" ? "Все" : CH[id].short}
              <span className="text-faint tnum">{count}</span>
            </button>
          );
        })}
      </div>

      {list.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <CreativeCard key={c.id} c={c} onOpen={() => setOpen(c)} />
          ))}
        </div>
      ) : (
        <div className="panel p-10 text-center">
          <div className="text-[14px] font-medium">Здесь пока пусто</div>
          <div className="mt-1 text-[13px] text-muted">Попросите AI написать креативы для этого канала</div>
          <Button className="mt-4" onClick={() => setGen(true)}>
            Новые креативы
          </Button>
        </div>
      )}

      <CreativePreview
        c={open}
        onClose={() => setOpen(null)}
        onSave={(c) => {
          s.updateCreative(c.id, { headline: c.headline, text: c.text, cta: c.cta });
          setOpen(null);
          s.toast({ tone: "success", title: "Креатив сохранён" });
        }}
        onDelete={(c) => {
          s.set({ creatives: s.creatives.filter((x) => x.id !== c.id) });
          setOpen(null);
          s.toast({ tone: "success", title: "Креатив удалён" });
        }}
      />

      <Modal open={gen} onClose={() => setGen(false)} width={760}>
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

  return (
    <div>
      <div className="border-b border-line px-5 py-4">
        <div className="text-[15px] font-semibold">Новые креативы</div>
        <div className="text-[12.5px] text-muted">По одному для Instagram, Google и TikTok</div>
      </div>

      {phase === "brief" && (
        <div className="p-5">
          <label htmlFor="theme" className="text-[13px] font-medium">
            Повод
          </label>
          <input
            id="theme"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            placeholder="Например, набор в зимнюю группу"
            className="mt-1.5 h-9 w-full rounded-md border border-line px-3 text-[14px] outline-none focus:border-[#b9c3d0]"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {IDEAS.map((p) => (
              <button key={p} onClick={() => setTheme(p)} className="rounded border border-line px-2 py-0.5 text-[12px] text-muted hover:text-ink cursor-pointer">
                {p}
              </button>
            ))}
          </div>
          <div className="mt-5 text-[13px] font-medium">Тон</div>
          <div className="mt-1.5 inline-flex rounded-md border border-line p-0.5">
            {TONES.map((t) => (
              <button key={t} onClick={() => setTone(t)} className={cn("rounded px-3 py-1 text-[13px] cursor-pointer", tone === t ? "bg-ink text-white" : "text-muted hover:text-ink")}>
                {t}
              </button>
            ))}
          </div>
          {error && <div className="mt-4 text-[13px] text-bad">{error}</div>}
        </div>
      )}

      {phase === "loading" && (
        <div className="grid grid-cols-3 gap-3 p-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="overflow-hidden rounded-lg border border-line">
              <div className="skeleton aspect-[4/3]" />
              <div className="space-y-1.5 p-3">
                <div className="skeleton h-2.5 w-1/3 rounded" />
                <div className="skeleton h-3 w-full rounded" />
                <div className="skeleton h-3 w-2/3 rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {phase === "result" && (
        <div className="grid gap-3 p-5 sm:grid-cols-3">
          {items.map((c) => (
            <CreativeCard key={c.id} c={c} />
          ))}
        </div>
      )}

      <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
        <Button onClick={onClose}>Отмена</Button>
        {phase === "result" ? (
          <>
            <Button onClick={run}>Другие варианты</Button>
            <Button
              variant="primary"
              onClick={() => {
                s.addCreatives(items.map((c) => ({ ...c, status: s.launched ? "review" : "draft" })));
                s.toast({ tone: "success", title: "Креативы добавлены" });
                onClose();
              }}
            >
              Добавить
            </Button>
          </>
        ) : (
          <Button variant="primary" loading={phase === "loading"} onClick={run}>
            Написать
          </Button>
        )}
      </div>
    </div>
  );
}
