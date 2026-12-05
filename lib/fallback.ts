// Сценарный режим: работает, когда ключ AI_API_KEY не задан.
import type { ChatEvent } from "./ai";
import { CH, FORMATS, OCCASIONS, type AudiencePack, type CalendarPost, type TargetPlan, type ChannelId, type CompetitorReport, type CreativeFormat, type Profile, type Strategy } from "./data";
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
    insights: [
      { title: "Зимние каникулы — пик интереса", body: "Родители ищут, чем занять ребёнка в каникулы. Стоит сделать отдельный оффер на интенсив и начать рекламу заранее." },
      { title: "Почти все обещают бесплатное пробное", body: "Это уже не выделяет. Сильнее работает конкретный результат: «своя игра за 8 занятий»." },
      { title: "Выбирают кружок рядом с домом", body: "Показываем рекламу только в радиусе, откуда реально ездят. Так заявки дороже, но доходимость выше." },
    ],
    keywords: [
      `курсы программирования для детей ${p.city.toLowerCase()}`,
      "программирование для подростков",
      "курсы python для детей",
      "кружок робототехники",
      "школа программирования для детей",
      "курсы создания игр для детей",
    ],
    tests: [
      "Результат («своя игра») против процесса («учим Python») в Instagram",
      "Видео с учеником против видео с преподавателем в TikTok",
      "Лид-форма против перехода на сайт",
    ],
  };
}

export function fallbackStarterCreatives(p: Profile): RawCreative[] {
  return [
    ...fallbackCreatives(p),
    {
      channel: "meta",
      headline: "Вместо игр в телефоне — свой первый сайт",
      text: `${p.name}: маленькие группы, практика с первого занятия. Запишите ребёнка на бесплатный пробный урок.`,
      cta: "Записаться",
    },
    {
      channel: "google",
      headline: `Python для подростков 12–17 лет · ${p.city}`,
      text: "Практика с первого урока, группы до 8 человек, преподаватели из IT. Пробное занятие бесплатно.",
      cta: "Узнать расписание",
    },
    {
      channel: "tiktok",
      headline: "Сделал игру, в которую играет весь класс",
      text: `Хочешь так же? Первое занятие в ${p.name} бесплатно.`,
      cta: "Записаться",
    },
  ];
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

export function fallbackSeries(p: Profile, channel: ChannelId, count: number, theme = ""): RawCreative[] {
  const t = theme.trim();
  const hooks = [
    "Пока все сидят в телефоне, он делает свою игру",
    "8 занятий — и первая игра готова",
    "Группа до 8 человек, преподаватели из IT",
    "Первое занятие бесплатно",
    "Python для подростков 12–17 лет",
    "Сайт, игра или бот — выбирает сам",
    `Рядом с домом, ${p.city}`,
  ];
  return Array.from({ length: count }, (_, i) => ({
    channel,
    headline: i === 0 && t ? t.charAt(0).toUpperCase() + t.slice(1) : hooks[i % hooks.length],
    text: `${p.name}. ${hooks[(i + 3) % hooks.length]}.`,
    cta: i % 2 ? "Записаться" : "Хочу на пробное",
  }));
}

const FORMAT_WORDS: [CreativeFormat, string[]][] = [
  ["story", ["сторис", "stories", "стори"]],
  ["reels", ["рилс", "reels", "видео", "ролик"]],
  ["search", ["поиск", "google", "гугл"]],
  ["post", ["пост", "баннер", "картин"]],
];

function parseJob(t: string) {
  const format = FORMAT_WORDS.find(([, w]) => has(t, ...w))?.[0] ?? "post";
  const n = t.match(/(\d{1,2})\s*(?:шт|сторис|пост|видео|рилс|креатив|баннер|объявл|роли)/);
  const words: Record<string, number> = { один: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, десять: 10 };
  const w = Object.keys(words).find((k) => t.includes(k + " "));
  const count = Math.min(20, n ? parseInt(n[1], 10) : w ? words[w] : 3);
  const channel: ChannelId = format === "search" ? "google" : has(t, "tiktok", "тикток", "тик ток") ? "tiktok" : "meta";
  const m = t.match(/(?:про|под)\s+(.+)$/) ?? t.match(/для\s+(?!instagram|инстаграм|tiktok|тикток|google|гугл)(.+)$/);
  return { channel, format, count, brief: m ? m[1].replace(/[.!?]$/, "") : "Набор на пробное занятие" };
}

function reply(input: string, c: ChatContext): { text: string; tool?: { name: string; args: unknown } } {
  const t = input.toLowerCase();
  if (/^(привет|здравствуй|салем|сәлем|добрый|hi|hello)/.test(t.trim()) && t.length < 40) {
    return { text: `Привет! Стратегия для ${c.profile.name} готова, реклама ${c.launched ? "на проверке у площадок" : "ещё не запущена"}. С чего начнём: креативы, контент-план или бюджет?` };
  }
  if (has(t, "как дела", "как ты", "как жизнь")) {
    return { text: `Всё хорошо, работаю над рекламой ${c.profile.name}. Могу показать, как будут выглядеть объявления, или сделать контент-план на каникулы. Что важнее сейчас?` };
  }
  if (has(t, "спасибо", "рахмет", "благодарю")) {
    return { text: "Пожалуйста! Если что-то понадобится, пишите." };
  }
  const b = parseBudget(input);
  if (b && has(t, "бюджет", "увелич", "уменьш", "₸", "тенге", "тыс", "млн", "будет", "медиаплан")) {
    return {
      text: b > c.budget
        ? `Пересчитал на **${b.toLocaleString("ru-RU")} ₸**. Дополнительные деньги в основном уйдут в Instagram и TikTok: поисковый спрос в Google ограничен.`
        : `Пересчитал на **${b.toLocaleString("ru-RU")} ₸**. Google сохраняю почти полностью: там самые горячие заявки.`,
      tool: { name: "propose_budget", args: { budget: b } },
    };
  }
  if (has(t, "сгенерир", "сделай", "создай", "запусти", "нужно", "нужны") && FORMAT_WORDS.some(([, w]) => has(t, ...w)) || has(t, "сгенерир")) {
    const job = parseJob(t);
    const cost = job.count * FORMATS[job.format].cost;
    return {
      text:
        c.credits >= cost
          ? `Запустил генерацию: ${job.count} ${FORMATS[job.format].plural[2]}, ${cost} кредитов. Следить за процессом можно в разделе «Креативы».`
          : `Поставил задачу: ${job.count} ${FORMATS[job.format].plural[2]} для ${CH[job.channel].short}. Генерация стоит **${cost} кредитов**, на балансе ${c.credits}. Пополните баланс, и я сразу начну.`,
      tool: { name: "generate_creatives", args: job },
    };
  }
  if (has(t, "отчёт", "отчет")) {
    return {
      text: "После запуска каждый понедельник буду присылать такой отчёт. Сейчас это пример: цифры появятся, когда пойдёт реклама.",
      tool: { name: "show_weekly_report", args: {} },
    };
  }
  if (has(t, "контент", "план публикац", "календар")) {
    return {
      text: "Вот контент-план на две недели. Даты привязаны к зимним каникулам: спрос на занятия для детей растёт как раз перед ними.",
      tool: {
        name: "show_table",
        args: {
          title: "Контент-план на 2 недели",
          columns: ["День", "Канал", "Формат", "Тема"],
          rows: [
            ["Пн", "Instagram", "Пост", "Что ребёнок сделает за первые 8 занятий"],
            ["Вт", "TikTok", "Видео", "Ученик показывает свою игру"],
            ["Ср", "Instagram", "Сторис", "Опрос: во что играет ваш ребёнок?"],
            ["Чт", "Google", "Поиск", "Зимний интенсив по программированию"],
            ["Пт", "Instagram", "Видео", "Один день на занятии в TeenDev"],
            ["Сб", "TikTok", "Видео", "POV: сделал игру на каникулах"],
            ["Пн", "Instagram", "Пост", "Отзыв родителя"],
          ],
        },
      },
    };
  }
  if (has(t, "текст", "объявлен", "вариант", "покажи", "как будет выглядеть", "идеи", "креатив")) {
    return {
      text: "Вот как это будет выглядеть на площадках. Родителям в Instagram говорим про результат, подросткам в TikTok про игру.",
      tool: {
        name: "preview_ads",
        args: {
          items: [
            { channel: "meta", format: "post", headline: "Ваш подросток сидит в телефоне? Пусть создаёт игры", text: `${c.profile.name}: группы до 8 человек, первое занятие бесплатно.`, cta: "Записаться" },
            { channel: "meta", format: "story", headline: "Своя игра за 8 занятий", text: "Первое занятие бесплатно", cta: "Записаться" },
            { channel: "tiktok", format: "reels", headline: "POV: тебе 14 и ты сделал игру", text: "Покажи родителям 👀", cta: "Хочу так же" },
            { channel: "google", format: "search", headline: `Курсы программирования для детей · ${c.profile.city}`, text: "Python, веб и геймдев для 12–17 лет. Пробное бесплатно.", cta: "Записаться" },
          ],
        },
      },
    };
  }
  if (has(t, "прогноз", "сколько заяв", "ожида")) {
    return { text: "Прогноз пока давать не буду: без данных это гадание. Первые цифры появятся через 2–3 дня после запуска, а выводы о каналах я сделаю через 7–10 дней." };
  }
  if (has(t, "первую неделю", "первая неделя", "после запуска")) {
    const steps = c.strategy?.firstSteps ?? [];
    return { text: `В первую неделю задача одна: понять, что работает.\n\n${steps.map((x, i) => `${i + 1}. ${x}`).join("\n")}` };
  }
  if (has(t, "стратег", "почему", "объясни", "канал")) {
    return {
      text: "Схема простая. **Instagram** приводит заявки от родителей, это основной канал. **Google** ловит тех, кто уже ищет курсы. **TikTok** создаёт интерес у подростков, и они сами идут к родителям.\n\nПосле запуска буду смотреть не на цену клика, а на то, сколько стоит ученик, дошедший до оплаты.",
    };
  }
  return { text: "Могу пересчитать бюджет, показать тексты объявлений, сделать контент-план или запустить генерацию креативов. Что нужно?" };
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

export function fallbackAudience(p: Profile): AudiencePack {
  return {
    personas: [
      {
        name: "Айгерим, 38, мама 13-летнего",
        who: "Работает, сын много времени проводит в играх. Хочет, чтобы увлечение стало полезным.",
        pains: ["Ребёнок часами сидит в телефоне", "Непонятно, какой кружок реально полезен", "Нет времени возить далеко"],
        objections: ["А ему не надоест через месяц?", "Дорого, если он бросит", "Справится ли без базы?"],
        hooks: ["Конкретный результат: своя игра за 8 занятий", "Группы до 8 человек", "Школа рядом с домом"],
        channels: ["meta", "google"],
      },
      {
        name: "Арман, 14, школьник",
        who: "Играет в Roblox и Minecraft, смотрит ютуберов-разработчиков. Сам хочет делать игры.",
        pains: ["Скучно на обычных кружках", "Хочется сделать что-то своё", "Не знает, с чего начать"],
        objections: ["Это как школа, опять уроки?", "Родители не отпустят", "Друзья не пойдут"],
        hooks: ["Сделаешь игру, в которую сыграют друзья", "Без зубрёжки, сразу практика", "Показать результат в TikTok"],
        channels: ["tiktok"],
      },
      {
        name: "Ерлан, 44, папа двоих детей",
        who: "Ищет, куда вложиться в будущее детей. Сравнивает варианты и цены, решает рационально.",
        pains: ["Хочет профессию будущего для детей", "Много курсов, сложно сравнить", "Важна репутация"],
        objections: ["Чем вы лучше онлайн-курсов?", "Кто преподаёт?", "Что будет через полгода?"],
        hooks: ["Преподаватели из IT", "Программа и результат по месяцам", "Первое занятие бесплатно"],
        channels: ["google", "meta"],
      },
    ],
    matrix: [
      { segment: "Родители", meta: "Пусть создаёт игры, а не только играет", google: `Курсы программирования для детей · ${p.city}`, tiktok: "—" },
      { segment: "Подростки 12–17", meta: "Своя игра за 8 занятий", google: "Курсы геймдева для подростков", tiktok: "POV: сделал игру, в которую играет весь класс" },
      { segment: "Рациональные родители", meta: "Программа по месяцам и преподаватели из IT", google: "Python для детей: программа и цены", tiktok: "—" },
    ],
    funnel: [
      { stage: "Первое касание", goal: "Узнать о школе", channels: ["tiktok", "meta"], message: "Подросток может сделать свою игру", ai: "Тестирую 2–3 креатива на каждую аудиторию" },
      { stage: "Интерес", goal: "Перейти в профиль или на сайт", channels: ["meta"], message: "Результат за 8 занятий, группы до 8 человек", ai: "Показываю ролики тем, кто досмотрел видео" },
      { stage: "Заявка", goal: "Оставить контакт", channels: ["meta", "google"], message: "Первое занятие бесплатно", ai: "Лид-форма без перехода на сайт, ловлю горячий поиск" },
      { stage: "Пробное занятие", goal: "Прийти на урок", channels: [], message: "Напоминание и адрес", ai: "Напоминание в WhatsApp за день и за 2 часа" },
      { stage: "Оплата", goal: "Купить абонемент", channels: ["meta"], message: "Отзывы родителей и результат ребёнка", ai: "Догоняю рекламой тех, кто был на пробном" },
    ],
  };
}

export function fallbackCompetitors(p: Profile): Omit<CompetitorReport, "updatedAt"> {
  return {
    summary: `Пример разбора. Чтобы ИИ нашёл реальных конкурентов в городе ${p.city}, подключите ключ Gemini.`,
    competitors: [
      { name: "Школа А (пример)", format: "офлайн", offer: "Бесплатный пробный урок", price: "не указана", ages: "7–16", channels: ["Instagram", "2ГИС"], strengths: ["Несколько филиалов", "Узнаваемый бренд"], weaknesses: ["Большие группы", "Общий оффер"] },
      { name: "Онлайн-школа Б (пример)", format: "онлайн", offer: "Скидка на первый месяц", price: "не указана", ages: "10–17", channels: ["TikTok", "YouTube"], strengths: ["Низкая цена", "Сильный контент"], weaknesses: ["Нет живого общения", "Высокий отток"] },
    ],
    advantages: [
      { title: "Маленькие группы", body: "У крупных школ группы больше. Говорим об этом в рекламе прямо." },
      { title: "Результат за 8 занятий", body: "Конкретика выигрывает у общих обещаний «научим программировать»." },
      { title: "Офлайн рядом с домом", body: "Против онлайн-школ: живой преподаватель и компания сверстников." },
    ],
    risks: ["Крупные школы перебивают ставки в Google по главным запросам", "Бесплатное пробное уже есть у всех"],
    sources: [],
    grounded: false,
  };
}

export function fallbackExplain(n: number) {
  const base = [
    { hypothesis: "Результат против процесса", whyA: "Родитель покупает результат: «своя игра» понятнее, чем «изучаем Python»", whyB: "Подробности программы снимают страх, что ребёнок не справится" },
    { hypothesis: "Город в заголовке против программы", whyA: "Локальный запрос ловит тех, кто ищет кружок рядом", whyB: "Конкретный язык и возраст отсеивают нецелевые клики" },
    { hypothesis: "Ученик против истории успеха", whyA: "Подросток узнаёт себя в формате POV", whyB: "Социальное доказательство: игра, в которую играет весь класс" },
  ];
  return Array.from({ length: n }, (_, i) => base[i % base.length]);
}

const ISO = (d: Date) => d.toISOString().slice(0, 10);

export function fallbackCalendar(p: Profile, from: string, to: string): Omit<CalendarPost, "id">[] {
  const ideas: Omit<CalendarPost, "id" | "date">[] = [
    { channel: "meta", format: "post", title: "Что ребёнок сделает за 8 занятий", idea: "Карусель: игра ученика по шагам, от идеи до запуска" },
    { channel: "tiktok", format: "reels", title: "POV: сделал игру за неделю", idea: "Ученик показывает свою игру друзьям" },
    { channel: "meta", format: "story", title: "Опрос: во что играет ваш ребёнок?", idea: "Стикер-опрос, затем ответ с предложением пробного" },
    { channel: "google", format: "search", title: "Курсы программирования на каникулах", idea: `Поисковая кампания на запросы про кружки в городе ${p.city}` },
  ];
  const out: Omit<CalendarPost, "id">[] = [];
  const d = new Date(from + "T00:00:00");
  let k = 0;
  while (ISO(d) <= to) {
    const wd = d.getDay();
    if ([1, 3, 5, 6].includes(wd)) {
      const date = ISO(d);
      const occ = OCCASIONS.find((o) => date >= o.start && date <= (o.end ?? o.start));
      const base = ideas[k++ % ideas.length];
      out.push(
        occ?.id === "winter-break"
          ? { ...base, date, occasion: occ.id, title: "Интенсив на каникулах", idea: "10 занятий за каникулы: своя игра к концу интенсива" }
          : occ?.id === "new-year"
            ? { ...base, channel: "meta", format: "post", date, occasion: occ.id, title: "Сертификат на обучение в подарок", idea: "Подарок, который не надоест через неделю" }
            : occ?.id === "intake"
              ? { ...base, channel: "meta", format: "post", date, occasion: occ.id, title: "Набор в январские группы", idea: "Старт после каникул, осталось N мест" }
              : { ...base, date, occasion: occ?.id },
      );
    }
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function fallbackTarget(p: Profile): Omit<TargetPlan, "updatedAt"> {
  const geo = `${p.city}, радиус 5 км от школы`;
  return {
    campaigns: [
      {
        platform: "meta",
        name: "Лиды · пробное занятие",
        objective: "Генерация лидов, мгновенная форма",
        adsets: [
          { name: "Родители · интересы", share: 0.5, age: "30–48", gender: "все", geo, interests: ["Образование детей", "Программирование", "Родительство", "Компьютерные игры"], languages: ["русский", "казахский"], placements: ["лента", "сторис", "Reels"], optimization: "Лиды", creatives: "Пост «Своя игра за 8 занятий», сторис с оффером" },
          { name: "Родители · широкая", share: 0.3, age: "30–50", gender: "все", geo, interests: ["Без интересов: AI ищет сам"], languages: ["русский", "казахский"], placements: ["Advantage+ плейсменты"], optimization: "Лиды", creatives: "Лучший креатив из первой группы" },
          { name: "Ретаргет · вовлечённые", share: 0.2, age: "25–55", gender: "все", geo: p.city, interests: ["Открыли форму, но не отправили", "Взаимодействовали с профилем 30 дней"], languages: ["русский", "казахский"], placements: ["лента", "сторис"], optimization: "Лиды", creatives: "Отзыв родителя, напоминание про бесплатное пробное" },
        ],
      },
      {
        platform: "tiktok",
        name: "Подростки · интерес",
        objective: "Лидогенерация, мгновенная форма",
        adsets: [
          { name: "Подростки · игры и IT", share: 0.6, age: "13–17", gender: "все", geo: p.city, interests: ["Игры", "Технологии", "Minecraft", "Roblox"], languages: ["русский", "казахский"], placements: ["Лента TikTok"], optimization: "Лиды", creatives: "POV-видео с учеником" },
          { name: "Родители · TikTok", share: 0.4, age: "30–45", gender: "все", geo: p.city, interests: ["Семья", "Образование"], languages: ["русский", "казахский"], placements: ["Лента TikTok"], optimization: "Лиды", creatives: "Ролик «один день на занятии»" },
        ],
      },
    ],
    leadForm: {
      title: "Запись на бесплатное пробное занятие",
      intro: "Оставьте номер — администратор напишет в WhatsApp и подберёт удобное время.",
      fields: ["Имя родителя", "Телефон", "Город"],
      questions: [
        { q: "Сколько лет ребёнку?", options: ["10–11", "12–13", "14–15", "16–17"] },
        { q: "Что интересно?", options: ["Игры", "Сайты", "Роботы", "Пока не знаем"] },
      ],
      thanks: "Спасибо! Напишем в WhatsApp в течение 15 минут в рабочее время.",
    },
    leadFlow: [
      "Заявка из формы сразу приходит в Addwise",
      "Администратору уходит уведомление в WhatsApp",
      "Родителю пишем в течение 15 минут и записываем на пробное",
      "За день до занятия — напоминание, после — предложение абонемента",
    ],
    exclusions: ["Текущие ученики и их родители", "Сотрудники школы", "Люди за пределами радиуса"],
    checklist: [
      { title: "Бизнес-портфолио Meta", note: "Нужно для доступа к рекламному аккаунту и лид-формам" },
      { title: "Рекламный аккаунт в тенге", note: "Платёж картой, валюта KZT, часовой пояс Астаны" },
      { title: "Политика конфиденциальности", note: "Ссылка обязательна для лид-формы" },
      { title: "Пиксель и Conversions API", note: "Чтобы AI видел, кто дошёл до пробного и оплаты" },
      { title: "Доступ к TikTok Ads для Казахстана", note: "Проверьте, доступно ли гео в вашем кабинете или нужен партнёрский аккаунт" },
      { title: "WhatsApp для заявок", note: "Номер администратора для мгновенных уведомлений" },
    ],
  };
}
