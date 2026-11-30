import type { ReactNode } from "react";
import { StatusStamp } from "@/components/dash/status-stamp";
import { Crest } from "./crest";
import { Seal } from "./seal";
import { Slip } from "./slip";
import { suiteFor } from "./suite";

// One physical card, printed as a slip in its artist's Suite. The band
// carries the track it unlocks and the card's real code (the serial
// printed on the object); the corner carries ownership — the seal when
// the card has an owner, a dashed stamp while it waits, a muted stamp
// once revoked.
export function CardSlip({
  card,
  tilt = 0,
  actions,
}: {
  card: {
    uid: string;
    status: "UNCLAIMED" | "CLAIMED" | "REVOKED";
    trackTitle: string;
    releaseTitle: string;
    artistId: string;
    artistName: string;
    editionLabel: string | null;
    playCount: number;
  };
  tilt?: number;
  // Per-card controls printed under the label (mark sold, revoke…).
  actions?: ReactNode;
}) {
  const suite = suiteFor(card.artistId);
  const plays = `${card.playCount} play${card.playCount === 1 ? "" : "s"}`;

  return (
    <div className="min-w-0">
      <Slip
        title={card.trackTitle}
        code={card.uid}
        sweep={suite.sweep}
        tone={suite.tone}
        tilt={tilt}
        dimmed={card.status === "REVOKED"}
        ariaLabel={`Card ${card.uid}, ${card.trackTitle}, ${card.status.toLowerCase()}`}
        head={<Crest name={card.artistName} artistId={card.artistId} size={30} label={false} />}
        corner={
          card.status === "CLAIMED" ? (
            <Seal label="claimed" size="md" />
          ) : (
            <StatusStamp
              tone={card.status === "REVOKED" ? "muted" : "accent-2"}
              className="bg-akosi-surface"
            >
              {card.status === "REVOKED" ? "revoked" : "unclaimed"}
            </StatusStamp>
          )
        }
        caption={<span className="font-mono tracking-wider">{card.uid}</span>}
        meta={[card.editionLabel, plays].filter(Boolean).join(" · ")}
      />
      {actions ? <div className="mt-2 flex flex-wrap items-center gap-1">{actions}</div> : null}
    </div>
  );
}
