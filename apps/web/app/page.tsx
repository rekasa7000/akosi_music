import Link from "next/link";
import { CreditCardIcon, PlayIcon, UnlockIcon } from "lucide-react";
import { AkosiWordmark } from "@/components/admin/wordmark";
import { ThemeToggle } from "@/components/admin/theme-toggle";
import { Button } from "@/components/ui/button";
import { Marquee } from "@/components/landing/marquee";
import { CardObject, ObiBand, Seal } from "@/components/kazari";
import type { SweepName } from "@/lib/foil-sweeps";
import { cn } from "@/lib/utils";

// The marketing page may describe the mechanic only — never a real
// artist, release, or track (docs/06-pages-to-design.md). The photo is
// the card's printed back; card fronts here are original sample art (or
// the foil placeholder until it exists), and every band prints a card
// *type*, not catalog content.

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

// Original sample card fronts — generated for the site in the style of
// akosi's commissioned card art, tied to no real artist or release
// (provenance in public/cards/*.json). Null shows the foil placeholder.
const SAMPLE_ART: (string | null)[] = [
  "/cards/sample-1.webp",
  "/cards/sample-2.webp",
  "/cards/sample-3.webp",
  "/cards/sample-4.webp",
  "/cards/sample-5.webp",
];

// The collection: card fronts stood up like the acrylic stands at a
// merch table, slightly askew, two of them banded with their card type.
const COLLECTION: {
  sweep: SweepName;
  rotate: number;
  lift: string;
  band?: { title: string; code: string; status: string; tone: "accent" | "fg" };
}[] = [
  { sweep: "plum", rotate: -7, lift: "mt-10" },
  {
    sweep: "ember",
    rotate: -2,
    lift: "mt-2",
    band: { title: "one release", code: "AK-MC-0001", status: "music card", tone: "fg" },
  },
  { sweep: "flare", rotate: 3, lift: "mt-0" },
  {
    sweep: "plum",
    rotate: 6,
    lift: "mt-6",
    band: { title: "full catalog", code: "AK-AC-0001", status: "artist card", tone: "accent" },
  },
  { sweep: "ember", rotate: 10, lift: "mt-14" },
];

export default function HomePage() {
  return (
    <div className="min-h-dvh overflow-x-hidden bg-akosi-bg font-sans text-akosi-fg">
      <header className="flex items-center justify-between border-b-2 border-akosi-fg/15 px-4 py-4 sm:px-6 sm:py-5 lg:px-10">
        <AkosiWordmark priority />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {/* The platform team's door stays quiet; the artists' door is
              the outlined one. */}
          <Link
            href="/admin/login"
            className="inline-flex min-h-9 items-center px-1.5 text-sm whitespace-nowrap text-akosi-muted-fg hover:text-akosi-fg"
          >
            Admin login
          </Link>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-2 border-akosi-fg/20 bg-transparent! text-akosi-fg! hover:bg-akosi-fg/10!"
          >
            <Link href="/artist/login">Artist login</Link>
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
                    <Link href="/artist/login">Manage a catalog</Link>
                  </Button>
                  <p className="text-sm text-akosi-muted-fg">Artists &amp; labels only, for now.</p>
                </div>
              </div>

              {/* The hero object: the real card, in a real hand, at the
                  phone — printed as a photo with the owner's seal stamped
                  over its corner and a fan of card fronts tucked under it. */}
              <figure className="relative mx-auto w-full max-w-[32rem] pb-10 lg:pb-0">
                <div className="akosi-rise relative ml-auto w-[86%] rotate-[2.5deg] bg-white p-2.5 pb-12 shadow-[8px_8px_0_0_var(--akosi-plum-shadow)] sm:p-3 sm:pb-14">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/photos/hand-card.webp"
                    alt="A fan holds an akosi music card up to the back of their phone."
                    width={1600}
                    height={1412}
                    className="block aspect-[1600/1412] w-full object-cover"
                  />
                  {/* The print's caption sits right, clear of the card fan. */}
                  <figcaption className="absolute right-3 bottom-3 font-display text-lg font-bold tracking-tight text-[#241013] lowercase sm:right-4 sm:bottom-4 sm:text-xl">
                    tap. play. collect.
                  </figcaption>
                  <div className="absolute -top-6 right-2 sm:-top-8 sm:-right-6">
                    <Seal label="yours" detail="verified" size="md" className="sm:size-[4.5rem] sm:text-[13px]" />
                  </div>
                </div>
                {/* The card fan, under the print's corner. */}
                <div aria-hidden="true" className="absolute -bottom-2 left-0 w-[34%] sm:-bottom-6">
                  <CardObject side="back" rotate={-16} className="absolute inset-0 -translate-x-4" />
                  <CardObject sweep="plum" art={SAMPLE_ART[3]} rotate={-8} className="absolute inset-0 translate-x-3" />
                  <CardObject sweep="ember" art={SAMPLE_ART[2]} rotate={2} className="relative translate-x-10">
                    <ObiBand
                      title="one release"
                      code="AK-MC-0001"
                      status="tap to unlock"
                      tone="fg"
                      size="sm"
                      className="-inset-x-3 top-[58%] bottom-auto"
                    />
                  </CardObject>
                </div>
              </figure>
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
            <div aria-hidden="true" className="flex items-start justify-center pt-4 pb-10">
              {COLLECTION.map((card, i) => (
                <div
                  key={i}
                  className={cn("akosi-rise group w-[23%] max-w-36 shrink-0", i > 0 && "-ml-[4%]", card.lift)}
                  // Banded cards sit on top so their band prints whole.
                  style={{ animationDelay: `${i * 70}ms`, zIndex: card.band ? 10 : 5 - Math.abs(i - 2) }}
                >
                  <CardObject sweep={card.sweep} art={SAMPLE_ART[i]} rotate={card.rotate}>
                    {card.band ? (
                      <ObiBand
                        title={card.band.title}
                        code={card.band.code}
                        status={card.band.status}
                        tone={card.band.tone}
                        size="sm"
                        className="-inset-x-2 top-[62%] bottom-auto"
                      />
                    ) : null}
                  </CardObject>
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
