import Link from "next/link";
import { CreditCardIcon, PlayIcon, UnlockIcon } from "lucide-react";
import { AkosiWordmark } from "@/components/admin/wordmark";
import { ThemeToggle } from "@/components/admin/theme-toggle";
import { Button } from "@/components/ui/button";
import { FoilCard } from "@/components/landing/foil-card";
import { Marquee } from "@/components/landing/marquee";
import { ObiBand, Seal, Slip } from "@/components/kazari";
import type { SweepName } from "@/lib/foil-sweeps";
import { cn } from "@/lib/utils";

// The marketing page may describe the mechanic only — never a real
// artist, release, or track (docs/06-pages-to-design.md). Every band,
// slip, and seal below prints a card *type*, not catalog content.

const STEPS = [
  {
    icon: CreditCardIcon,
    title: "Tap",
    description: "Hold the card up to your phone. No app, no account.",
  },
  {
    icon: UnlockIcon,
    title: "Unlock",
    description: "The card opens straight to the artist's release.",
  },
  {
    icon: PlayIcon,
    title: "Listen",
    description: "Stream the track with lyrics and cover art right there.",
  },
];

// The collage: card types as a traded set — slips standing behind,
// cards banded on top. Positions are % of the collage box.
const COLLAGE_SLIPS: {
  title: string;
  code: string;
  sweep?: SweepName;
  tone: "accent" | "fg";
  rotate: number;
  className: string;
}[] = [
  { title: "artist card", code: "AK-AC-0001", sweep: "plum", tone: "fg", rotate: -9, className: "left-[2%] top-[4%]" },
  { title: "music card", code: "AK-MC-0001", sweep: "flare", tone: "accent", rotate: 3, className: "left-[21%] top-0" },
  { title: "numbered run", code: "AK-ED-0001", tone: "accent", rotate: 10, className: "left-[40%] top-[6%]" },
];

const COLLAGE_CARDS: {
  sweep: SweepName;
  rotate: number;
  className: string;
  band?: { title: string; code: string; status: string; tone: "accent" | "fg" };
}[] = [
  {
    sweep: "ember",
    rotate: -5,
    className: "right-[4%] top-[8%] w-[52%]",
    band: { title: "one release", code: "AK-MC-0001", status: "music card", tone: "fg" },
  },
  { sweep: "plum", rotate: 7, className: "right-[-2%] top-[44%] w-[46%]" },
  {
    sweep: "flare",
    rotate: -3,
    className: "left-[10%] bottom-[2%] w-[56%]",
    band: { title: "full catalog", code: "AK-AC-0001", status: "artist card", tone: "accent" },
  },
];

export default function HomePage() {
  return (
    <div className="min-h-dvh overflow-x-hidden bg-akosi-bg font-sans text-akosi-fg">
      <header className="flex items-center justify-between border-b-2 border-akosi-fg/15 px-4 py-4 sm:px-6 sm:py-5 lg:px-10">
        <AkosiWordmark priority />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-2 border-akosi-fg/20 bg-transparent! text-akosi-fg! hover:bg-akosi-fg/10!"
          >
            <Link href="/admin/login">Admin login</Link>
          </Button>
        </div>
      </header>

      {/* The page's one ambient animated moment. */}
      <Marquee text="Tap to unlock" />

      <main>
        {/* Hero: the card, banded and sealed — the product in one object. */}
        <section className="relative overflow-hidden">
          <span
            aria-hidden="true"
            className="akosi-header-word pointer-events-none absolute -right-6 bottom-[-0.3em] text-[clamp(7rem,30vw,20rem)] whitespace-nowrap select-none"
          >
            unlock
          </span>
          <div aria-hidden="true" className="akosi-grain pointer-events-none absolute inset-0" />
          <div className="relative mx-auto max-w-6xl px-4 pt-12 pb-20 sm:px-6 lg:px-10 lg:pt-20 lg:pb-28">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
              <div className="akosi-rise">
                <h1 className="font-display leading-[0.95] font-semibold tracking-tight">
                  <span className="block text-[clamp(2.75rem,9vw,4.5rem)]">Tap the card.</span>
                  <span className="mt-1 block text-[clamp(3.25rem,10vw,5.25rem)] text-akosi-accent-2">
                    Hear the music.
                  </span>
                </h1>
                <p className="mt-7 max-w-md text-lg text-akosi-muted-fg">
                  A physical card that opens straight to an artist&apos;s catalog. Tap it
                  against your phone and the release plays — no app, no account, nothing to
                  set up.
                </p>
                <p className="mt-3 max-w-md text-sm text-akosi-fg/80">
                  The card is the key: nothing here streams without one in hand.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Button
                    asChild
                    size="lg"
                    className="h-12 bg-akosi-accent! px-6 text-white! shadow-[4px_4px_0_0_var(--akosi-plum-shadow)] hover:bg-akosi-accent-2!"
                  >
                    <Link href="/admin/login">Manage a catalog</Link>
                  </Button>
                  <p className="text-sm text-akosi-muted-fg">Artists &amp; labels only, for now.</p>
                </div>
              </div>

              {/* The hero object: slips fanned behind, the card in front
                  wrapped by its obi and stamped with the owner's seal. */}
              <div className="relative mx-auto aspect-[10/9] w-full max-w-[30rem]" aria-hidden="true">
                <div className="absolute top-0 left-[4%] w-[21%] -rotate-[14deg]">
                  <Slip title="artist card" code="AK-AC-0001" sweep="plum" tone="fg" />
                </div>
                <div className="absolute top-[-3%] left-[21%] w-[21%] -rotate-[3deg]">
                  <Slip title="music card" code="AK-MC-0001" sweep="flare" tone="accent" />
                </div>
                <div className="akosi-rise absolute right-0 bottom-[4%] w-[84%]" style={{ animationDelay: "120ms" }}>
                  <div className="group relative -rotate-[4deg]">
                    <FoilCard sweep="ember" className="overflow-visible">
                      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.25rem]">
                        <div className="akosi-foil-shine absolute inset-0" />
                      </div>
                      <ObiBand
                        title="one release"
                        code="AK-MC-0001"
                        status="tap to unlock"
                        tone="fg"
                        size="lg"
                        className="-inset-x-2 top-[37%] bottom-auto"
                      />
                    </FoilCard>
                    <div className="absolute -top-7 -right-3 sm:-top-8 sm:-right-5">
                      <Seal label="yours" detail="verified" size="md" className="sm:size-[4.5rem] sm:text-[13px]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works: one printed ticket, three stubs torn along
            dashed perforations — the sequence is the information. */}
        <section className="border-t-2 border-akosi-fg/15 bg-akosi-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
            <ol className="akosi-stack relative grid grid-cols-1 overflow-hidden rounded-2xl border-2 border-akosi-fg/15 bg-akosi-bg sm:grid-cols-3">
              {STEPS.map((step, i) => (
                <li
                  key={step.title}
                  className={cn(
                    "akosi-rise relative flex gap-5 p-6 sm:flex-col sm:gap-0 sm:p-7",
                    i > 0 && "border-t-2 border-dashed border-akosi-fg/20 sm:border-t-0 sm:border-l-2",
                  )}
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <span className="font-display text-[clamp(3rem,8vw,4.5rem)] leading-[0.8] font-bold text-akosi-accent-2 tabular-nums">
                    {i + 1}
                  </span>
                  <div className="min-w-0 sm:mt-6">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-9 items-center justify-center rounded-md border-2 border-akosi-accent bg-akosi-accent text-white">
                        <step.icon className="size-4" aria-hidden="true" />
                      </span>
                      <h2 className="font-display text-2xl font-bold tracking-tight lowercase">{step.title}</h2>
                    </div>
                    <p className="mt-3 max-w-[30ch] text-sm text-akosi-muted-fg">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* The collection: card types laid out like a collector's desk. */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-10">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div>
              <h2 className="font-display text-[clamp(1.875rem,6vw,2.5rem)] leading-tight font-semibold">
                No two cards look alike.
              </h2>
              <p className="mt-4 max-w-sm text-akosi-muted-fg">
                Every card is cut and finished by hand in small batches, so the print on
                yours is one of a kind — the NFC tap underneath works exactly the same way
                every time.
              </p>
            </div>
            <div className="relative mx-auto aspect-[6/5] w-full max-w-xl" aria-hidden="true">
              {COLLAGE_SLIPS.map((slip, i) => (
                <div
                  key={slip.code}
                  className={cn("akosi-rise absolute w-[19%]", slip.className)}
                  style={{ transform: `rotate(${slip.rotate}deg)`, animationDelay: `${i * 70}ms` }}
                >
                  <Slip title={slip.title} code={slip.code} sweep={slip.sweep} tone={slip.tone} />
                </div>
              ))}
              {COLLAGE_CARDS.map((card, i) => (
                <div
                  key={card.sweep}
                  className={cn("akosi-rise group absolute", card.className)}
                  style={{ animationDelay: `${(i + 3) * 70}ms` }}
                >
                  <FoilCard sweep={card.sweep} rotate={card.rotate}>
                    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.25rem]">
                      <div className="akosi-foil-shine absolute inset-0" />
                    </div>
                    {card.band ? (
                      <ObiBand
                        title={card.band.title}
                        code={card.band.code}
                        status={card.band.status}
                        tone={card.band.tone}
                        size="sm"
                        className="-inset-x-1.5 top-[38%] bottom-auto"
                      />
                    ) : null}
                  </FoilCard>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden border-t-2 border-akosi-fg/15 bg-akosi-surface">
          <div aria-hidden="true" className="akosi-grain pointer-events-none absolute inset-0" />
          <div className="relative mx-auto flex max-w-4xl flex-col items-center gap-8 px-4 py-16 text-center sm:px-6 sm:py-20 lg:flex-row lg:px-10 lg:text-left">
            {/* The page's single teal highlight: the hand-issued stamp. */}
            <div className="relative flex size-32 shrink-0 -rotate-[8deg] flex-col items-center justify-center rounded-full bg-akosi-highlight text-[#241013]">
              <span aria-hidden="true" className="absolute inset-2 rounded-full border-2 border-dashed border-[#241013]/50" />
              <span className="relative font-display text-sm font-bold tracking-[0.12em]">HAND</span>
              <span className="relative font-display text-sm font-bold tracking-[0.12em]">ISSUED</span>
            </div>
            <div>
              <h2 className="font-display text-2xl font-medium sm:text-3xl">
                We&apos;re a small team, building release by release
              </h2>
              <p className="mt-3 max-w-lg text-sm text-akosi-muted-fg">
                Cards aren&apos;t sold off a shelf yet — we work directly with each artist
                to press a run. If that&apos;s you, get in touch and let&apos;s figure out
                what a card for your music looks like.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-dashed border-akosi-fg/20 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 sm:flex-row">
          <AkosiWordmark className="opacity-70" />
          <p className="text-xs text-akosi-muted-fg">© {new Date().getFullYear()} akosi.music</p>
        </div>
      </footer>
    </div>
  );
}
