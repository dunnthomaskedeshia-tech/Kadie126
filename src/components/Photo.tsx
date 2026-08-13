import type { ReactNode } from "react";

/**
 * Photo tiles. Nothing in the closet has a photograph attached yet, so every
 * tile falls back to the light diagonal-stripe placeholder with a thin
 * silhouette of the category. Pure black and white — never tinted.
 */

const GLYPHS: Record<string, ReactNode> = {
  tops: (
    <path d="M14 8 L20 5 C22 9 26 9 28 5 L34 8 L41 15 L35 20 L33 18 L33 43 L15 43 L15 18 L13 20 L7 15 Z" />
  ),
  bottoms: <path d="M14 5 H34 L36.5 43 H27.5 L24 21 L20.5 43 H11.5 Z M14 5 L34 5" />,
  dresses: (
    <path d="M18 6 L21.5 4 C23 7 25 7 26.5 4 L30 6 L28.5 19 L37 44 H11 L19.5 19 Z" />
  ),
  outerwear: (
    <path d="M13 9 L20 5 L24 15 L28 5 L35 9 L41 17 L36 20 L36 43 H12 V20 L7 17 Z M24 15 V43" />
  ),
  shoes: <path d="M7 33 H21 L27.5 26 L33 30.5 C37 32 41 33.5 42 37 V41 H7 Z M7 41 H42" />,
  accessories: (
    <path d="M13 17 H35 L37 43 H11 Z M18.5 17 C18.5 11 20.5 8 24 8 C27.5 8 29.5 11 29.5 17" />
  ),
};

export function Photo({
  category,
  shape = "square",
  small,
  children,
}: {
  category: string;
  shape?: "square" | "tall" | "wide";
  small?: boolean;
  children?: ReactNode;
}) {
  const cls = [
    "photo",
    shape === "tall" ? "photo--tall" : "",
    shape === "wide" ? "photo--wide" : "",
    small ? "photo--sm" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cls} role="img" aria-label={`${category} — no photo on file`}>
      <svg viewBox="0 0 48 48" fill="none" stroke="#201e1d" strokeWidth="1.4" aria-hidden="true">
        {GLYPHS[category] ?? GLYPHS.tops}
      </svg>
      {children}
    </div>
  );
}
