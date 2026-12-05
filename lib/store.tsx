"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_BUDGET, DEFAULT_PROFILE, type ChannelId, type Creative, type Profile, type Strategy } from "./data";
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
  chat: ChatMessage[];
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
  chat: [],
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
}

const StoreCtx = createContext<Ctx | null>(null);
const KEY = "addwise-v2";

let idc = 0;
export const uid = (p = "id") => `${p}-${Date.now().toString(36)}-${(idc++).toString(36)}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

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

  const value = useMemo<Ctx>(
    () => ({ ...state, hydrated, toasts, set, setChat, toast, dismiss, applyBudget, addCreatives, updateCreative, launch, reset }),
    [state, hydrated, toasts, set, setChat, toast, dismiss, applyBudget, addCreatives, updateCreative, launch, reset],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside StoreProvider");
  return c;
}
