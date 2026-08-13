import { useEffect, useState } from "react";
import { api } from "../api";
import { BackLink, Footnote } from "../components/ui";
import type { Gap } from "../types";

export function WhatsMissing({ onBack }: { onBack: () => void }) {
  const [gaps, setGaps] = useState<Gap[] | null>(null);
  const [footnote, setFootnote] = useState("");

  useEffect(() => {
    let live = true;
    void api.gaps().then((res) => {
      if (!live) return;
      setGaps(res.gaps);
      setFootnote(res.footnote);
    });
    return () => {
      live = false;
    };
  }, []);

  return (
    <div>
      <BackLink label="You" onClick={onBack} />

      <header className="section-head" style={{ paddingTop: 0 }}>
        <div>
          <span className="kicker">Gaps</span>
          <h1 className="h1" style={{ marginTop: 10 }}>
            What's missing
          </h1>
        </div>
        {gaps ? <span className="meta meta--strong">{gaps.length} to fill</span> : null}
      </header>

      {!gaps ? (
        <div className="rule" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="pad hair">
              <div style={{ height: 18, width: "72%", background: "var(--surface)" }} />
              <div style={{ height: 12, width: "94%", background: "var(--surface)", marginTop: 12 }} />
              <div style={{ height: 12, width: "80%", background: "var(--surface)", marginTop: 6 }} />
            </div>
          ))}
        </div>
      ) : (
        <div className="settle" style={{ borderTop: "2px solid var(--ink)" }}>
          {gaps.map((gap, index) => (
            <article
              key={gap.recommendation}
              className={index === 0 ? "pad" : "pad hair"}
              style={{ display: "flex", gap: 16 }}
            >
              <span
                className="meta"
                style={{ color: "var(--accent)", flex: "0 0 auto", paddingTop: 4 }}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                <h2 className="h3">{gap.recommendation}</h2>
                <p className="body body--muted" style={{ marginTop: 9 }}>
                  {gap.reasoning}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      <Footnote>{footnote || "Counting what you own and what you have logged."}</Footnote>
    </div>
  );
}
