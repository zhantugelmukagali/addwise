"use client";

import { motion } from "motion/react";
import { Check, Rocket, Sparkles, Wand2 } from "lucide-react";
import { useState } from "react";
import { CreativeCard } from "@/components/blocks";
import { CreativePreview } from "@/components/CreativePreview";
import { ThinkingSteps } from "@/components/Thinking";
import { Badge, Button, ChannelMark, Modal, PageHeader } from "@/components/ui";
import { CH, CHANNELS, type ChannelId, type Creative } from "@/lib/data";
import { makeCreatives } from "@/lib/director";
import { cn } from "@/lib/format";
import { useStore } from "@/lib/store";

export default function CreativesPage() {
  const s = useStore();
  const [tab, setTab] = useState<ChannelId | "all">("all");
  const [open, setOpen] = useState<Creative | null>(null);
  const [gen, setGen] = useState(false);
  const [seed, setSeed] = useState<string>("Зимний интенсив на каникулах");

  const list = s.creatives.filter((c) => tab === "all" || c.channel === tab);
  const live = s.creatives.filter((c) => ["best", "active", "test"].includes(c.status)).length;

  const toggle = (c: Creative) => {
    if (c.status === "paused" || c.status === "draft") {
      s.updateCreative(c.id, { status: "moderation" });
      setOpen({ ...c, status: "moderation" });
      s.toast({ tone: "info", title: "Отправлено на модерацию", body: `${CH[c.channel].short} обычно проверяет за 10–30 минут.` });
      setTimeout(() => s.updateCreative(c.id, { status: "active" }), 8000);
    } else {
      s.updateCreative(c.id, { status: "paused" });
      setOpen({ ...c, status: "paused" });
      s.toast({ tone: "info", title: "Креатив остановлен", body: "Бюджет перераспределён на остальные объявления канала." });
    }
  };

  return (
    <>
      <PageHeader
        title="Креативы"
        subtitle={`${s.creatives.length} креативов · ${live} в работе · AI меняет выгоревшие автоматически`}
        actions={
          <Button
            variant="ai"
            icon={<Wand2 className="size-4" />}
            onClick={() => {
              setSeed("Зимний интенсив на каникулах");
              setGen(true);
            }}
          >
            Сгенерировать креативы
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap gap-1.5">
        {(["all", ...CHANNELS.map((c) => c.id)] as (ChannelId | "all")[]).map((id) => {
          const count = id === "all" ? s.creatives.length : s.creatives.filter((c) => c.channel === id).length;
          return (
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
              <span className={cn("text-[11.5px]", tab === id ? "text-white/60" : "text-faint")}>{count}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((c) => (
          <CreativeCard key={c.id} c={c} onOpen={() => setOpen(c)} />
        ))}
      </div>

      <CreativePreview
        c={open}
        onClose={() => setOpen(null)}
        onToggle={toggle}
        onVariants={(c) => {
          setOpen(null);
          setSeed(c.headline);
          setGen(true);
        }}
      />

      <GenerateModal open={gen} seed={seed} onClose={() => setGen(false)} />
    </>
  );
}

function GenerateModal({ open, seed, onClose }: { open: boolean; seed: string; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} width={860}>
      {open && <GenerateFlow seed={seed} onClose={onClose} />}
    </Modal>
  );
}

function GenerateFlow({ seed, onClose }: { seed: string; onClose: () => void }) {
  const s = useStore();
  const [theme, setTheme] = useState(seed);
  const [tone, setTone] = useState("Дружелюбно и конкретно");
  const [phase, setPhase] = useState<"brief" | "thinking" | "result">("brief");
  const [items, setItems] = useState<Creative[]>([]);
  const [launching, setLaunching] = useState(false);

  if (phase === "brief")
    return (
      <div className="p-7">
        <div className="flex items-center gap-2 text-[18px] font-semibold">
          <Sparkles className="size-5 text-brand" /> Новые креативы
        </div>
        <div className="mt-1 text-[13px] text-muted">Опишите идею в двух словах. Остальное AI возьмёт из стратегии и лучших объявлений TeenDev.</div>

        <label className="mt-6 block text-[13px] font-medium">Тема или повод</label>
        <input
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          className="mt-1.5 h-11 w-full rounded-xl border border-line px-3.5 text-[14.5px] outline-none focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {["Зимний интенсив на каникулах", "Новогодняя скидка 20%", "Набор в группу робототехники", "Отзывы родителей"].map((p) => (
            <button key={p} onClick={() => setTheme(p)} className="rounded-full bg-line-2 px-2.5 py-1 text-[12px] text-ink-2 hover:bg-brand-soft hover:text-brand cursor-pointer">
              {p}
            </button>
          ))}
        </div>

        <label className="mt-5 block text-[13px] font-medium">Тон</label>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {["Дружелюбно и конкретно", "Для подростков, с юмором", "Строго, для родителей"].map((t) => (
            <button
              key={t}
              onClick={() => setTone(t)}
              className={cn("rounded-xl border px-3 py-2 text-[13px] cursor-pointer", tone === t ? "border-brand bg-brand-50 text-brand" : "border-line hover:bg-canvas")}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-5 rounded-xl bg-canvas p-3.5 text-[12.5px] text-muted">
          AI сделает 3 варианта: <b className="text-ink">Instagram</b>, <b className="text-ink">TikTok</b> и <b className="text-ink">Google Поиск</b>. Каналы выбраны по текущему медиаплану.
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button variant="ai" icon={<Wand2 className="size-4" />} onClick={() => setPhase("thinking")} disabled={!theme.trim()}>
            Сгенерировать
          </Button>
        </div>
      </div>
    );

  if (phase === "thinking")
    return (
      <div className="grid gap-6 p-7 md:grid-cols-[1fr_1.2fr]">
        <div>
          <div className="text-[17px] font-semibold">Создаю креативы</div>
          <div className="mb-5 text-[13px] text-muted">«{theme}»</div>
          <ThinkingSteps
            title="Работаю"
            steps={[
              "Изучаю 5 лучших креативов TeenDev",
              "Смотрю объявления конкурентов в Астане",
              "Пишу заголовки: 12 вариантов, отбираю 3",
              "Подбираю визуал под форматы площадок",
              "Проверяю тексты на правила Meta, TikTok и Google",
              "Считаю прогноз CTR и цены заявки",
            ]}
            stepMs={900}
            onDone={() => {
              setItems(makeCreatives(theme.toLowerCase()));
              setPhase("result");
            }}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="overflow-hidden rounded-xl border border-line">
              <div className="skeleton aspect-[4/5]" />
              <div className="space-y-1.5 p-2.5">
                <div className="skeleton h-2.5 w-full rounded" />
                <div className="skeleton h-2.5 w-2/3 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );

  return (
    <div className="p-7">
      <div className="flex items-center gap-2">
        <div className="text-[17px] font-semibold">3 креатива готовы</div>
        <Badge tone="good">
          <Check className="size-3" /> Прошли проверку правил
        </Badge>
      </div>
      <div className="mt-1 text-[13px] text-muted">Запущу их A/B-тестом против текущих объявлений на 15% бюджета канала. Победителей оставлю через 4–5 дней.</div>
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {items.map((c, i) => (
          <motion.div key={c.id} initial={{ opacity: 0, y: 12, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ delay: i * 0.25, duration: 0.5 }}>
            <CreativeCard c={{ ...c, isNew: false }} />
          </motion.div>
        ))}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={() => setPhase("thinking")}>
          Другие варианты
        </Button>
        <Button
          variant="ai"
          loading={launching}
          icon={<Rocket className="size-4" />}
          onClick={() => {
            setLaunching(true);
            setTimeout(() => {
              s.addCreatives(items.map((c) => ({ ...c, status: "moderation", isNew: true })));
              s.toast({ tone: "success", title: "Креативы отправлены на модерацию", body: "Обычно площадки проверяют за 10–30 минут. A/B-тест стартует автоматически." });
              setTimeout(() => items.forEach((c) => s.updateCreative(c.id, { status: "test" })), 9000);
              onClose();
            }, 1300);
          }}
        >
          Запустить A/B-тест
        </Button>
      </div>
    </div>
  );
}
