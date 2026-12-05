import { aiEnabled, pingLLM, searchEnabled } from "@/lib/ai";

export const dynamic = "force-dynamic";

// Проверка подключения ИИ: откройте /api/status на сайте.
export async function GET() {
  const base = process.env.AI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai";
  const check = aiEnabled() ? await pingLLM() : null;
  return Response.json({
    ai: aiEnabled(),
    check,
    search: searchEnabled(),
    provider: base.includes("generativelanguage") ? "gemini" : base.replace(/^https?:\/\//, "").split("/")[0],
    model: process.env.AI_MODEL || "gemini-flash-latest",
    hint: aiEnabled() ? check?.message : "Ключ AI_API_KEY не найден. Добавьте его в Vercel → Settings → Environment Variables (Production) и сделайте Redeploy.",
  });
}
