import type { AppState, Detection, Gap, Item, Look, Outfit, PackedItem, Profile, Weather } from "./types";

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/${path}`, {
    headers: { "content-type": "application/json" },
    ...init,
  });
  if (!res.ok) throw new Error(`${init?.method ?? "GET"} /api/${path} failed (${res.status})`);
  return (await res.json()) as T;
}

const post = <T,>(path: string, body: unknown) =>
  call<T>(path, { method: "POST", body: JSON.stringify(body) });

export const api = {
  state: () => call<AppState>("state"),

  outfit: (occasion: string, shuffle: number) =>
    call<{ outfit: Outfit; weather: Weather }>(`outfit?occasion=${occasion}&shuffle=${shuffle}`),

  gaps: () => call<{ gaps: Gap[]; footnote: string }>("gaps"),

  detect: () => call<Detection>("detect"),

  trip: (where: string, days: number) =>
    post<{ strategy: string; list: PackedItem[] }>("trip", { where, days }),

  saveLook: (look: {
    title: string;
    occasion: string;
    reason: string;
    palette: string[];
    itemIds: number[];
  }) => post<Look>("looks", look),

  wear: (entry: {
    title: string;
    occasion: string;
    itemIds: number[];
    lookId?: number;
    rating?: string | null;
  }) => post<unknown>("wear", entry),

  rateWear: (id: number, rating: string | null) =>
    call<unknown>(`wear/${id}`, { method: "PATCH", body: JSON.stringify({ rating }) }),

  addItem: (item: Partial<Item>) => post<{ item: Item; fitsOutfits: number }>("items", item),

  patchItem: (id: number, patch: Partial<Item>) =>
    call<Item>(`items/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),

  removeItem: (id: number, reason: string) => post<Item>(`items/${id}/remove`, { reason }),

  restoreItem: (id: number) => post<Item>(`items/${id}/restore`, {}),

  patchProfile: (patch: Partial<Profile>) =>
    call<Profile>("profile", { method: "PATCH", body: JSON.stringify(patch) }),
};
