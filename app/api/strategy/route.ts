import { aiEnabled, completeJSON } from "@/lib/ai";
import { DEFAULT_PROFILE, type Profile } from "@/lib/data";
import { fallbackStarterCreatives, fallbackStrategy } from "@/lib/fallback";
import { cleanCreatives, cleanStrategy, strategyPrompt } from "@/lib/prompts";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { profile?: Profile; budget?: number };
  const profile = { ...DEFAULT_PROFILE, ...body.profile };
  const budget = Number(body.budget) || 450_000;
  const fbS = fallbackStrategy(profile);
  const fbC = fallbackStarterCreatives(profile);

  if (!aiEnabled()) {
    await new Promise((r) => setTimeout(r, 2500));
    return Response.json({ strategy: fbS, creatives: fbC, ai: false });
  }
  try {
    const raw = await completeJSON<Record<string, unknown>>(strategyPrompt(profile, budget), 0.7, 45_000);
    return Response.json({ strategy: cleanStrategy(raw, fbS), creatives: cleanCreatives(raw.creatives, fbC, 6), ai: true });
  } catch (e) {
    // Модель не ответила вовремя или вернула мусор. Онбординг не должен падать:
    // отдаём стратегию-заготовку, AI-директор уточнит её позже в чате.
    console.error("[strategy]", e);
    return Response.json({ strategy: fbS, creatives: fbC, ai: false, fallback: true });
  }
}
