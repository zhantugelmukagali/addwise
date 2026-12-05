import { CHANNEL_IDS, CH, FORMATS, type ChannelId, type CreativeFormat, type Profile, type Strategy } from "./data";
import type { ToolDef } from "./ai";

export interface RawCreative {
  channel: ChannelId;
  format?: CreativeFormat;
  why?: string;
  headline: string;
  text: string;
  cta: string;
}

export interface ChatContext {
  profile: Profile;
  budget: number;
  allocation: Record<ChannelId, number>;
  strategy: Strategy | null;
  launched: boolean;
  creatives: number;
  credits: number;
  research?: string;
  today: string;
}

const STYLE = `Пиши по-русски, коротко и по-человечески, как опытный маркетолог пишет владельцу малого бизнеса. Без канцелярита, без воды, без эмодзи, без markdown-заголовков. Можно выделять важное **жирным**.`;

function describe(p: Profile) {
  return `Бизнес: ${p.name}. ${p.about}
Направления: ${p.products.join(", ")}. Цена: ${p.price} ₸ в месяц.
Цель рекламы: ${p.goal}. Аудитория: ${p.audience.join(", ")}. Город: ${p.city}.`;
}

const CH_LIST = CHANNEL_IDS.map((id) => `${id} — ${CH[id].name}`).join("; ");

export function strategyPrompt(p: Profile, budget: number) {
  return [
    {
      role: "system" as const,
      content: `Ты AI-директор по маркетингу в сервисе Addwise. Ты составляешь стартовую рекламную стратегию для бизнеса, у которого реклама ещё ни разу не запускалась. ${STYLE}
Каналы, доступные для запуска: ${CH_LIST}. Распределение бюджета считает отдельная модель, его не указывай.
Не выдумывай результаты и статистику: данных ещё нет.
Ответь строго JSON-объектом:
{
  "positioning": "одна фраза позиционирования, до 140 символов",
  "offer": "главный оффер для рекламы, до 60 символов",
  "segments": [{"name": "сегмент, до 30 символов", "note": "почему он важен, до 60 символов"}],  // 2 сегмента
  "channels": {
    "meta":   {"why": "зачем этот канал, 1 предложение до 140 символов", "audience": "кого таргетируем, до 90 символов", "format": "формат объявлений, до 40 символов"},
    "google": {...}, "tiktok": {...}
  },
  "firstSteps": ["что AI сделает в первую неделю после запуска, до 90 символов"],  // 3 пункта
  "insights": [{"title": "наблюдение о рынке, сезоне или конкурентах, до 50 символов", "body": "что из этого следует для рекламы, до 140 символов"}],  // 3 пункта, без выдуманных цифр
  "keywords": ["поисковый запрос для Google"],  // 6 запросов, как реально ищут люди в этом городе
  "tests": ["гипотеза для A/B-теста в первый месяц, до 90 символов"],  // 3 пункта
  "creatives": [{"channel": "meta|google|tiktok", "headline": "до 70 символов", "text": "до 180 символов", "cta": "до 24 символов", "why": "почему сработает, до 120"}]  // ровно 6, по два на канал: два разных подхода для A/B-теста
}`,
    },
    { role: "user" as const, content: `${describe(p)}\nБюджет: ${budget} ₸ в месяц.\nСегодня ${new Date().toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })}: учитывай сезон.` },
  ];
}

export interface CreativesOpts {
  channel?: ChannelId;
  format?: CreativeFormat;
  count?: number;
}

export function creativesPrompt(p: Profile, s: Strategy | null, theme: string, tone: string, o: CreativesOpts = {}) {
  const target =
    o.channel && o.count
      ? `ровно ${o.count}, все для канала ${o.channel} в формате «${FORMATS[o.format ?? "post"].label}», каждый с другим подходом`
      : "ровно 3, по одному на канал";
  return [
    {
      role: "system" as const,
      content: `Ты пишешь рекламные креативы для сервиса Addwise. ${STYLE}
Учитывай правила площадок: без обещаний гарантированного результата, без кликбейта, без капслока. Для Google заголовок короче, текст конкретнее; для TikTok обращайся к подросткам живым языком; для Instagram пиши родителям.
Для сторис и видео текст короткий: то, что видно на экране за 3 секунды.
Ответь строго JSON-объектом: {"creatives": [{"channel": "meta|google|tiktok", "headline": "до 70 символов", "text": "до 180 символов", "cta": "до 24 символов", "why": "почему это должно сработать на эту аудиторию, 1 предложение до 120 символов"}]} — ${target}.`,
    },
    {
      role: "user" as const,
      content: `${describe(p)}${s ? `\nПозиционирование: ${s.positioning}\nОффер: ${s.offer}` : ""}\nТема или повод: ${theme}\nТон: ${tone}`,
    },
  ];
}

export function chatSystem(c: ChatContext) {
  const alloc = CHANNEL_IDS.map((id) => `${CH[id].short} ${Math.round(c.allocation[id] * 100)}% (${Math.round(c.budget * c.allocation[id])} ₸)`).join(", ");
  return `Ты AI-директор по маркетингу в сервисе Addwise. Ты ведёшь всю рекламу бизнеса: выбираешь каналы, делаешь креативы, распределяешь бюджет. Владелец задаёт бюджет, остальное делаешь ты. ${STYLE}
Отвечай кратко: обычно 2–5 предложений. Списки только если они правда нужны, не больше 4 пунктов.

Сегодня ${c.today}.
${describe(c.profile)}
Месячный бюджет: ${c.budget} ₸. Распределение: ${alloc}.
${c.strategy ? `Позиционирование: ${c.strategy.positioning}. Оффер: ${c.strategy.offer}.` : "Стратегия ещё не составлена."}
Креативов подготовлено: ${c.creatives}.
${c.research ? `Что известно об аудитории и конкурентах:\n${c.research}` : ""}
Статус рекламы: ${c.launched ? "запущена только что, кампании на проверке у площадок, статистики пока нет" : "ещё не запущена, аккаунт новый, статистики нет"}.

Кредиты на балансе: ${c.credits}. Чат с тобой бесплатный. Генерация креативов с изображениями и видео платная: ${(Object.keys(FORMATS) as CreativeFormat[]).map((f) => `${FORMATS[f].label.toLowerCase()} ${FORMATS[f].cost} кр.`).join(", ")}.

Важно:
- Не выдумывай результаты, статистику, заявки и прошлые решения. Данных пока нет. Прогнозов заявок, цены заявки и выручки не давай. Если спрашивают, скажи, что первые цифры будут через 2–3 дня после запуска, а выводы через 7–10 дней.
- Каналы: ${CH_LIST}. Других каналов сейчас нет.
- Твои ответы — рабочие документы. Используй инструменты, а не длинный текст:
  • propose_budget — изменить бюджет или показать «что будет при N тенге»; модель посчитает распределение.
  • preview_ads — показать, как будут выглядеть объявления в интерфейсе площадки (тексты пишешь ты). Используй, когда просят тексты объявлений, идеи, варианты.
  • generate_creatives — когда просят сгенерировать, сделать или запустить креативы, посты, сторис, видео. Это платная генерация: задача появится в разделе «Креативы». Если кредитов не хватает, задача будет ждать пополнения; коротко скажи об этом.
  • show_table — контент-план, сравнение, список задач, чек-лист: любые данные в виде таблицы.
  • show_weekly_report — когда спрашивают про отчёт: покажет пример еженедельного отчёта, который владелец будет получать после запуска.
- Перед инструментом напиши 1–2 предложения от себя. Не пересказывай содержимое карточки после неё.
- Можно использовать markdown: **жирный**, короткие списки. Заголовки не используй.`;
}

const ITEM = {
  type: "object",
  properties: {
    channel: { type: "string", enum: CHANNEL_IDS },
    format: { type: "string", enum: Object.keys(FORMATS) },
    headline: { type: "string" },
    text: { type: "string" },
    cta: { type: "string" },
  },
  required: ["channel", "format", "headline", "text", "cta"],
};

export const CHAT_TOOLS: ToolDef[] = [
  {
    name: "propose_budget",
    description: "Показать новый медиаплан при другом месячном бюджете. Распределение по каналам считает модель.",
    parameters: { type: "object", properties: { budget: { type: "number", description: "Месячный бюджет в тенге" } }, required: ["budget"] },
  },
  {
    name: "preview_ads",
    description: "Показать превью объявлений в интерфейсе площадки: пост или сторис Instagram, видео TikTok, поисковое объявление Google. От 1 до 4 штук.",
    parameters: { type: "object", properties: { items: { type: "array", items: ITEM } }, required: ["items"] },
  },
  {
    name: "generate_creatives",
    description: "Запустить платную генерацию креативов с изображениями или видео. Задача появится в разделе «Креативы».",
    parameters: {
      type: "object",
      properties: {
        channel: { type: "string", enum: CHANNEL_IDS },
        format: { type: "string", enum: Object.keys(FORMATS), description: "post — пост, story — сторис, reels — короткое видео, search — поисковое объявление" },
        count: { type: "number", description: "Сколько штук, от 1 до 20" },
        brief: { type: "string", description: "Тема и задача креативов в одном предложении" },
      },
      required: ["channel", "format", "count", "brief"],
    },
  },
  {
    name: "show_table",
    description: "Показать таблицу: контент-план, сравнение, список задач.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        columns: { type: "array", items: { type: "string" } },
        rows: { type: "array", items: { type: "array", items: { type: "string" } } },
      },
      required: ["title", "columns", "rows"],
    },
  },
  {
    name: "show_weekly_report",
    description: "Показать пример еженедельного отчёта, который владелец будет получать каждый понедельник после запуска.",
    parameters: { type: "object", properties: { note: { type: "string", description: "Необязательный комментарий" } } },
  },
];

// ---------- проверка ответов модели ----------

const str = (v: unknown, max: number, fb = "") => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : fb);

export function cleanCreatives(raw: unknown, fallback: RawCreative[], max = 3): RawCreative[] {
  const list = Array.isArray(raw) ? raw : [];
  const out: RawCreative[] = [];
  for (const r of list) {
    const o = (r ?? {}) as Record<string, unknown>;
    const channel = CHANNEL_IDS.includes(o.channel as ChannelId) ? (o.channel as ChannelId) : null;
    const headline = str(o.headline, 90);
    if (!channel || !headline) continue;
    out.push({ channel, headline, text: str(o.text, 240), cta: str(o.cta, 30, "Записаться"), why: str(o.why, 160) || undefined });
  }
  return out.length ? out.slice(0, max) : fallback;
}

export function cleanStrategy(raw: unknown, fb: Strategy): Strategy {
  const o = (raw ?? {}) as Record<string, unknown>;
  const ch = (o.channels ?? {}) as Record<string, Record<string, unknown>>;
  const segs = Array.isArray(o.segments) ? (o.segments as Record<string, unknown>[]) : [];
  const steps = Array.isArray(o.firstSteps) ? (o.firstSteps as unknown[]) : [];
  return {
    positioning: str(o.positioning, 180, fb.positioning),
    offer: str(o.offer, 80, fb.offer),
    segments: segs.length ? segs.slice(0, 2).map((s, i) => ({ name: str(s.name, 40, fb.segments[i]?.name), note: str(s.note, 90, fb.segments[i]?.note) })) : fb.segments,
    channels: Object.fromEntries(
      CHANNEL_IDS.map((id) => [
        id,
        {
          why: str(ch[id]?.why, 180, fb.channels[id].why),
          audience: str(ch[id]?.audience, 120, fb.channels[id].audience),
          format: str(ch[id]?.format, 60, fb.channels[id].format),
        },
      ]),
    ) as Strategy["channels"],
    firstSteps: steps.length ? steps.slice(0, 3).map((s, i) => str(s, 120, fb.firstSteps[i] ?? "")) : fb.firstSteps,
    insights: Array.isArray(o.insights) && o.insights.length
      ? (o.insights as Record<string, unknown>[]).slice(0, 3).map((x, i) => ({ title: str(x?.title, 70, fb.insights[i]?.title), body: str(x?.body, 180, fb.insights[i]?.body) }))
      : fb.insights,
    keywords: Array.isArray(o.keywords) && o.keywords.length ? (o.keywords as unknown[]).map((k) => str(k, 60)).filter(Boolean).slice(0, 8) : fb.keywords,
    tests: Array.isArray(o.tests) && o.tests.length ? (o.tests as unknown[]).map((k) => str(k, 120)).filter(Boolean).slice(0, 3) : fb.tests,
  };
}
