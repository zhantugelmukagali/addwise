import { CHANNELS, COURSE_PRICE, DEFAULT_ALLOCATION, MONTHLY_BUDGET, type ChannelId } from "./data";

// Модель отдачи канала: заявки = k · расход^e (убывающая отдача).
// k калибруется по фактическим данным за 30 дней.
// Эластичность своя у каждого канала: поисковый спрос в Google ограничен,
// охватные каналы масштабируются легче.
const ELASTICITY: Record<ChannelId, number> = {
  meta: 0.8,
  google: 0.6,
  tiktok: 0.86,
  youtube: 0.78,
  mail: 0.7,
};

const K: Record<ChannelId, number> = Object.fromEntries(
  CHANNELS.map((c) => [c.id, c.leads / Math.pow(MONTHLY_BUDGET * DEFAULT_ALLOCATION[c.id], ELASTICITY[c.id])]),
) as Record<ChannelId, number>;

const TRIAL_RATE: Record<ChannelId, number> = Object.fromEntries(
  CHANNELS.map((c) => [c.id, c.trials / c.leads]),
) as Record<ChannelId, number>;

const SALE_RATE: Record<ChannelId, number> = Object.fromEntries(
  CHANNELS.map((c) => [c.id, c.sales / c.leads]),
) as Record<ChannelId, number>;

export const MIN_SHARE: Record<ChannelId, number> = {
  meta: 0.15,
  google: 0.1,
  tiktok: 0.08,
  youtube: 0.04,
  mail: 0.05,
};
export const MAX_SHARE = 0.48;

export function channelForecast(id: ChannelId, spend: number) {
  const leads = spend > 0 ? K[id] * Math.pow(spend, ELASTICITY[id]) : 0;
  const trials = leads * TRIAL_RATE[id];
  const sales = leads * SALE_RATE[id];
  return { leads, trials, sales, cpl: leads ? spend / leads : 0, revenue: sales * COURSE_PRICE };
}

export function forecast(budget: number, alloc: Record<ChannelId, number>) {
  let leads = 0, trials = 0, sales = 0;
  const per = {} as Record<ChannelId, ReturnType<typeof channelForecast> & { spend: number }>;
  for (const c of CHANNELS) {
    const spend = budget * alloc[c.id];
    const f = channelForecast(c.id, spend);
    per[c.id] = { ...f, spend };
    leads += f.leads;
    trials += f.trials;
    sales += f.sales;
  }
  const revenue = sales * COURSE_PRICE;
  return { leads, trials, sales, revenue, cpl: leads ? budget / leads : 0, roas: budget ? revenue / budget : 0, per };
}

// Жадная оптимизация: каждый шаг бюджета отдаём каналу с наибольшим
// приростом ожидаемой выручки (с учётом доходимости до оплаты).
export function optimize(
  budget: number,
  locked: Partial<Record<ChannelId, number>> = {},
): Record<ChannelId, number> {
  const ids = CHANNELS.map((c) => c.id);
  const spend = {} as Record<ChannelId, number>;
  let left = budget;
  for (const id of ids) {
    spend[id] = locked[id] !== undefined ? budget * (locked[id] as number) : budget * MIN_SHARE[id];
    left -= spend[id];
  }
  const step = Math.max(1000, budget / 400);
  const value = (id: ChannelId, s: number) => {
    const f = channelForecast(id, s);
    // выручка + небольшой вес за охват заявок
    return f.revenue + f.leads * 600;
  };
  while (left > step / 2) {
    let best: ChannelId | null = null;
    let bestGain = -Infinity;
    for (const id of ids) {
      if (locked[id] !== undefined) continue;
      if ((spend[id] + step) / budget > MAX_SHARE) continue;
      const gain = value(id, spend[id] + step) - value(id, spend[id]);
      if (gain > bestGain) {
        bestGain = gain;
        best = id;
      }
    }
    if (!best) break;
    spend[best] += step;
    left -= step;
  }
  const out = {} as Record<ChannelId, number>;
  const total = ids.reduce((a, id) => a + spend[id], 0);
  for (const id of ids) out[id] = spend[id] / total;
  return out;
}

export function roundAlloc(budget: number, alloc: Record<ChannelId, number>) {
  return Object.fromEntries(
    CHANNELS.map((c) => [c.id, Math.round((budget * alloc[c.id]) / 1000) * 1000]),
  ) as Record<ChannelId, number>;
}
