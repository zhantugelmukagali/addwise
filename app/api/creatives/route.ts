import { aiEnabled, completeJSON } from "@/lib/ai";
import { DEFAULT_PROFILE, type Profile, type Strategy } from "@/lib/data";
import { fallbackCreatives } from "@/lib/fallback";
import { cleanCreatives, creativesPrompt } from "@/lib/prompts";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { profile?: Profile; strategy?: Strategy | null; theme?: string; tone?: string };
  const profile = { ...DEFAULT_PROFILE, ...body.profile };
  const theme = String(body.theme ?? "").slice(0, 120);
  const fb = fallbackCreatives(profile, theme);

  if (!aiEnabled()) {
    await new Promise((r) => setTimeout(r, 2200));
    return Response.json({ creatives: fb, ai: false });
  }
  try {
    const raw = await completeJSON<{ creatives?: unknown }>(creativesPrompt(profile, body.strategy ?? null, theme, String(body.tone ?? "").slice(0, 60)), 0.9);
    return Response.json({ creatives: cleanCreatives(raw.creatives, fb), ai: true });
  } catch (e) {
    console.error("[creatives]", e);
    return Response.json({ error: "Не получилось сгенерировать креативы. Попробуйте ещё раз." }, { status: 502 });
  }
}
