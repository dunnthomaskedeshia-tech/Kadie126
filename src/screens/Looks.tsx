import { useMemo, useState } from "react";
import { api } from "../api";
import { useApp, daysSince } from "../store";
import { Photo } from "../components/Photo";
import { Cells, Empty, Footnote } from "../components/ui";
import type { Item } from "../types";

const TABS = ["SAVED LOOKS", "HISTORY"] as const;
const RATINGS: (string | null)[] = [null, "++", "+", "-"];
const RATING_WORDS: Record<string, string> = {
  none: "unrated",
  "++": "wear again",
  "+": "fine",
  "-": "rated down",
};

const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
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

export function Looks({ onOpenItem }: { onOpenItem: (id: number) => void }) {
  const { state } = useApp();
  const [tab, setTab] = useState<string>("SAVED LOOKS");

  if (!state) return null;

  return (
    <div>
      <header className="section-head" style={{ paddingTop: 26 }}>
        <div>
          <span className="kicker">Wardrobe record</span>
          <h1 className="h1" style={{ marginTop: 10 }}>
            Looks
          </h1>
        </div>
        <span className="meta meta--strong">
          {state.looks.length} saved · {state.wears.length} logged
        </span>
      </header>

      <Cells label="Looks view" options={TABS} value={tab} onChange={setTab} even />

      {tab === "SAVED LOOKS" ? <Saved onOpenItem={onOpenItem} /> : <History />}
    </div>
  );
}

function Saved({ onOpenItem }: { onOpenItem: (id: number) => void }) {
  const { state, refresh, showToast } = useApp();
  const [pending, setPending] = useState<number | null>(null);
  if (!state) return null;

  if (state.looks.length === 0) {
    return (
      <Empty
        title="No looks saved yet"
        note="Save an outfit from Today and it lands here, ready to wear again."
      />
    );
  }

  const wear = async (lookId: number, title: string, occasion: string, itemIds: number[]) => {
    setPending(lookId);
    try {
      await api.wear({ title, occasion, itemIds, lookId });
      await refresh();
      showToast("Logged as today's outfit", title);
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="settle">
      {state.looks.map((look, index) => {
        const pieces = look.itemIds
          .map((id) => state.items.find((i) => i.id === id))
          .filter((i): i is Item => Boolean(i));

        return (
          <article key={look.id} className={index === 0 ? "pad" : "pad hair"}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 2 }}>
              {pieces.slice(0, 4).map((piece) => (
                <button
                  key={piece.id}
                  type="button"
                  onClick={() => onOpenItem(piece.id)}
                  aria-label={piece.name}
                >
                  <Photo category={piece.category} small />
                </button>
              ))}
            </div>
            <div className="between" style={{ marginTop: 14, alignItems: "flex-end" }}>
              <div>
                <h3 className="h3">{look.title}</h3>
                <span className="meta" style={{ display: "block", marginTop: 7 }}>
                  {look.occasion} · {pieces.length} pieces
                </span>
              </div>
              <button
                type="button"
                className="rowbtn--outline"
                disabled={pending === look.id}
                onClick={() => void wear(look.id, look.title, look.occasion, look.itemIds)}
              >
                {pending === look.id ? "Logging" : "Wear"}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function History() {
  const { state, refresh } = useApp();
  const [rated, setRated] = useState<Record<number, string | null>>({});

  const stats = useMemo(() => {
    if (!state) return null;
    const worn = new Set<number>();
    for (const w of state.wears) for (const id of w.itemIds) worn.add(id);
    const untouched = state.items.filter((i) => {
      if (i.status !== "live") return false;
      const gap = daysSince(i.lastWorn, state.today);
      return gap === null || gap > 90;
    }).length;
    return { outfits: state.wears.length, worn: worn.size, untouched };
  }, [state]);

  if (!state || !stats) return null;

  const today = new Date(state.today);
  const year = today.getFullYear();
  const month = today.getMonth();
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = first.getDay();
  const wornDays = new Set(
    state.wears
      .filter((w) => w.wornOn.slice(0, 7) === state.today.slice(0, 7))
      .map((w) => Number(w.wornOn.slice(8, 10))),
  );

  const recent = [...state.wears]
    .sort((a, b) => b.wornOn.localeCompare(a.wornOn))
    .slice(0, 12);

  const rate = (id: number, current: string | null) => {
    const next = RATINGS[(RATINGS.indexOf(current) + 1) % RATINGS.length] ?? null;
    setRated((prev) => ({ ...prev, [id]: next }));
    void api.rateWear(id, next).then(refresh);
  };

  return (
    <div className="settle">
      <div className="stats">
        <div className="stat">
          <span className="stat-num">{stats.outfits}</span>
          <span className="meta">Outfits logged</span>
        </div>
        <div className="stat">
          <span className="stat-num">{stats.worn}</span>
          <span className="meta">Items worn</span>
        </div>
        <div className="stat stat--accent">
          <span className="stat-num">{stats.untouched}</span>
          <span className="meta">Untouched 90 days</span>
        </div>
      </div>

      <div className="pad-x">
        <div className="cal-head">
          {DAY_LETTERS.map((letter, i) => (
            <span key={`${letter}-${i}`} className="meta">
              {letter}
            </span>
          ))}
        </div>
      </div>

      <div className="pad-x" style={{ paddingBottom: 18 }}>
        <div className="cal">
          {Array.from({ length: lead }, (_, i) => (
            <div key={`lead-${i}`} className="cal-day cal-day--future" />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1;
            const future = day > today.getDate();
            const worn = wornDays.has(day);
            const cls = future
              ? "cal-day cal-day--future"
              : worn
                ? "cal-day cal-day--worn"
                : "cal-day cal-day--skipped";
            return (
              <div key={day} className={cls}>
                {day}
              </div>
            );
          })}
        </div>
        <p className="meta" style={{ marginTop: 12, display: "block" }}>
          {MONTHS[month]} {year} — filled grey where an outfit was logged
        </p>
      </div>

      <div className="rule">
        {recent.length === 0 ? (
          <Empty title="Nothing logged yet" note="Tap 'I wore this' on Today to start the record." />
        ) : (
          recent.map((wear) => {
            const rating = wear.id in rated ? rated[wear.id]! : wear.rating;
            return (
              <div key={wear.id} className="lrow">
                <span className="meta">
                  {wear.wornOn.slice(8, 10)}/{wear.wornOn.slice(5, 7)}
                </span>
                <span className="lrow-value" style={{ textAlign: "left", flex: "1 1 auto" }}>
                  {wear.title}
                </span>
                <button
                  type="button"
                  className={rating === "-" ? "rate rate--down" : "rate"}
                  aria-label={`Rating for ${wear.title} — ${RATING_WORDS[rating ?? "none"]}. Tap to change.`}
                  onClick={() => rate(wear.id, rating)}
                >
                  {rating === "-" ? "–" : (rating ?? "·")}
                </button>
              </div>
            );
          })
        )}
      </div>

      {recent.length > 0 ? (
        <Footnote>
          Tap a mark to rate the day: ++ wear it again, + it was fine, – it did not work. A pairing
          rated down twice stops appearing in the pick.
        </Footnote>
      ) : null}
    </div>
  );
}
