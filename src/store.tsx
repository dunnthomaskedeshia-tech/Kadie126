import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api } from "./api";
import type { AppState, Item } from "./types";

type ToastAction = { label: string; run: () => void | Promise<void> };
type Toast = { id: number; text: string; note?: string; action?: ToastAction };

type Store = {
  state: AppState | null;
  error: string | null;
  refresh: () => Promise<void>;
  patchItem: (id: number, patch: Partial<Item>) => void;
  toast: Toast | null;
  showToast: (text: string, note?: string, action?: ToastAction) => void;
  clearToast: () => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const refresh = useCallback(async () => {
    try {
      setState(await api.state());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reach the closet");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const patchItem = useCallback((id: number, patch: Partial<Item>) => {
    setState((prev) =>
      prev
        ? { ...prev, items: prev.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }
        : prev,
    );
  }, []);

  const clearToast = useCallback(() => {
    window.clearTimeout(timer.current);
    setToast(null);
  }, []);

  const showToast = useCallback((text: string, note?: string, action?: ToastAction) => {
    window.clearTimeout(timer.current);
    setToast({ id: Date.now(), text, note, action });
    timer.current = window.setTimeout(() => setToast(null), 7000);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const value = useMemo(
    () => ({ state, error, refresh, patchItem, toast, showToast, clearToast }),
    [state, error, refresh, patchItem, toast, showToast, clearToast],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used inside StoreProvider");
  return ctx;
}

/** Everything still in rotation. */
export function liveItems(state: AppState): Item[] {
  return state.items.filter((i) => i.status === "live");
}

export function itemById(state: AppState, id: number): Item | undefined {
  return state.items.find((i) => i.id === id);
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "12 Aug" — short, and never a bare number. */
export function shortDate(iso: string | null): string {
  if (!iso) return "Not yet worn";
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function daysSince(iso: string | null, today: string): number | null {
  if (!iso) return null;
  return Math.round((Date.parse(today) - Date.parse(iso)) / 86_400_000);
}
