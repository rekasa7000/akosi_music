import type { ReactNode } from "react";
import { StatusStamp } from "@/components/dash/status-stamp";
import { Crest } from "./crest";
import { Seal } from "./seal";
import { Slip } from "./slip";
import { suiteFor } from "./suite";

// One physical card, printed as a slip in its artist's Suite. The band
// carries the track it unlocks and the code printed on it (the uid for
// admins, the public serial for artists); the corner carries ownership:
// the seal when the card has an owner, a dashed stamp while it waits, a
// muted stamp once revoked.
export function CardSlip({
  card,
  code,
  tilt = 0,
  flag,
  actions,
}: {
  card: {
    status: "UNCLAIMED" | "CLAIMED" | "REVOKED";
    trackTitle: string;
    releaseTitle: string;
    artistId: string;
    artistName: string;
    editionLabel: string | null;
    playCount: number;
  };
  // What's printed on the band: the real code for admins, the public
  // serial ("Nº 0042") for artists — who never see unlock codes.
  code: string;
  tilt?: number;
  // An extra stamp pinned to the slip's head (e.g. the teal "New").
  flag?: ReactNode;
  // Per-card controls printed under the label (mark sold, revoke…).
  actions?: ReactNode;
}) {
  const suite = suiteFor(card.artistId);
  const plays = `${card.playCount} play${card.playCount === 1 ? "" : "s"}`;

  return (
    <div className="relative min-w-0">
      {flag ? <div className="absolute -top-2 -left-1 z-20">{flag}</div> : null}
      <Slip
        title={card.trackTitle}
        code={code}
        sweep={suite.sweep}
        tone={suite.tone}
        tilt={tilt}
        dimmed={card.status === "REVOKED"}
        ariaLabel={`Card ${code}, ${card.trackTitle}, ${card.status.toLowerCase()}`}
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
        caption={<span className="font-mono tracking-wider">{code}</span>}
        meta={[card.editionLabel, plays].filter(Boolean).join(" · ")}
      />
      {actions ? <div className="mt-2 flex flex-wrap items-center gap-1">{actions}</div> : null}
    </div>
  );
}
