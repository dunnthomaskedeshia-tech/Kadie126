import { useState } from "react";
import { api } from "../api";
import { useApp, shortDate, itemById } from "../store";
import { Photo } from "../components/Photo";
import { EditRow, LabelRow, RowButton, Sheet, StaticChips } from "../components/ui";

export function ItemSheet({
  itemId,
  onClose,
  onRemove,
}: {
  itemId: number;
  onClose: () => void;
  onRemove: (id: number) => void;
}) {
  const { state, refresh, showToast, patchItem } = useApp();
  const item = state ? itemById(state, itemId) : undefined;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => ({
    name: item?.name ?? "",
    brand: item?.brand ?? "",
    colour: item?.colour ?? "",
    fabric: item?.fabric ?? "",
    season: item?.season ?? "",
  }));

  if (!item) return null;

  const saveEdits = async () => {
    patchItem(item.id, draft);
    setEditing(false);
    await api.patchItem(item.id, draft);
    await refresh();
    showToast("Details updated", draft.name);
  };

  const bringBack = async () => {
    patchItem(item.id, { status: "live" });
    onClose();
    await api.restoreItem(item.id);
    await refresh();
    showToast("Back in rotation", `${item.name} can be picked again`);
  };

  return (
    <Sheet title={item.name} onClose={onClose}>
      <Photo category={item.category} shape="wide" />

      <div className="sheet-head">
        <div>
          <span className="kicker">
            {item.category} {item.status === "stored" ? "· stored away" : ""}
          </span>
          <h2 className="h2" style={{ marginTop: 8 }}>
            {item.name}
          </h2>
          <span className="meta meta--strong" style={{ display: "block", marginTop: 8 }}>
            {item.brand}
          </span>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" style={{ padding: 4 }}>
          <span className="meta">Close</span>
        </button>
      </div>

      {editing ? (
        <div>
          <EditRow label="Name" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
          <EditRow label="Brand" value={draft.brand} onChange={(v) => setDraft({ ...draft, brand: v })} />
          <EditRow label="Colour" value={draft.colour} onChange={(v) => setDraft({ ...draft, colour: v })} />
          <EditRow label="Fabric" value={draft.fabric} onChange={(v) => setDraft({ ...draft, fabric: v })} />
          <EditRow label="Season" value={draft.season} onChange={(v) => setDraft({ ...draft, season: v })} />
          <RowButton label="Save changes" onClick={() => void saveEdits()} />
          <RowButton label="Cancel" quiet onClick={() => setEditing(false)} />
        </div>
      ) : (
        <div>
          <LabelRow label="Colour" value={item.colour} />
          <LabelRow label="Season" value={item.season} />
          <LabelRow label="Fabric" value={item.fabric} />
          <LabelRow label="Times worn" value={`${item.timesWorn}×`} />
          <LabelRow label="Last worn" value={shortDate(item.lastWorn)} />
          <LabelRow
            label="In saved looks"
            value={item.inLooks === 0 ? "None yet" : `${item.inLooks}`}
          />
          <StaticChips values={item.tags} />
          <RowButton label="Edit details" quiet chevron onClick={() => setEditing(true)} />
        </div>
      )}

      {item.status === "stored" ? (
        <RowButton label="Bring it back into rotation" accent onClick={() => void bringBack()} />
      ) : (
        <RowButton label="Take it out of the closet" accent onClick={() => onRemove(item.id)} />
      )}
      <div style={{ height: 20 }} />
    </Sheet>
  );
}
