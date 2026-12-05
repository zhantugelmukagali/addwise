"use client";

import { nextImage, type AudiencePack, type ChannelId, type CompetitorReport, type Creative, type CreativeFormat, type Profile, type Strategy } from "./data";
import type { ChatContext, RawCreative } from "./prompts";

export type Block =
  | { type: "text"; text: string }
  | { type: "allocation"; budget: number; alloc: Record<ChannelId, number>; prevBudget: number; prevAlloc: Record<ChannelId, number>; applied?: boolean }
  | { type: "creatives"; items: Creative[]; saved?: boolean }
  | { type: "preview"; items: Creative[]; saved?: boolean }
  | { type: "job"; jobId: string; channel: ChannelId; format: CreativeFormat; count: number; brief: string; cost: number }
  | { type: "table"; title: string; columns: string[]; rows: string[][] }
  | { type: "report" }
  | { type: "suggest"; items: string[] };

export interface ChatMessage {
  id: string;
  role: "user" | "ai";
  blocks: Block[];
  error?: boolean;
}

let cid = 0;
export function toCreatives(raw: RawCreative[]): Creative[] {
  const stamp = Date.now().toString(36);
  return raw.map((r) => ({ ...r, id: `cr-${stamp}-${cid++}`, image: nextImage(), status: "draft" }));
}

export function buildContext(s: {
  profile: Profile;
  budget: number;
  allocation: Record<ChannelId, number>;
  strategy: Strategy | null;
  launched: boolean;
  creatives: Creative[];
  credits: number;
  audience?: AudiencePack | null;
  competitors?: CompetitorReport | null;
}): ChatContext {
  const research = [
    ...(s.audience?.personas ?? []).map((p) => `Портрет: ${p.name}. Возражения: ${p.objections.join("; ")}. Цепляет: ${p.hooks.join("; ")}.`),
    ...(s.competitors?.competitors ?? []).slice(0, 7).map((c) => `Конкурент: ${c.name} (${c.format}), оффер: ${c.offer}, цена: ${c.price}.`),
    ...(s.competitors?.advantages ?? []).map((a) => `Наше преимущество: ${a.title}.`),
  ].join("\n");
  return {
    profile: s.profile,
    budget: s.budget,
    allocation: s.allocation,
    strategy: s.strategy,
    launched: s.launched,
    creatives: s.creatives.length,
    credits: s.credits,
    research: research || undefined,
    today: new Date().toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }),
  };
}

/** Сообщения для LLM: текст плюс короткие пометки о показанных карточках. */
export function toApiMessages(chat: ChatMessage[]) {
  return chat
    .filter((m) => !m.error)
    .map((m) => {
      const parts = m.blocks.map((b) => {
        if (b.type === "text") return b.text;
        if (b.type === "allocation") return `[Показал медиаплан на ${b.budget} ₸${b.applied ? ", владелец применил" : ""}]`;
        if (b.type === "creatives" || b.type === "preview") return `[Показал превью: ${b.items.map((c) => `«${c.headline}»`).join(", ")}${b.saved ? ", владелец сохранил" : ""}]`;
        if (b.type === "job") return `[Поставил задачу на генерацию: ${b.count} шт., ${b.cost} кредитов]`;
        if (b.type === "table") return `[Показал таблицу «${b.title}»]`;
        if (b.type === "report") return "[Показал пример еженедельного отчёта]";
        return "";
      });
      return { role: m.role === "user" ? ("user" as const) : ("assistant" as const), content: parts.filter(Boolean).join("\n") };
    })
    .filter((m) => m.content);
}

export type StreamEvent = { type: "text"; delta: string } | { type: "tool"; name: string; args: unknown } | { type: "error"; message: string } | { type: "done" };

export async function streamDirector(body: unknown, onEvent: (e: StreamEvent) => void, signal?: AbortSignal) {
  const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line) onEvent(JSON.parse(line) as StreamEvent);
    }
  }
}

export async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `HTTP ${res.status}`);
  return data as T;
}
