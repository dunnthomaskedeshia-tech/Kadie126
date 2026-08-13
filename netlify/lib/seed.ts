/**
 * One-shot seeding. Guarded by rows in `meta`, so two cold starts racing each
 * other can never double-fill the closet — and the one that loses the race
 * waits for the winner instead of serving an empty closet.
 */

import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { items, profile, looks, wearLog, calendarEvents, meta } from "../../db/schema.js";
import { buildWardrobe, buildCalendar, SEED_PROFILE, isoDate } from "./wardrobe.js";

const CLAIM = "seeded";
const DONE = "seed_done";
/** How long to wait on the other instance, kept under the function timeout. */
const WAIT_MS = 6_000;
/** A claim older than this belonged to an instance that died mid-seed. */
const STALE_MS = 90_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function findMeta(key: string) {
  const [row] = await db.select().from(meta).where(eq(meta.key, key)).limit(1);
  return row;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function ensureSeeded(): Promise<void> {
  if (await findMeta(DONE)) return;

  const claimedAt = new Date();
  const claimed = await db
    .insert(meta)
    .values({ key: CLAIM, value: claimedAt.toISOString() })
    .onConflictDoNothing()
    .returning();

  // Lost the race. The closet is mid-fill, so wait for it rather than handing
  // back an empty wardrobe on the very first load.
  if (claimed.length === 0) {
    const until = claimedAt.getTime() + WAIT_MS;
    while (Date.now() < until) {
      await sleep(350);
      if (await findMeta(DONE)) return;
    }
    // Still nothing. If the claim is old, the instance holding it died —
    // release it so the next request through here can seed.
    const stale = await findMeta(CLAIM);
    const age = stale ? Date.now() - Date.parse(stale.value) : 0;
    if (stale && Number.isFinite(age) && age > STALE_MS) {
      await db.delete(meta).where(eq(meta.key, CLAIM));
    }
    return;
  }

  try {
    await fillCloset();
    await db.insert(meta).values({ key: DONE, value: new Date().toISOString() }).onConflictDoNothing();
  } catch (error) {
    // Drop the claim so the next request retries instead of inheriting a
    // half-filled closet that nothing will ever finish.
    await db.delete(meta).where(eq(meta.key, CLAIM));
    throw error;
  }
}

async function fillCloset(): Promise<void> {
  const today = new Date();

  const wardrobe = buildWardrobe(today);

  const inserted: { id: number; category: string; name: string; colour: string }[] = [];
  for (let i = 0; i < wardrobe.length; i += 120) {
    const chunk = wardrobe.slice(i, i + 120);
    const rows = await db
      .insert(items)
      .values(
        chunk.map((w) => ({
          name: w.name,
          brand: w.brand,
          category: w.category,
          colour: w.colour,
          colourFamily: w.colourFamily,
          season: w.season,
          fabric: w.fabric,
          formality: w.formality,
          warmth: w.warmth,
          rainOk: w.rainOk,
          tags: w.tags,
          pairsWith: w.pairsWith,
          status: w.status,
          removalReason: w.removalReason,
          removedAt: w.status === "removed" ? new Date() : null,
          resaleValue: w.resaleValue,
          timesWorn: w.timesWorn,
          lastWorn: w.lastWorn,
        })),
      )
      .returning({ id: items.id, category: items.category, name: items.name, colour: items.colour });
    inserted.push(...rows);
  }

  await db.insert(profile).values(SEED_PROFILE);
  await db.insert(calendarEvents).values(buildCalendar(today));

  const live = inserted;
  const byCat = (c: string) => live.filter((i) => i.category === c);
  const tops = byCat("tops");
  const bottoms = byCat("bottoms");
  const dresses = byCat("dresses");
  const shoes = byCat("shoes");
  const outer = byCat("outerwear");
  const acc = byCat("accessories");

  const rand = mulberry32(20260813);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];

  // Saved looks — real item ids, so the item sheet can count them honestly.
  const savedLooks = [
    { title: "Ivory over navy", occasion: "WORK" },
    { title: "Linen for a client day", occasion: "CLIENT" },
    { title: "Stone through the evening", occasion: "DINNER" },
    { title: "Navy that survives the rain", occasion: "WORK" },
    { title: "Tan and ivory, market morning", occasion: "WEEKEND" },
    { title: "Merino and ponte, flight day", occasion: "TRAVEL" },
  ];

  const lookRows = savedLooks.map((l) => {
    const useDress = rand() < 0.35 && dresses.length > 0;
    const chosen = useDress
      ? [pick(dresses), pick(shoes), pick(acc), pick(outer)]
      : [pick(tops), pick(bottoms), pick(shoes), pick(acc)];
    return {
      title: l.title,
      occasion: l.occasion,
      reason: "",
      palette: Array.from(new Set(chosen.map((c) => c.colour.toUpperCase()))).slice(0, 3),
      itemIds: chosen.map((c) => c.id),
    };
  });
  await db.insert(looks).values(lookRows);

  // A couple of months of history, with gaps — not every day gets logged.
  const wears: (typeof wearLog.$inferInsert)[] = [];
  const ratings = ["++", "+", "+", "-", "++", null];
  for (let back = 1; back <= 74; back++) {
    if (rand() < 0.34) continue;
    const d = new Date(today);
    d.setDate(d.getDate() - back);
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    const useDress = rand() < 0.3 && dresses.length > 0;
    const chosen = useDress
      ? [pick(dresses), pick(shoes), pick(acc)]
      : [pick(tops), pick(bottoms), pick(shoes), pick(acc)];
    const lead = chosen[0];
    wears.push({
      wornOn: isoDate(d),
      title: `${lead.colour} ${lead.name.replace(`${lead.colour} `, "")}`,
      occasion: weekend ? "WEEKEND" : rand() < 0.25 ? "CLIENT" : "WORK",
      itemIds: chosen.map((c) => c.id),
      rating: ratings[Math.floor(rand() * ratings.length)],
    });
  }
  await db.insert(wearLog).values(wears);
}
