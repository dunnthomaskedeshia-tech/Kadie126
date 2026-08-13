import type { Config, Context } from "@netlify/functions";
import { eq, desc, gte, inArray, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { items, profile, looks, wearLog, calendarEvents } from "../../db/schema.js";
import { ensureSeeded } from "../lib/seed.js";
import { getWeather } from "../lib/weather.js";
import { pickOutfit, type Item, type WearEntry, type CalEvent } from "../lib/styling.js";
import { computeGaps, buildPackingList } from "../lib/analysis.js";
import { isoDate } from "../lib/wardrobe.js";

const json = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });

const toItem = (row: typeof items.$inferSelect): Item => ({
  id: row.id,
  name: row.name,
  brand: row.brand,
  category: row.category,
  colour: row.colour,
  colourFamily: row.colourFamily,
  season: row.season,
  fabric: row.fabric,
  formality: row.formality,
  warmth: row.warmth,
  rainOk: row.rainOk,
  tags: row.tags,
  pairsWith: row.pairsWith,
  status: row.status,
  removalReason: row.removalReason,
  timesWorn: row.timesWorn,
  lastWorn: row.lastWorn,
});

async function loadProfile() {
  const [row] = await db.select().from(profile).limit(1);
  return row;
}

async function loadCore() {
  const [allItems, prof, allLooks, recentWears] = await Promise.all([
    db.select().from(items).orderBy(items.id),
    loadProfile(),
    db.select().from(looks).orderBy(desc(looks.createdAt)),
    db.select().from(wearLog).orderBy(desc(wearLog.wornOn)).limit(200),
  ]);
  return { allItems, prof, allLooks, recentWears };
}

function wearEntries(rows: (typeof wearLog.$inferSelect)[]): WearEntry[] {
  return rows.map((w) => ({
    wornOn: w.wornOn,
    title: w.title,
    occasion: w.occasion,
    itemIds: w.itemIds,
    rating: w.rating,
  }));
}

export default async (req: Request, context: Context) => {
  await ensureSeeded();

  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");
  const segments = path.split("/").filter(Boolean);
  const today = isoDate(new Date());

  // ── GET /api/state — everything the app renders from.
  if (req.method === "GET" && segments[0] === "state") {
    const { allItems, prof, allLooks, recentWears } = await loadCore();
    const events = await db
      .select()
      .from(calendarEvents)
      .where(eq(calendarEvents.onDate, today));

    const weather = await getWeather(
      context.geo?.latitude,
      context.geo?.longitude,
      context.geo?.city || prof?.homeCity || "Singapore",
    );

    const inLooks = new Map<number, number>();
    for (const l of allLooks) {
      for (const id of l.itemIds) inLooks.set(id, (inLooks.get(id) ?? 0) + 1);
    }

    return json({
      today,
      profile: prof,
      weather,
      events,
      items: allItems.map((row) => ({ ...toItem(row), inLooks: inLooks.get(row.id) ?? 0 })),
      looks: allLooks,
      wears: recentWears,
    });
  }

  // ── GET /api/outfit?occasion=WORK&shuffle=2
  if (req.method === "GET" && segments[0] === "outfit") {
    const { allItems, prof, recentWears } = await loadCore();
    if (!prof) return json({ error: "no profile" }, 500);
    const events = await db
      .select()
      .from(calendarEvents)
      .where(eq(calendarEvents.onDate, today));

    const weather = await getWeather(
      context.geo?.latitude,
      context.geo?.longitude,
      context.geo?.city || prof.homeCity,
    );

    const outfit = pickOutfit({
      items: allItems.map(toItem),
      profile: prof,
      weather,
      events: events as CalEvent[],
      wears: wearEntries(recentWears),
      occasion: url.searchParams.get("occasion") ?? "WORK",
      shuffle: Number(url.searchParams.get("shuffle") ?? 0),
      today,
    });

    return json({ outfit, weather });
  }

  // ── GET /api/gaps — "What's missing".
  if (req.method === "GET" && segments[0] === "gaps") {
    const { allItems, allLooks, recentWears } = await loadCore();
    return json(computeGaps(allItems.map(toItem), wearEntries(recentWears), allLooks));
  }

  // ── POST /api/trip { where, days }
  if (req.method === "POST" && segments[0] === "trip") {
    const body = (await req.json()) as { where?: string; days?: number };
    const { allItems, prof } = await loadCore();
    const weather = await getWeather(
      context.geo?.latitude,
      context.geo?.longitude,
      context.geo?.city || prof?.homeCity || "Singapore",
    );
    const result = buildPackingList(
      allItems.map(toItem),
      body.where ?? "",
      Number(body.days ?? 4),
      weather.tempC,
    );
    return json(result);
  }

  // ── POST /api/looks — save the current pick.
  if (req.method === "POST" && segments[0] === "looks") {
    const body = (await req.json()) as {
      title: string;
      occasion: string;
      reason: string;
      palette: string[];
      itemIds: number[];
    };
    const [row] = await db
      .insert(looks)
      .values({
        title: body.title,
        occasion: body.occasion,
        reason: body.reason ?? "",
        palette: body.palette ?? [],
        itemIds: body.itemIds ?? [],
      })
      .returning();
    return json(row, 201);
  }

  // ── POST /api/wear — "I wore this". Logs the day and moves the wear counts.
  if (req.method === "POST" && segments[0] === "wear") {
    const body = (await req.json()) as {
      title: string;
      occasion: string;
      itemIds: number[];
      lookId?: number;
      rating?: string | null;
    };
    const [row] = await db
      .insert(wearLog)
      .values({
        wornOn: today,
        title: body.title,
        occasion: body.occasion,
        itemIds: body.itemIds,
        lookId: body.lookId ?? null,
        rating: body.rating ?? null,
      })
      .returning();

    if (body.itemIds.length > 0) {
      await db
        .update(items)
        .set({ timesWorn: sql`${items.timesWorn} + 1`, lastWorn: today })
        .where(inArray(items.id, body.itemIds.map(Number)));
    }
    return json(row, 201);
  }

  // ── PATCH /api/wear/:id — rate a logged outfit. "++", "+", "-" or nothing.
  if (req.method === "PATCH" && segments[0] === "wear" && segments[1]) {
    const id = Number(segments[1]);
    const body = (await req.json()) as { rating?: string | null };
    const rating =
      body.rating === "++" || body.rating === "+" || body.rating === "-" ? body.rating : null;
    const [row] = await db.update(wearLog).set({ rating }).where(eq(wearLog.id, id)).returning();
    if (!row) return json({ error: "no such wear" }, 404);
    return json(row);
  }

  // ── POST /api/items — add a piece to the closet.
  if (req.method === "POST" && segments[0] === "items" && segments.length === 1) {
    const body = (await req.json()) as Partial<typeof items.$inferInsert>;
    const [row] = await db
      .insert(items)
      .values({
        name: body.name ?? "Untitled piece",
        brand: body.brand ?? "Unbranded",
        category: body.category ?? "tops",
        colour: body.colour ?? "Stone",
        colourFamily: body.colourFamily ?? "Stone",
        season: body.season ?? "Year-round",
        fabric: body.fabric ?? "Cotton",
        formality: body.formality ?? 3,
        warmth: body.warmth ?? 1,
        rainOk: body.rainOk ?? true,
        tags: body.tags ?? [],
        pairsWith: body.pairsWith ?? [],
        detectedConfidence: body.detectedConfidence ?? null,
      })
      .returning();

    // How many outfits it already fits: same formality band, opposite halves.
    const pool = await db.select().from(items).where(eq(items.status, "live"));
    const mine = toItem(row);
    const compatible = pool.filter(
      (p) => p.id !== row.id && Math.abs(p.formality - mine.formality) <= 1,
    );
    const counts = (c: string) => compatible.filter((p) => p.category === c).length;
    const fits =
      mine.category === "tops"
        ? counts("bottoms") * Math.max(1, counts("shoes"))
        : mine.category === "bottoms"
          ? counts("tops") * Math.max(1, counts("shoes"))
          : counts("tops") * Math.max(1, counts("bottoms"));

    return json({ item: row, fitsOutfits: fits }, 201);
  }

  // ── PATCH /api/items/:id — edit the record.
  if (req.method === "PATCH" && segments[0] === "items" && segments[1]) {
    const id = Number(segments[1]);
    const body = (await req.json()) as Partial<typeof items.$inferInsert>;
    const patch: Partial<typeof items.$inferInsert> = {};
    for (const key of [
      "name",
      "brand",
      "category",
      "colour",
      "colourFamily",
      "season",
      "fabric",
      "tags",
      "pairsWith",
    ] as const) {
      if (body[key] !== undefined) (patch as Record<string, unknown>)[key] = body[key];
    }
    const [row] = await db.update(items).set(patch).where(eq(items.id, id)).returning();
    return json(row);
  }

  // ── POST /api/items/:id/remove — the reason sheet.
  if (req.method === "POST" && segments[0] === "items" && segments[2] === "remove") {
    const id = Number(segments[1]);
    const body = (await req.json()) as { reason: string; resaleValue?: string };
    const stored = body.reason === "fit";
    const [row] = await db
      .update(items)
      .set({
        status: stored ? "stored" : "removed",
        removalReason: body.reason,
        removedAt: new Date(),
        resaleValue: body.resaleValue ?? null,
      })
      .where(eq(items.id, id))
      .returning();
    return json(row);
  }

  // ── POST /api/items/:id/restore — undo, and "bring it back into rotation".
  if (req.method === "POST" && segments[0] === "items" && segments[2] === "restore") {
    const id = Number(segments[1]);
    const [row] = await db
      .update(items)
      .set({ status: "live", removalReason: null, removedAt: null, resaleValue: null })
      .where(eq(items.id, id))
      .returning();
    return json(row);
  }

  // ── PATCH /api/profile
  if (req.method === "PATCH" && segments[0] === "profile") {
    const body = (await req.json()) as Partial<typeof profile.$inferInsert>;
    const prof = await loadProfile();
    if (!prof) return json({ error: "no profile" }, 404);
    const patch: Partial<typeof profile.$inferInsert> = {};
    for (const key of [
      "name",
      "age",
      "height",
      "topSize",
      "bottomSize",
      "shoeSize",
      "dressCode",
      "fitNotes",
      "styleWords",
      "coloursLove",
      "coloursSkip",
      "heatTolerance",
      "repeatWindow",
      "homeCity",
    ] as const) {
      if (body[key] !== undefined) (patch as Record<string, unknown>)[key] = body[key];
    }
    const [row] = await db
      .update(profile)
      .set(patch)
      .where(eq(profile.id, prof.id))
      .returning();
    return json(row);
  }

  // ── GET /api/detect — stand-in for the on-device read of a fresh photo.
  if (req.method === "GET" && segments[0] === "detect") {
    const pool = await db
      .select()
      .from(items)
      .where(gte(items.formality, 2))
      .orderBy(sql`random()`)
      .limit(1);
    const ref = pool[0];
    if (!ref) return json({ error: "closet empty" }, 404);
    return json({
      name: ref.name,
      brand: ref.brand,
      category: ref.category,
      colour: ref.colour,
      colourFamily: ref.colourFamily,
      season: ref.season,
      fabric: ref.fabric,
      formality: ref.formality,
      warmth: ref.warmth,
      rainOk: ref.rainOk,
      pairsWith: ref.pairsWith,
      tags: ref.tags,
      confidence: 88 + (ref.id % 11),
    });
  }

  return json({ error: "not found", path }, 404);
};

export const config: Config = {
  path: "/api/*",
};
