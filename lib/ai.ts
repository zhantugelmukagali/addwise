// Только для сервера. Клиент к LLM по OpenAI-совместимому API
// (OpenRouter, OpenAI, Groq, Together, локальные и т.п.).
//
// Переменные окружения:
//   AI_API_KEY   — ключ провайдера (без него работает встроенный сценарный режим)
//   AI_BASE_URL  — по умолчанию Google Gemini (бесплатный ключ в Google AI Studio)
//   AI_MODEL     — по умолчанию gemini-flash-latest
//   AI_REASONING_EFFORT — необязательно: none | low | medium (для моделей с «размышлением»)

export const aiEnabled = () => Boolean(process.env.AI_API_KEY);

const base = () => (process.env.AI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai").replace(/\/$/, "");
const model = () => process.env.AI_MODEL || "gemini-flash-latest";

export interface Msg {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ToolDef {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

function headers() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${process.env.AI_API_KEY}`,
    "HTTP-Referer": "https://addwise.app",
    "X-Title": "Addwise",
  };
}

// Gemini по умолчанию долго «размышляет» перед ответом. Для чата и коротких
// задач это лишнее: просим минимальный уровень, если не задан явно.
function reasoning(): string | null {
  const v = process.env.AI_REASONING_EFFORT;
  if (v === "off" || v === "default") return null;
  if (v) return v;
  return base().includes("generativelanguage.googleapis.com") ? "minimal" : null;
}

async function post(body: Record<string, unknown>, signal?: AbortSignal) {
  const send = (withReasoning: boolean) => {
    const r = withReasoning ? reasoning() : null;
    return fetch(`${base()}/chat/completions`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ model: model(), ...(r ? { reasoning_effort: r } : {}), ...body }),
      signal,
    });
  };
  const res = await send(true);
  // Если модель не поддерживает этот уровень размышления — повторяем без него.
  if (res.status === 400 && reasoning()) return send(false);
  return res;
}

/** Понятная причина ошибки провайдера: её видно в чате и на /api/status. */
export function explainLLMError(status: number, body: string): string {
  const t = body.toLowerCase();
  if (status === 429 || t.includes("quota") || t.includes("resource_exhausted"))
    return "Лимит бесплатного ключа Gemini исчерпан. Подождите минуту или поставьте ключ с оплатой.";
  if (status === 401 || status === 403 || t.includes("api key not valid") || t.includes("api_key_invalid") || t.includes("permission"))
    return "Ключ AI_API_KEY не подходит: его перевыпустили или удалили. Обновите ключ в Vercel и сделайте Redeploy.";
  if (status === 404 || t.includes("not found")) return "Модель не найдена. Проверьте AI_MODEL в Vercel.";
  if (status >= 500) return "Сервис Gemini сейчас не отвечает. Попробуйте ещё раз через минуту.";
  return `Ошибка модели (${status}).`;
}

/** Запрос, который должен вернуть JSON-объект. */
export async function completeJSON<T>(messages: Msg[], temperature = 0.7, timeoutMs = 50_000): Promise<T> {
  // Vercel обрывает функцию по maxDuration (60 с) с ошибкой 504. Останавливаемся раньше,
  // чтобы маршрут успел вернуть понятную ошибку или запасной вариант.
  const signal = AbortSignal.timeout(timeoutMs);
  let res = await post({ messages, temperature, response_format: { type: "json_object" } }, signal);
  // некоторые провайдеры не поддерживают response_format
  if (res.status === 400) res = await post({ messages, temperature }, signal);
  if (!res.ok) {
    const text = await res.text();
    console.error("[llm]", res.status, text.slice(0, 500));
    throw new Error(explainLLMError(res.status, text));
  }
  const data = await res.json();
  const text: string = data?.choices?.[0]?.message?.content ?? "";
  return parseJSON<T>(text);
}

export function parseJSON<T>(text: string): T {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("LLM вернул не JSON");
  return JSON.parse(text.slice(start, end + 1)) as T;
}

export type ChatEvent = { type: "text"; delta: string } | { type: "tool"; name: string; args: unknown } | { type: "error"; message: string } | { type: "done" };

/** Стриминг ответа с инструментами. Отдаёт события по одному. */
export async function* streamChat(messages: Msg[], tools: ToolDef[], signal?: AbortSignal): AsyncGenerator<ChatEvent> {
  const res = await post(
    {
      messages,
      stream: true,
      temperature: 0.6,
      tools: tools.map((t) => ({ type: "function", function: t })),
    },
    signal,
  );
  if (!res.ok || !res.body) {
    const text = await res.text();
    console.error("[chat]", res.status, text.slice(0, 500));
    yield { type: "error", message: explainLLMError(res.status, text) };
    return;
  }
  const calls: { id?: string; name: string; args: string }[] = [];
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") continue;
      let json: { choices?: { delta?: { content?: string; tool_calls?: { index?: number; id?: string; function?: { name?: string; arguments?: string } }[] } }[] };
      try {
        json = JSON.parse(payload);
      } catch {
        continue;
      }
      const delta = json.choices?.[0]?.delta;
      if (!delta) continue;
      if (delta.content) yield { type: "text", delta: delta.content };
      for (const tc of delta.tool_calls ?? []) {
        // Некоторые провайдеры (Gemini) не передают index: новый id = новый вызов.
        let i = tc.index ?? Math.max(0, calls.length - 1);
        if (tc.index === undefined && tc.id && calls[i]?.id && calls[i].id !== tc.id) i = calls.length;
        calls[i] ??= { id: tc.id, name: "", args: "" };
        if (tc.function?.name) calls[i].name += tc.function.name;
        if (tc.function?.arguments) calls[i].args += tc.function.arguments;
      }
    }
  }
  for (const c of calls) {
    if (!c?.name) continue;
    let args: unknown = {};
    try {
      args = c.args ? JSON.parse(c.args) : {};
    } catch {
      continue;
    }
    yield { type: "tool", name: c.name, args };
  }
  yield { type: "done" };
}

/** Превращает поток событий в NDJSON-ответ. */
export function ndjson(gen: AsyncGenerator<ChatEvent>) {
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async pull(ctrl) {
      try {
        const { value, done } = await gen.next();
        if (done) return ctrl.close();
        ctrl.enqueue(enc.encode(JSON.stringify(value) + "\n"));
      } catch (e) {
        ctrl.enqueue(enc.encode(JSON.stringify({ type: "error", message: String(e) }) + "\n"));
        ctrl.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache" } });
}

/** Короткий живой запрос к модели: работает ли ключ прямо сейчас. */
export async function pingLLM(): Promise<{ ok: boolean; message: string; ms: number }> {
  const t0 = Date.now();
  try {
    const res = await post({ messages: [{ role: "user", content: "Ответь одним словом: ок" }], max_tokens: 5 }, AbortSignal.timeout(20_000));
    const ms = Date.now() - t0;
    if (res.ok) return { ok: true, message: "Модель отвечает.", ms };
    const text = await res.text();
    return { ok: false, message: explainLLMError(res.status, text), ms };
  } catch (e) {
    return { ok: false, message: (e as Error).name === "TimeoutError" ? "Модель не ответила за 20 секунд." : String(e), ms: Date.now() - t0 };
  }
}

/** Можно ли искать в интернете: встроенный поиск Google есть только у Gemini. */
export const searchEnabled = () => aiEnabled() && (base().includes("generativelanguage.googleapis.com") || process.env.AI_SEARCH === "gemini");

/**
 * Запрос к Gemini с поиском Google. Возвращает JSON из ответа и список источников.
 * Используется нативный API Gemini: в OpenAI-совместимом режиме поиска нет.
 */
export async function searchJSON<T>(system: string, user: string): Promise<{ data: T; sources: { title: string; url: string }[] }> {
  const root = base().replace(/\/openai$/, "");
  const res = await fetch(`${root}/models/${model()}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.AI_API_KEY ?? "" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      tools: [{ google_search: {} }],
      generationConfig: { temperature: 0.3 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] }; groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[] } }[];
  };
  const c = json.candidates?.[0];
  const text = (c?.content?.parts ?? []).map((p) => p.text ?? "").join("");
  const seen = new Set<string>();
  const sources = (c?.groundingMetadata?.groundingChunks ?? [])
    .map((g) => ({ title: g.web?.title ?? "", url: g.web?.uri ?? "" }))
    .filter((x) => x.url && !seen.has(x.title || x.url) && seen.add(x.title || x.url))
    .slice(0, 12);
  return { data: parseJSON<T>(text), sources };
}
