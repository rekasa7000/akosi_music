// The stepped slabs from akosi's printed collateral (the event poster's
// angled panels): tall panels with a diagonal cut across the top,
// stepping up toward the right edge, in the ember sweep fading into the
// paper. A fixed backdrop behind the dashboard's scrolling content — the
// data panels sit opaque on top of it, so nothing is read through it.
const SLABS = [
  { right: "-2%", width: "15%", height: "82%" },
  { right: "11%", width: "14%", height: "66%" },
  { right: "23%", width: "13%", height: "51%" },
  { right: "34%", width: "12%", height: "37%" },
] as const;

export function StepSlabs() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {SLABS.map((slab, i) => (
        <div key={i} className="akosi-slab absolute bottom-0" style={slab} />
      ))}
    </div>
  );
}
