/**
 * The styler. Reads the weather, the day's calendar, the chosen occasion, the
 * style words and colour rules, and the ratings on past outfits — then picks
 * four pieces and says, in one plain sentence, why.
 */

import type { Weather } from "./weather.js";

export type Item = {
  id: number;
  name: string;
  brand: string;
  category: string;
  colour: string;
  colourFamily: string;
  season: string;
  fabric: string;
  formality: number;
  warmth: number;
  rainOk: boolean;
  tags: string[];
  pairsWith: string[];
  status: string;
  removalReason?: string | null;
  timesWorn: number;
  lastWorn: string | null;
};

export type Profile = {
  styleWords: string[];
  coloursLove: string[];
  coloursSkip: string[];
  heatTolerance: string;
  repeatWindow: number;
  dressCode: string;
};

export type WearEntry = {
  wornOn: string;
  title: string;
  occasion: string;
  itemIds: number[];
  rating: string | null;
};

export type CalEvent = {
  onDate: string;
  title: string;
  kind: string;
  atTime: string;
};

export type Outfit = {
  occasion: string;
  title: string;
  reason: string;
  matchPct: number;
  palette: string[];
  pieceIds: number[];
  pieces: Item[];
  eligibleCount: number;
  restingCount: number;
};

export const OCCASIONS = ["WORK", "CLIENT", "DINNER", "WEEKEND", "TRAVEL"] as const;

const OCCASION_RULES: Record<
  string,
  { min: number; max: number; target: number; favour: string[]; label: string }
> = {
  WORK: { min: 3, max: 5, target: 4, favour: ["Office", "Crisp", "Tailored"], label: "the office" },
  CLIENT: {
    min: 4,
    max: 5,
    target: 5,
    favour: ["Tailored", "Crisp", "Office"],
    label: "a client day",
  },
  DINNER: { min: 3, max: 5, target: 4, favour: ["Evening", "Understated"], label: "dinner" },
  WEEKEND: { min: 1, max: 3, target: 2, favour: ["Weekend", "Relaxed"], label: "the weekend" },
  TRAVEL: { min: 2, max: 4, target: 3, favour: ["Travel", "Layered"], label: "a travel day" },
};

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

/** "Ivory linen shirt" → "linen shirt" */
export function baseName(item: Item): string {
  const lead = `${item.colour} `;
  return item.name.startsWith(lead) ? item.name.slice(lead.length) : item.name;
}

/** Pairs the wearer has marked down twice stop appearing together. */
function blockedPairs(wears: WearEntry[]): Set<string> {
  const counts = new Map<string, number>();
  for (const w of wears) {
    if (w.rating !== "-") continue;
    const ids = [...w.itemIds].sort((x, y) => x - y);
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const key = `${ids[i]}|${ids[j]}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
  }
  const blocked = new Set<string>();
  for (const [key, n] of counts) if (n >= 2) blocked.add(key);
  return blocked;
}

function pairKey(a: number, b: number) {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function pickOutfit(input: {
  items: Item[];
  profile: Profile;
  weather: Weather;
  events: CalEvent[];
  wears: WearEntry[];
  occasion: string;
  shuffle: number;
  today: string;
}): Outfit {
  const { profile, weather, events, wears, shuffle, today } = input;
  const occasion = OCCASIONS.includes(input.occasion as (typeof OCCASIONS)[number])
    ? input.occasion
    : "WORK";
  const rule = OCCASION_RULES[occasion];
  const rand = mulberry32(
    Date.parse(today) / 86_400_000 + shuffle * 977 + occasion.length * 31,
  );

  const hot = weather.tempC >= 27;
  const cool = weather.tempC <= 19;
  const wet = weather.rainChance >= 55 || Boolean(weather.rainNote);
  const humid = weather.humidity >= 70;

  // ── Hard rules: stored away, skipped colours, and anything worn recently.
  const live = input.items.filter((i) => i.status === "live");
  const skip = new Set(profile.coloursSkip);
  const notSkipped = live.filter((i) => !skip.has(i.colourFamily));

  const resting = notSkipped.filter(
    (i) => i.lastWorn !== null && daysBetween(i.lastWorn, today) < profile.repeatWindow,
  );
  const restingIds = new Set(resting.map((i) => i.id));

  const pool = notSkipped.filter((i) => {
    if (restingIds.has(i.id)) return false;
    if (i.formality < rule.min || i.formality > rule.max) return false;
    if (hot && i.warmth >= 3 && i.category !== "outerwear") return false;
    if (cool && i.warmth <= 1 && i.category !== "accessories") return false;
    if (wet && !i.rainOk && i.category === "shoes") return false;
    if (hot && i.season === "Cool") return false;
    return true;
  });

  // ── Soft scoring.
  const love = new Set(profile.coloursLove);
  const words = new Set(profile.styleWords);
  const ratingBoost = new Map<number, number>();
  for (const w of wears) {
    const delta = w.rating === "++" ? 9 : w.rating === "+" ? 4 : w.rating === "-" ? -12 : 0;
    for (const id of w.itemIds) ratingBoost.set(id, (ratingBoost.get(id) ?? 0) + delta);
  }

  const score = (i: Item): number => {
    let s = 50;
    if (love.has(i.colourFamily)) s += 12;
    for (const t of i.tags) {
      if (words.has(t)) s += 9;
      if (rule.favour.includes(t)) s += 7;
    }
    s -= Math.abs(i.formality - rule.target) * 6;
    if (hot && i.warmth === 1) s += 8;
    if (humid && /linen|cotton|voile|ramie/i.test(i.fabric)) s += 7;
    if (wet && i.rainOk) s += 5;
    if (wet && !i.rainOk) s -= 6;
    if (cool && i.warmth >= 3) s += 8;
    s += ratingBoost.get(i.id) ?? 0;
    // Nudge pieces that have been sitting untouched back into view.
    if (i.lastWorn === null) s += 4;
    else if (daysBetween(i.lastWorn, today) > 90) s += 6;
    if (i.timesWorn > 25) s -= 4;
    return s;
  };

  const scored = new Map<number, number>();
  for (const i of pool) scored.set(i.id, score(i));

  const blocked = blockedPairs(wears);
  const chosen: Item[] = [];

  /** Take the best candidate from a category, with a little give so
   *  "style me again" lands somewhere else without dropping quality. */
  const take = (
    predicate: (i: Item) => boolean,
    spread = 5,
  ): Item | null => {
    const candidates = pool
      .filter(predicate)
      .filter((c) => !chosen.some((ch) => ch.id === c.id))
      .filter((c) => !chosen.some((ch) => blocked.has(pairKey(ch.id, c.id))))
      .sort((a, b) => (scored.get(b.id) ?? 0) - (scored.get(a.id) ?? 0));
    if (candidates.length === 0) return null;
    const idx = Math.floor(rand() * Math.min(spread, candidates.length));
    const hit = candidates[idx];
    chosen.push(hit);
    return hit;
  };

  const dresses = pool.filter((i) => i.category === "dresses");
  const goDress = dresses.length > 0 && occasion !== "TRAVEL" && rand() < 0.38;

  if (goDress) {
    take((i) => i.category === "dresses");
  } else {
    take((i) => i.category === "tops");
    take((i) => i.category === "bottoms");
  }
  take((i) => i.category === "shoes");

  const needsLayer = wet || cool || occasion === "CLIENT" || (goDress && rand() < 0.4);
  if (needsLayer) take((i) => i.category === "outerwear");
  while (chosen.length < 4) {
    const got = take((i) => i.category === "accessories", 7);
    if (!got) break;
  }

  const pieces = chosen;
  const total = pieces.reduce((sum, p) => sum + (scored.get(p.id) ?? 50), 0);
  const avg = pieces.length ? total / pieces.length : 50;

  // Match is how close this set sits to the best the closet could have done
  // today, measured against a middling pick rather than against nothing.
  const ranked = [...scored.values()].sort((a, b) => b - a);
  const n = Math.max(1, pieces.length);
  const ceiling = ranked.slice(0, n).reduce((sum, v) => sum + v, 0) / n;
  const middle = ranked[Math.floor(ranked.length / 2)] ?? avg;
  const span = Math.max(1, ceiling - middle);
  const matchPct = Math.max(71, Math.min(98, Math.round(74 + (24 * (avg - middle)) / span)));

  const palette = Array.from(new Set(pieces.map((p) => p.colour.toUpperCase()))).slice(0, 3);
  const title = buildTitle(pieces, occasion, weather, rand);
  const reason = buildReason({ pieces, occasion, weather, events, wears, today, rand });

  return {
    occasion,
    title,
    reason,
    matchPct,
    palette,
    pieceIds: pieces.map((p) => p.id),
    pieces,
    eligibleCount: pool.length,
    restingCount: resting.length,
  };
}

function buildTitle(
  pieces: Item[],
  occasion: string,
  weather: Weather,
  rand: () => number,
): string {
  if (pieces.length === 0) return "Nothing eligible today";
  const lead = pieces[0];
  const second = pieces[1] ?? pieces[0];
  const c1 = lead.colour;
  const c2 = second.colour.toLowerCase();
  const label = OCCASION_RULES[occasion]?.label ?? "the day";
  const shapes = [
    `${c1} over ${c2}`,
    `${c1} and ${c2}, ${baseName(pieces[pieces.length - 1])}`,
    `${lead.fabric} for ${label}`,
    `${c1} ${baseName(lead)}, ${c2} below`,
    weather.rainNote ? `${c1} that survives the rain` : `${c1} through ${label}`,
  ];
  return shapes[Math.floor(rand() * shapes.length)];
}

/** Drop a calendar title into mid-sentence without flattening its proper nouns:
 *  "Lunch with Farhan" → "lunch with Farhan", "1:1 with Priya" left alone. */
function midSentence(title: string): string {
  const [first, ...rest] = title.split(" ");
  if (!first) return title;
  return [/^[A-Z][a-z]+$/.test(first) ? first.toLowerCase() : first, ...rest].join(" ");
}

function buildReason(args: {
  pieces: Item[];
  occasion: string;
  weather: Weather;
  events: CalEvent[];
  wears: WearEntry[];
  today: string;
  rand: () => number;
}): string {
  const { pieces, occasion, weather, events, wears, today, rand } = args;
  if (pieces.length === 0) {
    return "Everything that fits today's rules is either resting or stored away.";
  }

  const clauses: string[] = [`${weather.tempC}°C and ${weather.humidity}% humidity`];

  const breathable = pieces.find((p) => /linen|voile|ramie/i.test(p.fabric));
  const top = pieces.find((p) => p.category === "tops" || p.category === "dresses");
  if (breathable && top && breathable.id === top.id) {
    clauses.push(`${breathable.fabric.toLowerCase()} up top`);
  } else if (breathable) {
    clauses.push(`${breathable.fabric.toLowerCase()} where it counts`);
  }

  const layer = pieces.find((p) => p.category === "outerwear");
  const laterToday = events
    .filter((e) => e.atTime >= "12:00")
    .sort((a, b) => a.atTime.localeCompare(b.atTime));
  // A dinner pick should point at the end of the day, not the middle of it.
  const lateEvent = occasion === "DINNER" ? laterToday[laterToday.length - 1] : laterToday[0];

  if (weather.rainNote) {
    clauses.push(
      layer
        ? `${weather.rainNote.toLowerCase()}, so the ${baseName(layer)} comes along`
        : `${weather.rainNote.toLowerCase()}, nothing here minds the wet`,
    );
  } else if (layer && lateEvent) {
    clauses.push(`the ${baseName(layer)} goes on for the ${lateEvent.atTime} ${midSentence(lateEvent.title)}`);
  } else if (lateEvent && occasion !== "WEEKEND") {
    clauses.push(`no jacket until the ${lateEvent.atTime} ${midSentence(lateEvent.title)}`);
  }

  let first = clauses.join(", ") + ".";
  first = first.charAt(0).toUpperCase() + first.slice(1);

  // Second sentence: what you wore recently, or how you rated this before.
  const seconds: string[] = [];
  const last = [...wears].sort((a, b) => b.wornOn.localeCompare(a.wornOn))[0];
  if (last) {
    const gap = daysBetween(last.wornOn, today);
    const when = gap <= 1 ? "yesterday" : `on ${WEEKDAYS[new Date(last.wornOn).getDay()]}`;
    seconds.push(`You wore ${last.title.toLowerCase()} ${when}, so this stays off that pairing.`);
  }
  const praised = wears.find(
    (w) => w.rating === "++" && w.itemIds.some((id) => pieces.some((p) => p.id === id)),
  );
  if (praised) {
    const m = MONTHS[new Date(praised.wornOn).getMonth()];
    const shared = pieces.find((p) => praised.itemIds.includes(p.id));
    seconds.push(`You marked the ${shared ? baseName(shared) : "same pairing"} ++ back in ${m}.`);
  }
  const meetings = events.filter((e) => e.kind === "meeting").length;
  const offsites = events.filter((e) => e.kind === "offsite").length;
  if (meetings + offsites >= 3) {
    seconds.push(
      `${meetings} meetings and ${offsites} offsite${offsites === 1 ? "" : "s"} means it has to hold up all day.`,
    );
  }

  const second = seconds.length ? seconds[Math.floor(rand() * seconds.length)] : "";
  return second ? `${first} ${second}` : first;
}
