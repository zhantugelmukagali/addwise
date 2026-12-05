"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DEFAULT_BUDGET, DEFAULT_PROFILE, nextImage, type AudiencePack, type CalendarPost, type ChannelId, type CompetitorReport, type Creative, type GenJob, type LedgerEntry, type MetaConnection, type PlanId, type Profile, type Strategy, type TargetPlan } from "./data";
import { optimize } from "./model";
import type { ChatMessage } from "./director";

export interface Toast {
  id: string;
  tone: "success" | "info";
  title: string;
  body?: string;
}

interface State {
  onboarded: boolean;
  profile: Profile;
  budget: number;
  allocation: Record<ChannelId, number>;
  strategy: Strategy | null;
  creatives: Creative[];
  launched: boolean;
  approvalLimit: number;
  autopilot: boolean;
  notify: boolean;
  protectedChannels: ChannelId[];
  chat: ChatMessage[];
  credits: number;
  jobs: GenJob[];
  plan: PlanId | null;
  ledger: LedgerEntry[];
  audience: AudiencePack | null;
  competitors: CompetitorReport | null;
  calendar: CalendarPost[] | null;
  target: TargetPlan | null;
  meta: MetaConnection | null;
}

export interface PaywallState {
  need?: number;
  what?: string;
}

const DEFAULT_STATE: State = {
  onboarded: false,
  profile: DEFAULT_PROFILE,
  budget: DEFAULT_BUDGET,
  allocation: optimize(DEFAULT_BUDGET, DEFAULT_PROFILE.price),
  strategy: null,
  creatives: [],
  launched: false,
  approvalLimit: 20_000,
  autopilot: true,
  notify: true,
  protectedChannels: [],
  chat: [],
  credits: 0,
  jobs: [],
  plan: null,
  ledger: [],
  audience: null,
  competitors: null,
  calendar: null,
  target: null,
  meta: null,
};

interface Ctx extends State {
  hydrated: boolean;
  toasts: Toast[];
  set: (patch: Partial<State>) => void;
  setChat: (fn: (m: ChatMessage[]) => ChatMessage[]) => void;
  toast: (t: Omit<Toast, "id">) => void;
  dismiss: (id: string) => void;
  applyBudget: (budget: number, allocation: Record<ChannelId, number>) => void;
  addCreatives: (c: Creative[]) => void;
  updateCreative: (id: string, patch: Partial<Creative>) => void;
  launch: () => void;
  reset: () => void;
  paywall: PaywallState | null;
  openPaywall: (p?: PaywallState) => void;
  closePaywall: () => void;
  /** Создаёт задачу генерации. Если кредитов не хватает, задача ждёт пополнения. */
  addJob: (j: Omit<GenJob, "id" | "status" | "progress" | "createdAt">) => GenJob;
  /** Списывает кредиты, если хватает. */
  spend: (cost: number, title?: string) => boolean;
  checkout: { plan?: PlanId; reason?: string } | null;
  openCheckout: (c?: { plan?: PlanId; reason?: string }) => void;
  closeCheckout: () => void;
}

const StoreCtx = createContext<Ctx | null>(null);
const KEY = "addwise-v2";

let idc = 0;
export const uid = (p = "id") => `${p}-${Date.now().toString(36)}-${(idc++).toString(36)}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [paywall, setPaywall] = useState<PaywallState | null>(null);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState({ ...DEFAULT_STATE, ...JSON.parse(raw) });
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [state, hydrated]);

  const set = useCallback((patch: Partial<State>) => setState((s) => ({ ...s, ...patch })), []);
  const setChat = useCallback((fn: (m: ChatMessage[]) => ChatMessage[]) => setState((s) => ({ ...s, chat: fn(s.chat) })), []);
  const dismiss = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback(
    (t: Omit<Toast, "id">) => {
      const id = uid("t");
      setToasts((l) => [...l.slice(-2), { ...t, id }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );
  const applyBudget = useCallback((budget: number, allocation: Record<ChannelId, number>) => setState((s) => ({ ...s, budget, allocation })), []);
  const addCreatives = useCallback((c: Creative[]) => setState((s) => ({ ...s, creatives: [...c, ...s.creatives] })), []);
  const updateCreative = useCallback(
    (id: string, patch: Partial<Creative>) => setState((s) => ({ ...s, creatives: s.creatives.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
    [],
  );
  const launch = useCallback(
    () =>
      setState((s) => ({
        ...s,
        launched: true,
        creatives: s.creatives.map((c) => (c.status === "draft" ? { ...c, status: "review" } : c)),
      })),
    [],
  );
  const reset = useCallback(() => {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    setState(DEFAULT_STATE);
  }, []);

  const openPaywall = useCallback((p: PaywallState = {}) => setPaywall(p), []);
  const closePaywall = useCallback(() => setPaywall(null), []);

  const spend = useCallback((cost: number, title = "Генерация") => {
    if (stateRef.current.credits < cost) return false;
    setState((s) => ({ ...s, credits: s.credits - cost, ledger: [{ id: uid("tx"), at: Date.now(), amount: -cost, title }, ...s.ledger].slice(0, 100) }));
    return true;
  }, []);
  const [checkout, setCheckout] = useState<{ plan?: PlanId; reason?: string } | null>(null);
  const openCheckout = useCallback((c: { plan?: PlanId; reason?: string } = {}) => setCheckout(c), []);
  const closeCheckout = useCallback(() => setCheckout(null), []);

  const addJob = useCallback((j: Omit<GenJob, "id" | "status" | "progress" | "createdAt">) => {
    const can = stateRef.current.credits >= j.cost;
    const job: GenJob = { ...j, id: uid("job"), status: can ? "generating" : "awaiting", progress: 0, createdAt: Date.now() };
    setState((s) => ({
      ...s,
      credits: can ? s.credits - j.cost : s.credits,
      jobs: [job, ...s.jobs],
      ledger: can ? [{ id: uid("tx"), at: Date.now(), amount: -j.cost, title: `Генерация: ${j.count} шт.` }, ...s.ledger] : s.ledger,
    }));
    return job;
  }, []);

  // Ход генерации: прогресс и готовые креативы.
  useEffect(() => {
    if (!hydrated) return;
    const t = setInterval(() => {
      // Ждущие задачи стартуют, как только хватает кредитов.
      const waiting = stateRef.current.jobs.filter((j) => j.status === "awaiting").reverse();
      let bal = stateRef.current.credits;
      const start = waiting.filter((j) => (bal >= j.cost ? ((bal -= j.cost), true) : false)).map((j) => j.id);
      if (start.length)
        setState((s) => ({
          ...s,
          credits: bal,
          jobs: s.jobs.map((x) => (start.includes(x.id) ? { ...x, status: "generating" } : x)),
          ledger: [
            ...waiting.filter((j) => start.includes(j.id)).map((j) => ({ id: uid("tx"), at: Date.now(), amount: -j.cost, title: `Генерация: ${j.count} шт.` })),
            ...s.ledger,
          ],
        }));
      const running = stateRef.current.jobs.filter((j) => j.status === "generating");
      if (!running.length) return;
      for (const j of running) {
        const next = Math.min(100, j.progress + 4 + Math.random() * 6);
        if (next < 100) {
          setState((s) => ({ ...s, jobs: s.jobs.map((x) => (x.id === j.id ? { ...x, progress: next } : x)) }));
          continue;
        }
        setState((s) => ({ ...s, jobs: s.jobs.map((x) => (x.id === j.id ? { ...x, progress: 100, status: "done" } : x)) }));
        const s0 = stateRef.current;
        fetch("/api/creatives", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile: s0.profile, strategy: s0.strategy, theme: j.brief, channel: j.channel, format: j.format, count: j.count }),
        })
          .then((r) => r.json())
          .then((r: { creatives?: { channel: ChannelId; headline: string; text: string; cta: string }[] }) => {
            const list = (r.creatives ?? []).slice(0, j.count);
            const made: Creative[] = list.map((c, i) => ({ ...c, channel: j.channel, format: j.format, id: `${j.id}-${i}`, image: nextImage(), status: "draft" }));
            setState((s) => ({ ...s, creatives: [...made, ...s.creatives] }));
          })
          .catch(() => {});
      }
    }, 700);
    return () => clearInterval(t);
  }, [hydrated]);

  const value = useMemo<Ctx>(
    () => ({ ...state, hydrated, toasts, set, setChat, toast, dismiss, applyBudget, addCreatives, updateCreative, launch, reset, paywall, openPaywall, closePaywall, addJob, spend, checkout, openCheckout, closeCheckout }),
    [state, hydrated, toasts, set, setChat, toast, dismiss, applyBudget, addCreatives, updateCreative, launch, reset, paywall, openPaywall, closePaywall, addJob, spend, checkout, openCheckout, closeCheckout],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside StoreProvider");
  return c;
}
