// Нулевой аккаунт: реклама ещё не запускалась, истории нет.
// Прогнозы строятся на оценках по нише (офлайн-образование для детей, Астана).

export type ChannelId = "meta" | "google" | "tiktok";

export interface Channel {
  id: ChannelId;
  name: string;
  short: string;
  mark: string;
  color: string;
  soft: string;
  role: string;
  // оценки по нише
  benchCpl: number; // цена заявки при опорном бюджете
  benchSpend: number;
  elasticity: number; // убывающая отдача
  trialRate: number; // доля заявок, дошедших до пробного
  saleRate: number; // доля заявок, ставших оплатой
}

export const CHANNELS: Channel[] = [
  {
    id: "meta",
    name: "Meta · Instagram",
    short: "Instagram",
    mark: "M",
    color: "#E1306C",
    soft: "#FDEEF3",
    role: "Заявки от родителей",
    benchCpl: 1_900,
    benchSpend: 200_000,
    elasticity: 0.8,
    trialRate: 0.42,
    saleRate: 0.13,
  },
  {
    id: "google",
    name: "Google Поиск",
    short: "Google",
    mark: "G",
    color: "#16A34A",
    soft: "#EDFBF2",
    role: "Горячий спрос",
    benchCpl: 2_700,
    benchSpend: 120_000,
    elasticity: 0.6,
    trialRate: 0.55,
    saleRate: 0.2,
  },
  {
    id: "tiktok",
    name: "TikTok",
    short: "TikTok",
    mark: "T",
    color: "#0F172A",
    soft: "#F1F5F9",
    role: "Интерес у подростков",
    benchCpl: 1_400,
    benchSpend: 80_000,
    elasticity: 0.86,
    trialRate: 0.28,
    saleRate: 0.06,
  },
];

export const CH: Record<ChannelId, Channel> = Object.fromEntries(CHANNELS.map((c) => [c.id, c])) as Record<ChannelId, Channel>;
export const CHANNEL_IDS = CHANNELS.map((c) => c.id);

export interface Profile {
  name: string;
  about: string;
  products: string[];
  price: number;
  goal: string;
  audience: string[];
  city: string;
  connected: ChannelId[];
}

export const DEFAULT_PROFILE: Profile = {
  name: "TeenDev",
  about: "Офлайн-школа программирования для подростков 12–17 лет в Астане. Группы до 8 человек, преподаватели-разработчики. Первое занятие бесплатно.",
  products: ["Python", "Веб-разработка", "Геймдев на Unity"],
  price: 45_000,
  goal: "Заявки на пробное занятие",
  audience: ["Родители 30–48", "Подростки 12–17"],
  city: "Астана",
  connected: [],
};

export const DEFAULT_BUDGET = 450_000;

export interface ChannelPlan {
  why: string;
  audience: string;
  format: string;
}

export interface Strategy {
  positioning: string;
  offer: string;
  segments: { name: string; note: string }[];
  channels: Record<ChannelId, ChannelPlan>;
  firstSteps: string[];
  insights: { title: string; body: string }[];
  keywords: string[];
  tests: string[];
}

export type CreativeStatus = "draft" | "review" | "active" | "paused";
export type CreativeFormat = "post" | "story" | "reels" | "search";

export const FORMATS: Record<CreativeFormat, { label: string; plural: [string, string, string]; cost: number }> = {
  post: { label: "Пост", plural: ["пост", "поста", "постов"], cost: 4 },
  story: { label: "Сторис", plural: ["сторис", "сторис", "сторис"], cost: 4 },
  reels: { label: "Видео", plural: ["видео", "видео", "видео"], cost: 12 },
  search: { label: "Поисковое объявление", plural: ["объявление", "объявления", "объявлений"], cost: 1 },
};

export const STRATEGY_COST = 10;

export const PACKAGES = [
  { id: "start", credits: 100, price: 4_990, note: "≈ 25 постов или сторис" },
  { id: "growth", credits: 500, price: 19_990, note: "≈ 125 постов или 40 видео", popular: true },
  { id: "pro", credits: 2_000, price: 69_990, note: "Для нескольких филиалов" },
];

export interface GenJob {
  id: string;
  channel: ChannelId;
  format: CreativeFormat;
  count: number;
  brief: string;
  cost: number;
  status: "awaiting" | "generating" | "done";
  progress: number;
  createdAt: number;
}

export interface Creative {
  id: string;
  channel: ChannelId;
  format?: CreativeFormat;
  image: string;
  headline: string;
  text: string;
  cta: string;
  status: CreativeStatus;
  /** A/B-пара: общий id пары, вариант и что проверяем. */
  pair?: string;
  variant?: "A" | "B";
  hypothesis?: string;
  /** Почему это должно сработать. */
  why?: string;
}

// Картинки креативов. Свои файлы кладите в /public/creatives/ и меняйте пути здесь.
export const CREATIVE_IMAGES = [
  "/creatives/creative-1.svg",
  "/creatives/creative-2.svg",
  "/creatives/creative-3.svg",
  "/creatives/creative-4.svg",
  "/creatives/creative-5.svg",
];

let imgCursor = 0;
export function nextImage() {
  return CREATIVE_IMAGES[imgCursor++ % CREATIVE_IMAGES.length];
}

// ---------- Аудитория ----------

export interface Persona {
  name: string;
  who: string;
  pains: string[];
  objections: string[];
  hooks: string[];
  channels: ChannelId[];
}

export interface FunnelStage {
  stage: string;
  goal: string;
  channels: ChannelId[];
  message: string;
  ai: string;
}

export interface AudiencePack {
  personas: Persona[];
  matrix: { segment: string; meta: string; google: string; tiktok: string }[];
  funnel: FunnelStage[];
}

// ---------- Конкуренты ----------

export interface Competitor {
  name: string;
  url?: string;
  format: string;
  offer: string;
  price: string;
  ages: string;
  channels: string[];
  strengths: string[];
  weaknesses: string[];
}

export interface CompetitorReport {
  summary: string;
  competitors: Competitor[];
  advantages: { title: string; body: string }[];
  risks: string[];
  sources: { title: string; url: string }[];
  grounded: boolean;
  updatedAt: number;
}

export const AUDIENCE_COST = 10;
export const COMPETITORS_COST = 15;

// ---------- Контент-календарь ----------

export interface Occasion {
  id: string;
  start: string; // YYYY-MM-DD
  end?: string;
  title: string;
  note: string;
  kind: "holiday" | "school" | "business";
}

// Даты каникул — по приказу Минпросвещения РК на 2026–2027 учебный год.
export const OCCASIONS: Occasion[] = [
  { id: "independence", start: "2026-12-16", title: "День Независимости", note: "Выходной: семьи дома, больше времени в соцсетях", kind: "holiday" },
  { id: "last-day", start: "2026-12-25", title: "Последний учебный день", note: "Родители думают, чем занять детей на каникулах", kind: "school" },
  { id: "winter-break", start: "2026-12-28", end: "2027-01-10", title: "Зимние каникулы", note: "14 дней без школы: спрос на интенсивы и кружки", kind: "school" },
  { id: "new-year", start: "2026-12-31", end: "2027-01-02", title: "Новый год", note: "Подарок-сертификат на обучение", kind: "holiday" },
  { id: "christmas", start: "2027-01-07", title: "Рождество", note: "Выходной день", kind: "holiday" },
  { id: "intake", start: "2027-01-11", title: "Набор в группы", note: "Начало 3 четверти: старт новых групп", kind: "business" },
];

export interface CalendarPost {
  id: string;
  date: string; // YYYY-MM-DD
  channel: ChannelId;
  format: CreativeFormat;
  title: string;
  idea: string;
  occasion?: string;
}

export const CALENDAR_COST = 10;

// ---------- Тарифы ----------

export type PlanId = "start" | "growth" | "pro";

export interface Plan {
  id: PlanId;
  name: string;
  price: number;
  budgetCap: number;
  channels: string;
  credits: number;
  features: string[];
  popular?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "start",
    name: "Старт",
    price: 29_900,
    budgetCap: 300_000,
    channels: "2 канала",
    credits: 100,
    features: ["Стратегия и креативы", "Перераспределение бюджета", "Еженедельный отчёт"],
  },
  {
    id: "growth",
    name: "Рост",
    price: 69_900,
    budgetCap: 1_000_000,
    channels: "3 канала",
    credits: 400,
    features: ["Всё из «Старт»", "Автопилот", "Отчёты в WhatsApp", "Анализ конкурентов каждый месяц"],
    popular: true,
  },
  {
    id: "pro",
    name: "Про",
    price: 149_900,
    budgetCap: 3_000_000,
    channels: "Все каналы и филиалы",
    credits: 1_500,
    features: ["Всё из «Рост»", "Несколько филиалов", "Приоритетная поддержка"],
  },
];

export const planFor = (budget: number): Plan => PLANS.find((p) => budget <= p.budgetCap) ?? PLANS[PLANS.length - 1];

export interface LedgerEntry {
  id: string;
  at: number;
  amount: number; // + пополнение, − списание
  title: string;
}

// ---------- Таргет ----------

export type TargetPlatform = "meta" | "tiktok";

export interface AdSet {
  name: string;
  share: number; // доля бюджета кампании, 0–1
  age: string;
  gender: string;
  geo: string;
  interests: string[];
  languages: string[];
  placements: string[];
  optimization: string;
  creatives: string; // какие креативы крутим
}

export interface Campaign {
  platform: TargetPlatform;
  name: string;
  objective: string;
  adsets: AdSet[];
}

export interface TargetPlan {
  campaigns: Campaign[];
  leadForm: { title: string; intro: string; fields: string[]; questions: { q: string; options: string[] }[]; thanks: string };
  leadFlow: string[];
  exclusions: string[];
  checklist: { title: string; note: string }[];
  updatedAt: number;
}

export const TARGET_COST = 10;

// ---------- Подключение Meta ----------

export interface MetaConnection {
  user: string;
  business: { id: string; name: string };
  adAccount: { id: string; name: string; currency: string; timezone: string };
  page: { id: string; name: string };
  instagram: { id: string; username: string } | null;
  pixel: { id: string; name: string } | null;
  connectedAt: number;
}

/** Права, которые запрашивает Addwise у Meta, и что они дают. */
export const META_PERMISSIONS = [
  { scope: "ads_management", title: "Управление рекламой", body: "Создавать кампании, менять бюджеты и ставки, включать и выключать объявления" },
  { scope: "ads_read", title: "Статистика рекламы", body: "Видеть расход, клики и заявки, чтобы принимать решения" },
  { scope: "leads_retrieval", title: "Заявки из лид-форм", body: "Забирать заявки и сразу отправлять их вам" },
  { scope: "pages_show_list", title: "Список страниц", body: "Выбрать страницу, от имени которой идёт реклама" },
  { scope: "instagram_basic", title: "Профиль Instagram", body: "Показывать рекламу от имени вашего Instagram" },
  { scope: "business_management", title: "Бизнес-портфолио", body: "Найти рекламные аккаунты и пиксели вашей компании" },
];
