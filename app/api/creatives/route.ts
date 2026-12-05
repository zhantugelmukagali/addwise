import { aiEnabled, completeJSON } from "@/lib/ai";
import { CHANNEL_IDS, DEFAULT_PROFILE, FORMATS, type ChannelId, type CreativeFormat, type Profile, type Strategy } from "@/lib/data";
import { fallbackCreatives, fallbackSeries } from "@/lib/fallback";
import { cleanCreatives, creativesPrompt } from "@/lib/prompts";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    profile?: Profile;
    strategy?: Strategy | null;
    theme?: string;
    tone?: string;
    channel?: string;
    format?: string;
    count?: number;
  };
  const profile = { ...DEFAULT_PROFILE, ...body.profile };
  const theme = String(body.theme ?? "").slice(0, 160);
  const channel = CHANNEL_IDS.includes(body.channel as ChannelId) ? (body.channel as ChannelId) : undefined;
  const format = body.format && body.format in FORMATS ? (body.format as CreativeFormat) : undefined;
  const count = Math.max(1, Math.min(20, Number(body.count) || 0)) || undefined;
  const series = channel && count;
  const fb = series ? fallbackSeries(profile, channel, count, theme) : fallbackCreatives(profile, theme);

  if (!aiEnabled()) {
    await new Promise((r) => setTimeout(r, 1500));
    return Response.json({ creatives: fb, ai: false });
  }
  try {
    const raw = await completeJSON<{ creatives?: unknown }>(
      creativesPrompt(profile, body.strategy ?? null, theme, String(body.tone ?? "").slice(0, 60), { channel, format, count }),
      0.9,
    );
    return Response.json({ creatives: cleanCreatives(raw.creatives, fb, series ? count : 3), ai: true });
  } catch (e) {
    console.error("[creatives]", e);
    return Response.json({ error: "Не удалось сгенерировать креативы. Попробуйте ещё раз." }, { status: 502 });
  }
}
