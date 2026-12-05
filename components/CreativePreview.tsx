"use client";

import { Bookmark, Heart, MessageCircle, MoreHorizontal, Music2, Send, Share2, Trash2 } from "lucide-react";
import { useState } from "react";
import { CH, type Creative } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Badge, Button, ChannelMark, initials, Modal, STATUS_META } from "./ui";

export function CreativePreview({
  c,
  onClose,
  onSave,
  onDelete,
}: {
  c: Creative | null;
  onClose: () => void;
  onSave: (c: Creative) => void;
  onDelete: (c: Creative) => void;
}) {
  return (
    <Modal open={!!c} onClose={onClose} width={900}>
      {c && <Editor key={c.id} c={c} onSave={onSave} onDelete={onDelete} />}
    </Modal>
  );
}

function Editor({ c, onSave, onDelete }: { c: Creative; onSave: (c: Creative) => void; onDelete: (c: Creative) => void }) {
  const [d, setD] = useState(c);
  const editable = c.status === "draft";
  const dirty = d.headline !== c.headline || d.text !== c.text || d.cta !== c.cta;
  return (
    <div className="grid md:grid-cols-[1fr_340px]">
      <div className="grid min-h-[520px] place-items-center bg-canvas p-8">
        <Placement c={d} />
      </div>
      <div className="flex flex-col border-l border-line p-6">
        <div className="flex items-center gap-2 pr-8">
          <ChannelMark id={c.channel} size={24} />
          <span className="text-[13px] font-medium">{CH[c.channel].name}</span>
          <Badge tone={STATUS_META[c.status].tone} dot className="ml-auto">
            {STATUS_META[c.status].label}
          </Badge>
        </div>
        <Field label="Заголовок" value={d.headline} rows={2} disabled={!editable} onChange={(v) => setD({ ...d, headline: v })} />
        <Field label="Текст" value={d.text} rows={4} disabled={!editable} onChange={(v) => setD({ ...d, text: v })} />
        <Field label="Кнопка" value={d.cta} rows={1} disabled={!editable} onChange={(v) => setD({ ...d, cta: v })} />
        {editable && (
          <div className="mt-auto flex gap-2 pt-6">
            <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => onDelete(c)}>
              Удалить
            </Button>
            <Button variant="primary" className="flex-1" disabled={!dirty} onClick={() => onSave(d)}>
              Сохранить
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, value, rows, disabled, onChange }: { label: string; value: string; rows: number; disabled: boolean; onChange: (v: string) => void }) {
  return (
    <label className="mt-4 block">
      <div className="mb-1 text-[12px] text-muted">{label}</div>
      <textarea
        value={value}
        rows={rows}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-none rounded-lg border border-line px-3 py-2 text-[13.5px] leading-snug outline-none focus:border-brand/50 focus:ring-4 focus:ring-brand/10 disabled:border-transparent disabled:bg-canvas disabled:text-ink-2"
      />
    </label>
  );
}

function Avatar({ name }: { name: string }) {
  return <div className="grid size-8 place-items-center rounded-full bg-ink text-[10px] font-bold text-white ring-2 ring-white">{initials(name)}</div>;
}

export function Placement({ c }: { c: Creative }) {
  const { profile } = useStore();
  const name = profile.name;
  const handle = name.toLowerCase().replace(/\s+/g, "");
  const format = c.format ?? (c.channel === "google" ? "search" : c.channel === "tiktok" ? "reels" : "post");

  if (c.channel === "meta" && (format === "story" || format === "reels"))
    return (
      <div className="relative aspect-[9/16] w-[260px] overflow-hidden rounded-[24px] bg-black shadow-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/70" />
        <div className="absolute inset-x-2.5 top-2.5 flex gap-1">
          <div className="h-[3px] flex-1 rounded-full bg-white" />
          <div className="h-[3px] flex-1 rounded-full bg-white/40" />
          <div className="h-[3px] flex-1 rounded-full bg-white/40" />
        </div>
        <div className="absolute inset-x-3 top-5 flex items-center gap-2 text-white">
          <Avatar name={name} />
          <div className="leading-tight">
            <div className="text-[12.5px] font-semibold">{handle}</div>
            <div className="text-[10.5px] opacity-80">Реклама</div>
          </div>
        </div>
        <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 text-center text-white">
          <div className="text-[19px] font-bold leading-tight [text-shadow:0_2px_12px_rgba(0,0,0,.45)]">{c.headline}</div>
          {c.text && <div className="mt-2 text-[12.5px] leading-snug opacity-90 [text-shadow:0_1px_8px_rgba(0,0,0,.5)]">{c.text}</div>}
        </div>
        <div className="absolute inset-x-0 bottom-4 flex flex-col items-center text-white">
          <span className="text-[16px] leading-none">⌃</span>
          <span className="mt-1 rounded-full bg-white px-4 py-1.5 text-[12.5px] font-semibold text-ink">{c.cta}</span>
        </div>
      </div>
    );

  if (c.channel === "meta")
    return (
      <div className="w-[330px] overflow-hidden rounded-[22px] border border-line bg-white shadow-xl">
        <div className="flex items-center gap-2.5 px-3 py-2.5">
          <Avatar name={name} />
          <div className="flex-1 leading-tight">
            <div className="text-[13px] font-semibold">{handle}</div>
            <div className="text-[11px] text-muted">Реклама</div>
          </div>
          <MoreHorizontal className="size-4" />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.image} alt="" className="aspect-square w-full object-cover" />
        <div className="flex items-center justify-between bg-[#eef2ff] px-3 py-2.5 text-[13px] font-semibold text-[#2563eb]">
          {c.cta}
          <span>›</span>
        </div>
        <div className="flex items-center gap-3.5 px-3 pt-2.5">
          <Heart className="size-5" />
          <MessageCircle className="size-5" />
          <Send className="size-5" />
          <Bookmark className="ml-auto size-5" />
        </div>
        <div className="px-3 pb-3 pt-2 text-[12.5px] leading-snug">
          <span className="font-semibold">{handle} </span>
          {c.headline}. {c.text}
        </div>
      </div>
    );

  if (c.channel === "google")
    return (
      <div className="w-[480px] rounded-2xl border border-line bg-white p-5 shadow-xl">
        <div className="mb-4 rounded-full border border-line px-4 py-2 text-[13px] text-ink-2">курсы программирования для детей {profile.city.toLowerCase()}</div>
        <div className="text-[12px] font-semibold">Спонсорская реклама</div>
        <div className="mt-2 flex items-center gap-2">
          <div className="grid size-7 place-items-center rounded-full bg-line-2 text-[9px] font-bold">{initials(name)}</div>
          <div className="leading-tight">
            <div className="text-[13px]">{name}</div>
            <div className="text-[12px] text-muted">https://{handle}.kz</div>
          </div>
        </div>
        <div className="mt-2 text-[19px] leading-snug text-[#1a0dab]">{c.headline}</div>
        <div className="mt-1 text-[13.5px] leading-snug text-ink-2">{c.text}</div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13.5px] text-[#1a0dab]">
          <span>Расписание</span>
          <span>Цены</span>
          <span>{c.cta}</span>
        </div>
      </div>
    );

  return (
    <div className="relative aspect-[9/16] w-[260px] overflow-hidden rounded-[24px] bg-black shadow-xl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={c.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/75" />
      <div className="absolute bottom-24 right-2.5 flex flex-col items-center gap-4 text-white">
        <Avatar name={name} />
        <Heart className="size-6" fill="white" />
        <MessageCircle className="size-6" />
        <Share2 className="size-6" />
      </div>
      <div className="absolute inset-x-3 bottom-3 text-white">
        <div className="pr-12">
          <div className="text-[13px] font-semibold">{handle}</div>
          <div className="mt-1 text-[12.5px] leading-snug">{c.headline}</div>
          <div className="mt-1 flex items-center gap-1 text-[11px] opacity-80">
            <Music2 className="size-3" /> Реклама
          </div>
        </div>
        <div className="mt-2.5 rounded-md bg-[#fe2c55] py-2 text-center text-[13px] font-semibold">{c.cta}</div>
      </div>
    </div>
  );
}

/** Уменьшенный мокап для ленты чата. */
export function MiniPlacement({ c, scale = 0.62 }: { c: Creative; scale?: number }) {
  const fmt = c.format ?? (c.channel === "google" ? "search" : c.channel === "tiktok" ? "reels" : "post");
  const w = c.channel === "google" ? 480 : fmt === "story" || fmt === "reels" || c.channel === "tiktok" ? 260 : 330;
  const h = c.channel === "google" ? 250 : fmt === "story" || fmt === "reels" || c.channel === "tiktok" ? Math.round((w * 16) / 9) : 520;
  return (
    <div style={{ width: w * scale, height: h * scale }} className="shrink-0">
      <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: w }}>
        <Placement c={c} />
      </div>
    </div>
  );
}
