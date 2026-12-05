"use client";

import { Bookmark, Heart, Home, MessageCircle, Music2, PlusSquare, Search, Send, Share2, User } from "lucide-react";
import type { Creative } from "@/lib/data";
import { useStore } from "@/lib/store";
import { initials } from "./ui";

/** Мокап телефона с объявлением в интерфейсе площадки. */
export function PhoneMock({ c, width = 236 }: { c: Creative; width?: number }) {
  const scale = width / 236;
  return (
    <div style={{ width, height: 500 * scale }} className="shrink-0">
      <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: 236 }}>
        <div className="relative h-[500px] w-[236px] rounded-[36px] bg-[#0b1220] p-[7px] shadow-[0_18px_40px_-16px_rgba(10,22,72,.45)]">
          <div className="relative h-full w-full overflow-hidden rounded-[30px] bg-white">
            <Screen c={c} />
            <div className="pointer-events-none absolute left-1/2 top-[7px] h-[18px] w-[70px] -translate-x-1/2 rounded-full bg-[#0b1220]" />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBar({ dark }: { dark?: boolean }) {
  return (
    <div className={`flex h-[30px] items-center justify-between px-5 pt-1 text-[10px] font-semibold ${dark ? "text-white" : "text-ink"}`}>
      <span>9:41</span>
      <span className="flex items-center gap-1">
        <span className="flex items-end gap-[1.5px]">
          {[3, 5, 7, 9].map((h) => (
            <span key={h} className={`w-[2.5px] rounded-sm ${dark ? "bg-white" : "bg-ink"}`} style={{ height: h }} />
          ))}
        </span>
        <span className={`ml-1 h-[9px] w-[18px] rounded-[3px] border ${dark ? "border-white" : "border-ink"} p-[1px]`}>
          <span className={`block h-full w-3/4 rounded-[1px] ${dark ? "bg-white" : "bg-ink"}`} />
        </span>
      </span>
    </div>
  );
}

function Avatar({ name, size = 26 }: { name: string; size?: number }) {
  return (
    <div className="grid shrink-0 place-items-center rounded-full bg-ink font-bold text-white ring-2 ring-white" style={{ width: size, height: size, fontSize: size * 0.34 }}>
      {initials(name)}
    </div>
  );
}

function Screen({ c }: { c: Creative }) {
  const { profile } = useStore();
  const name = profile.name;
  const handle = name.toLowerCase().replace(/\s+/g, "");
  const format = c.format ?? (c.channel === "google" ? "search" : c.channel === "tiktok" ? "reels" : "post");

  // Instagram: сторис и рилс
  if (c.channel === "meta" && (format === "story" || format === "reels"))
    return (
      <div className="absolute inset-0 bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/70" />
        <div className="relative">
          <StatusBar dark />
          <div className="flex gap-1 px-3">
            <div className="h-[2.5px] flex-1 rounded-full bg-white" />
            <div className="h-[2.5px] flex-1 rounded-full bg-white/40" />
            <div className="h-[2.5px] flex-1 rounded-full bg-white/40" />
          </div>
          <div className="mt-2 flex items-center gap-2 px-3 text-white">
            <Avatar name={name} size={24} />
            <div className="leading-tight">
              <div className="text-[11px] font-semibold">{handle}</div>
              <div className="text-[9.5px] opacity-80">Реклама</div>
            </div>
          </div>
        </div>
        <div className="absolute inset-x-4 top-[42%] -translate-y-1/2 text-center text-white">
          <div className="text-[18px] font-bold leading-tight [text-shadow:0_2px_12px_rgba(0,0,0,.45)]">{c.headline}</div>
          {c.text && <div className="mt-2 line-clamp-3 text-[11.5px] leading-snug opacity-90 [text-shadow:0_1px_8px_rgba(0,0,0,.5)]">{c.text}</div>}
        </div>
        <div className="absolute inset-x-0 bottom-5 flex flex-col items-center text-white">
          <span className="text-[14px] leading-none">⌃</span>
          <span className="mt-1 rounded-full bg-white px-4 py-1.5 text-[11.5px] font-semibold text-ink">{c.cta}</span>
        </div>
      </div>
    );

  // Instagram: пост в ленте
  if (c.channel === "meta")
    return (
      <div className="flex h-full flex-col">
        <StatusBar />
        <div className="flex items-center justify-between border-b border-line-2 px-3 pb-2">
          <span className="text-[15px] font-semibold tracking-tight">Лента</span>
          <span className="flex gap-2.5">
            <Heart className="size-4" />
            <Send className="size-4" />
          </span>
        </div>
        <div className="flex items-center gap-2 px-2.5 py-2">
          <Avatar name={name} size={24} />
          <div className="leading-tight">
            <div className="text-[11px] font-semibold">{handle}</div>
            <div className="text-[9.5px] text-muted">Реклама</div>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.image} alt="" className="aspect-square w-full object-cover" />
        <div className="flex items-center justify-between bg-[#eef2ff] px-2.5 py-2 text-[11px] font-semibold text-[#2563eb]">
          {c.cta}
          <span>›</span>
        </div>
        <div className="flex items-center gap-3 px-2.5 pt-2">
          <Heart className="size-[15px]" />
          <MessageCircle className="size-[15px]" />
          <Send className="size-[15px]" />
          <Bookmark className="ml-auto size-[15px]" />
        </div>
        <div className="line-clamp-3 px-2.5 pt-1.5 text-[10.5px] leading-snug">
          <span className="font-semibold">{handle} </span>
          {c.headline}. {c.text}
        </div>
        <div className="mt-auto flex justify-around border-t border-line-2 py-2.5 text-ink">
          <Home className="size-4" />
          <Search className="size-4" />
          <PlusSquare className="size-4" />
          <User className="size-4" />
        </div>
      </div>
    );

  // Google: мобильная выдача
  if (c.channel === "google")
    return (
      <div className="flex h-full flex-col bg-white">
        <StatusBar />
        <div className="px-3">
          <div className="flex items-center gap-2 rounded-full bg-line-2 px-3 py-2 text-[10.5px] text-ink-2">
            <Search className="size-3 text-muted" />
            <span className="truncate">курсы программирования {profile.city.toLowerCase()}</span>
          </div>
          <div className="mt-2 flex gap-3 border-b border-line-2 pb-1.5 text-[10px] text-muted">
            <span className="border-b-2 border-ink pb-1 font-medium text-ink">Все</span>
            <span>Карты</span>
            <span>Картинки</span>
            <span>Видео</span>
          </div>
        </div>
        <div className="px-3 pt-3">
          <div className="text-[9.5px] font-semibold">Спонсорская реклама</div>
          <div className="mt-1.5 flex items-center gap-1.5">
            <div className="grid size-5 place-items-center rounded-full bg-line-2 text-[7px] font-bold">{initials(name)}</div>
            <div className="leading-tight">
              <div className="text-[10px]">{name}</div>
              <div className="text-[9px] text-muted">{handle}.kz</div>
            </div>
          </div>
          <div className="mt-1.5 text-[13px] leading-snug text-[#1a0dab]">{c.headline}</div>
          <div className="mt-1 line-clamp-3 text-[10.5px] leading-snug text-ink-2">{c.text}</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {["Расписание", "Цены", c.cta].map((x) => (
              <span key={x} className="rounded-full border border-line px-2 py-0.5 text-[9.5px] text-[#1a0dab]">
                {x}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-4 space-y-4 border-t border-line-2 px-3 pt-3 opacity-50">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-1.5">
              <div className="h-2 w-1/3 rounded bg-line" />
              <div className="h-2.5 w-4/5 rounded bg-line" />
              <div className="h-2 w-full rounded bg-line-2" />
              <div className="h-2 w-2/3 rounded bg-line-2" />
            </div>
          ))}
        </div>
      </div>
    );

  // TikTok
  return (
    <div className="absolute inset-0 bg-black">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={c.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/75" />
      <div className="relative">
        <StatusBar dark />
        <div className="flex justify-center gap-4 text-[11px] font-semibold text-white/70">
          <span>Подписки</span>
          <span className="border-b-2 border-white pb-0.5 text-white">Рекомендации</span>
        </div>
      </div>
      <div className="absolute bottom-24 right-2 flex flex-col items-center gap-3.5 text-white">
        <Avatar name={name} size={28} />
        <Heart className="size-5" fill="white" />
        <MessageCircle className="size-5" />
        <Share2 className="size-5" />
      </div>
      <div className="absolute inset-x-2.5 bottom-3 text-white">
        <div className="pr-10">
          <div className="text-[11px] font-semibold">@{handle}</div>
          <div className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug">{c.headline}</div>
          <div className="mt-1 flex items-center gap-1 text-[9px] opacity-80">
            <Music2 className="size-2.5" /> Реклама
          </div>
        </div>
        <div className="mt-2 rounded-md bg-[#fe2c55] py-1.5 text-center text-[11px] font-semibold">{c.cta}</div>
      </div>
    </div>
  );
}
