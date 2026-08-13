import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  jsonb,
  date,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Every piece in the wardrobe. Nothing is ever hard-deleted: `status` moves an
 * item between 'live' (in rotation), 'stored' (kept, out of every suggestion)
 * and 'removed' (donated / sold / damaged / other).
 */
export const items = pgTable("items", {
  id: serial().primaryKey(),
  name: text().notNull(),
  brand: text().notNull(),
  category: text().notNull(),
  colour: text().notNull(),
  colourFamily: text("colour_family").notNull(),
  season: text().notNull(),
  fabric: text().notNull(),
  formality: integer().notNull().default(3),
  warmth: integer().notNull().default(2),
  rainOk: boolean("rain_ok").notNull().default(true),
  tags: jsonb().$type<string[]>().notNull().default([]),
  pairsWith: jsonb("pairs_with").$type<string[]>().notNull().default([]),
  status: text().notNull().default("live"),
  removalReason: text("removal_reason"),
  removedAt: timestamp("removed_at"),
  resaleValue: text("resale_value"),
  timesWorn: integer("times_worn").notNull().default(0),
  lastWorn: date("last_worn"),
  detectedConfidence: integer("detected_confidence"),
  createdAt: timestamp("created_at").defaultNow(),
});

/** Single-row record of who I am and how I want to be dressed. */
export const profile = pgTable("profile", {
  id: serial().primaryKey(),
  name: text().notNull(),
  age: integer().notNull(),
  height: text().notNull(),
  topSize: text("top_size").notNull(),
  bottomSize: text("bottom_size").notNull(),
  shoeSize: text("shoe_size").notNull(),
  dressCode: text("dress_code").notNull(),
  fitNotes: text("fit_notes").notNull().default(""),
  styleWords: jsonb("style_words").$type<string[]>().notNull().default([]),
  coloursLove: jsonb("colours_love").$type<string[]>().notNull().default([]),
  coloursSkip: jsonb("colours_skip").$type<string[]>().notNull().default([]),
  heatTolerance: text("heat_tolerance").notNull().default("Runs warm"),
  repeatWindow: integer("repeat_window").notNull().default(5),
  homeCity: text("home_city").notNull().default("Singapore"),
});

/** Outfits I chose to keep. */
export const looks = pgTable("looks", {
  id: serial().primaryKey(),
  title: text().notNull(),
  occasion: text().notNull(),
  reason: text().notNull().default(""),
  palette: jsonb().$type<string[]>().notNull().default([]),
  itemIds: jsonb("item_ids").$type<number[]>().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow(),
});

/** One row per day I actually wore something, with the rating I gave it. */
export const wearLog = pgTable("wear_log", {
  id: serial().primaryKey(),
  wornOn: date("worn_on").notNull(),
  title: text().notNull(),
  occasion: text().notNull(),
  itemIds: jsonb("item_ids").$type<number[]>().notNull().default([]),
  lookId: integer("look_id"),
  rating: text(),
  createdAt: timestamp("created_at").defaultNow(),
});

/** What the day looks like — read by the styler to set the formality floor. */
export const calendarEvents = pgTable("calendar_events", {
  id: serial().primaryKey(),
  onDate: date("on_date").notNull(),
  title: text().notNull(),
  kind: text().notNull(),
  atTime: text("at_time").notNull().default(""),
});

/** Bookkeeping. Holds the one-shot seed marker so seeding never runs twice. */
export const meta = pgTable("meta", {
  key: text().primaryKey(),
  value: text().notNull().default(""),
  createdAt: timestamp("created_at").defaultNow(),
});
