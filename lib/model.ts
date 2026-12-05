import { CHANNELS, type ChannelId } from "./data";
import { num } from "./format";

// Заявки канала = k · расход^e (убывающая отдача). k калибруется по оценкам ниши.
const K = Object.fromEntries(
  CHANNELS.map((c) => [c.id, c.benchSpend / c.benchCpl / Math.pow(c.benchSpend, c.elasticity)]),
) as Record<ChannelId, number>;
const BY = Object.fromEntries(CHANNELS.map((c) => [c.id, c])) as Record<ChannelId, (typeof CHANNELS)[number]>;

export const MIN_SHARE: Record<ChannelId, number> = { meta: 0.25, google: 0.15, tiktok: 0.1 };
export const MAX_SHARE = 0.6;
export const SPREAD = 0.3; // точность прогноза до запуска: ±30%

export function channelForecast(id: ChannelId, spend: number, price: number) {
  const c = BY[id];
  const leads = spend > 0 ? K[id] * Math.pow(spend, c.elasticity) : 0;
  const sales = leads * c.saleRate;
  return { spend, leads, trials: leads * c.trialRate, sales, cpl: leads ? spend / leads : 0, revenue: sales * price };
}

export function forecast(budget: number, alloc: Record<ChannelId, number>, price: number) {
  const per = {} as Record<ChannelId, ReturnType<typeof channelForecast>>;
  let leads = 0, trials = 0, sales = 0;
  for (const c of CHANNELS) {
    const f = channelForecast(c.id, budget * (alloc[c.id] ?? 0), price);
    per[c.id] = f;
    leads += f.leads;
    trials += f.trials;
    sales += f.sales;
  }
  const revenue = sales * price;
  return { leads, trials, sales, revenue, cpl: leads ? budget / leads : 0, roas: budget ? revenue / budget : 0, per };
}

/** Каждый шаг бюджета отдаём каналу с наибольшим приростом ожидаемой выручки. */
export function optimize(budget: number, price: number, locked: Partial<Record<ChannelId, number>> = {}) {
  const ids = CHANNELS.map((c) => c.id);
  const spend = {} as Record<ChannelId, number>;
  let left = budget;
  for (const id of ids) {
    spend[id] = budget * (locked[id] ?? MIN_SHARE[id]);
    left -= spend[id];
  }
  const step = Math.max(1000, budget / 400);
  const value = (id: ChannelId, s: number) => {
    const f = channelForecast(id, s, price);
    return f.revenue + f.leads * 600;
  };
  while (left > step / 2) {
    let best: ChannelId | null = null;
    let gainMax = -Infinity;
    for (const id of ids) {
      if (locked[id] !== undefined || (spend[id] + step) / budget > MAX_SHARE) continue;
      const g = value(id, spend[id] + step) - value(id, spend[id]);
      if (g > gainMax) {
        gainMax = g;
        best = id;
      }
    }
    if (!best) break;
    spend[best] += step;
    left -= step;
  }
  const total = ids.reduce((a, id) => a + spend[id], 0);
  return Object.fromEntries(ids.map((id) => [id, spend[id] / total])) as Record<ChannelId, number>;
}

/** Диапазон прогноза: «180–240» */
export function range(n: number, fmt: (x: number) => string = num) {
  const r = (x: number) => (x >= 1000 ? Math.round(x / 100) * 100 : x >= 100 ? Math.round(x / 10) * 10 : x >= 10 ? Math.round(x) : Math.max(1, Math.round(x)));
  return `${fmt(r(n * (1 - SPREAD)))}–${fmt(r(n * (1 + SPREAD)))}`;
}
