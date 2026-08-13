import { useState } from "react";
import { api } from "../api";
import { Photo } from "../components/Photo";
import { BackLink, EditRow, Footnote, RowButton } from "../components/ui";
import type { PackedItem } from "../types";

export function TripPlanner({ onBack }: { onBack: () => void }) {
  const [where, setWhere] = useState("Tokyo");
  const [when, setWhen] = useState("14–19 September");
  const [days, setDays] = useState("6");
  const [busy, setBusy] = useState(false);
  const [strategy, setStrategy] = useState<string | null>(null);
  const [list, setList] = useState<PackedItem[]>([]);
  const [built, setBuilt] = useState<{ where: string; when: string } | null>(null);

  const build = async () => {
    setBusy(true);
    try {
      const res = await api.trip(where.trim() || "Tokyo", Number(days) || 5);
      setStrategy(res.strategy);
      setList(res.list);
      setBuilt({ where: where.trim() || "Tokyo", when: when.trim() });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <BackLink label="You" onClick={onBack} />

      <header className="section-head" style={{ paddingTop: 0 }}>
        <div>
          <span className="kicker">Away from home</span>
          <h1 className="h1" style={{ marginTop: 10 }}>
            Trip planner
          </h1>
        </div>
      </header>

      <div className="rule" />
      <EditRow label="Where" value={where} onChange={setWhere} placeholder="City" />
      <EditRow label="When" value={when} onChange={setWhen} placeholder="Dates" />
      <EditRow label="Days" value={days} onChange={setDays} type="number" />

      <RowButton
        label={busy ? "Reading the closet…" : "Build the packing list"}
        accent
        disabled={busy}
        onClick={() => void build()}
      />

      {strategy && built ? (
        <div className="settle">
          <div className="pad" style={{ borderTop: "2px solid var(--ink)" }}>
            <span className="kicker">
              {built.where}
              {built.when ? ` · ${built.when}` : ""}
            </span>
            <p className="body" style={{ marginTop: 11 }}>
              {strategy}
            </p>
          </div>

          <div style={{ borderTop: "2px solid var(--ink)" }}>
            {list.map((packed, index) => (
              <div key={packed.item.id} className="piece" style={{ cursor: "default" }}>
                <span className="piece-index">{String(index + 1).padStart(2, "0")}</span>
                <span className="piece-thumb">
                  <Photo category={packed.item.category} small />
                </span>
                <span className="piece-body">
                  <span className="piece-name">{packed.item.name}</span>
                  <span className="meta" style={{ display: "block", marginTop: 4 }}>
                    {packed.covers}
                  </span>
                </span>
              </div>
            ))}
          </div>

          <Footnote>
            {list.length} pieces, pulled from what is in rotation today. Nothing stored away is on
            the list, and where two pieces do the same job it packs the one you reach for more.
          </Footnote>
        </div>
      ) : (
        <Footnote>
          Tell it where you are going and for how long. It packs from the closet you actually have,
          reads the temperature difference against home, and keeps the list to one carry-on.
        </Footnote>
      )}
    </div>
  );
}
