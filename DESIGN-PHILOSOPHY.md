# akosi music — Design Philosophy

> **Kazari for the occasion.** akosi sells a physical card that unlocks music.
> The screen should feel like the paper culture around a treasured object:
> the slip you trade, the band around the record, the seal that says *this
> one is yours*. Ornate where it celebrates, plain where people work.

This document explains *why* akosi looks the way it does. [DESIGN.md](DESIGN.md)
is the *what*: the tokens, components, and rules as shipped in `apps/web`.
When the two disagree, fix whichever is wrong. Don't let them drift.

**Colors are retained exactly.** Nothing in this philosophy adds a hue. The
ember/plum/cream palette, the three foil sweeps, and the single teal highlight
in [globals.css](apps/web/app/globals.css) are the brand. Everything below is
about how to *use* them more boldly, not replace them.

---

## Lineage: where this document came from

| Date | Event |
|---|---|
| 2026-11-06 | `DESIGN.md` written (commit `049bbb1`). It describes a fairly restrained system: warm palette, capsule buttons, dashed "handmade" borders, one animated moment per page. |
| after 11-06 | Owner states a preference for **maximalism over minimalism** (bold & graphic, layered & textured, dense, ornate). The dashboard picks up a "maximalist framing" layer: film grain, outlined giant header words, ticket-notch masks, foil shine, hard plum offset shadows, rotated status stamps, and a teal highlight. `DESIGN.md` was not updated. |
| 2026-11-30 | A `DESIGN-PHILOSOPHY.md` was copied verbatim from the **RevEarth** project. Its thesis ("Less, but quieter", Dieter Rams, *shibui*, no gradients, no decorative imagery) is the opposite of akosi's direction, and its colors and fonts (lime, Geist, Gilroy) belong to a different brand. |
| 2026-11-30 | This document replaces it. The RevEarth borrowings are dropped. The Japanese thread is kept but turned around: RevEarth borrowed Japan's *quiet* tradition (*shibui*); akosi borrows its *ornamental* one (*kazari*). |

The lesson: Japanese aesthetics are not only minimalism. The Western idea of
"Japanese design = empty space and one branch" is one tradition among several,
and arguably not the dominant one.

---

## Research: the two traditions akosi stands on

### 1. Maximalism, briefly

Maximalism in design is a reaction to "less is more" orthodoxy. Its usual
reference point is Robert Venturi's *Complexity and Contradiction in
Architecture* (1966) and its reply to Mies: **"Less is a bore."** It continues
through postmodern work like the Memphis Group (Milan, 1981): pattern, clashing
color, ornament as meaning. Good maximalism is not clutter. It is *abundance
with an order*: many things, each placed deliberately, under a clear hierarchy.

For akosi that order comes from the product. Every ornament should point at the
card, the release, or the fan's ownership of it.

### 2. Kazari: Japan's ornamental tradition

Art historian **Tsuji Nobuo** names two core characteristics of Japanese art:
*kazari* (飾り, ornamentation, display) and *asobi* (遊び, playfulness). With
Nicole Coolidge Rousmaniere he co-curated *Kazari: Decoration and Display in
Japan, 15th–19th Centuries* (Japan Society / British Museum, 2002–03), about
200 objects showing decoration and display at the center of Japanese life, from
the shogun's court to Edo merchants and pleasure quarters.

Key idea for us: **kazari is ornament *for an occasion*.** Things are dressed
up for a festival, a guest, a season, then put away. It is not "decorate
everything always." That leads to the next concept.

### 3. Hare and ke (ハレとケ)

The folklorist Yanagita Kunio described Japanese life as alternating between
**hare** (the extraordinary: festivals, ceremonies, special clothes and food)
and **ke** (the everyday working routine). Ornament belongs to *hare*.

akosi maps this directly:

| | **Hare**: full kazari | **Ke**: calm, still branded |
|---|---|---|
| Fan | Landing page, tap-to-unlock reveal, now-playing hero, card art | Track-code form, feedback form, error states |
| Artist / admin | Page headers, hero stat tiles, card previews, empty states, the activity marquee | Tables, upload dialogs, forms, settings, charts |

The existing CSS already says "data zones stay clean." This gives that rule a
name and a reason.

### 4. The paper ephemera of collecting

akosi's product is a **collectible physical card**. Japan has unusually rich
traditions of small collectible printed objects. Each one gives us a *form*,
not a costume:

- **Senjafuda / kōkanfuda (千社札 / 交換札)**: votive name slips that grew into
  woodblock-printed *exchange* slips. Collectors commissioned professional
  artists, printed them in a standard tall unit (one *chō*, about 15 × 5 cm,
  3:1), and traded them at club meetings (*nōsatsu-kai*) from the late
  18th century. Those meetings continue today. **This is akosi's closest
  ancestor:** a small, artist-made, printed object, valued for its craft,
  collected and traded among fans.
- **Obi (帯)**: the paper band wrapped around Japanese LPs and CDs. It carries
  the translated artist name, title, catalog number, and price. Collectors
  value it so much that a missing obi lowers a record's value. **For us:** the
  band that makes a release legible, sitting *across* the art and not in a
  toolbar above it.
- **Hanko / shuin (判子 / 朱印)**: the vermilion seal that authenticates. The
  akosi accent (`#a83333`) is already a seal red. **For us:** proof of
  ownership. A claimed card is *sealed*.
- **Hanafuda (花札)**: small cards in bold flat color with hard contours,
  collected in sets by month. **For us:** sets and series read as a matched
  suite, and flat ink fields carry the print, not soft gradients.
- **Ukiyo-e woodblock printing**: flat color areas, bold outline, layered
  registration. Tadanori Yokoo showed in the 1960s that this vocabulary can
  become loud, modern, maximalist graphic design.
- **Mon (紋)**: compact circular crests. **For us:** a model for artist marks
  and small badges that work at 16 px and on a card corner.

### 5. Why "forms only," not Japanese script

*akosi* is Filipino (*ako si*, "I am"). The Japanese influence is a borrowed
**grammar** (proportions, bands, seals, layering, the hare/ke split), not a
borrowed identity. So:

- **No Japanese script in the UI.** Kanji and katakana stay out of buttons,
  headers, and decoration. Japanese terms appear only in these docs as design
  vocabulary.
- **No rising-sun ray patterns, torii, kimono, or geisha imagery.** These are
  costume, and some (the sunburst) are politically loaded in the region.
- The voice stays akosi's own: lowercase, plain-spoken, second person.

---

## Principles

1. **The card is the hero.** Every screen should remind you a physical object
   exists. The foil card, its ticket notches, and its seal are the recurring
   motif; stock imagery and abstract blobs are not.
2. **Ornament for the occasion (hare/ke).** Go all the way on hare surfaces:
   grain, layered panels, giant outlined words, tilted stamps, offset shadows.
   On ke surfaces use the brand colors and thick borders but no texture behind
   text, no tilt in table rows, no gradients under data.
3. **Every ornament says something.** Kazari is display *of* something. A stamp
   carries a status. An obi carries title and catalog number. A seal carries
   ownership. A giant header word repeats the page name. If an ornament carries
   no meaning, cut it or make it carry one.
4. **Layer like paper, not like glass.** Depth comes from things stacked on a
   desk: slips overlapping, bands wrapping, seals stamped across edges, and hard
   plum offset shadows like a print lifted off the page. Not frosted
   glassmorphism or soft blur halos.
5. **Ink vs. foil.** Two materials, two rules. *Print* surfaces (stamps, bands,
   panels, type) use flat ink fields with hard edges. *Foil* surfaces (the card
   itself, hero tiles that stand in for it) get the gradient sweeps and the
   shine. Gradients never appear behind body text.
6. **Abundance with order.** Dense is fine; chaotic is not. Hierarchy stays
   ruthless: one display headline, one primary action, and **one teal highlight
   per view** (≤5% of the screen), like the single seal on a print.
7. **One ambient moment per page.** Stage-light drift *or* marquee, not both.
   Everything respects `prefers-reduced-motion`.
8. **Tactile, slightly askew.** Small rotations (−2° to 3°) on stamps, slips,
   and card art say "handled by a person." Never on data rows or form fields.

---

## Anti-references (what akosi must not look like)

- A clean minimal SaaS dashboard: white cards, gray borders, lots of air. (The
  owner rejected this explicitly.)
- RevEarth or any Rams/shibui "less, but quieter" system.
- A Japanese theme-park pastiche: kanji as decoration, cherry-blossom wallpaper,
  rising-sun rays, brush-stroke fonts.
- Glassmorphism, neon cyberpunk, purple/blue gradients: off-palette and
  off-material.
- Ornament on ke surfaces: grain behind a table, tilted form fields, gradients
  under numbers.
- More than one teal highlight in view.
- Generic stock "music" imagery: headphones, waveforms as wallpaper, vinyl
  clip-art.

---

## References

- Tsuji Nobuo & Nicole Coolidge Rousmaniere (eds.), *Kazari: Decoration and Display in Japan, 15th–19th Centuries*, Japan Society / British Museum, 2002. [Exhibition description](https://www.alexandramunroe.com/exhibitions/kazari-decoration-and-display-in-japan-15th-19th-centuries/description)
- Suntory Museum of Art, *KAZARI: The Impulse to Decorate in Japan*, 2008. [Exhibition page](https://www.suntory.com/sma/exhibition/2008_03/index.html)
- Yanagita Kunio, the concept of *hare* and *ke* in Japanese folklore studies.
- University of Oregon, *Yōkai Senjafuda*: exchanging slips, collector clubs, the *chō* unit. [Exchanging](https://glam.uoregon.edu/yokaisenjafuda/page/exchanging) · [Senjafuda (Wikipedia)](https://en.wikipedia.org/wiki/Senjafuda)
- Obi strips on Japanese records. [Obi (publishing), Wikipedia](https://en.wikipedia.org/wiki/Obi_(publishing)) · [sabukaru, "The Grail of Vinyl Collectors: Obi"](https://sabukaru.online/articles/the-grail-of-vinyl-collectors-obi)
- Tadanori Yokoo, posters 1965 onward. [Letterform Archive](https://letterformarchive.org/news/tadanori-yokoo) · [Print, "The Incredible Posters of Tadanori Yokoo"](https://www.printmag.com/daily-heller/the-incredible-posters-of-tadanori-yokoo/)
- Robert Venturi, *Complexity and Contradiction in Architecture*, MoMA, 1966 ("Less is a bore").
- Memphis Group, Milan, 1981–1987.
