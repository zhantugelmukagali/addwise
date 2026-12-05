import { aiEnabled, completeJSON } from "@/lib/ai";
import { DEFAULT_PROFILE, type Profile } from "@/lib/data";
import { fallbackExplain } from "@/lib/fallback";
import { cleanExplain, explainPrompt, type PairIn } from "@/lib/research";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { profile?: Profile; pairs?: PairIn[] };
  const profile = { ...DEFAULT_PROFILE, ...body.profile };
  const pairs = (body.pairs ?? []).slice(0, 12);
  const fb = fallbackExplain(pairs.length);
  if (!pairs.length) return Response.json({ pairs: [] });
  if (!aiEnabled()) {
    await new Promise((r) => setTimeout(r, 1200));
    return Response.json({ pairs: fb });
  }
  try {
    const out = cleanExplain(await completeJSON(explainPrompt(profile, pairs), 0.6), pairs.length);
    return Response.json({ pairs: out.map((x, i) => ({ hypothesis: x.hypothesis || fb[i].hypothesis, whyA: x.whyA || fb[i].whyA, whyB: x.whyB || fb[i].whyB })) });
  } catch (e) {
    console.error("[explain]", e);
    return Response.json({ pairs: fb });
  }
}
