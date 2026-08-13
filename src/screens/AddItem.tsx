import { useState } from "react";
import { Camera, Image as ImageIcon } from "lucide-react";
import { api } from "../api";
import { useApp } from "../store";
import { Photo } from "../components/Photo";
import { EditRow, RowButton, StaticChips } from "../components/ui";
import type { Detection } from "../types";

const CATEGORIES = ["tops", "bottoms", "dresses", "outerwear", "shoes", "accessories"];

export function AddItem({ onSeeCloset }: { onSeeCloset: () => void }) {
  const { refresh, showToast } = useApp();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [busy, setBusy] = useState(false);
  const [detection, setDetection] = useState<Detection | null>(null);
  const [draft, setDraft] = useState<Detection | null>(null);
  const [fits, setFits] = useState(0);
  const [added, setAdded] = useState(0);

  const capture = async () => {
    setBusy(true);
    try {
      const found = await api.detect();
      setDetection(found);
      setDraft(found);
      setStep(2);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!draft) return;
    setBusy(true);
    try {
      const res = await api.addItem({
        name: draft.name,
        brand: draft.brand,
        category: draft.category,
        colour: draft.colour,
        colourFamily: draft.colourFamily,
        season: draft.season,
        fabric: draft.fabric,
        formality: draft.formality,
        warmth: draft.warmth,
        rainOk: draft.rainOk,
        tags: draft.tags,
        pairsWith: draft.pairsWith,
      });
      setFits(res.fitsOutfits);
      setAdded((n) => n + 1);
      setStep(3);
      await refresh();
      showToast("Added to the closet", draft.name);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <header className="section-head" style={{ paddingTop: 26 }}>
        <div>
          <span className="kicker">Step {step} of 3</span>
          <h1 className="h1" style={{ marginTop: 10 }}>
            {step === 1 ? "Shoot the piece" : step === 2 ? "Check the details" : "In the closet"}
          </h1>
        </div>
        {added > 0 ? <span className="meta meta--strong">{added} added</span> : null}
      </header>

      {step === 1 ? (
        <div className="settle">
          <div className="rule">
            <div className="viewfinder">
              <div className="viewfinder-frame" />
              <Camera size={30} strokeWidth={1.2} aria-hidden="true" />
            </div>
          </div>
          <RowButton
            label={busy ? "Reading the photo…" : "Capture — background removed automatically"}
            accent
            disabled={busy}
            onClick={() => void capture()}
          />
          <RowButton
            label="Upload from photos"
            note={<ImageIcon size={15} strokeWidth={1.4} aria-hidden="true" />}
            disabled={busy}
            onClick={() => void capture()}
          />
          <p className="foot pad" style={{ borderTop: "1px solid var(--line)" }}>
            You can shoot up to 20 pieces in a row without stopping. Brand, colour and season are
            read from the photo and the care label, and you get to correct them on the next screen.
          </p>
        </div>
      ) : null}

      {step === 2 && draft && detection ? (
        <div className="settle">
          <div className="rule" style={{ display: "flex", gap: 16, padding: 18 }}>
            <div style={{ flex: "0 0 86px" }}>
              <Photo category={draft.category} />
            </div>
            <div style={{ flex: "1 1 auto", minWidth: 0 }}>
              <span className="kicker">Detected</span>
              <h2 className="h3" style={{ marginTop: 9 }}>
                {detection.name}
              </h2>
              <span className="meta meta--strong" style={{ display: "block", marginTop: 8 }}>
                {detection.confidence}% confidence · {detection.fabric}
              </span>
            </div>
          </div>

          <div className="lrow" style={{ borderTop: "2px solid var(--ink)" }}>
            <label className="meta" htmlFor="field-category">
              Category
            </label>
            <select
              id="field-category"
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <EditRow label="Name" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
          <EditRow label="Brand" value={draft.brand} onChange={(v) => setDraft({ ...draft, brand: v })} />
          <EditRow label="Colour" value={draft.colour} onChange={(v) => setDraft({ ...draft, colour: v })} />
          <EditRow label="Season" value={draft.season} onChange={(v) => setDraft({ ...draft, season: v })} />
          <EditRow label="Fabric" value={draft.fabric} onChange={(v) => setDraft({ ...draft, fabric: v })} />

          <div className="pad" style={{ borderTop: "1px solid var(--line)", paddingBottom: 0 }}>
            <span className="kicker">Wears with</span>
          </div>
          <StaticChips values={draft.pairsWith} />

          <RowButton
            label={busy ? "Saving…" : "Save to closet"}
            accent
            disabled={busy}
            onClick={() => void save()}
          />
          <RowButton label="Retake photo" onClick={() => setStep(1)} />
        </div>
      ) : null}

      {step === 3 ? (
        <div className="settle">
          <div className="field pad rule" style={{ paddingTop: 34, paddingBottom: 34 }}>
            <span className="kicker">Saved</span>
            <p className="huge" style={{ marginTop: 18 }}>
              Added.
            </p>
            <p className="body" style={{ marginTop: 20, color: "var(--accent-ink)" }}>
              It already fits {fits.toLocaleString()} outfits in your closet, and it is eligible from
              the next pick onwards.
            </p>
          </div>
          <RowButton
            label="Add another item"
            onClick={() => {
              setStep(1);
              setDetection(null);
              setDraft(null);
            }}
          />
          <RowButton label="See it in the closet" quiet chevron onClick={onSeeCloset} />
        </div>
      ) : null}
    </div>
  );
}
