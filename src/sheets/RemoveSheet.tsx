import { api } from "../api";
import { useApp, itemById } from "../store";
import { Sheet, SheetHead } from "../components/ui";
import { REMOVAL_REASONS } from "../types";

export function RemoveSheet({ itemId, onClose }: { itemId: number; onClose: () => void }) {
  const { state, refresh, showToast, patchItem } = useApp();
  const item = state ? itemById(state, itemId) : undefined;
  if (!item) return null;

  const choose = async (key: string, label: string) => {
    patchItem(item.id, { status: key === "fit" ? "stored" : "removed" });
    onClose();
    await api.removeItem(item.id, key);
    await refresh();
    showToast(item.name, label, {
      label: "Undo",
      run: async () => {
        patchItem(item.id, { status: "live" });
        await api.restoreItem(item.id);
        await refresh();
      },
    });
  };

  return (
    <Sheet title={`Taking out ${item.name}`} onClose={onClose}>
      <SheetHead kicker="Taking it out" title={item.name} onClose={onClose} />
      <p className="body pad" style={{ paddingTop: 0, paddingBottom: 16 }}>
        What happened to it?
      </p>

      {REMOVAL_REASONS.map((reason) => (
        <button
          key={reason.key}
          type="button"
          className="reason-row"
          onClick={() => void choose(reason.key, reason.label)}
        >
          <strong>{reason.label}</strong>
          <span className="foot">{reason.consequence}</span>
        </button>
      ))}

      <p className="foot pad" style={{ borderTop: "2px solid var(--ink)" }}>
        Donated, sold, damaged and something else drop it from the closet count. Doesn't fit right
        now does not — it moves into Stored away, reachable from the closet filter row and from your
        profile.
      </p>
      <div style={{ height: 20 }} />
    </Sheet>
  );
}
