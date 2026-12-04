// Демо-данные: TeenDev, офлайн-школа программирования для подростков, Астана.
// Все цифры правдоподобные, но вымышленные.

export type ChannelId = "meta" | "google" | "tiktok" | "youtube" | "mail";

export interface Channel {
  id: ChannelId;
  name: string;
  short: string;
  mark: string;
  color: string;
  soft: string;
  role: string;
  format: string;
  audience: string;
  why: string;
  // факт за 30 дней
  spend: number;
  impressions: number;
  clicks: number;
  leads: number;
  trials: number;
  sales: number;
  verdict: "scale" | "hold" | "cut";
  status: "active" | "learning" | "limited";
}

export const COURSE_PRICE = 45_000; // абонемент в месяц
export const MONTHLY_BUDGET = 450_000;

export const BUSINESS = {
  name: "TeenDev",
  site: "teendev.kz",
  city: "Астана",
  category: "Офлайн-школа программирования для подростков",
  products: ["Python", "Веб-разработка", "Геймдев на Unity", "Робототехника"],
  offer: "Первое занятие бесплатно",
  goal: "Заявки на пробное занятие",
  price: COURSE_PRICE,
  segments: [
    { name: "Родители 30–48 лет", note: "Принимают решение и платят" },
    { name: "Подростки 12–17 лет", note: "Инициируют интерес" },
  ],
};

export const CHANNELS: Channel[] = [
  {
    id: "meta",
    name: "Meta · Instagram",
    short: "Meta",
    mark: "M",
    color: "#2563EB",
    soft: "#EFF4FF",
    role: "Основной источник заявок",
    format: "Reels + лид-форма",
    audience: "Родители 30–48, Есиль и Нура, интересы: образование детей",
    why: "Родители проводят в Instagram больше всего времени. Лид-форма снимает трение: заявка без перехода на сайт.",
    spend: 176_000,
    impressions: 186_400,
    clicks: 4_120,
    leads: 104,
    trials: 46,
    sales: 14,
    verdict: "scale",
    status: "active",
  },
  {
    id: "google",
    name: "Google Поиск",
    short: "Google",
    mark: "G",
    color: "#16A34A",
    soft: "#EDFBF2",
    role: "Горячий спрос",
    format: "Поисковые объявления",
    audience: "Запросы «курсы программирования для детей Астана» и 46 похожих",
    why: "Ловим тех, кто уже ищет курсы. Самая высокая конверсия в пробное занятие.",
    spend: 108_000,
    impressions: 21_900,
    clicks: 1_710,
    leads: 41,
    trials: 24,
    sales: 9,
    verdict: "scale",
    status: "active",
  },
  {
    id: "tiktok",
    name: "TikTok",
    short: "TikTok",
    mark: "T",
    color: "#0F172A",
    soft: "#F1F5F9",
    role: "Интерес у подростков",
    format: "Вертикальные видео 9–15 сек",
    audience: "Подростки 13–17, интересы: игры, Roblox, Minecraft, IT",
    why: "Подросток приходит к родителю с готовым «хочу». Дешёвые заявки, но ниже конверсия в оплату.",
    spend: 68_000,
    impressions: 241_000,
    clicks: 3_480,
    leads: 52,
    trials: 15,
    sales: 3,
    verdict: "hold",
    status: "active",
  },
  {
    id: "youtube",
    name: "YouTube",
    short: "YouTube",
    mark: "Y",
    color: "#DC2626",
    soft: "#FEF0F0",
    role: "Доверие и охват",
    format: "Pre-roll 15 сек",
    audience: "Родители, смотрящие образовательный и семейный контент",
    why: "Работает на узнаваемость и прогревает аудиторию для Meta. Как прямой источник заявок дорогой.",
    spend: 46_000,
    impressions: 92_300,
    clicks: 410,
    leads: 11,
    trials: 4,
    sales: 1,
    verdict: "cut",
    status: "limited",
  },
  {
    id: "mail",
    name: "Листовки · Direct mail",
    short: "Листовки",
    mark: "✉",
    color: "#D97706",
    soft: "#FFF7E8",
    role: "Локальное присутствие",
    format: "Листовки A5 с QR у школ и ЖК",
    audience: "Семьи в радиусе 2 км от школы",
    why: "Люди выбирают кружок рядом с домом. QR-код считает каждую заявку.",
    spend: 34_000,
    impressions: 6_000,
    clicks: 212,
    leads: 9,
    trials: 6,
    sales: 2,
    verdict: "hold",
    status: "active",
  },
];

export const CH: Record<ChannelId, Channel> = Object.fromEntries(
  CHANNELS.map((c) => [c.id, c]),
) as Record<ChannelId, Channel>;

export const DEFAULT_ALLOCATION: Record<ChannelId, number> = {
  meta: 0.4,
  google: 0.25,
  tiktok: 0.15,
  youtube: 0.12,
  mail: 0.08,
};

// ---------- Ряды по дням (детерминированные) ----------

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

export interface DayPoint {
  date: string;
  label: string;
  meta: number;
  google: number;
  tiktok: number;
  youtube: number;
  mail: number;
  leads: number;
  spend: number;
  cpl: number;
}

function buildSeries(): DayPoint[] {
  const rnd = mulberry32(42);
  const days = 30;
  const end = new Date(2026, 11, 5);
  // рост к концу периода: AI оптимизирует
  const weights = Array.from({ length: days }, (_, i) => 0.7 + (i / days) * 0.6 + rnd() * 0.35 + (([5, 6].includes(new Date(2026, 10, 6 + i).getDay()) ? -0.15 : 0)));
  const wsum = weights.reduce((a, b) => a + b, 0);
  const out: DayPoint[] = [];
  const carry: Record<ChannelId, number> = { meta: 0, google: 0, tiktok: 0, youtube: 0, mail: 0 };
  for (let i = 0; i < days; i++) {
    const d = new Date(end);
    d.setDate(end.getDate() - (days - 1 - i));
    const p: DayPoint = {
      date: d.toISOString().slice(0, 10),
      label: `${d.getDate()} ${MONTHS[d.getMonth()]}`,
      meta: 0, google: 0, tiktok: 0, youtube: 0, mail: 0, leads: 0, spend: 0, cpl: 0,
    };
    for (const c of CHANNELS) {
      // YouTube срезали 2 декабря — его доля падает в конце
      const cutFactor = c.id === "youtube" && i >= 26 ? 0.35 : 1;
      const exact = (c.leads * weights[i]) / wsum * (0.75 + rnd() * 0.5) * cutFactor + carry[c.id];
      const v = Math.max(0, Math.round(exact));
      carry[c.id] = exact - v;
      p[c.id] = v;
      p.leads += v;
      p.spend += (c.spend / days) * (0.85 + rnd() * 0.3) * cutFactor;
    }
    p.spend = Math.round(p.spend);
    p.cpl = p.leads ? Math.round(p.spend / p.leads) : 0;
    out.push(p);
  }
  return out;
}

export const SERIES = buildSeries();

// ---------- Креативы ----------
// Чтобы подставить свои картинки: положите файлы в /public/creatives/
// и поменяйте пути в CREATIVE_IMAGES.
export const CREATIVE_IMAGES = [
  "/creatives/creative-1.svg",
  "/creatives/creative-2.svg",
  "/creatives/creative-3.svg",
  "/creatives/creative-4.svg",
  "/creatives/creative-5.svg",
];

export type CreativeStatus = "best" | "active" | "test" | "moderation" | "paused" | "draft";

export interface Creative {
  id: string;
  channel: ChannelId;
  image: string;
  headline: string;
  text: string;
  cta: string;
  status: CreativeStatus;
  metricLabel: string;
  metric: string;
  cpl?: number;
  leads?: number;
  createdAt: string;
  isNew?: boolean;
}

export const CREATIVES: Creative[] = [
  {
    id: "c1",
    channel: "meta",
    image: CREATIVE_IMAGES[0],
    headline: "Ваш подросток сидит в телефоне? Пусть создаёт игры, а не только играет",
    text: "За 8 занятий ребёнок соберёт свою первую игру на Python. Маленькие группы до 8 человек, преподаватели-разработчики. Первое занятие бесплатно.",
    cta: "Записаться на пробное",
    status: "best",
    metricLabel: "CTR",
    metric: "2,4%",
    cpl: 1_540,
    leads: 61,
    createdAt: "12 ноя",
  },
  {
    id: "c2",
    channel: "google",
    image: CREATIVE_IMAGES[1],
    headline: "Курсы программирования для детей — Астана | Первое занятие бесплатно",
    text: "Python, веб и геймдев для подростков 12–17 лет. Группы до 8 человек. Запишитесь на пробное за 1 минуту.",
    cta: "Записаться",
    status: "active",
    metricLabel: "CTR",
    metric: "7,8%",
    cpl: 2_630,
    leads: 41,
    createdAt: "8 ноя",
  },
  {
    id: "c3",
    channel: "tiktok",
    image: CREATIVE_IMAGES[2],
    headline: "POV: тебе 14 и ты сделал свою первую игру",
    text: "Покажи это родителям 👀 Первое занятие в TeenDev бесплатно.",
    cta: "Хочу так же",
    status: "active",
    metricLabel: "CTR",
    metric: "1,9%",
    cpl: 1_310,
    leads: 52,
    createdAt: "29 ноя",
  },
  {
    id: "c4",
    channel: "youtube",
    image: CREATIVE_IMAGES[3],
    headline: "Первая игра за 8 занятий",
    text: "15 секунд: подросток показывает игру, которую сделал сам. Финал: «TeenDev. Первое занятие бесплатно».",
    cta: "Узнать расписание",
    status: "test",
    metricLabel: "Досмотры",
    metric: "31%",
    cpl: 4_180,
    leads: 11,
    createdAt: "10 ноя",
  },
  {
    id: "c5",
    channel: "mail",
    image: CREATIVE_IMAGES[4],
    headline: "Кружок программирования в 7 минутах от дома",
    text: "Листовка A5 у школ и ЖК. QR-код ведёт на запись, каждая заявка считается.",
    cta: "Сканируйте QR",
    status: "active",
    metricLabel: "Сканы QR",
    metric: "212",
    cpl: 3_780,
    leads: 9,
    createdAt: "15 ноя",
  },
];

// ---------- Решения AI ----------

export type DecisionStatus = "applied" | "pending" | "reverted" | "rejected";

export interface Decision {
  id: string;
  date: string;
  time: string;
  kind: "move" | "pause" | "bid" | "audience" | "creative";
  title: string;
  from?: ChannelId;
  to?: ChannelId;
  amount?: number;
  reason: string;
  evidence: { label: string; before: string; after: string; good?: boolean }[];
  impact: string;
  confidence: number;
  status: DecisionStatus;
}

export const DECISIONS: Decision[] = [
  {
    id: "d1",
    date: "2 дек",
    time: "09:14",
    kind: "move",
    title: "Перенесли 38 000 ₸ из YouTube в Meta",
    from: "youtube",
    to: "meta",
    amount: 38_000,
    reason:
      "За 14 дней заявка из YouTube стоила 4 180 ₸, из Meta 1 690 ₸. Конверсия в пробное у Meta выше (44% против 36%). YouTube оставили на минимуме для прогрева аудитории.",
    evidence: [
      { label: "CPL YouTube", before: "4 180 ₸", after: "4 180 ₸" },
      { label: "CPL Meta", before: "1 690 ₸", after: "1 540 ₸", good: true },
      { label: "Заявок в день", before: "6,4", after: "8,1", good: true },
    ],
    impact: "+18 заявок в месяц при том же бюджете",
    confidence: 0.92,
    status: "applied",
  },
  {
    id: "d2",
    date: "29 ноя",
    time: "18:40",
    kind: "creative",
    title: "Заменили выгоревший креатив в TikTok",
    to: "tiktok",
    reason:
      "CTR видео «Летний лагерь» упал с 1,9% до 0,6% за 5 дней: аудитория устала. Запустили новый вариант «POV: тебе 14…».",
    evidence: [
      { label: "CTR", before: "0,6%", after: "1,9%", good: true },
      { label: "CPL", before: "2 900 ₸", after: "1 310 ₸", good: true },
    ],
    impact: "CPL в TikTok снизился в 2,2 раза",
    confidence: 0.88,
    status: "applied",
  },
  {
    id: "d3",
    date: "26 ноя",
    time: "11:02",
    kind: "bid",
    title: "Подняли ставку в Google на +20% по 6 ключевым запросам",
    to: "google",
    reason:
      "Конкуренты забирали верхние позиции по запросу «курсы программирования для детей астана». Это самый горячий спрос: 59% кликнувших приходят на пробное.",
    evidence: [
      { label: "Доля показов", before: "41%", after: "63%", good: true },
      { label: "CPL", before: "2 480 ₸", after: "2 630 ₸" },
    ],
    impact: "+9 заявок за неделю, CPL вырос всего на 6%",
    confidence: 0.84,
    status: "applied",
  },
  {
    id: "d4",
    date: "22 ноя",
    time: "15:27",
    kind: "audience",
    title: "Сузили аудиторию Meta до районов рядом со школой",
    to: "meta",
    reason:
      "68% записавшихся на пробное живут в Есиле и Нуре. Широкая аудитория по всей Астане давала дешёвые, но «холодные» заявки.",
    evidence: [
      { label: "CPL", before: "2 140 ₸", after: "1 690 ₸", good: true },
      { label: "Доходимость", before: "31%", after: "44%", good: true },
    ],
    impact: "CPL −21%, доходимость до пробного +13 п.п.",
    confidence: 0.9,
    status: "applied",
  },
  {
    id: "d5",
    date: "18 ноя",
    time: "10:05",
    kind: "move",
    title: "Перераспределили 12 000 ₸ внутри листовок: от школ к ЖК",
    to: "mail",
    reason: "Листовки у входа в ЖК дают в 2,3 раза больше сканов QR, чем у школ: родители читают их дома, а не на бегу.",
    evidence: [
      { label: "Сканов на 1000 листовок", before: "17", after: "39", good: true },
    ],
    impact: "Стоимость заявки с листовок −34%",
    confidence: 0.77,
    status: "applied",
  },
];

export const PENDING_DECISION: Decision = {
  id: "p1",
  date: "Сегодня",
  time: "",
  kind: "move",
  title: "Предлагаю перенести 25 000 ₸ из TikTok в Google",
  from: "tiktok",
  to: "google",
  amount: 25_000,
  reason:
    "Заявки из TikTok дешёвые (1 310 ₸), но до пробного доходят только 29%. В Google доходят 59%. В пересчёте на оплату ученик из Google стоит 12 000 ₸, из TikTok 22 700 ₸.",
  evidence: [
    { label: "Цена оплаты · TikTok", before: "22 700 ₸", after: "—" },
    { label: "Цена оплаты · Google", before: "12 000 ₸", after: "—", good: true },
    { label: "Прогноз продаж/мес", before: "29", after: "32", good: true },
  ],
  impact: "Прогноз: +3 оплаты в месяц (+135 000 ₸ выручки)",
  confidence: 0.81,
  status: "pending",
};

// ---------- Заявки ----------

export interface Lead {
  id: string;
  name: string;
  age: number;
  course: string;
  channel: ChannelId;
  time: string;
  stage: "new" | "trial" | "paid";
}

export const LEAD_POOL: Omit<Lead, "id" | "time" | "stage">[] = [
  { name: "Айгерим, мама Алихана", age: 13, course: "Python", channel: "meta" },
  { name: "Ерлан", age: 15, course: "Геймдев на Unity", channel: "tiktok" },
  { name: "Динара, мама Амира", age: 12, course: "Робототехника", channel: "google" },
  { name: "Асель, мама Санжара", age: 14, course: "Python", channel: "meta" },
  { name: "Нурсултан, папа Айлин", age: 13, course: "Веб-разработка", channel: "google" },
  { name: "Мадина", age: 16, course: "Веб-разработка", channel: "tiktok" },
  { name: "Гульнара, мама Тимура", age: 12, course: "Python", channel: "mail" },
  { name: "Жанна, мама Арсена", age: 15, course: "Геймдев на Unity", channel: "meta" },
  { name: "Бауыржан, папа Ильяса", age: 14, course: "Python", channel: "youtube" },
  { name: "Алия, мама Дамира", age: 13, course: "Робототехника", channel: "meta" },
];

export const INITIAL_LEADS: Lead[] = [
  { id: "l1", name: "Сауле, мама Ерасыла", age: 13, course: "Python", channel: "meta", time: "12 мин назад", stage: "new" },
  { id: "l2", name: "Арман", age: 15, course: "Геймдев на Unity", channel: "tiktok", time: "34 мин назад", stage: "new" },
  { id: "l3", name: "Камила, мама Адель", age: 12, course: "Робототехника", channel: "google", time: "1 ч назад", stage: "trial" },
  { id: "l4", name: "Данияр, папа Медины", age: 14, course: "Веб-разработка", channel: "google", time: "2 ч назад", stage: "trial" },
  { id: "l5", name: "Индира, мама Нурлана", age: 13, course: "Python", channel: "mail", time: "3 ч назад", stage: "paid" },
];
