import { useState } from "react";
import { CalendarDays, LayoutGrid, Plus, Sun, User } from "lucide-react";
import { useApp } from "./store";
import { Today } from "./screens/Today";
import { Closet } from "./screens/Closet";
import { AddItem } from "./screens/AddItem";
import { Looks } from "./screens/Looks";
import { You } from "./screens/You";
import { PersonalDetails } from "./screens/PersonalDetails";
import { TripPlanner } from "./screens/TripPlanner";
import { WhatsMissing } from "./screens/WhatsMissing";
import { ItemSheet } from "./sheets/ItemSheet";
import { RemoveSheet } from "./sheets/RemoveSheet";

export type Tab = "TODAY" | "CLOSET" | "ADD" | "LOOKS" | "YOU";
export type Sub = null | "personal" | "trip" | "missing";

const TABS: { key: Tab; icon: typeof Sun }[] = [
  { key: "TODAY", icon: Sun },
  { key: "CLOSET", icon: LayoutGrid },
  { key: "ADD", icon: Plus },
  { key: "LOOKS", icon: CalendarDays },
  { key: "YOU", icon: User },
];

export function App() {
  const { state, error, refresh, toast, clearToast } = useApp();
  const [tab, setTab] = useState<Tab>("TODAY");
  const [sub, setSub] = useState<Sub>(null);
  const [closetFilter, setClosetFilter] = useState("ALL");
  const [openItem, setOpenItem] = useState<number | null>(null);
  const [removing, setRemoving] = useState<number | null>(null);

  const go = (next: Tab) => {
    setTab(next);
    setSub(null);
    window.scrollTo({ top: 0 });
  };

  const goStored = () => {
    setClosetFilter("STORED AWAY");
    go("CLOSET");
  };

  if (error) {
    return (
      <main className="frame">
        <div className="pad" style={{ paddingTop: 80 }}>
          <span className="kicker">Not loaded</span>
          <h1 className="h1" style={{ marginTop: 10 }}>
            The closet didn't answer
          </h1>
          <p className="body body--muted" style={{ marginTop: 14 }}>
            {error}
          </p>
          <button
            type="button"
            className="rowbtn--outline"
            style={{ marginTop: 22 }}
            onClick={() => void refresh()}
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  const content = () => {
    if (sub === "personal") return <PersonalDetails onBack={() => setSub(null)} />;
    if (sub === "trip") return <TripPlanner onBack={() => setSub(null)} />;
    if (sub === "missing") return <WhatsMissing onBack={() => setSub(null)} />;

    switch (tab) {
      case "TODAY":
        return <Today onOpenItem={setOpenItem} />;
      case "CLOSET":
        return (
          <Closet
            filter={closetFilter}
            onFilter={setClosetFilter}
            onOpenItem={setOpenItem}
          />
        );
      case "ADD":
        return <AddItem onSeeCloset={() => go("CLOSET")} />;
      case "LOOKS":
        return <Looks onOpenItem={setOpenItem} />;
      case "YOU":
        return <You onNavigate={setSub} onStored={goStored} />;
    }
  };

  return (
    <main className="frame">
      <div className="scroll">{state ? content() : <Loading />}</div>

      {openItem !== null && state ? (
        <ItemSheet
          itemId={openItem}
          onClose={() => setOpenItem(null)}
          onRemove={(id) => {
            setOpenItem(null);
            setRemoving(id);
          }}
        />
      ) : null}

      {removing !== null && state ? (
        <RemoveSheet itemId={removing} onClose={() => setRemoving(null)} />
      ) : null}

      {toast ? (
        <div className="toast" role="status">
          <span>
            <span style={{ fontWeight: 600 }}>{toast.text}</span>
            {toast.note ? <span className="meta" style={{ display: "block", marginTop: 3, color: "#c7c3c3" }}>{toast.note}</span> : null}
          </span>
          {toast.action ? (
            <button
              type="button"
              onClick={() => {
                void toast.action?.run();
                clearToast();
              }}
            >
              {toast.action.label}
            </button>
          ) : (
            <button type="button" onClick={clearToast}>
              Dismiss
            </button>
          )}
        </div>
      ) : null}

      <nav className="tabbar" aria-label="Sections">
        {TABS.map(({ key, icon: Icon }) => (
          <button
            key={key}
            type="button"
            className="tab"
            aria-current={tab === key && sub === null}
            onClick={() => go(key)}
          >
            <Icon size={17} strokeWidth={1.4} aria-hidden="true" />
            {key}
          </button>
        ))}
      </nav>
    </main>
  );
}

function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading the closet">
      <div className="section-head rule">
        <div style={{ width: "100%" }}>
          <div style={{ height: 10, width: 120, background: "var(--surface)" }} />
          <div style={{ height: 38, width: 180, background: "var(--surface)", marginTop: 12 }} />
        </div>
      </div>
      <div className="rule" style={{ height: 320, background: "var(--surface)" }} />
      <div className="rule" style={{ height: 60 }} />
      <div className="hair" style={{ height: 60 }} />
      <div className="hair" style={{ height: 60 }} />
    </div>
  );
}
