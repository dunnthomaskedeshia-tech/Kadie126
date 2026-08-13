import { useState } from "react";
import { api } from "../api";
import { useApp } from "../store";
import { ChipGroup, Footnote, RowButton } from "../components/ui";
import type { Sub } from "../App";

const STYLE_WORDS = ["Crisp", "Understated", "Tailored", "Bold colour", "Layered", "Relaxed"];
const HEAT = ["Runs hot", "Average", "Runs cool"];
const WINDOWS = [3, 5, 7, 10];
const DRESS_CODES = ["Office smart", "Business formal", "Smart casual", "Relaxed"];

export function You({
  onNavigate,
  onStored,
}: {
  onNavigate: (sub: Sub) => void;
  onStored: () => void;
}) {
  const { state, refresh, showToast } = useApp();
  const [words, setWords] = useState<string[] | null>(null);

  if (!state) return null;
  const { profile } = state;
  const selected = words ?? profile.styleWords;
  const storedCount = state.items.filter((i) => i.status === "stored").length;

  const save = async (patch: Parameters<typeof api.patchProfile>[0]) => {
    await api.patchProfile(patch);
    await refresh();
  };

  const toggleWord = (word: string) => {
    const next = selected.includes(word)
      ? selected.filter((w) => w !== word)
      : [...selected, word];
    setWords(next);
    void save({ styleWords: next });
  };

  const cycle = <T,>(list: readonly T[], current: T): T =>
    list[(Math.max(0, list.indexOf(current)) + 1) % list.length]!;

  return (
    <div>
      <header className="section-head" style={{ paddingTop: 26 }}>
        <div>
          <span className="kicker">You</span>
          <h1 className="h1" style={{ marginTop: 10 }}>
            {profile.name.split(" ")[0]}
          </h1>
        </div>
        <span className="meta meta--strong">{profile.homeCity}</span>
      </header>

      <div className="pad rule" style={{ paddingBottom: 0 }}>
        <span className="kicker">Style words</span>
        <p className="foot" style={{ marginTop: 8 }}>
          Tap the ones that sound like you. They weight every pick.
        </p>
      </div>
      <ChipGroup options={STYLE_WORDS} selected={selected} onToggle={toggleWord} />

      <div className="rule" />

      <TapRow
        label="Heat tolerance"
        value={profile.heatTolerance}
        onClick={() =>
          void save({ heatTolerance: cycle(HEAT, profile.heatTolerance) })
        }
      />
      <TapRow
        label="Repeat window"
        value={`${profile.repeatWindow} days`}
        onClick={() => void save({ repeatWindow: cycle(WINDOWS, profile.repeatWindow) })}
      />
      <TapRow
        label="Dress code"
        value={profile.dressCode}
        onClick={() => void save({ dressCode: cycle(DRESS_CODES, profile.dressCode) })}
      />
      <TapRow
        label="Colours I skip"
        value={
          profile.coloursSkip.length === 0
            ? "None"
            : `${profile.coloursSkip.length} colours`
        }
        onClick={() => onNavigate("personal")}
      />

      <RowButton label="Personal details" quiet chevron onClick={() => onNavigate("personal")} />
      <RowButton
        label="Stored away"
        note={`${storedCount} pieces`}
        quiet
        onClick={() => {
          showToast("Stored away", `${storedCount} pieces held out of rotation`);
          onStored();
        }}
      />
      <RowButton label="Trip planner" quiet chevron onClick={() => onNavigate("trip")} />
      <RowButton label="What's missing" quiet chevron onClick={() => onNavigate("missing")} />

      <Footnote>
        Ratings you leave on logged outfits feed straight back into the picks. A pairing you rate
        down twice stops appearing.
      </Footnote>
    </div>
  );
}

function TapRow({
  label,
  value,
  onClick,
}: {
  label: string;
  value: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className="lrow" style={{ width: "100%" }} onClick={onClick}>
      <span className="meta">{label}</span>
      <span className="lrow-value">{value}</span>
    </button>
  );
}
