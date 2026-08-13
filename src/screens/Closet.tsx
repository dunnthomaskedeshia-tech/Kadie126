import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useApp, shortDate } from "../store";
import { Photo } from "../components/Photo";
import { Cells, Empty } from "../components/ui";

const FILTERS = [
  "ALL",
  "TOPS",
  "BOTTOMS",
  "DRESSES",
  "OUTERWEAR",
  "SHOES",
  "ACCESSORIES",
  "STORED AWAY",
] as const;

export function Closet({
  filter,
  onFilter,
  onOpenItem,
}: {
  filter: string;
  onFilter: (next: string) => void;
  onOpenItem: (id: number) => void;
}) {
  const { state } = useApp();
  const [query, setQuery] = useState("");

  const stored = filter === "STORED AWAY";

  const shown = useMemo(() => {
    if (!state) return [];
    const q = query.trim().toLowerCase();
    return state.items.filter((item) => {
      if (stored ? item.status !== "stored" : item.status !== "live") return false;
      if (!stored && filter !== "ALL" && item.category !== filter.toLowerCase()) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.colour.toLowerCase().includes(q) ||
        item.fabric.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [state, filter, query, stored]);

  if (!state) return null;
  const liveCount = state.items.filter((i) => i.status === "live").length;
  const storedCount = state.items.filter((i) => i.status === "stored").length;

  return (
    <div>
      <header className="section-head" style={{ paddingTop: 26 }}>
        <div>
          <span className="kicker">Closet</span>
          <p className="huge" style={{ marginTop: 14 }}>
            {liveCount}
          </p>
          <span className="meta meta--strong" style={{ display: "block", marginTop: 12 }}>
            pieces in rotation
          </span>
        </div>
        <span className="meta meta--strong">{shown.length} shown</span>
      </header>

      <div className="search">
        <Search size={15} strokeWidth={1.5} aria-hidden="true" />
        <input
          type="search"
          value={query}
          placeholder="Search brand, colour, tag"
          aria-label="Search the closet"
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <Cells label="Category" options={FILTERS} value={filter} onChange={onFilter} />

      {stored ? (
        <p className="foot pad" style={{ borderBottom: "1px solid var(--line)" }}>
          {storedCount} pieces are stored away. They keep their full record and wear history, and
          stay out of every suggestion until you bring them back.
        </p>
      ) : null}

      {shown.length === 0 ? (
        <Empty
          title={query ? "Nothing matches that" : "Nothing here yet"}
          note={
            query
              ? `No piece in ${stored ? "storage" : "the closet"} matches "${query.trim()}". Try a brand, a colour, or a fabric.`
              : "Add a piece from the ADD tab and it will show up here."
          }
        />
      ) : (
        <div className="grid3">
          {shown.map((item) => (
            <button
              key={item.id}
              type="button"
              className="tile"
              onClick={() => onOpenItem(item.id)}
            >
              <Photo category={item.category} small />
              <span className="tile-name">{item.name}</span>
              <span className="tile-meta meta">
                {item.timesWorn}× · {shortDate(item.lastWorn)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
