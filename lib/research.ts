// Промпты и проверка ответов для аудитории и конкурентов. Только для сервера.
import { CHANNEL_IDS, FORMATS, OCCASIONS, type AudiencePack, type CalendarPost, type ChannelId, type Competitor, type CompetitorReport, type CreativeFormat, type Profile, type Strategy } from "./data";

const STYLE = "Пиши по-русски, коротко и по-человечески, без канцелярита и эмодзи.";

function describe(p: Profile) {
  return `Бизнес: ${p.name}. ${p.about}
Направления: ${p.products.join(", ")}. Цена: ${p.price} ₸ в месяц. Цель: ${p.goal}. Аудитория: ${p.audience.join(", ")}. Город: ${p.city}.`;
}

export function audiencePrompt(p: Profile, s: Strategy | null) {
  return [
    {
      role: "system" as const,
      content: `Ты маркетолог в сервисе Addwise. Составь портреты аудитории, матрицу сообщений и воронку для рекламы. ${STYLE}
Каналы: meta (Instagram), google (поиск), tiktok. Не выдумывай статистику и проценты.
Ответь строго JSON-объектом:
{
  "personas": [{
    "name": "имя, возраст и роль, например «Айгерим, 38, мама 13-летнего», до 40 символов",
    "who": "кто это и в какой ситуации, до 120 символов",
    "pains": ["боль, до 70 символов"],        // 3
    "objections": ["возражение перед покупкой, своими словами, до 70 символов"],  // 3
    "hooks": ["что цепляет в рекламе, до 70 символов"],  // 3
    "channels": ["meta|google|tiktok"]
  }],  // ровно 3 портрета
  "matrix": [{"segment": "сегмент, до 30 символов", "meta": "сообщение для Instagram, до 90", "google": "для Google, до 90", "tiktok": "для TikTok, до 90"}],  // 3 строки
  "funnel": [{"stage": "название этапа, до 20", "goal": "что должно произойти, до 70", "channels": ["meta|google|tiktok"], "message": "главное сообщение, до 80", "ai": "что делает AI на этом этапе, до 80"}]  // 5 этапов: первое касание, интерес, заявка, пробное занятие, оплата
}`,
    },
    { role: "user" as const, content: `${describe(p)}${s ? `\nПозиционирование: ${s.positioning}\nОффер: ${s.offer}` : ""}` },
  ];
}

export function competitorsSystem() {
  return `Ты маркетолог-аналитик в сервисе Addwise. Найди в интернете реальных прямых конкурентов бизнеса в его городе и разбери их. ${STYLE}
Правила:
- Только реально существующие компании, которые нашёл поиск. Не придумывай названия.
- Цены и офферы бери из источников. Если цену не нашёл, пиши «не указана».
- 5–7 конкурентов. Если реальных меньше, дай столько, сколько нашёл.
Ответь только JSON-объектом без пояснений и без markdown:
{
  "summary": "2 предложения о рынке и главной возможности",
  "competitors": [{"name": "", "url": "сайт или Instagram, если нашёл", "format": "офлайн / онлайн / гибрид", "offer": "главный оффер, до 80", "price": "цена как в источнике или «не указана»", "ages": "возраст учеников", "channels": ["где рекламируются или продвигаются"], "strengths": ["до 60 символов"], "weaknesses": ["до 60 символов"]}],
  "advantages": [{"title": "где у нашего бизнеса преимущество, до 50", "body": "как использовать в рекламе, до 140"}],  // 3
  "risks": ["что конкуренты делают лучше и чем мы рискуем, до 100"]  // 3
}`;
}

export function competitorsUser(p: Profile) {
  return `${describe(p)}\nНайди конкурентов в городе ${p.city}: школы и курсы с похожими направлениями (${p.products.join(", ")}) для той же аудитории.`;
}

const str = (v: unknown, max: number, fb = "") => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : fb);
const strs = (v: unknown, n: number, max: number) => (Array.isArray(v) ? v.map((x) => str(x, max)).filter(Boolean).slice(0, n) : []);
const chans = (v: unknown) => (Array.isArray(v) ? (v.filter((x) => CHANNEL_IDS.includes(x as ChannelId)) as ChannelId[]) : []);

export function cleanAudience(raw: unknown, fb: AudiencePack): AudiencePack {
  const o = (raw ?? {}) as Record<string, unknown>;
  const personas = (Array.isArray(o.personas) ? o.personas : [])
    .map((x) => x as Record<string, unknown>)
    .map((x) => ({
      name: str(x.name, 50),
      who: str(x.who, 160),
      pains: strs(x.pains, 3, 90),
      objections: strs(x.objections, 3, 90),
      hooks: strs(x.hooks, 3, 90),
      channels: chans(x.channels),
    }))
    .filter((x) => x.name && x.pains.length)
    .slice(0, 3);
  const matrix = (Array.isArray(o.matrix) ? o.matrix : [])
    .map((x) => x as Record<string, unknown>)
    .map((x) => ({ segment: str(x.segment, 40), meta: str(x.meta, 120), google: str(x.google, 120), tiktok: str(x.tiktok, 120) }))
    .filter((x) => x.segment)
    .slice(0, 4);
  const funnel = (Array.isArray(o.funnel) ? o.funnel : [])
    .map((x) => x as Record<string, unknown>)
    .map((x) => ({ stage: str(x.stage, 30), goal: str(x.goal, 100), channels: chans(x.channels), message: str(x.message, 110), ai: str(x.ai, 110) }))
    .filter((x) => x.stage)
    .slice(0, 6);
  return {
    personas: personas.length ? personas : fb.personas,
    matrix: matrix.length ? matrix : fb.matrix,
    funnel: funnel.length >= 3 ? funnel : fb.funnel,
  };
}

export function cleanCompetitors(raw: unknown): Omit<CompetitorReport, "sources" | "grounded" | "updatedAt"> {
  const o = (raw ?? {}) as Record<string, unknown>;
  const competitors: Competitor[] = (Array.isArray(o.competitors) ? o.competitors : [])
    .map((x) => x as Record<string, unknown>)
    .map((x) => ({
      name: str(x.name, 60),
      url: str(x.url, 120) || undefined,
      format: str(x.format, 30, "—"),
      offer: str(x.offer, 120, "—"),
      price: str(x.price, 60, "не указана"),
      ages: str(x.ages, 30, "—"),
      channels: strs(x.channels, 5, 30),
      strengths: strs(x.strengths, 3, 90),
      weaknesses: strs(x.weaknesses, 3, 90),
    }))
    .filter((x) => x.name)
    .slice(0, 7);
  return {
    summary: str(o.summary, 400),
    competitors,
    advantages: (Array.isArray(o.advantages) ? o.advantages : [])
      .map((x) => x as Record<string, unknown>)
      .map((x) => ({ title: str(x.title, 70), body: str(x.body, 200) }))
      .filter((x) => x.title)
      .slice(0, 3),
    risks: strs(o.risks, 3, 140),
  };
}

// ---------- A/B-пары ----------

export interface PairIn {
  channel: ChannelId;
  a: { headline: string; text: string };
  b: { headline: string; text: string };
}

export function explainPrompt(p: Profile, pairs: PairIn[]) {
  return [
    {
      role: "system" as const,
      content: `Ты маркетолог в сервисе Addwise. Для каждой пары рекламных креативов (A и B) сформулируй, что именно проверяет этот A/B-тест, и почему каждый вариант может сработать. ${STYLE}
Ответь строго JSON-объектом: {"pairs": [{"hypothesis": "что проверяем, до 80 символов, например «Результат против процесса»", "whyA": "почему A может сработать, до 120", "whyB": "почему B может сработать, до 120"}]} — столько же элементов и в том же порядке, что пары во входе.`,
    },
    {
      role: "user" as const,
      content: `${describe(p)}\n\n${pairs.map((x, i) => `Пара ${i + 1}, канал ${x.channel}\nA: ${x.a.headline}. ${x.a.text}\nB: ${x.b.headline}. ${x.b.text}`).join("\n\n")}`,
    },
  ];
}

export function cleanExplain(raw: unknown, n: number) {
  const o = (raw ?? {}) as Record<string, unknown>;
  const list = (Array.isArray(o.pairs) ? o.pairs : []).map((x) => x as Record<string, unknown>);
  return Array.from({ length: n }, (_, i) => ({
    hypothesis: str(list[i]?.hypothesis, 100),
    whyA: str(list[i]?.whyA, 160),
    whyB: str(list[i]?.whyB, 160),
  }));
}

// ---------- Контент-календарь ----------

export function calendarPrompt(p: Profile, s: Strategy | null, from: string, to: string) {
  const occ = OCCASIONS.filter((o) => (o.end ?? o.start) >= from && o.start <= to)
    .map((o) => `${o.start}${o.end ? `…${o.end}` : ""}: ${o.title} (${o.note})`)
    .join("\n");
  return [
    {
      role: "system" as const,
      content: `Ты контент-маркетолог в сервисе Addwise. Составь контент-план рекламы и публикаций на период. ${STYLE}
Каналы: meta (Instagram), google (поиск), tiktok. Форматы: post, story, reels, search (только для google).
Привязывай публикации к поводам из списка, особенно к каникулам и набору групп. 3–4 публикации в неделю, не каждый день. Не ставь две публикации на один день в одном канале.
Ответь строго JSON-объектом: {"posts": [{"date": "YYYY-MM-DD", "channel": "meta|google|tiktok", "format": "post|story|reels|search", "title": "тема, до 60 символов", "idea": "что показать и что сказать, до 160 символов", "occasion": "id повода или пусто"}]}`,
    },
    {
      role: "user" as const,
      content: `${describe(p)}${s ? `\nОффер: ${s.offer}` : ""}\nПериод: с ${from} по ${to}.\nПоводы (id: ${OCCASIONS.map((o) => o.id).join(", ")}):\n${occ}`,
    },
  ];
}

export function cleanCalendar(raw: unknown, from: string, to: string): Omit<CalendarPost, "id">[] {
  const o = (raw ?? {}) as Record<string, unknown>;
  const ids = OCCASIONS.map((x) => x.id);
  const seen = new Set<string>();
  return (Array.isArray(o.posts) ? o.posts : [])
    .map((x) => x as Record<string, unknown>)
    .map((x) => {
      const channel = CHANNEL_IDS.includes(x.channel as ChannelId) ? (x.channel as ChannelId) : null;
      let format = x.format && String(x.format) in FORMATS ? (x.format as CreativeFormat) : "post";
      if (channel === "google") format = "search";
      if (channel !== "google" && format === "search") format = "post";
      return {
        date: str(x.date, 10),
        channel,
        format,
        title: str(x.title, 80),
        idea: str(x.idea, 220),
        occasion: ids.includes(String(x.occasion)) ? String(x.occasion) : undefined,
      };
    })
    .filter((x) => {
      if (!x.channel || !x.title || !/^\d{4}-\d{2}-\d{2}$/.test(x.date) || x.date < from || x.date > to) return false;
      const k = `${x.date}:${x.channel}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .map((x) => ({ ...x, channel: x.channel as ChannelId }))
    .slice(0, 40);
}
