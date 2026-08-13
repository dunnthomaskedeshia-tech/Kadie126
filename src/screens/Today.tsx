import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { useApp } from "../store";
import { Photo } from "../components/Photo";
import { Cells, RowButton } from "../components/ui";
import type { Item, Outfit } from "../types";

const OCCASIONS = ["WORK", "CLIENT", "DINNER", "WEEKEND", "TRAVEL"] as const;
const TREATMENTS = ["EDITORIAL", "CONTACT SHEET", "POSTER"] as const;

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

export function Today({ onOpenItem }: { onOpenItem: (id: number) => void }) {
  const { state, refresh, showToast } = useApp();
  const [occasion, setOccasion] = useState<string>("WORK");
  const [treatment, setTreatment] = useState<string>("EDITORIAL");
  const [shuffle, setShuffle] = useState(0);
  const [outfit, setOutfit] = useState<Outfit | null>(null);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    setFailed(false);
    // The very first request after a deploy lands while the closet is still
    // being filled, so one retry covers the cold start.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await api.outfit(occasion, shuffle);
        setOutfit(res.outfit);
        setSaved(false);
        setBusy(false);
        return;
      } catch {
        if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }
    setFailed(true);
    setBusy(false);
  }, [occasion, shuffle]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!state) return null;
  const { weather, events, profile, today } = state;

  const date = new Date(today);
  const dateKicker = `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;

  const meetings = events.filter((e) => e.kind === "meeting").length;
  const offsites = events.filter((e) => e.kind === "offsite").length;
  const dinners = events.filter((e) => e.kind === "dinner").length;
  const calendarNote =
    events.length === 0
      ? "Nothing in the calendar"
      : [
          meetings ? `${meetings} meeting${meetings === 1 ? "" : "s"}` : "",
          offsites ? `${offsites} offsite` : "",
          dinners ? `${dinners} dinner` : "",
        ]
          .filter(Boolean)
          .join(" · ");

  const saveLook = async () => {
    if (!outfit) return;
    await api.saveLook({
      title: outfit.title,
      occasion: outfit.occasion,
      reason: outfit.reason,
      palette: outfit.palette,
      itemIds: outfit.pieceIds,
    });
    setSaved(true);
    await refresh();
    showToast("Saved to looks", outfit.title);
  };

  const wearIt = async () => {
    if (!outfit) return;
    await api.wear({
      title: outfit.title,
      occasion: outfit.occasion,
      itemIds: outfit.pieceIds,
    });
    await refresh();
    showToast("Logged as today's outfit", `${outfit.pieces.length} pieces · ${outfit.occasion}`);
  };

  return (
    <div>
      <header className="section-head" style={{ paddingTop: 26 }}>
        <div>
          <span className="kicker">{dateKicker}</span>
          <h1 className="h1" style={{ marginTop: 10 }}>
            Today
          </h1>
        </div>
        <div style={{ textAlign: "right" }}>
          <span className="h2">{weather.tempC}°C</span>
          <span className="meta meta--strong" style={{ display: "block", marginTop: 6 }}>
            {weather.humidity}% humidity
          </span>
          <span className="meta" style={{ display: "block", marginTop: 4 }}>
            {weather.place}
          </span>
        </div>
      </header>

      <div
        className="rule"
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderBottom: "2px solid var(--ink)" }}
      >
        <div className="pad">
          <span className="meta">Forecast</span>
          <p className="body" style={{ marginTop: 7, fontWeight: 500 }}>
            {weather.rainNote ?? `Dry, feels like ${weather.feelsLikeC}°C`}
          </p>
        </div>
        <div className="pad" style={{ borderLeft: "1px solid var(--line)" }}>
          <span className="meta">Calendar</span>
          <p className="body" style={{ marginTop: 7, fontWeight: 500 }}>
            {calendarNote}
          </p>
        </div>
      </div>

      <Cells
        label="Occasion"
        options={OCCASIONS}
        value={occasion}
        onChange={(next) => {
          setOccasion(next);
          setShuffle(0);
        }}
        flush
      />

      <Cells
        label="Layout treatment"
        options={TREATMENTS}
        value={treatment}
        onChange={setTreatment}
        even
      />

      {busy ? (
        <OutfitSkeleton />
      ) : failed ? (
        <div className="empty">
          <h3 className="h3">No pick for {occasion.toLowerCase()}</h3>
          <p className="foot" style={{ marginTop: 8 }}>
            The request came back empty. The connection dropped, or the closet is still being filled
            after a fresh deploy.
          </p>
          <button
            type="button"
            className="rowbtn--outline"
            style={{ marginTop: 18 }}
            onClick={() => void load()}
          >
            Try again
          </button>
        </div>
      ) : !outfit ? (
        <OutfitSkeleton />
      ) : outfit.pieces.length === 0 ? (
        <div className="empty">
          <h3 className="h3">Nothing eligible for {occasion.toLowerCase()}</h3>
          <p className="foot" style={{ marginTop: 8 }}>
            {outfit.reason}
          </p>
        </div>
      ) : treatment === "CONTACT SHEET" ? (
        <ContactSheet outfit={outfit} onOpenItem={onOpenItem} />
      ) : treatment === "POSTER" ? (
        <PosterTreatment outfit={outfit} onOpenItem={onOpenItem} />
      ) : (
        <Editorial outfit={outfit} onOpenItem={onOpenItem} />
      )}

      <RowButton
        label={saved ? "Saved to looks" : "Save this look"}
        accent
        disabled={saved || busy || !outfit}
        onClick={() => void saveLook()}
      />
      <div className="split">
        <RowButton label="I wore this" disabled={busy} onClick={() => void wearIt()} />
        <RowButton
          label="Style me again"
          disabled={busy}
          onClick={() => setShuffle((s) => s + 1)}
        />
      </div>

      <p className="foot pad" style={{ borderTop: "1px solid var(--line)" }}>
        {outfit
          ? `Picked from ${outfit.eligibleCount} eligible pieces. ${outfit.restingCount} more are resting — anything worn in the last ${profile.repeatWindow} days is held back, and stored-away pieces never appear.`
          : "Reading the closet."}
      </p>
    </div>
  );
}

function Editorial({
  outfit,
  onOpenItem,
}: {
  outfit: Outfit;
  onOpenItem: (id: number) => void;
}) {
  return (
    <div className="settle">
      <div style={{ borderTop: "2px solid var(--ink)" }}>
        <Photo category={outfit.pieces[0]?.category ?? "tops"} shape="tall">
          <span className="badge">{outfit.matchPct}% match</span>
        </Photo>
      </div>

      <div className="pad">
        <h2 className="h2">{outfit.title}</h2>
        <p className="body body--muted" style={{ marginTop: 11 }}>
          {outfit.reason}
        </p>
      </div>

      <div>
        {outfit.pieces.map((piece, index) => (
          <PieceRow key={piece.id} piece={piece} index={index} onOpen={onOpenItem} />
        ))}
      </div>
    </div>
  );
}

function ContactSheet({
  outfit,
  onOpenItem,
}: {
  outfit: Outfit;
  onOpenItem: (id: number) => void;
}) {
  return (
    <div className="settle">
      <div className="grid2">
        {outfit.pieces.map((piece, index) => (
          <button
            key={piece.id}
            type="button"
            className="tile"
            onClick={() => onOpenItem(piece.id)}
          >
            <Photo category={piece.category} />
            <span className="meta" style={{ display: "block", padding: "9px 10px 0" }}>
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="tile-name" style={{ padding: "3px 10px 3px", fontSize: 13.5 }}>
              {piece.name}
            </span>
            <span className="tile-meta meta" style={{ padding: "0 10px" }}>
              {piece.brand} · worn {piece.timesWorn}×
            </span>
          </button>
        ))}
      </div>
      <div className="pad" style={{ borderTop: "2px solid var(--ink)" }}>
        <span className="kicker">{outfit.matchPct}% match</span>
        <h2 className="h2" style={{ marginTop: 9 }}>
          {outfit.title}
        </h2>
        <p className="body body--muted" style={{ marginTop: 11 }}>
          {outfit.reason}
        </p>
      </div>
    </div>
  );
}

function PosterTreatment({
  outfit,
  onOpenItem,
}: {
  outfit: Outfit;
  onOpenItem: (id: number) => void;
}) {
  return (
    <div className="settle">
      <div className="field pad" style={{ borderTop: "2px solid var(--ink)", paddingTop: 28, paddingBottom: 28 }}>
        <span className="kicker">{outfit.matchPct}% match</span>
        <div style={{ marginTop: 18 }}>
          {outfit.palette.map((word, i) => (
            <span key={word} className="poster-word">
              {word}
              {i < outfit.palette.length - 1 ? " /" : ""}
            </span>
          ))}
        </div>
        <h2 className="h2" style={{ marginTop: 24 }}>
          {outfit.title}
        </h2>
        <p className="body" style={{ marginTop: 11, color: "var(--accent-ink)" }}>
          {outfit.reason}
        </p>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${Math.max(1, outfit.pieces.length)}, 1fr)`,
          borderTop: "2px solid var(--ink)",
        }}
      >
        {outfit.pieces.map((piece, index) => (
          <button
            key={piece.id}
            type="button"
            className="tile"
            style={{ borderRight: index === outfit.pieces.length - 1 ? 0 : "1px solid var(--line)" }}
            onClick={() => onOpenItem(piece.id)}
          >
            <Photo category={piece.category} small />
            <span className="meta" style={{ display: "block", padding: "8px 6px 0" }}>
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="tile-name" style={{ padding: "3px 6px 0", fontSize: 11 }}>
              {piece.colour}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function PieceRow({
  piece,
  index,
  onOpen,
}: {
  piece: Item;
  index: number;
  onOpen: (id: number) => void;
}) {
  return (
    <button type="button" className="piece" onClick={() => onOpen(piece.id)}>
      <span className="piece-index">{String(index + 1).padStart(2, "0")}</span>
      <span className="piece-thumb">
        <Photo category={piece.category} small />
      </span>
      <span className="piece-body">
        <span className="piece-name">{piece.name}</span>
        <span className="meta" style={{ display: "block", marginTop: 4 }}>
          {piece.brand} · {piece.colour} · worn {piece.timesWorn}×
        </span>
      </span>
    </button>
  );
}

function OutfitSkeleton() {
  return (
    <div aria-busy="true">
      <div className="rule" style={{ aspectRatio: "4 / 5", background: "var(--surface)" }} />
      <div className="pad">
        <div style={{ height: 26, width: "68%", background: "var(--surface)" }} />
        <div style={{ height: 14, width: "94%", background: "var(--surface)", marginTop: 12 }} />
      </div>
      <div className="hair" style={{ height: 70 }} />
      <div className="hair" style={{ height: 70 }} />
    </div>
  );
}
