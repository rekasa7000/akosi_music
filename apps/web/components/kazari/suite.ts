import type { SweepName } from "@/lib/foil-sweeps";

// Suite (hanafuda): every release and card from one artist is printed
// in one matched style, so a collection reads as a set. The style is
// derived from the artist id alone, so it is stable across sessions,
// surfaces, and machines without being stored anywhere.

export type InkTone = "accent" | "fg";

export type Suite = {
  // The foil sweep for this artist's card-standing surfaces.
  sweep: SweepName;
  // The flat ink their bands, crests, and seals are printed in.
  tone: InkTone;
  // Resting tilt for this artist's stamps on hare surfaces.
  tilt: -2 | 2;
};

// FNV-1a — small, fast, and well-distributed for short id strings.
function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const SUITES: Suite[] = [
  { sweep: "ember", tone: "accent", tilt: -2 },
  { sweep: "plum", tone: "fg", tilt: 2 },
  { sweep: "flare", tone: "accent", tilt: 2 },
  { sweep: "ember", tone: "fg", tilt: -2 },
  { sweep: "plum", tone: "accent", tilt: -2 },
  { sweep: "flare", tone: "fg", tilt: 2 },
];

export function suiteFor(artistKey: string): Suite {
  return SUITES[hash(artistKey) % SUITES.length];
}

// The catalog code printed on bands and slips. It is the tail of the
// release's own id (not an invented number), so it always points back
// at a real row: "AK-1MA82X".
export function catalogCode(id: string): string {
  return `AK-${id.slice(-6).toUpperCase()}`;
}

// Monogram letters for a Crest: up to two initials from the name's
// words, letters and digits only ("nel." → "N", "Salt Lamp" → "SL").
export function monogram(name: string, max: 1 | 2 = 2): string {
  const words = name
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter(Boolean);
  if (words.length === 0) return "?";
  return words
    .slice(0, max)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

// Flat ink classes per tone — print surfaces, never gradients.
export const INK = {
  accent: { fill: "bg-akosi-accent", text: "text-white", rule: "border-white/55" },
  fg: { fill: "bg-akosi-fg", text: "text-akosi-bg", rule: "border-akosi-bg/45" },
} as const satisfies Record<InkTone, { fill: string; text: string; rule: string }>;
