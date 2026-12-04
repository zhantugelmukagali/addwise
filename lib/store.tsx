"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  CREATIVES,
  DECISIONS,
  DEFAULT_ALLOCATION,
  INITIAL_LEADS,
  LEAD_POOL,
  MONTHLY_BUDGET,
  PENDING_DECISION,
  type ChannelId,
  type Creative,
  type Decision,
  type Lead,
} from "./data";
import type { ChatMessage } from "./director";

export interface Toast {
  id: string;
  tone: "lead" | "ai" | "success" | "info";
  title: string;
  body?: string;
  channel?: ChannelId;
  href?: string;
}

interface Profile {
  site: string;
  products: string[];
  goal: string;
  city: string;
  budget: number;
  connected: ChannelId[];
}

interface State {
  onboarded: boolean;
  profile: Profile;
  budget: number;
  allocation: Record<ChannelId, number>;
  autopilot: boolean;
  approvalLimit: number;
  decisions: Decision[];
  creatives: Creative[];
  leads: Lead[];
  leadsToday: number;
  chat: ChatMessage[];
  aiSavings: number;
}

const DEFAULT_STATE: State = {
  onboarded: false,
  profile: {
    site: "teendev.kz",
    products: ["Python", "Веб-разработка", "Геймдев на Unity"],
    goal: "Заявки на пробное занятие",
    city: "Астана",
    budget: MONTHLY_BUDGET,
    connected: ["meta", "google", "tiktok", "youtube", "mail"],
  },
  budget: MONTHLY_BUDGET,
  allocation: DEFAULT_ALLOCATION,
  autopilot: true,
  approvalLimit: 20_000,
  decisions: DECISIONS,
  creatives: CREATIVES,
  leads: INITIAL_LEADS,
  leadsToday: 9,
  chat: [],
  aiSavings: 74_000,
};

interface Ctx extends State {
  hydrated: boolean;
  toasts: Toast[];
  pendingCount: number;
  set: (patch: Partial<State>) => void;
  setChat: (fn: (m: ChatMessage[]) => ChatMessage[]) => void;
  toast: (t: Omit<Toast, "id">) => void;
  dismiss: (id: string) => void;
  approveDecision: (id: string) => void;
  rejectDecision: (id: string) => void;
  revertDecision: (id: string) => void;
  applyBudget: (budget: number, allocation: Record<ChannelId, number>) => void;
  addCreatives: (c: Creative[]) => void;
  updateCreative: (id: string, patch: Partial<Creative>) => void;
  reset: () => void;
}

const StoreCtx = createContext<Ctx | null>(null);
const KEY = "addwise-demo-v1";

let idc = 0;
export const uid = (p = "id") => `${p}-${Date.now().toString(36)}-${(idc++).toString(36)}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // загрузка
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState({ ...DEFAULT_STATE, ...JSON.parse(raw) });
    } catch {}
    setHydrated(true);
  }, []);

  // сохранение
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
      setToasts((list) => [...list.slice(-3), { ...t, id }]);
      setTimeout(() => dismiss(id), 6000);
    },
    [dismiss],
  );

  const approveDecision = useCallback(
    (id: string) => {
      setState((s) => {
        const d = s.decisions.find((x) => x.id === id);
        if (!d) return s;
        let allocation = s.allocation;
        if (d.from && d.to && d.amount) {
          const delta = d.amount / s.budget;
          allocation = { ...s.allocation };
          allocation[d.from] = Math.max(0.02, allocation[d.from] - delta);
          allocation[d.to] = allocation[d.to] + delta;
        }
        return {
          ...s,
          allocation,
          aiSavings: s.aiSavings + 21_000,
          decisions: s.decisions.map((x) =>
            x.id === id ? { ...x, status: "applied", date: "Сегодня", time: nowTime(), title: x.title.replace("Предлагаю перенести", "Перенесли") } : x,
          ),
        };
      });
      toast({ tone: "success", title: "Решение применено", body: "Бюджет перераспределён. Первые результаты через 2–3 дня." });
    },
    [toast],
  );

  const rejectDecision = useCallback(
    (id: string) => {
      setState((s) => ({ ...s, decisions: s.decisions.map((x) => (x.id === id ? { ...x, status: "rejected" } : x)) }));
      toast({ tone: "info", title: "Предложение отклонено", body: "AI учтёт это в следующих рекомендациях." });
    },
    [toast],
  );

  const revertDecision = useCallback(
    (id: string) => {
      setState((s) => ({ ...s, decisions: s.decisions.map((x) => (x.id === id ? { ...x, status: "reverted" } : x)) }));
      toast({ tone: "info", title: "Решение откатили", body: "Настройки канала возвращены к прежним." });
    },
    [toast],
  );

  const applyBudget = useCallback(
    (budget: number, allocation: Record<ChannelId, number>) => setState((s) => ({ ...s, budget, allocation })),
    [],
  );

  const addCreatives = useCallback((c: Creative[]) => setState((s) => ({ ...s, creatives: [...c, ...s.creatives] })), []);
  const updateCreative = useCallback(
    (id: string, patch: Partial<Creative>) =>
      setState((s) => ({ ...s, creatives: s.creatives.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
    [],
  );

  const reset = useCallback(() => {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    setState(DEFAULT_STATE);
  }, []);

  // ---- живая симуляция: заявки и новое предложение AI ----
  useEffect(() => {
    if (!hydrated) return;
    let i = 0;
    const leadTimer = setInterval(() => {
      if (!stateRef.current.onboarded) return;
      const base = LEAD_POOL[i++ % LEAD_POOL.length];
      const lead: Lead = { ...base, id: uid("l"), time: "только что", stage: "new" };
      setState((s) => ({
        ...s,
        leadsToday: s.leadsToday + 1,
        leads: [lead, ...s.leads.map((l) => (l.time === "только что" ? { ...l, time: "несколько мин назад" } : l))].slice(0, 30),
      }));
      toast({ tone: "lead", title: "Новая заявка на пробное", body: `${base.name} · ${base.course}, ${base.age} лет`, channel: base.channel });
    }, 24_000);

    const pendingTimer = setTimeout(() => {
      const s = stateRef.current;
      if (!s.onboarded || s.decisions.some((d) => d.id === PENDING_DECISION.id)) return;
      setState((st) => ({ ...st, decisions: [{ ...PENDING_DECISION, time: nowTime() }, ...st.decisions] }));
      toast({
        tone: "ai",
        title: "AI предлагает перераспределение",
        body: "25 000 ₸ из TikTok в Google. Нужно ваше одобрение: сумма выше лимита автопилота.",
        href: "/decisions",
      });
    }, 35_000);

    return () => {
      clearInterval(leadTimer);
      clearTimeout(pendingTimer);
    };
  }, [hydrated, toast]);

  const pendingCount = state.decisions.filter((d) => d.status === "pending").length;

  const value = useMemo<Ctx>(
    () => ({
      ...state,
      hydrated,
      toasts,
      pendingCount,
      set,
      setChat,
      toast,
      dismiss,
      approveDecision,
      rejectDecision,
      revertDecision,
      applyBudget,
      addCreatives,
      updateCreative,
      reset,
    }),
    [state, hydrated, toasts, pendingCount, set, setChat, toast, dismiss, approveDecision, rejectDecision, revertDecision, applyBudget, addCreatives, updateCreative, reset],
  );

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside StoreProvider");
  return c;
}

export function nowTime() {
  const d = new Date();
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
}
