import { useState } from "react";
import { api } from "../api";
import { useApp } from "../store";
import { BackLink, ChipGroup, EditRow, Footnote, RowButton } from "../components/ui";

const LOVE = ["Navy", "Ivory", "Stone", "Tan", "Olive", "Black", "Blush", "Rust", "Sky"];
const SKIP = ["Yellow", "Orange", "Neon", "Purple", "Pink", "Emerald"];

export function PersonalDetails({ onBack }: { onBack: () => void }) {
  const { state, refresh, showToast } = useApp();
  const profile = state?.profile;

  const [draft, setDraft] = useState(() => ({
    name: profile?.name ?? "",
    age: String(profile?.age ?? ""),
    height: profile?.height ?? "",
    topSize: profile?.topSize ?? "",
    bottomSize: profile?.bottomSize ?? "",
    shoeSize: profile?.shoeSize ?? "",
    dressCode: profile?.dressCode ?? "",
    fitNotes: profile?.fitNotes ?? "",
  }));
  const [love, setLove] = useState<string[] | null>(null);
  const [skip, setSkip] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);

  if (!profile) return null;

  const loved = love ?? profile.coloursLove;
  const skipped = skip ?? profile.coloursSkip;

  const toggle = (
    list: string[],
    setList: (next: string[]) => void,
    key: "coloursLove" | "coloursSkip",
    value: string,
  ) => {
    const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
    setList(next);
    const patch = key === "coloursLove" ? { coloursLove: next } : { coloursSkip: next };
    void api.patchProfile(patch).then(() => refresh());
  };

  const saveAll = async () => {
    setBusy(true);
    try {
      await api.patchProfile({
        name: draft.name,
        age: Number(draft.age) || profile.age,
        height: draft.height,
        topSize: draft.topSize,
        bottomSize: draft.bottomSize,
        shoeSize: draft.shoeSize,
        dressCode: draft.dressCode,
        fitNotes: draft.fitNotes,
      });
      await refresh();
      showToast("Details saved", draft.name);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <BackLink label="You" onClick={onBack} />

      <header className="section-head" style={{ paddingTop: 0 }}>
        <div>
          <span className="kicker">Profile</span>
          <h1 className="h1" style={{ marginTop: 10 }}>
            Personal details
          </h1>
        </div>
      </header>

      <div className="rule" />
      <EditRow label="Name" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
      <EditRow label="Age" value={draft.age} onChange={(v) => setDraft({ ...draft, age: v })} />
      <EditRow
        label="Height"
        value={draft.height}
        onChange={(v) => setDraft({ ...draft, height: v })}
      />
      <EditRow
        label="Top size"
        value={draft.topSize}
        onChange={(v) => setDraft({ ...draft, topSize: v })}
      />
      <EditRow
        label="Bottom size"
        value={draft.bottomSize}
        onChange={(v) => setDraft({ ...draft, bottomSize: v })}
      />
      <EditRow
        label="Shoe size"
        value={draft.shoeSize}
        onChange={(v) => setDraft({ ...draft, shoeSize: v })}
      />
      <EditRow
        label="Dress code"
        value={draft.dressCode}
        onChange={(v) => setDraft({ ...draft, dressCode: v })}
      />
      <EditRow
        label="Fit notes"
        value={draft.fitNotes}
        onChange={(v) => setDraft({ ...draft, fitNotes: v })}
      />

      <RowButton
        label={busy ? "Saving…" : "Save details"}
        disabled={busy}
        onClick={() => void saveAll()}
      />

      <div className="pad" style={{ borderTop: "2px solid var(--ink)", paddingBottom: 0 }}>
        <span className="kicker">Colours I love</span>
      </div>
      <ChipGroup
        options={LOVE}
        selected={loved}
        onToggle={(v) => toggle(loved, setLove, "coloursLove", v)}
      />

      <div className="pad" style={{ borderTop: "1px solid var(--line)", paddingBottom: 0 }}>
        <span className="kicker">Colours I skip</span>
      </div>
      <ChipGroup
        options={SKIP}
        selected={skipped}
        onToggle={(v) => toggle(skipped, setSkip, "coloursSkip", v)}
      />

      <Footnote>
        Sizes drive the shopping gaps in What's missing. A colour on the skip list never appears in
        a suggestion, even if the rest of the outfit works.
      </Footnote>
    </div>
  );
}
