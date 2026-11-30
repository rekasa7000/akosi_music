# Design

The shipped design system of `apps/web`. The *why* behind it lives in
[DESIGN-PHILOSOPHY.md](DESIGN-PHILOSOPHY.md): kazari (ornament for the
occasion), the hare/ke split, and the paper ephemera of collecting.

Source of truth: [apps/web/app/globals.css](apps/web/app/globals.css),
[apps/web/app/layout.tsx](apps/web/app/layout.tsx), and the components under
[apps/web/components/](apps/web/components/). The kazari forms live in
[apps/web/components/kazari/](apps/web/components/kazari/). Everything below
ships today.

## Name & voice

- Wordmark: **akosi music**, always lowercase, with a `♪` between the two words
  in the accent color ([wordmark.tsx](apps/web/components/admin/wordmark.tsx)).
- *akosi* is Filipino (*ako si*, "I am"). The Japanese influence is grammar,
  not costume: **no Japanese script in the UI.**
- Tone: short, plain-spoken sentences. No marketing fluff ("No app, no
  account, nothing to set up."). Second person, present tense.
- Recurring phrase: **"Tap to unlock"** (marquee ticker on the landing page).

## Surfaces: hare and ke

Every screen region is one or the other. This decides how much ornament it gets.

| | Hare (festive): full ornament | Ke (everyday): calm |
|---|---|---|
| Where | Landing, tap/unlock reveal, now-playing hero, `PageHeader`, `HeroStatTile`, card previews, `EmptyState`, activity marquee | Tables, forms, upload dialogs, settings, `TrendChart`, auth inputs |
| Allowed | Grain, giant outlined word, stage light, foil sweeps + shine, tilt, plum offset shadow, ticket notches, tilted stamps | Brand colors, 2px `akosi-fg/15` borders, flat (un-tilted) stamps, accent primary button |
| Never | — | Grain or gradient behind text, rotation, shine, decorative layers |

## Color (retained, do not add hues)

Role-based custom properties that flip between light and dark mode. Accent hues
stay fixed; only background/surface/text roles swap. Components reference role
names (`bg-akosi-bg`, `text-akosi-fg`), never raw hex.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--akosi-bg` | `#f6ece6` | `#170b0d` | Page background (paper) |
| `--akosi-surface` | `#fffaf7` | `#3d1220` | Raised/alternate panels |
| `--akosi-fg` | `#241013` | `#f6ece6` | Primary text (ink) |
| `--akosi-muted-fg` | `#8a7570` | `#a8918c` | Secondary text |
| `--akosi-accent` | `#a83333` | `#b33b3b` | Primary action; **the seal red** |
| `--akosi-accent-2` | `#c85f2e` | `#e8774a` | Hover, emphasis, second headline line, eyebrows |
| `--akosi-highlight` | `#3fd4c4` | `#3fd4c4` | **The one pop**: ≤5% of a view. New/live badges, the single most important number, `::selection` |
| `--akosi-highlight-ink` | `#0e7c72` | `#3fd4c4` | Readable teal for focus rings and outlined text (teal on cream fails contrast) |
| `--akosi-chart-1` | `#a83333` | `#d8603b` | Chart series (dark mode steps up the ember ramp to clear the 3:1 mark floor) |
| `--akosi-plum-shadow` | `rgba(61,15,31,.55)` | `rgba(16,4,8,.85)` | Hard offset shadow tint |

Text on `--akosi-highlight` is always `#241013`.

**Foil sweeps** are fixed across themes, because a printed card's foil doesn't
change with room lighting ([foil-card.tsx](apps/web/components/landing/foil-card.tsx)):

- `ember`: `#7a1f1a → #c23b2e → #ff8a3d → #ffd8a8`
- `plum`: `#3d0f1f → #5c1a2e → #c23b2e → #ff8a3d`
- `flare`: `#c23b2e → #ff8a3d → #ffd8a8 → #fff4e4`

**Ink vs. foil:** gradients (the sweeps) belong only to foil surfaces, meaning
the card and the hero tiles that stand in for it. Everything printed (stamps,
bands, panels) is flat color with hard edges.

## Typography

- **Display (`--font-display`)**: Space Grotesk. Headings, the wordmark,
  numerals, stamps, eyebrows. Usually `lowercase` for headlines and `uppercase`
  with wide tracking (`0.18–0.2em`) for eyebrows and stamps.
- **Sans (`--font-sans`)**: Inter. Body copy and UI text.
- **Mono (`--font-mono`)**: Geist Mono. Card serials and catalog codes only.
- Headline: tight `leading-[0.95]`, bold, fluid size (`clamp(2.25rem,7vw,3.5rem)`
  in `PageHeader`). In a two-line headline, set the second line in `accent-2`.
- Giant header word (`.akosi-header-word`): the page name again at
  `clamp(5rem,22vw,13rem)`, outlined only (1.5px stroke at 14% `fg`), cropped
  off the header's bottom-right edge.
- Figures: `tabular-nums`.

## Shape, texture & depth

- **Capsules**: buttons and pills use `rounded-full` / `rounded-4xl`.
- **Panels**: `rounded-xl` to `rounded-3xl`, 2px borders at `border-akosi-fg/15`.
- **Stamps**: `rounded-md` (squarer), 2px border, display type uppercase,
  `-rotate-2` on hare surfaces and flat in table rows ([status-stamp.tsx](apps/web/components/dash/status-stamp.tsx)).
  Tones: `accent` (solid seal: CLAIMED/READY), `accent-2` (dashed: pending
  states), `muted` (revoked/failed), `highlight` (live/new; counts toward the
  one-teal budget).
- **Dashed borders** mark the handmade/collectible: step cards, "HAND ISSUED",
  pending stamps, the footer divider.
- **Ticket notches** (`.akosi-ticket`): one punched notch per side on card
  previews, slips, and the auth ticket, mask-based so they work over any
  sweep. Size via `--akosi-notch` (default `0.625rem`); a shadow layer behind
  a notched element punches a wider notch so the shadow never shows through.
- **Grain** (`.akosi-grain`): a real cotton-paper fiber tile
  (`/textures/paper.webp`, 384px, soft-light at 70% / 90% dark) with the fine
  SVG turbulence grain layered over it (`::after`, overlay). `aria-hidden`,
  absolutely positioned. Hare only.
- **Foil grain** (`.akosi-foil-grain`): a brushed metallic tooth
  (`/textures/foil-grain.webp`, 256px, overlay at 55%) laid over the sweep
  on foil surfaces only — card placeholders (CardObject), HeroStatTile, record tiles — so the
  gradient reads as stamped foil.
- **Seal ink** (`.akosi-ink`): an alpha mask of a hand-pressed seal
  impression (`/textures/seal-ink.png`, stretched to the element). It masks
  only the red ink layer of a `Seal` or an `accent` `StatusStamp` when tilted
  on a hare surface — ragged edges, voids — while the lettering stays crisp
  above it. Flat (ke) seals and stamps in table rows never use it.
- **Texture provenance**: the three textures were generated by the owner
  with an external image model from prompts written for this system; full
  prompts and origin are embedded (`seal-ink.png` tEXt) or in sidecars
  (`*.webp.json`). Full-size sources live in `design-assets/textures-source/`,
  outside `public/`. All three are greyscale, so they add no hue.
- **Depth = paper stacking**: hard offset shadows `6px 6px 0` / `8px 8px 0` in
  `--akosi-plum-shadow` (`.akosi-stack` / `.akosi-stack-lg`) on hero tiles,
  cards (CardObject), the auth ticket and the how-it-works ticket; slips get a notched
  plum copy lifted behind them. Hover lifts use the same hard offset. Not
  blurred halos, not glass.
- **Tilt**: −2° to 3° on card art, stamps, step panels. Never on data or inputs.
- **Oversized ghost numerals / icons**: `text-[7rem] text-akosi-fg/5` behind
  step cards; `size-24 text-white/10` icons in hero tiles.

## Kazari vocabulary

Japanese collecting ephemera, used as **forms only**:

| Form | Source | In akosi | Component |
|---|---|---|---|
| **Seal** (hanko) | Vermilion authentication stamp | Proof of ownership. Squared, double-ruled block in flat `--akosi-accent` with white ink; `sm` inline (flat in rows), `md` on a slip's corner, `lg` for ceremony. Stamped only on a card with an owner (`CLAIMED`, admin-recorded or fan-claimed), on verified playback ("yours · verified"), and on fan-ledger rows ("owner") | [`Seal`](apps/web/components/kazari/seal.tsx) |
| **Record** (cover tile) | A record in a crate | `ReleaseTile` (on the shared `RecordTile`): the cover fills a square; the artist's crest sits top-left; two flat printed chips run along the bottom edge in the artist's ink (seal red + white, or paper + ink) — the catalog code (mono) and the track count as a big boxed numeral ("04"). Title, then artist · tracks, read underneath, off the art. A release with no cover (or a dead URL) gets a **typographic cover**: the artist's sweep with foil grain and a dark scrim, the title set large in lowercase display type. Used for every release collection (overview, an artist's releases) | [`ReleaseTile`](apps/web/components/kazari/release-tile.tsx) |
| **Run tile** | A pressing in the crate | `RunTile`: the same record tile for one run (track + edition, ~100 cards) — the release's cover (track cover first) or a typographic cover of the track, the edition printed bottom-left, the run size as the boxed numeral ("×100"), and a seal stamped top-right ("12 claimed") once any card has an owner; the ownership bar (`RunMeter`) reads underneath. Latest pressings on `/admin/cards`; each run beside its serial ledger on `/artist/cards` | [`RunTile`](apps/web/components/kazari/run-tile.tsx), [`RecordTile`](apps/web/components/kazari/record-tile.tsx), [`RunMeter`](apps/web/components/kazari/run-meter.tsx) |
| **Band** (obi) | Paper strip across a record carrying title, catalog no. | Flat `accent` or `fg` band laid *across* the art (cover or CardObject), 2px printed rules top and bottom: title (display, lowercase), catalog code (mono), and a status line under a dashed rule ("tap to unlock", "sealed", artist · N tracks). Optional crest at its leading edge. `lg` scales with its container (`cqw`) and holds at 320px | [`ObiBand`](apps/web/components/kazari/obi-band.tsx) |
| **Suite** (hanafuda) | Matched sets of flat-color cards | `suiteFor(artistId)` deterministically picks one of six sweep × band-ink × stamp-tilt styles, so every slip, band and crest from one artist reads as a set across admin, artist and fan surfaces | [`suite.ts`](apps/web/components/kazari/suite.ts) |
| **Crest** (mon) | Compact circular family mark | Flat ink disc in the suite's tone, inner hairline ring, display-type monogram (two letters ≥40px, one letter below; the ring drops under 24px). On artist rows, detail headers, slip heads, the obi's lead, and as the fallback for a missing artist photo | [`Crest`](apps/web/components/kazari/crest.tsx) |

**Catalog code**: `catalogCode(releaseId)` prints `AK-` plus the last six
characters of the release id. It is derived from the real row, never
invented, and is the same on every surface. Card slips print the card's own
code instead (the `uid` for admins, the public `Nº serial` for artists, who
never see unlock codes) — in the ledgers, never as slips.

**Scale rule for collections:** slips are hare ornament, so they are kept to
a bounded set — the six latest pressings on `/admin/cards`, an artist's own
runs on `/artist/cards`, the recent releases on the overviews — all as record
tiles. Anything
that grows with the catalog (all runs, all cards, all serials) is a flat ke
table: runs grouped under artist crests with a suite-colored sliver, and the
card ledger paginated per group.

Rules: every form must carry information (title, status, ownership). No
Japanese script, no sunburst rays, torii, or kimono imagery.

## Motion

One ambient moment per page, plus small entrance and interaction beats. All are disabled
under `prefers-reduced-motion`.

- `.akosi-stage-light`: 24s radial-gradient drift (headers, auth shell). A
  page that runs an activity marquee holds its header light still
  (`PageHeader still`).
- `.akosi-marquee`: 26s linear ticker (landing, dashboard activity).
- `.akosi-reveal`: 0.6s slide-up of the sealed card on `/p/[id]`.
- `.akosi-stamp-in`: 0.5s seal stamp-down (animates `scale`, so the seal's
  resting `rotate` is kept) — the beat of the unlock ceremony, once per
  redeem.
- `.akosi-foil-shine`: light band sweeps across foil on hover/focus (0.9s).
- `.akosi-rise`: 0.5s staggered load-in; children set their own delay.

## Components

- **Buttons**: capsule. Primary is `bg-akosi-accent` → `hover:bg-akosi-accent-2`.
  Outline and ghost variants fall back to shadcn tokens for secondary chrome.
- **`CardObject`**: the physical card as it really is — portrait 54×86 mm
  with rounded corners. `side="front"` is full-bleed release artwork (`art`),
  falling back to the foil sweep + foil grain; `side="back"` is white with the
  black akosi music wordmark, fixed across themes like the printed card.
  Children print on top (an obi, a seal over the edge). The sealed card on
  `/p/[id]` shows its back; landing, empty states and the auth wings use it.
  Landing card fronts must be original sample art, never real release art:
  `/cards/sample-1…5.webp` (sneaker, cassette, headphones + moon, melting
  vinyl, jeepney horse), generated by the owner in the style of akosi's
  commissioned card art; prompts and origin in the `*.webp.json` sidecars,
  full-size sources in `design-assets/cards-source/`. The login screen's
  front-facing wing card uses sample 5.
- **Hero photo**: `/photos/hand-card.webp` — a real photo of the card held
  at a phone, cropped to the hand, card and phone (no face, no third-party
  band marks; shirt lettering blurred). Shown as a white-bordered print with
  "tap. play. collect." (from the brand's own collateral) and the seal.
  Source: `design-assets/photos/hand-card-source.png`.
- **`StepSlabs`** (`.akosi-slab`): the stepped, angle-topped panels from the
  brand's printed collateral, in the ember ramp fading to the page, fixed
  behind the dashboard's scrolling content (16% light / 24% dark). Data
  panels are opaque over it; never behind bare text.
- **`PageHeader`**: the hare frame for every dashboard page. Stage light,
  giant outlined word, grain, lowercase display title (may be composed, like
  the artist greeting), optional `lead` (a crest). The portal label is printed
  on a flat seal-red stub across the top edge (not a kicker above the title),
  with the page's live counts (`meta`) on its right.
- **`AuthShell`**: the backstage door. Stage light, crisp wing cards, and the
  form printed on a notched ticket with a seal-red stub naming the door, torn
  along a dashed perforation. Inputs stay ke.
- **`PublicFormShell`**: `/feedback` and `/report`. One hare strip (grain,
  outlined word, a stamp in the inbox tone for that type, `re: AK-…` when the
  fan came from a track) over a calm form.
- **`HeroStatTile`**: foil-swept tile with dark scrim, shine, ghost icon,
  display numeral, optional tilted teal delta badge, plum offset shadow.
- **`StatusStamp`**, **`EmptyState`**, **`ActivityMarquee`**, **`TrendChart`**
  (ke: flat, uses `--akosi-chart-1`).
- **Forms** (shadcn): ke surfaces. Neutral inputs. The brand appears in the
  primary action, links, focus ring (`highlight-ink`), and the star rating.

## Accessibility

- Focus: `2px solid var(--akosi-highlight-ink)`, offset 2px, globally.
- Teal fill only with `#241013` text. Teal *text* uses `-ink`.
- Decorative layers (grain, header word, ghost icons, shine) are
  `aria-hidden` + `pointer-events-none`.
- Chart marks meet 3:1 against their surface in both modes.
- Fan flow (`/p/[id]`): every control is ≥44px; the seek bar is a keyboard
  `slider` with a 44px hit area; player buttons are labelled.
- Kazari pairs: white on accent 6.6:1 (light) / 5.8:1 (dark); band ink on `fg`
  15.6:1 / 16.6:1. Known gap in retained tokens: light-mode `muted-fg` on `bg`
  is 3.72:1 and `accent-2` text on `surface` 3.95:1 — below 4.5:1 for small
  text.

## Theming

Light/dark swaps only the `--akosi-*` role values under `.dark`
([globals.css](apps/web/app/globals.css)). Body and html paint `bg-akosi-bg`
so overscroll gaps never flash stock white/black. Theme switching needs no
per-component logic.
