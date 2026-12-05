import { aiEnabled, completeJSON, searchEnabled, searchJSON } from "@/lib/ai";
import { DEFAULT_PROFILE, type Profile } from "@/lib/data";
import { fallbackCompetitors } from "@/lib/fallback";
import { cleanCompetitors, competitorsSystem, competitorsUser } from "@/lib/research";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { profile?: Profile };
  const profile = { ...DEFAULT_PROFILE, ...body.profile };

  if (!aiEnabled()) {
    await new Promise((r) => setTimeout(r, 2500));
    return Response.json({ report: { ...fallbackCompetitors(profile), updatedAt: Date.now() } });
  }
  try {
    if (searchEnabled()) {
      const { data, sources } = await searchJSON(competitorsSystem(), competitorsUser(profile));
      const clean = cleanCompetitors(data);
      if (!clean.competitors.length) throw new Error("Поиск не нашёл конкурентов");
      return Response.json({ report: { ...clean, sources, grounded: true, updatedAt: Date.now() } });
    }
    // Провайдер без веб-поиска: разбор по знаниям модели, помечаем как непроверенный.
    const raw = await completeJSON([
      { role: "system", content: competitorsSystem() + "\nУ тебя нет доступа к интернету: указывай только тех, в ком уверен." },
      { role: "user", content: competitorsUser(profile) },
    ]);
    return Response.json({ report: { ...cleanCompetitors(raw), sources: [], grounded: false, updatedAt: Date.now() } });
  } catch (e) {
    console.error("[competitors]", e);
    return Response.json({ error: "Не удалось собрать конкурентов. Попробуйте ещё раз." }, { status: 502 });
  }
}
