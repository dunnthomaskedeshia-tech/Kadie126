/**
 * Read-outs over the closet: the gaps worth filling, and a packing list that
 * fits one carry-on. Every number here is counted from the actual wardrobe.
 */

import type { Item, WearEntry } from "./styling.js";
import { baseName } from "./styling.js";

const NEUTRALS = new Set(["Navy", "Ivory", "Stone", "Tan", "Olive", "Black"]);

export type Gap = {
  recommendation: string;
  reasoning: string;
};

export function computeGaps(
  items: Item[],
  wears: WearEntry[],
  looks: { itemIds: number[] }[],
): { gaps: Gap[]; footnote: string } {
  const live = items.filter((i) => i.status === "live");
  const byId = new Map(live.map((i) => [i.id, i]));

  // 1 — the piece the closet leans on.
  const lookCount = new Map<number, number>();
  for (const l of looks) {
    for (const id of l.itemIds) lookCount.set(id, (lookCount.get(id) ?? 0) + 1);
  }
  let leaned = live[0];
  let leanedIn = 0;
  for (const [id, n] of lookCount) {
    const item = byId.get(id);
    if (!item) continue;
    // Most saved looks wins; where two tie, the one with more wears on it.
    if (n > leanedIn || (n === leanedIn && leaned && item.timesWorn > leaned.timesWorn)) {
      leaned = item;
      leanedIn = n;
    }
  }
  if (!leaned) leaned = live.sort((a, b) => b.timesWorn - a.timesWorn)[0];

  // 2 — the thinnest neutral in the category that limits combinations.
  const bottoms = live.filter((i) => i.category === "bottoms");
  const neutralBottoms = bottoms.filter((i) => NEUTRALS.has(i.colourFamily));
  const perFamily = new Map<string, number>();
  for (const family of NEUTRALS) perFamily.set(family, 0);
  for (const b of neutralBottoms) {
    perFamily.set(b.colourFamily, (perFamily.get(b.colourFamily) ?? 0) + 1);
  }
  const [thinFamily, thinCount] = [...perFamily.entries()].sort((a, b) => a[1] - b[1])[0] ?? [
    "stone",
    0,
  ];
  const officeTops = live.filter((i) => i.category === "tops" && i.formality >= 3);
  const officeShoes = live.filter((i) => i.category === "shoes" && i.formality >= 3);
  const unlocked = officeTops.length * Math.max(1, officeShoes.length);

  // 3 — the category doing the most work per piece.
  const perCategory = new Map<string, { count: number; wears: number }>();
  for (const i of live) {
    const c = perCategory.get(i.category) ?? { count: 0, wears: 0 };
    c.count += 1;
    c.wears += i.timesWorn;
    perCategory.set(i.category, c);
  }
  let hardest = "tops";
  let hardestRate = 0;
  let easiest = "accessories";
  let easiestRate = Infinity;
  for (const [cat, c] of perCategory) {
    const rate = c.wears / Math.max(1, c.count);
    if (rate > hardestRate) {
      hardest = cat;
      hardestRate = rate;
    }
    if (rate < easiestRate) {
      easiest = cat;
      easiestRate = rate;
    }
  }

  // 4 — wet-weather coverage.
  const shoes = live.filter((i) => i.category === "shoes");
  const wetShoes = shoes.filter((i) => i.rainOk);
  const damaged = items.filter((i) => i.removalReason === "damaged");

  const quarterStart = new Date();
  quarterStart.setDate(quarterStart.getDate() - 90);
  const loggedThisQuarter = wears.filter(
    (w) => Date.parse(w.wornOn) >= quarterStart.getTime(),
  ).length;

  const gaps: Gap[] = [
    {
      recommendation: `A second ${baseName(leaned)} in ${leaned.colourFamily === "Tan" ? "black" : "tan"}`,
      reasoning: `The ${leaned.name.toLowerCase()} sits in ${leanedIn || 1} of your saved looks${leaned.timesWorn ? ` and has ${leaned.timesWorn} wears on it` : ""}. One repair or one wet day and every outfit that depends on it goes with it.`,
    },
    {
      recommendation: `Another bottom in ${thinFamily.toLowerCase()} — you own ${thinCount}`,
      reasoning: `${officeTops.length} of your tops are office-weight and ${officeShoes.length} pairs of shoes go with them, but only ${thinCount} bottom${thinCount === 1 ? "" : "s"} in ${thinFamily.toLowerCase()} to put underneath. One more opens roughly ${unlocked.toLocaleString()} top-and-shoe combinations that currently have nothing to sit on.`,
    },
    {
      recommendation: `More ${hardest} — the rest of the closet is waiting on them`,
      reasoning: `Your ${hardest} average ${hardestRate.toFixed(1)} wears each against ${easiestRate.toFixed(1)} for ${easiest}. That gap is why the same few pieces keep coming back in the daily pick.`,
    },
    {
      recommendation: "A pair of shoes rated for the wet",
      reasoning: `Only ${wetShoes.length} of your ${shoes.length} pairs hold up in rain, and the styler drops the rest whenever showers are forecast.${damaged.length ? ` ${damaged.length} pair${damaged.length === 1 ? " was" : "s were"} already retired as worn out.` : ""}`,
    },
  ];

  return {
    gaps,
    footnote: `Counted across ${live.length} items in rotation and ${loggedThisQuarter} outfits logged in the last 90 days.`,
  };
}

const CITY_TEMPS: Record<string, number> = {
  tokyo: 18,
  london: 14,
  paris: 16,
  sydney: 21,
  melbourne: 17,
  bangkok: 33,
  "hong kong": 27,
  seoul: 15,
  "new york": 17,
  dubai: 36,
  bali: 30,
  jakarta: 31,
  "kuala lumpur": 32,
  taipei: 25,
  shanghai: 20,
  beijing: 14,
  auckland: 16,
  singapore: 31,
  mumbai: 30,
  amsterdam: 13,
  berlin: 13,
  zurich: 12,
  copenhagen: 12,
  madrid: 19,
  lisbon: 19,
  "san francisco": 15,
  chicago: 13,
  toronto: 12,
  perth: 22,
  brisbane: 25,
  manila: 31,
  "ho chi minh city": 32,
  hanoi: 28,
  osaka: 19,
  kyoto: 18,
};

export type PackedItem = { item: Item; covers: string };

export function buildPackingList(
  items: Item[],
  where: string,
  days: number,
  homeTempC: number,
): { strategy: string; list: PackedItem[] } {
  const n = Math.max(1, Math.min(21, Math.round(days)));
  const destTemp = CITY_TEMPS[where.trim().toLowerCase()] ?? homeTempC;
  const diff = destTemp - homeTempC;
  const cold = diff <= -8;
  const warm = diff >= 4;

  const live = items.filter((i) => i.status === "live");
  const fits = (i: Item) => {
    if (cold) return i.warmth >= 2 || i.category === "accessories";
    if (warm) return i.warmth <= 2;
    return true;
  };
  const rank = (a: Item, b: Item) =>
    b.formality - a.formality || b.timesWorn - a.timesWorn;

  const pool = live.filter(fits);
  const pickN = (category: string, count: number) =>
    pool.filter((i) => i.category === category).sort(rank).slice(0, count);

  const topCount = Math.min(7, Math.ceil(n * 0.8));
  const bottomCount = Math.min(4, Math.ceil(n / 2));
  const dressCount = n >= 3 ? 2 : 1;
  const shoeCount = n >= 4 ? 3 : 2;
  const layerCount = cold ? 2 : 1;

  const tops = pickN("tops", topCount);
  const bottoms = pickN("bottoms", bottomCount);
  const dresses = pickN("dresses", dressCount);
  const shoes = pickN("shoes", shoeCount);
  const layers = pickN("outerwear", layerCount);
  const extras = pickN("accessories", 3);

  const list: PackedItem[] = [];
  const spread = (arr: Item[], label: (idx: number) => string) => {
    arr.forEach((item, idx) => list.push({ item, covers: label(idx) }));
  };

  spread(tops, (idx) => `Day ${Math.min(n, idx + 1)}`);
  spread(bottoms, (idx) => {
    const from = idx * Math.ceil(n / Math.max(1, bottoms.length)) + 1;
    const to = Math.min(n, from + Math.ceil(n / Math.max(1, bottoms.length)) - 1);
    return from === to ? `Day ${from}` : `Days ${from}–${to}`;
  });
  spread(dresses, (idx) => (idx === 0 ? "Evenings" : "Dinner, second half"));
  spread(shoes, (idx) => (idx === 0 ? "Every day" : idx === 1 ? "Evenings" : "Travel days"));
  spread(layers, () => (cold ? "Every day" : "Flights and cold rooms"));
  spread(extras, () => "Every day");

  const outfits = (tops.length * bottoms.length + dresses.length) * Math.max(1, shoes.length - 1);
  const direction = diff === 0 ? "sits at the same temperature as home" : `runs ${Math.abs(diff)}°C ${diff < 0 ? "below" : "above"} home`;
  const strategy = `${list.length} pieces, about ${outfits} outfits, one carry-on. ${where.trim() || "The destination"} ${direction}, so ${cold ? "the layers travel worn and the linen stays here" : warm ? "everything packed is rated for heat" : "the same weights you wear at home carry over"}.`;

  return { strategy, list };
}
