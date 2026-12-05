import { aiEnabled, ndjson, streamChat, type Msg } from "@/lib/ai";
import { fallbackChat } from "@/lib/fallback";
import { CHAT_TOOLS, chatSystem, type ChatContext } from "@/lib/prompts";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json()) as { messages: Msg[]; context: ChatContext };
  const history = (body.messages ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-16)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  const last = history.filter((m) => m.role === "user").pop()?.content ?? "";

  if (!aiEnabled()) return ndjson(fallbackChat(last, body.context));

  const messages: Msg[] = [{ role: "system", content: chatSystem(body.context) }, ...history];
  return ndjson(streamChat(messages, CHAT_TOOLS, req.signal));
}
