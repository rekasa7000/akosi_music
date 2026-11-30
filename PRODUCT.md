# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Fans** hold a physical NFC card and open it by tapping it on their phone
  (or typing the code printed on it). They land on `/p/[id]` on a mobile
  browser, often standing up, with no app and no account. Their job is to
  unlock the music the card is bound to and play it right away.
- **Artists** manage their releases, tracks, cards and fans in the artist
  portal (`/artist`). Invite-only; the admin creates artist profiles.
- **Admins** (the platform team) create artists and releases, upload audio and
  video, provision and record cards, read fan feedback, and handle settings
  (`/admin`). Admin login uses email verification plus TOTP or an email code.

## Product Purpose

akosi music sells physical NFC cards that unlock music. Each card is bound to
an artist's whole catalog (**Artist Card**, `releaseId` null) or to one release
or track (**Music Card**). Holding the card is the only way to see what is on
it or hear it. Success: a fan taps, the music plays, and they feel they own
something real.

## Positioning

The card is the access, not a link to a public page. There is no public
catalog: no artist directory, no browsable release pages, no track titles on
the marketing site. Ownership is proven by the physical card (NTAG 424 DNA with
replay-proof dynamic tap data once real cards ship), and the tap link always
points at akosi's own domain, never straight at storage.

## Operating Context

- The tap moment happens on a phone, opened from an NFC tap, on mobile data,
  sometimes in a noisy place. Buffering feedback and clear failure messages
  matter.
- Phase 0.5 (current): cards are made by hand. A card's `uid` is the code a
  fan types in or that is baked into the tap URL. A card's code unlocks a
  single track. Admins can record a sale (`ADMIN_RECORDED` ownership); fan
  claim-by-tap (`FAN_CLAIM`) comes later.
- Card statuses: `UNCLAIMED`, `CLAIMED`, `REVOKED`. Track statuses:
  `PROCESSING`, `READY`, `FAILED`. Feedback types: `ERROR`, `FEEDBACK`.
- Cards can share a track in a limited run; `editionLabel` tells the physical
  variants apart.

## Capabilities and Constraints

- Next.js 16 + shadcn/ui web app (`apps/web`), Fastify API (`apps/api`,
  port 4000), Postgres via Prisma (`packages/database`), pnpm + Turborepo.
- Routes: `/` landing, `/p/[id]` tap → unlock → now playing, `/feedback`,
  `/report`, `/admin/*`, `/artist/*`, and both login screens.
- Core invariant: playback URLs are short-lived signed URLs minted by the API
  after verification. Nothing points a card at storage directly.
- "Claimed" means a card has an owner. Both admin-recorded and fan-claimed
  ownership count as claimed; the source is recorded and can be shown.
- Open: whether a claimed card can be transferred or resold is undecided.

## Brand Commitments

- Name: **akosi music**, always lowercase. *akosi* is Filipino (*ako si*,
  "I am").
- Voice: short, plain sentences in second person and present tense, with no
  marketing fluff ("No app, no account, nothing to set up."). Recurring
  phrase: "Tap to unlock".
- The marketing site may describe the mechanic only. It must never show a
  specific artist, release or track. Samples use mechanic labels (for example
  "Music Card · single release"), not invented artists.
- No Japanese script anywhere in the UI.
- Visual system: see [DESIGN.md](DESIGN.md) and
  [DESIGN-PHILOSOPHY.md](DESIGN-PHILOSOPHY.md). The owner prefers
  maximalism.

## Evidence on Hand

- Product spec: `docs/01-claude.md` through `docs/13-deployment.md`.
- No testimonials, customer counts, press or pricing exist. Do not make any up.
- Local mock catalog: `pnpm --filter @akosi/database seed:mock` (dev only).

## Product Principles

1. The card is the key. Every screen should point back to the physical object
   and who owns it.
2. Exclusivity is the product. Never leak catalog content to someone without a
   card.
3. The tap must just work: fast, mobile-first, and honest about loading and
   failure.
4. Celebrate the occasion, stay plain for the work: festive where fans unlock
   and own, calm where artists and admins operate.

## Accessibility & Inclusion

- WCAG AA contrast in light and dark themes. Visible focus rings
  (`--akosi-highlight-ink`).
- 44px minimum touch targets on the fan tap and player flow.
- All motion honors `prefers-reduced-motion`.
