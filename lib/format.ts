export function tenge(n: number, opts: { compact?: boolean } = {}): string {
  if (opts.compact && Math.abs(n) >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1).replace(".", ",")} млн ₸`;
  }
  if (opts.compact && Math.abs(n) >= 10_000) {
    return `${Math.round(n / 1000)} тыс ₸`;
  }
  return `${num(Math.round(n))} ₸`;
}

export function num(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function pct(n: number, digits = 0): string {
  return `${(n * 100).toFixed(digits).replace(".", ",")}%`;
}

export function signed(n: number, digits = 0): string {
  const s = (Math.abs(n) * 100).toFixed(digits).replace(".", ",");
  return `${n >= 0 ? "+" : "−"}${s}%`;
}

export function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
}

export function cn(...cls: (string | false | null | undefined)[]) {
  return cls.filter(Boolean).join(" ");
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
