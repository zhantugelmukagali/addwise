import { CH, CHANNELS, CREATIVE_IMAGES, type ChannelId, type Creative, type Decision } from "./data";
import { forecast, optimize } from "./model";
import { num, tenge } from "./format";

export type Block =
  | { type: "text"; text: string }
  | { type: "kpis" }
  | { type: "chart" }
  | {
      type: "allocation";
      budget: number;
      alloc: Record<ChannelId, number>;
      prevBudget: number;
      prevAlloc: Record<ChannelId, number>;
      applied?: boolean;
    }
  | { type: "creatives"; items: Creative[]; launched?: boolean }
  | { type: "decision"; id: string }
  | { type: "steps"; title: string; items: { title: string; body: string }[] }
  | { type: "suggest"; items: string[] };

export interface ChatMessage {
  id: string;
  role: "user" | "ai";
  blocks: Block[];
  thinking?: string[];
  time: string;
}

export interface DirectorCtx {
  budget: number;
  allocation: Record<ChannelId, number>;
  decisions: Decision[];
}

export interface Reply {
  thinking: string[];
  blocks: Block[];
}

export const STARTER_PROMPTS = [
  "Как прошла неделя?",
  "Почему урезали YouTube?",
  "Сделай креативы под зимний интенсив",
  "Увеличь бюджет до 600 000 ₸",
  "Что делать дальше?",
  "Как работает TikTok?",
];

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

function themeFrom(text: string) {
  const m = text.match(/(?:под|для|про)\s+(.+)$/i);
  let raw = m ? m[1].replace(/[.!?]+$/, "").trim() : "зимний интенсив";
  if (/youtube|ютуб|tiktok|тикток|instagram|инстаграм|google|гугл|meta/i.test(raw) || raw.length < 4) raw = "зимний интенсив";
  return raw.length > 40 ? raw.slice(0, 40) : raw;
}

let gid = 0;
export function makeCreatives(theme: string): Creative[] {
  const T = theme.charAt(0).toUpperCase() + theme.slice(1);
  const stamp = Date.now().toString(36);
  const items: Omit<Creative, "id">[] = [
    {
      channel: "meta",
      image: CREATIVE_IMAGES[0],
      headline: `${T}: игра своими руками за 10 дней`,
      text: `Пока все сидят в телефоне, ваш подросток соберёт свою первую игру на Python. ${T} в TeenDev: 10 занятий, группы до 8 человек. Пробное бесплатно.`,
      cta: "Записаться на пробное",
      status: "draft",
      metricLabel: "Прогноз CTR",
      metric: "2,6%",
      cpl: 1_480,
      createdAt: "Только что",
      isNew: true,
    },
    {
      channel: "tiktok",
      image: CREATIVE_IMAGES[2],
      headline: `Как я провёл ${theme.toLowerCase().includes("каникул") ? "каникулы" : "зиму"}: сделал игру, а не прокрастинировал`,
      text: `${T} в TeenDev. Покажи родителям, вдруг согласятся 😉`,
      cta: "Хочу на интенсив",
      status: "draft",
      metricLabel: "Прогноз CTR",
      metric: "2,1%",
      cpl: 1_350,
      createdAt: "Только что",
      isNew: true,
    },
    {
      channel: "google",
      image: CREATIVE_IMAGES[1],
      headline: `${T} по программированию для детей | Астана`,
      text: "10 занятий, Python и геймдев для 12–17 лет. Группы до 8 человек. Места ограничены, запишитесь на пробное.",
      cta: "Записаться",
      status: "draft",
      metricLabel: "Прогноз CTR",
      metric: "8,3%",
      cpl: 2_450,
      createdAt: "Только что",
      isNew: true,
    },
  ];
  return items.map((c) => ({ ...c, id: `g-${stamp}-${gid++}` }));
}

const has = (t: string, ...words: string[]) => words.some((w) => t.includes(w));

export function respond(input: string, ctx: DirectorCtx): Reply {
  const t = input.toLowerCase();
  const f = forecast(ctx.budget, ctx.allocation);

  // --- бюджет ---
  const b = parseBudget(input);
  if (b && has(t, "бюджет", "увелич", "уменьш", "сократ", "подним", "сниз", "постав", "₸", "тенге", "тыс", "млн")) {
    const alloc = optimize(b);
    const nf = forecast(b, alloc);
    const up = b > ctx.budget;
    return {
      thinking: [
        "Смотрю текущую отдачу каждого канала",
        "Проверяю потолок спроса в Google по 47 запросам",
        `Моделирую распределение ${tenge(b)} с убывающей отдачей`,
        "Считаю прогноз заявок и оплат",
      ],
      blocks: [
        {
          type: "text",
          text: up
            ? `Пересчитал медиаплан на **${tenge(b)}** в месяц. Прогноз: **${Math.round(nf.leads)} заявок** вместо ${Math.round(f.leads)} и **${Math.round(nf.sales)} оплат** вместо ${Math.round(f.sales)}.\n\nЗаявка подорожает с ${tenge(f.cpl)} до ${tenge(nf.cpl)}: дешёвый поисковый спрос в Google почти выбран, поэтому дополнительные деньги в основном уходят в Meta и TikTok, где охват больше.`
            : `Пересчитал медиаплан на **${tenge(b)}** в месяц. Прогноз: **${Math.round(nf.leads)} заявок** и **${Math.round(nf.sales)} оплат**.\n\nПри сокращении первым делом режу охватные каналы, а Google сохраняю: там самые горячие заявки, их терять дороже всего.`,
        },
        { type: "allocation", budget: b, alloc, prevBudget: ctx.budget, prevAlloc: ctx.allocation },
        { type: "suggest", items: ["Что будет, если 1 млн ₸?", "Почему так мало YouTube?", "Покажи итоги недели"] },
      ],
    };
  }

  // --- креативы ---
  if (has(t, "креатив", "объявлен", "баннер", "видео", "текст", "придумай", "сгенерир", "вариант")) {
    const theme = themeFrom(input);
    return {
      thinking: [
        "Анализирую 5 лучших креативов TeenDev за 30 дней",
        "Смотрю, что сейчас крутят конкуренты в Астане",
        `Пишу тексты под тему «${theme}»`,
        "Подбираю визуал под форматы Instagram, TikTok и Google",
        "Проверяю на правила площадок",
      ],
      blocks: [
        {
          type: "text",
          text: `Готово, 3 варианта под **«${theme}»**. Взял за основу лучший креатив месяца (CTR 2,4% в Instagram): боль родителя «сидит в телефоне» и конкретный результат «своя игра».\n\nПредлагаю запустить их как A/B-тест против текущих объявлений, на 15% бюджета канала. Через 4–5 дней оставлю победителей.`,
        },
        { type: "creatives", items: makeCreatives(theme) },
        { type: "suggest", items: ["Сделай ещё вариант для YouTube", "Почему такая цена заявки?", "Что делать дальше?"] },
      ],
    };
  }

  // --- вернуть / отменить ---
  if (has(t, "верни", "отмени", "откат")) {
    return {
      thinking: ["Проверяю, что изменилось после решения", "Оцениваю последствия отката"],
      blocks: [
        {
          type: "text",
          text: "Могу вернуть, но не советую: после переноса заявок стало на **27% больше** при том же бюджете. Если откатить, по прогнозу потеряем ~18 заявок в месяц.\n\nЕсли всё же нужно, откройте раздел «Решения AI» и нажмите «Откатить» у этого решения.",
        },
        { type: "suggest", items: ["Ок, оставляем", "Что делать дальше?"] },
      ],
    };
  }

  // --- YouTube / решения ---
  if (has(t, "youtube", "ютуб", "урезал", "перекин", "перенес", "почему", "решени")) {
    const d = ctx.decisions.find((x) => x.id === "d1");
    return {
      thinking: ["Открываю журнал решений", "Поднимаю данные, на которых принималось решение", "Сверяю с результатами после изменения"],
      blocks: [
        {
          type: "text",
          text: `2 декабря я перенёс **38 000 ₸ из YouTube в Meta**. Причина в цене заявки: за 14 дней в YouTube она стоила **4 180 ₸**, в Instagram **1 690 ₸**, а до пробного занятия из Instagram доходят чаще.\n\nYouTube я не выключил полностью. Он работает как «прогрев»: родители, которые видели ролик, на 27% чаще оставляют заявку в Instagram. Поэтому оставил минимальный бюджет на охват.`,
        },
        ...(d ? [{ type: "decision" as const, id: d.id }] : []),
        {
          type: "text",
          text: "Результат за 3 дня: заявок в день стало **8,1 вместо 6,4**, общий бюджет не изменился.",
        },
        { type: "suggest", items: ["Верни YouTube обратно", "Какие ещё решения ты принимал?", "Как прошла неделя?"] },
      ],
    };
  }

  // --- TikTok ---
  if (has(t, "tiktok", "тикток", "тик ток")) {
    return {
      thinking: ["Собираю статистику TikTok за 30 дней", "Сравниваю путь заявки: от клика до оплаты", "Считаю реальную стоимость ученика"],
      blocks: [
        {
          type: "text",
          text: `TikTok даёт **самые дешёвые заявки: ${tenge(1310)}**. Но пишут в основном сами подростки, и до пробного доходят только **29%** (родитель ещё не в курсе).\n\nЕсли считать до оплаты, ученик из TikTok стоит **22 700 ₸**, из Google **12 000 ₸**. Поэтому я держу TikTok на ~15% бюджета: он создаёт интерес, который потом «дожимают» Instagram и Google.`,
        },
        {
          type: "steps",
          title: "Что я уже делаю с TikTok",
          items: [
            { title: "Добавил в лид-форму вопрос «Номер родителя»", body: "Тестирую со вчерашнего дня. Ожидаю рост доходимости до 38–40%." },
            { title: "Ретаргет в Instagram на родителей", body: "Тем, чей ребёнок оставил заявку, показываем отдельное объявление для взрослых." },
            { title: "Ротация креативов каждые 5–7 дней", body: "В TikTok ролики выгорают быстрее всего, CTR падает уже на 5-й день." },
          ],
        },
        { type: "suggest", items: ["Перенеси часть TikTok в Google", "Сделай креативы для TikTok", "Что делать дальше?"] },
      ],
    };
  }

  // --- итоги ---
  if (has(t, "недел", "итог", "как дела", "результат", "отчёт", "отчет", "сколько", "статистик", "прошл")) {
    return {
      thinking: ["Собираю данные из 5 рекламных кабинетов", "Сверяю заявки с CRM: кто дошёл до пробного", "Сравниваю с прошлой неделей"],
      blocks: [
        {
          type: "text",
          text: `Неделя хорошая. **56 заявок** (+24% к прошлой), средняя цена **1 870 ₸** (−11%). На пробное записались 26 человек, 8 уже оплатили абонемент.\n\nЛучше всего отработал Instagram после того, как я сузил аудиторию до районов рядом со школой.`,
        },
        { type: "kpis" },
        { type: "chart" },
        {
          type: "text",
          text: "Одна проблема: в выходные заявок почти вдвое меньше, а бюджет тратится так же. Предлагаю снизить ставки в субботу и воскресенье на 30% и вернуть их в понедельник.",
        },
        { type: "suggest", items: ["Сделай так с выходными", "Почему урезали YouTube?", "Что делать дальше?"] },
      ],
    };
  }

  // --- выходные ---
  if (has(t, "выходн", "сделай так")) {
    return {
      thinking: ["Строю расписание показов по дням недели", "Применяю правило к Meta, Google и TikTok"],
      blocks: [
        {
          type: "text",
          text: "Готово. С этой субботы ставки в выходные будут **на 30% ниже**, освободившиеся ~9 000 ₸ в неделю распределю на понедельник–вторник, когда родители активнее всего оставляют заявки.\n\nЗаписал это в журнал решений, откатить можно в один клик.",
        },
        { type: "suggest", items: ["Как прошла неделя?", "Что делать дальше?"] },
      ],
    };
  }

  // --- конкуренты ---
  if (has(t, "конкурент")) {
    return {
      thinking: ["Сканирую библиотеку рекламы Meta по Астане", "Смотрю выдачу Google по 47 запросам", "Сравниваю офферы и цены"],
      blocks: [
        {
          type: "text",
          text: "Нашёл **9 школ программирования** в Астане, которые сейчас крутят рекламу. Что заметил:",
        },
        {
          type: "steps",
          title: "Ключевые наблюдения",
          items: [
            { title: "6 из 9 обещают «бесплатное пробное»", body: "Наш оффер перестаёт выделяться. Предлагаю тест: «Пробное + готовая мини-игра ребёнка в подарок»." },
            { title: "Почти никто не говорит с подростками", body: "Все объявления для родителей. В TikTok у нас почти нет конкуренции, поэтому там дешёвый CPL." },
            { title: "Двое конкурентов поднимают ставки в Google", body: "Цена клика по главному запросу выросла на 14% за 2 недели. Слежу и держу долю показов выше 60%." },
          ],
        },
        { type: "suggest", items: ["Сделай креативы под новый оффер", "Что делать дальше?"] },
      ],
    };
  }

  // --- рекомендации ---
  if (has(t, "что делать", "совет", "рекоменд", "дальше", "улучш", "план", "стратег")) {
    return {
      thinking: ["Оцениваю потенциал каждого канала", "Ищу узкие места в воронке", "Приоритизирую по влиянию на выручку"],
      blocks: [
        { type: "text", text: "Три шага на ближайшие 2 недели, по убыванию эффекта:" },
        {
          type: "steps",
          title: "Приоритеты",
          items: [
            {
              title: "Перенести 25 000 ₸ из TikTok в Google",
              body: "Прогноз +3 оплаты в месяц. Сумма выше лимита автопилота, поэтому жду вашего одобрения в разделе «Решения».",
            },
            {
              title: "Запустить кампанию «Зимний интенсив» с 15 декабря",
              body: "Каникулы — пик спроса. Подготовлю креативы и медиаплан, нужен только ваш ответ по датам и цене интенсива.",
            },
            {
              title: "Напоминания тем, кто не дошёл на пробное",
              body: "55% заявок не доходят. WhatsApp-напоминание за день до занятия обычно поднимает доходимость на 10–15 п.п.",
            },
          ],
        },
        { type: "suggest", items: ["Сделай креативы под зимний интенсив", "Увеличь бюджет до 600 000 ₸", "Расскажи про конкурентов"] },
      ],
    };
  }

  // --- общий ответ ---
  return {
    thinking: ["Разбираю вопрос", "Смотрю актуальные данные по кампаниям"],
    blocks: [
      {
        type: "text",
        text: `Сейчас реклама TeenDev работает в **5 каналах** с бюджетом **${tenge(ctx.budget)}** в месяц. За 30 дней: **${num(217)} заявок** по ${tenge(1991)}, 29 оплат, окупаемость **3,0x**.\n\nЯ могу пересчитать бюджет, сделать новые креативы, объяснить любое своё решение или разобрать отдельный канал. С чего начнём?`,
      },
      { type: "suggest", items: STARTER_PROMPTS.slice(0, 4) },
    ],
  };
}

export function welcome(budget: number): Block[] {
  const top = [...CHANNELS].sort((a, b) => b.leads - a.leads)[0];
  return [
    {
      type: "text",
      text: `Доброе утро! Я ваш AI-директор по маркетингу. Коротко о том, что произошло, пока вас не было:\n\n• Вчера пришло **9 заявок** на пробное, лучший канал — ${CH[top.id].short}.\n• Перенёс бюджет с YouTube в Instagram, заявок стало на 27% больше.\n• Подготовил предложение по TikTok: нужно ваше одобрение.\n\nБюджет на месяц **${tenge(budget)}**, за 5 дней декабря потрачено 16%, идём точно по плану.`,
    },
    { type: "kpis" },
    { type: "suggest", items: STARTER_PROMPTS },
  ];
}
