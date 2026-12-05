import { aiEnabled, completeJSON } from "@/lib/ai";
import { DEFAULT_PROFILE, type Profile, type Strategy } from "@/lib/data";
import { fallbackCalendar } from "@/lib/fallback";
import { calendarPrompt, cleanCalendar } from "@/lib/research";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { profile?: Profile; strategy?: Strategy | null; from?: string; to?: string };
  const profile = { ...DEFAULT_PROFILE, ...body.profile };
  const from = /^\d{4}-\d{2}-\d{2}$/.test(body.from ?? "") ? body.from! : new Date().toISOString().slice(0, 10);
  const to = /^\d{4}-\d{2}-\d{2}$/.test(body.to ?? "") ? body.to! : from;
  const fb = fallbackCalendar(profile, from, to);
  if (!aiEnabled()) {
    await new Promise((r) => setTimeout(r, 2000));
    return Response.json({ posts: fb });
  }
  try {
    const posts = cleanCalendar(await completeJSON(calendarPrompt(profile, body.strategy ?? null, from, to), 0.7), from, to);
    return Response.json({ posts: posts.length >= 5 ? posts : fb });
  } catch (e) {
    console.error("[calendar]", e);
    return Response.json({ error: "Не удалось составить календарь. Попробуйте ещё раз." }, { status: 502 });
  }
}
