// Сценарный режим: работает, когда ключ AI_API_KEY не задан.
import type { ChatEvent } from "./ai";
import type { Profile, Strategy } from "./data";
import type { ChatContext, RawCreative } from "./prompts";

export function fallbackStrategy(p: Profile): Strategy {
  return {
    positioning: `Подросток не просто сидит в телефоне, а создаёт свои игры и сайты. Рядом с домом, в группе до 8 человек.`,
    offer: "Первое занятие бесплатно",
    segments: [
      { name: "Родители 30–48 лет", note: "Принимают решение и платят" },
      { name: "Подростки 12–17 лет", note: "Сами приходят к родителям с «хочу»" },
    ],
    channels: {
      meta: {
        why: "Родители проводят в Instagram больше всего времени. Лид-форма даёт заявку без перехода на сайт.",
        audience: `Родители 30–48 лет, ${p.city}, радиус 5 км от школы`,
        format: "Reels и лид-форма",
      },
      google: {
        why: "Ловим тех, кто уже ищет курсы. Обычно самая высокая доходимость до пробного.",
        audience: "Запросы вида «курсы программирования для детей» в вашем городе",
        format: "Поисковые объявления",
      },
      tiktok: {
        why: "Подросток видит ролик и сам приходит к родителю. Заявки дешёвые, но их нужно дожимать.",
        audience: "Подростки 13–17 лет, интересы: игры, IT, Minecraft",
        format: "Вертикальные видео 9–15 сек",
      },
    },
    firstSteps: [
      "Запущу по 2 варианта объявлений в каждом канале",
      "Через 3 дня отключу слабые креативы",
      "Через 7–10 дней перераспределю бюджет по цене заявки",
    ],
  };
}

export function fallbackCreatives(p: Profile, theme = ""): RawCreative[] {
  const t = theme.trim();
  const T = t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
  return [
    {
      channel: "meta",
      headline: T ? `${T}: своя игра за 10 занятий` : "Ваш подросток сидит в телефоне? Пусть создаёт игры",
      text: `${p.name}: Python, веб и геймдев для 12–17 лет. Группы до 8 человек, преподаватели-разработчики. Первое занятие бесплатно.`,
      cta: "Записаться на пробное",
    },
    {
      channel: "google",
      headline: `Курсы программирования для детей · ${p.city}`,
      text: "Python, веб и геймдев для 12–17 лет. Группы до 8 человек. Первое занятие бесплатно, запись за минуту.",
      cta: "Записаться",
    },
    {
      channel: "tiktok",
      headline: T ? `${T}? Лучше сделать свою игру` : "POV: тебе 14 и ты сделал свою первую игру",
      text: `Покажи родителям. Первое занятие в ${p.name} бесплатно.`,
      cta: "Хочу так же",
    },
  ];
}

const has = (t: string, ...w: string[]) => w.some((x) => t.includes(x));

function parseBudget(text: string): number | null {
  const t = text.toLowerCase().replace(/ /g, " ");
  const mln = t.match(/(\d+(?:[.,]\d+)?)\s*(?:млн|миллион)/);
  if (mln) return Math.round(parseFloat(mln[1].replace(",", ".")) * 1_000_000);
  const k = t.match(/(\d+(?:[.,]\d+)?)\s*(?:к\b|тыс)/);
  if (k) return Math.round(parseFloat(k[1].replace(",", ".")) * 1000);
  const n = t.match(/(\d[\d\s]{3,})/);
  if (n) {
    const v = parseInt(n[1].replace(/\s/g, ""), 10);
    if (v >= 50_000) return v;
  }
  return null;
}

function reply(input: string, c: ChatContext): { text: string; tool?: { name: string; args: unknown } } {
  const t = input.toLowerCase();
  const b = parseBudget(input);
  if (b && has(t, "бюджет", "увелич", "уменьш", "₸", "тенге", "тыс", "млн", "будет")) {
    return {
      text: b > c.budget
        ? `Пересчитал на **${b.toLocaleString("ru-RU")} ₸**. Дополнительные деньги в основном уйдут в Instagram и TikTok: поисковый спрос в Google ограничен, и после определённой суммы заявка там резко дорожает.`
        : `Пересчитал на **${b.toLocaleString("ru-RU")} ₸**. Google сохраняю почти полностью: там самые горячие заявки, их терять дороже всего.`,
      tool: { name: "propose_budget", args: { budget: b } },
    };
  }
  if (has(t, "креатив", "объявлен", "текст", "реклам", "вариант")) {
    const m = input.match(/(?:под|для|про)\s+(.+)$/i);
    return {
      text: "Сделал три варианта, по одному на канал. Родителям в Instagram говорим про результат, подросткам в TikTok про игру, в Google про конкретику.",
      tool: { name: "create_creatives", args: { items: fallbackCreatives(c.profile, m?.[1]?.replace(/[.!?]$/, "") ?? "") } },
    };
  }
  if (has(t, "прогноз", "сколько", "ожида", "заявок")) {
    return {
      text: `До запуска это оценка по нише, точность ±30%. При бюджете ${c.budget.toLocaleString("ru-RU")} ₸ жду **${c.forecast.leads} заявок** в месяц. Точнее скажу через 7–10 дней после запуска.`,
      tool: { name: "show_forecast", args: {} },
    };
  }
  if (has(t, "результат", "статистик", "как дела", "недел")) {
    return {
      text: c.launched
        ? "Кампании сейчас на проверке у площадок. Первые показы и заявки будут через день-два, выводы сделаю через 7–10 дней."
        : "Статистики пока нет: реклама ещё не запущена. После запуска первые данные появятся через 2–3 дня.",
    };
  }
  if (has(t, "стратег", "почему", "объясни", "канал")) {
    return {
      text: `Схема простая. **Instagram** приводит заявки от родителей, это основной канал. **Google** ловит тех, кто уже ищет курсы. **TikTok** создаёт интерес у подростков, и они сами идут к родителям.\n\nПосле запуска буду смотреть не на цену клика, а на то, сколько стоит ученик, дошедший до оплаты, и перекладывать деньги туда.`,
    };
  }
  if (has(t, "начн", "запуск", "что делать", "дальше")) {
    return {
      text: c.launched
        ? "Сейчас ничего не нужно: кампании на проверке. Если до Нового года планируете интенсив или скидку, скажите, подготовлю отдельную кампанию."
        : "Всё готово к запуску: стратегия, креативы и бюджет. Проверьте креативы, при необходимости поправьте их, и нажмите «Запустить рекламу» в обзоре.",
    };
  }
  return {
    text: "Могу пересчитать бюджет, сделать новые креативы или объяснить стратегию. Что нужно?",
  };
}

export async function* fallbackChat(input: string, c: ChatContext): AsyncGenerator<ChatEvent> {
  const r = reply(input, c);
  await new Promise((res) => setTimeout(res, 700));
  const parts = r.text.match(/\S+\s*/g) ?? [];
  for (const p of parts) {
    yield { type: "text", delta: p };
    await new Promise((res) => setTimeout(res, 25 + Math.random() * 35));
  }
  if (r.tool) {
    await new Promise((res) => setTimeout(res, 400));
    yield { type: "tool", ...r.tool };
  }
  yield { type: "done" };
}
