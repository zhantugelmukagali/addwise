import { aiEnabled, completeJSON } from "@/lib/ai";
import { DEFAULT_PROFILE, type Profile, type Strategy } from "@/lib/data";
import { fallbackAudience } from "@/lib/fallback";
import { audiencePrompt, cleanAudience } from "@/lib/research";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { profile?: Profile; strategy?: Strategy | null };
  const profile = { ...DEFAULT_PROFILE, ...body.profile };
  const fb = fallbackAudience(profile);
  if (!aiEnabled()) {
    await new Promise((r) => setTimeout(r, 1800));
    return Response.json({ audience: fb, ai: false });
  }
  try {
    const raw = await completeJSON(audiencePrompt(profile, body.strategy ?? null), 0.7);
    return Response.json({ audience: cleanAudience(raw, fb), ai: true });
  } catch (e) {
    console.error("[audience]", e);
    return Response.json({ error: "Не удалось разобрать аудиторию. Попробуйте ещё раз." }, { status: 502 });
  }
}
