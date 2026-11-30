// The three printed-foil sweeps — the documented exception to "role
// tokens, never raw hex": a printed card's foil doesn't change with
// room lighting, so these are fixed across light and dark. Every foil
// surface (FoilCard, HeroStatTile, Slip, cover-less release art) reads
// from this one map so the set stays matched.
export const SWEEPS = {
  ember: "linear-gradient(135deg, #7a1f1a 0%, #c23b2e 35%, #ff8a3d 70%, #ffd8a8 100%)",
  plum: "linear-gradient(135deg, #3d0f1f 0%, #5c1a2e 30%, #c23b2e 70%, #ff8a3d 100%)",
  flare: "linear-gradient(135deg, #c23b2e 0%, #ff8a3d 45%, #ffd8a8 75%, #fff4e4 100%)",
} as const;

export type SweepName = keyof typeof SWEEPS;

export const SWEEP_NAMES = ["ember", "plum", "flare"] as const satisfies readonly SweepName[];

// Index-addressable form, kept for surfaces that cycle sweeps by
// position (same ember/plum/flare order as SWEEPS).
export const FOIL_SWEEPS = [SWEEPS.ember, SWEEPS.plum, SWEEPS.flare] as const;
