export type Category =
  | "tops"
  | "bottoms"
  | "dresses"
  | "outerwear"
  | "shoes"
  | "accessories";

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
  status: "live" | "stored" | "removed" | string;
  timesWorn: number;
  lastWorn: string | null;
  inLooks: number;
};

export type Profile = {
  id: number;
  name: string;
  age: number;
  height: string;
  topSize: string;
  bottomSize: string;
  shoeSize: string;
  dressCode: string;
  fitNotes: string;
  styleWords: string[];
  coloursLove: string[];
  coloursSkip: string[];
  heatTolerance: string;
  repeatWindow: number;
  homeCity: string;
};

export type Look = {
  id: number;
  title: string;
  occasion: string;
  reason: string;
  palette: string[];
  itemIds: number[];
  createdAt: string | null;
};

export type Wear = {
  id: number;
  wornOn: string;
  title: string;
  occasion: string;
  itemIds: number[];
  lookId: number | null;
  rating: string | null;
};

export type CalEvent = {
  id: number;
  onDate: string;
  title: string;
  kind: string;
  atTime: string;
};

export type Weather = {
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  rainChance: number;
  rainNote: string | null;
  place: string;
  live: boolean;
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

export type AppState = {
  today: string;
  profile: Profile;
  weather: Weather;
  events: CalEvent[];
  items: Item[];
  looks: Look[];
  wears: Wear[];
};

export type Gap = { recommendation: string; reasoning: string };

export type Detection = {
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
  confidence: number;
};

export type PackedItem = { item: Item; covers: string };

export const REMOVAL_REASONS = [
  {
    key: "fit",
    label: "Doesn't fit right now",
    consequence:
      "Stored away, not deleted. It stays out of every suggestion until you bring it back, and keeps its full record and wear history.",
  },
  {
    key: "donated",
    label: "Donated",
    consequence: "Logged and removed from the closet count, kept in your history for the year.",
  },
  {
    key: "sold",
    label: "Sold",
    consequence: "Logged and removed, with the resale value kept on the record.",
  },
  {
    key: "damaged",
    label: "Damaged or worn out",
    consequence: "Removed, and flagged in What's missing as a piece to replace.",
  },
  {
    key: "other",
    label: "Something else",
    consequence: "Removed with no reason on file.",
  },
] as const;
