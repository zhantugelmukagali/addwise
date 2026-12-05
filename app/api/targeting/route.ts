import { aiEnabled, completeJSON } from "@/lib/ai";
import { DEFAULT_PROFILE, type Profile, type Strategy } from "@/lib/data";
import { fallbackTarget } from "@/lib/fallback";
import { cleanTarget, targetPrompt } from "@/lib/research";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { profile?: Profile; strategy?: Strategy | null; budgets?: { meta: number; tiktok: number } };
  const profile = { ...DEFAULT_PROFILE, ...body.profile };
  const budgets = { meta: Number(body.budgets?.meta) || 0, tiktok: Number(body.budgets?.tiktok) || 0 };
  const fb = fallbackTarget(profile);
  if (!aiEnabled()) {
    await new Promise((r) => setTimeout(r, 2000));
    return Response.json({ plan: { ...fb, updatedAt: Date.now() } });
  }
  try {
    const raw = await completeJSON(targetPrompt(profile, body.strategy ?? null, budgets), 0.5);
    return Response.json({ plan: { ...cleanTarget(raw, fb), updatedAt: Date.now() } });
  } catch (e) {
    console.error("[targeting]", e);
    return Response.json({ error: "Не удалось собрать таргет. Попробуйте ещё раз." }, { status: 502 });
  }
}
