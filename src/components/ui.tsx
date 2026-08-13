import { useEffect, type ReactNode } from "react";
import { ArrowLeft, ChevronRight, X } from "lucide-react";

export function SectionHead({
  kicker,
  title,
  right,
}: {
  kicker: string;
  title: string;
  right?: ReactNode;
}) {
  return (
    <header className="section-head rule">
      <div>
        <span className="kicker">{kicker}</span>
        <h2 className="h1" style={{ marginTop: 9 }}>
          {title}
        </h2>
      </div>
      {right ? <div style={{ textAlign: "right", flex: "0 0 auto" }}>{right}</div> : null}
    </header>
  );
}

export function RowButton({
  label,
  note,
  accent,
  quiet,
  chevron,
  disabled,
  onClick,
}: {
  label: string;
  note?: ReactNode;
  accent?: boolean;
  quiet?: boolean;
  chevron?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const cls = [
    "rowbtn",
    accent ? "rowbtn--accent" : "",
    quiet ? "rowbtn--quiet" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button type="button" className={cls} onClick={onClick} disabled={disabled}>
      <span>{label}</span>
      {note ? <span className="meta">{note}</span> : null}
      {chevron ? <ChevronRight size={16} strokeWidth={1.4} aria-hidden="true" /> : null}
    </button>
  );
}

export function Cells({
  options,
  value,
  onChange,
  even,
  flush,
  label,
}: {
  options: readonly string[];
  value: string;
  onChange: (next: string) => void;
  even?: boolean;
  flush?: boolean;
  label: string;
}) {
  const cls = ["cells", even ? "cells--even" : "", flush ? "cells--flush" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cls} role="tablist" aria-label={label}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="tab"
          className="cell"
          aria-selected={option === value}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function LabelRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="lrow">
      <span className="meta">{label}</span>
      <span className="lrow-value">{value}</span>
    </div>
  );
}

export function EditRow({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  type?: string;
}) {
  const id = `field-${label.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <div className="lrow">
      <label className="meta" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function ChipGroup({
  options,
  selected,
  onToggle,
}: {
  options: readonly string[];
  selected: readonly string[];
  onToggle: (option: string) => void;
}) {
  return (
    <div className="chips">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className="chip"
          aria-pressed={selected.includes(option)}
          onClick={() => onToggle(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function StaticChips({ values }: { values: readonly string[] }) {
  return (
    <div className="chips">
      {values.map((v) => (
        <span key={v} className="chip chip--static">
          {v}
        </span>
      ))}
    </div>
  );
}

export function Empty({ title, note }: { title: string; note: string }) {
  return (
    <div className="empty">
      <h3 className="h3">{title}</h3>
      <p className="foot" style={{ marginTop: 8 }}>
        {note}
      </p>
    </div>
  );
}

export function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="back" onClick={onClick}>
      <ArrowLeft size={13} strokeWidth={1.5} aria-hidden="true" />
      {label}
    </button>
  );
}

export function Footnote({ children }: { children: ReactNode }) {
  return (
    <p className="foot pad" style={{ borderTop: "1px solid var(--line)" }}>
      {children}
    </p>
  );
}

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <>
      <div className="scrim" onClick={onClose} aria-hidden="true" />
      <section className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        {children}
      </section>
    </>
  );
}

export function SheetHead({
  kicker,
  title,
  onClose,
}: {
  kicker: string;
  title: string;
  onClose: () => void;
}) {
  return (
    <div className="sheet-head">
      <div>
        <span className="kicker">{kicker}</span>
        <h2 className="h2" style={{ marginTop: 8 }}>
          {title}
        </h2>
      </div>
      <button type="button" onClick={onClose} aria-label="Close" style={{ padding: 4 }}>
        <X size={20} strokeWidth={1.4} aria-hidden="true" />
      </button>
    </div>
  );
}
