# Pine Lake Covenant Church — Web Style Guide

The authoritative reference for the site's visual language, design tokens, layout
system, motion, and components.

> **Source of truth.** This document describes the CSS in `src/styles/` and the
> components in `src/components/`. When the two disagree, the code wins — update
> this file to match.

---

## 1. Visual language

The style is **editorial, earthy, and photo-forward** — closer to a thoughtful
magazine than a corporate web app.

- **Warm, not soft.** Earthy greens and warm neutrals; generous type; restrained
  ornament.
- **Photos carry the page.** Real, candid moments — embedded into the layout as
  full-bleed splits and galleries, not boxed into little cards.
- **Portrait-first.** The photo library is overwhelmingly portrait (4:5 or taller).
  Layouts are built around vertical images; **avoid wide landscape crops.**
- **A continuous surface.** Alternating bands (paper → stone → sand → forest) and a
  subtle grain overlay give the page a tactile, printed quality.
- **Readable.** Body copy is capped at one of three measures; headings are Fraunces
  with an optical-size axis tied to rendered size.

---

## 2. Stylesheet organization

`src/styles/global.css` is the entry point, and it declares the cascade as an
explicit **`@layer` order**:

```
tokens → base → prose → nav → layout → components → blocks → footer → utilities → animations → pages
```

| File             | Layer        | Responsibility                                                                              |
| ---------------- | ------------ | ------------------------------------------------------------------------------------------- |
| `tokens.css`     | `tokens`     | All custom properties (`:root`). No selectors but `:root`.                                  |
| `themes.css`     | `tokens`     | The hidden `?theme=` experiments (§13) — token overrides only.                              |
| `base.css`       | `base`       | Resets, document defaults, heading scale, grain overlay, skip link.                         |
| `prose.css`      | `prose`      | Defaults for author-written Markdown in `.site-main` — the weakest rules on the site.       |
| `nav.css`        | `nav`        | Header / primary navigation (incl. mobile hamburger and the hero overlay state).            |
| `layout.css`     | `layout`     | The canvas grid, bands, typographic utilities, buttons.                                     |
| `components.css` | `components` | The pieces a developer assembles a layout from — Hero, Split, cards, media, events, quotes. |
| `blocks.css`     | `blocks`     | The CMS block palette an editor assembles a page from (see [cms.md](./cms.md)).             |
| `footer.css`     | `footer`     | Full-bleed site footer.                                                                     |
| `utilities.css`  | `utilities`  | Pills, tags, and utility chips.                                                             |
| `animations.css` | `animations` | Opt-in scroll reveals and the hero entrance (§6).                                           |
| `pages.css`      | `pages`      | Page-specific styling that isn't reusable (Leadership, Messages).                           |

**A later layer beats an earlier one regardless of specificity.** That is the
whole point — the sequence above decides ties, so you no longer have to reason
about selector weight across files. Inside a layer, ordinary specificity and
source order apply as normal.

Two consequences worth holding on to:

- **A rule's file is now load-bearing in a stronger way than before.** Putting a
  rule in the wrong file doesn't just place it oddly, it can hand it a fight it
  was never meant to win. The flush-band footer override lives in `footer.css`
  rather than `layout.css` for exactly this reason — see the comment there.
- **An unlayered rule beats every layer.** Any new partial must be imported with
  `layer(name)` and added to the `@layer` statement, or it silently outranks the
  entire system.

### All CSS lives here — no scoped `<style>` blocks

**No `.astro` file carries a `<style>` block.** Every rule the site ships is in
one of the files above. `test/styles.test.ts` enforces this, and names the
offending file when it fails.

This is deliberately the opposite of Astro's own default advice, so it's worth
knowing why. Three reasons, in order of weight:

1. **Shared recipes can't be written from inside a component.** The card surface
   in `components.css` is one rule naming ten classes — paper, hairline,
   `--radius-lg`, `--shadow-sm`. A component can't participate in a rule it
   doesn't contain, so going the other way would mean restating that recipe ten
   times. There are ~33 such grouped selectors; they're the design system's
   actual claims about itself, and they only work co-located.
2. **The import order above is the architecture.** `utilities.css` beats
   `components.css` on purpose. A scoped block sits _outside_ that sequence
   entirely, so moving a rule into a component doesn't reposition it in the
   layering — it removes it from the scheme.
3. **Scoping wins on specificity, not order.** Astro appends a
   `[data-astro-cid-…]` attribute to scoped selectors, so `.card` in a component
   outranks `.card` in the stylesheet no matter where either sits. Someone
   reading `components.css` to work out why a card looks wrong has no way to
   find the rule that beat it.

What scoping mainly buys — collision safety — this codebase already has from BEM
naming. `.event-row__main` can't collide with anything.

The costs are real and worth stating: deleting a component leaves its CSS behind,
and the files are longer than per-component blocks would be. The first is the
price of the three points above; the second is answered by keeping each file's
sections in the order its header lists.

**Where a new rule goes:** shared vocabulary and any named component →
`components.css`; a CMS block → `blocks.css`; a single page's non-reusable
markup → `pages.css`. If a page's styling starts looking reusable, it's a
component, and it moves.

### What adopting `@layer` cost

Worth recording, because "make the implicit order explicit" sounds like a no-op
and isn't. Layer order **replaces** specificity across files, so anywhere the
site relied on a strong selector in an early file beating a weak one in a late
file, the answer flipped. Two places did:

- **The prose defaults.** They were at the foot of `components.css`, written with
  `:where()` so they'd carry no specificity and lose to `.btn`, `.band--forest a`
  and anything else with a name. Under layers, `components` beat `layout`, so
  they started winning: buttons grew underlines and white links on forest bands
  turned moss. The fix wasn't to fight it — it was to admit these are base-level
  defaults and give them their own early layer. `prose.css` exists because of
  this, and the `:where()` stays as reinforcement.
- **The flush-band footer margin.** `body:has(.band--flush) .site-footer` sat in
  `layout.css` and beat `.site-footer` in `footer.css` on specificity. Under
  layers `footer` wins, so the override moved into `footer.css` beside the
  margin it cancels.

Both were real smells that the old cascade hid: a set of defaults filed under
"components", and a footer rule filed under "layout". Adopting layers is what
surfaced them.

---

## 3. Design tokens

All tokens are CSS custom properties on `:root` (`tokens.css`). **Always reference
tokens — never hard-code a hex, size, or radius in a component.** This is enforced by
Stylelint (`npm run lint:css`), not merely encouraged.

### Colour

| Token                  | Value                   | Use                                              |
| ---------------------- | ----------------------- | ------------------------------------------------ |
| `--color-forest`       | `rgb(26, 46, 12)`       | Primary ink, dark panels, headings               |
| `--color-forest-2`     | `rgb(45, 77, 24)`       | Mid-forest stop in gradients                     |
| `--color-forest-deep`  | `#102507`               | Footer gradient end                              |
| `--color-moss`         | `rgb(106, 149, 41)`     | Brand green — **decoration only** (see below)    |
| `--color-moss-2`       | `rgb(115, 148, 59)`     | Brighter moss — the wordmark, keylines           |
| `--color-moss-ink`     | `rgb(74, 104, 29)`      | Moss **as text**, and as a fill under white text |
| `--color-moss-light`   | `#cde6b2`               | Moss on a dark panel: footer links, eyebrows     |
| `--color-clay`         | `rgb(166, 123, 91)`     | Warm secondary — rules, marks, fills             |
| `--color-clay-ink`     | `rgb(120, 89, 66)`      | Clay **as text**: captions, metadata, subheads   |
| `--color-ember`        | `rgb(189, 101, 56)`     | Warm secondary accent — used sparingly           |
| `--color-stone`        | `rgb(242, 238, 230)`    | Page background                                  |
| `--color-sand`         | `rgb(228, 219, 202)`    | Deeper warm band, alternating sections           |
| `--color-paper`        | `rgb(250, 248, 244)`    | Lightest surface — cards, light splits           |
| `--color-ink`          | `= forest`              | Default text colour                              |
| `--color-ink-soft`     | `rgba(26,46,12,0.72)`   | Secondary body text (e.g. `.lede`)               |
| `--color-mist`         | `rgba(26,46,12,0.08)`   | Hairline borders, dividers                       |
| `--color-line`         | `rgba(26,46,12,0.14)`   | Slightly stronger border                         |
| `--color-moss-line`    | `rgba(106,149,41,0.4)`  | The border a card takes on hover                 |
| `--color-on-dark`      | `rgba(255,255,255,.94)` | Body text on forest surfaces                     |
| `--color-on-dark-soft` | `rgba(255,255,255,.72)` | Muted text on forest surfaces                    |
| `--color-on-dark-line` | `rgba(255,255,255,.5)`  | Dividers and underlines on dark                  |

**Intent:** forest + stone are the base (dark type on warm off-white). Moss carries
action. Clay is supporting text. Sand/paper are surface tints for banding. Ember is a
rarely-used warm pop.

#### The two-strength accents

`--color-moss` and `--color-clay` are **brand colours, not text colours**. At full
strength moss reaches 2.6:1 on sand and clay 2.7:1, against the 4.5:1 WCAG AA asks of
body text. Each therefore comes in two strengths, and **which one you reach for is
decided by whether type is involved**, not by how it looks:

| Use                                          | Token                                   |
| -------------------------------------------- | --------------------------------------- |
| Keylines, rules, dots, borders, the wordmark | `--color-moss` / `--color-clay`         |
| The accent as text on a light surface        | `--color-moss-ink` / `--color-clay-ink` |
| A fill sitting under white text (`.btn`)     | `--color-*-ink`                         |

The last row is the one that surprises people: a moss button is the same contrast pair
upside down, so it takes the ink too. Both inks are the full-strength hue scaled toward
black, so the hue is unchanged and the two strengths read as one family.

Two guards keep this from drifting: Stylelint refuses the full-strength accents as a
`color` value, and `test/contrast.test.ts` computes the ratios from `tokens.css` — so
changing a _surface_ (deepening sand, say) fails the build rather than quietly eating
every accent's margin.

**The binding surface is `sand`**, not paper — it's the darkest opaque band and the
default tone for `Band`, `Split`, `QuoteCarousel` and `PageHero`.

### Typography scale

Two families, one fluid modular scale. Don't invent ad-hoc `clamp()` sizes.

| Token            | Value                                           |
| ---------------- | ----------------------------------------------- |
| `--text-2xs`     | `0.75rem` — micro-labels: tags, chips, legal    |
| `--text-xs`      | `0.8rem` — small captions, cadence labels       |
| `--text-sm`      | `0.875rem` — eyebrows, small buttons            |
| `--text-ui`      | `0.95rem` — nav, footer, card meta              |
| `--text-base`    | `1rem`                                          |
| `--text-md`      | `clamp(1.05rem, …, 1.2rem)` — body default      |
| `--text-lg`      | `clamp(1.2rem, …, 1.45rem)` — lede              |
| `--text-xl`      | `clamp(1.45rem, …, 1.95rem)` — h3               |
| `--text-2xl`     | `clamp(1.85rem, …, 2.6rem)` — h2                |
| `--text-3xl`     | `clamp(2.3rem, …, 3.4rem)` — h1                 |
| `--text-display` | `clamp(2.6rem, …, 4.75rem)` — hero / `.display` |

The small end is **fixed on purpose**: interface chrome shouldn't grow with the viewport
the way headlines do. `--text-ui` sits between `sm` and `base` and is not part of the
content ramp.

Line-heights: `--leading-tight 1.12`, `--leading-normal 1.6`, `--leading-relaxed 1.72`.
Tracking: `--tracking-tight -0.02em`, `--tracking-wide 0.06em`.

#### The `--serif-*` optical-size system

The most distinctive decision in the system, and the easiest to undo by accident.

Fraunces is variable on **optical size** (`opsz` 9–144), **SOFT** (terminal rounding,
0–100) and **WONK** (its quirky alternates, 0/1). Rather than one setting everywhere,
`opsz` is **tied to the rendered size** — large type gets the high-contrast display cut,
small headings stay calm — the way a metal type family was drawn fresh at each size.

| Token             | Setting                          | Applied to        |
| ----------------- | -------------------------------- | ----------------- |
| `--serif-display` | `'opsz' 84, 'SOFT' 30, 'WONK' 1` | Hero / `.display` |
| `--serif-h1`      | `'opsz' 72, 'SOFT' 30, 'WONK' 1` | `h1`              |
| `--serif-h2`      | `'opsz' 72, 'SOFT' 30, 'WONK' 0` | `h2`              |
| `--serif-h3`      | `'opsz' 48, 'SOFT' 30, 'WONK' 0` | `h3`              |
| `--serif-h4`      | `'opsz' 36, 'SOFT' 30, 'WONK' 0` | `h4`              |

**WONK is spent only on the largest display type**, so the personality lands once,
loudly, rather than on every heading. SOFT stays at 30 throughout — 100 reads noticeably
heavier. If a new heading style needs Fraunces, use one of these tokens; don't write
`font-variation-settings` by hand.

Font stacks come from the Astro Fonts API (with metric-matched fallbacks) as
`--font-fraunces` / `--font-instrument-sans`; see the `fonts` config in `astro.config.mjs`.

### Spacing

`--space-section` (`clamp(3.25rem, 6vw, 4rem)`) is the rhythm between major page
sections. It grows from 52px on a phone to a fixed 64px from about 1070px wide, and holds
there: a cap tied to the viewport stranded short text blocks between bands of empty space
on wide screens; `--gutter` (`clamp(1.25rem, 4vw, 2.5rem)`) is the page edge inset.

Ramp: `--space-xs .5` · `--space-sm .75` · `--space-md 1.25` · `--space-lg 1.5` ·
`--space-xl 3` · `--space-2xl 4.5` · `--space-3xl 6` (rem). Gaps of 0.5rem and up take a
token; optical nudges below that stay literal.

Card insets come in two densities, `--pad-card` and `--pad-card-roomy`; a component says
which it is rather than writing its own `clamp()`.

### Reading measures and layout widths

**Three measures, and only three.** Pick by what the text is doing, not by what looks
right in one component — a fourth value added by eye is how a site ends up with eight of
them and no two columns aligned.

| Token              | Value                         | Use                                                 |
| ------------------ | ----------------------------- | --------------------------------------------------- |
| `--measure`        | `65ch`                        | Long-form prose: body copy, bios, letters           |
| `--measure-narrow` | `38rem`                       | A column sitting beside something else              |
| `--measure-wide`   | `46rem`                       | Centred display text: hero, band intros, quotes     |
| `--width-content`  | `70rem`                       | Default content container (canvas)                  |
| `--width-column`   | `min(100% − 2·gutter, 70rem)` | The canvas column, for boxes outside the grid       |
| `--width-wide`     | `78rem`                       | Galleries / wide blocks (`.to-wide`)                |
| `--width-shell`    | `1120px`                      | The `main` shell; the header breakpoint is one less |

### Radii, shadows, surfaces, motion

- Radii: `--radius-sm 10px`, `--radius-soft 16px`, `--radius-lg 24px` (cards/panels),
  `--radius-pill 999px`.
- Shadows: `--shadow-sm` (cards at rest), `--shadow-md` (hover / panels),
  `--shadow-lg` (heroes / lifts). All are layered and low-contrast.
- Surfaces: `--surface-gradient-soft` (warm-white → stone), `--gradient-forest`
  (shared dark-panel gradient for hero / `band--forest` / `split--forest`, so they match).
- Text shadows over photos: `--shadow-text`, `--shadow-text-sm`.
- Stacking: `--z-header`, `--z-grain`, `--z-skip-link` — the skip link has to beat the grain.
- `--grain` — SVG fractal noise applied via `body::before`, fixed, multiply-blended,
  pointer-events none.
- Easing: `--ease-out` (most transitions), `--ease-spring` (playful lifts).
- **Durations: three, matched to how far a thing moves.** `--duration-fast .2s`
  (colour and small state changes), `--duration-mid .35s` (a panel frosting, a header
  settling), `--duration-slow .6s` (something crossing the screen). Reach for the
  nearest one — transitions that _nearly_ agree read as sloppier than ones that plainly
  differ.

---

## 4. Typography utilities

Decoupled from any wrapper — usable anywhere (`layout.css`).

| Class                        | Effect                                                               |
| ---------------------------- | -------------------------------------------------------------------- |
| `.eyebrow`                   | Small uppercase moss-ink label; the standard kicker above a heading. |
| `.display`                   | `--text-display`, tight tracking — big page/section titles.          |
| `.subhead`                   | Fraunces italic, clay-ink — secondary line under a title.            |
| `.lede` / `.text-body-large` | `--text-lg` intro paragraph (`.lede` also dims to ink-soft).         |
| `.measure`                   | Cap width at `--measure`.                                            |
| `.page-intro`                | Calm, photo-less page header (see `PageIntro`, §7).                  |

Headings (`h1`–`h4`) are Fraunces 700 with the matching `--serif-*` token,
`text-wrap: balance`, and the scale sizes above. Body is Instrument Sans at
`--text-md` / `--leading-normal`. `<p>` uses `text-wrap: pretty`.

A typical header:

```html
<p class="eyebrow">For Our Neighbors</p>
<h1 class="display">Serve</h1>
<p class="subhead">Ways to help — nearby and on Sundays</p>
<p class="lede">If you’re looking for a way to help…</p>
```

---

## 5. Layout system

### App shell

`.site-main` is centred at `--width-shell`. **There is one column edge on every page:** the
canvas's content column. The header's wordmark and CTA, the hero's copy, every band's
interior, the headings of wide blocks and the footer all sit on it, via `--width-column`
(the same `min(100% − 2·gutter, --width-content)` the canvas uses). A new full-bleed thing
that re-contains its content takes `width: var(--width-column)` with no inline padding:
`max-width` plus a gutter of padding insets it by the gutter, and it ends up 40px off
every edge around it. `html` has `overflow-x: clip` so full-bleed (`100vw`) sections never produce a horizontal
scrollbar — **`clip`, not `hidden`, so `position: sticky` still works.**

### `.canvas` — the one layout system

A single CSS grid that breaks out of the shell to span the viewport, then lays its
children in a centred column. Every page is built on it, 404 included. **There is no
second layout system, and there shouldn't be.**

```html
<div class="canvas">
  <Split class="to-full" … />
  <!-- bleeds edge to edge -->
  <section class="section">…</section>
  <!-- sits in the content column -->
  <MomentsSection class="to-wide" … />
  <!-- wider gallery track -->
</div>
```

- Children default to the **content column** (`--width-content`, gutter both sides).
- `.to-full` → spans the **full viewport width** (heroes, bands, splits).
- `.to-wide` → centred, capped at `--width-wide` (galleries).
- Vertical rhythm comes entirely from the grid's `row-gap: var(--space-section)` —
  **not** sibling margins. That's what makes any component work as a direct child
  regardless of order, and it's the property to protect when adding one.
- **The one exception: two `.to-full` children in a row meet edge to edge.** The row-gap
  between them would show as a strip of page background, and the page would read as
  striped rather than banded. Their alternating tones are the separation, so put two
  full-bleed sections next to each other only if their tones differ.
- The page ends one `--space-section` above the footer (the footer's top margin), so the
  rhythm runs on into it; a flush band closes the gap to zero.
- **Wide blocks keep their heading on the column.** A `.to-wide` gallery's photos take the
  wider track, but its heading sits on the content column's edge.

**Never wrap a block.** Every rule above is written as a direct child — `.canvas > *`,
`.canvas > .to-full`, `.canvas:has(> .band--flush)` — so one element between `.canvas` and a
block drops it out of all of them: a full-bleed hero renders inset, a flush closing band
reopens the gap above the footer. Nothing errors, no build fails, and every automated check
still passes; it just looks wrong. If a block needs an attribute (an editor marker, an
analytics hook), put it **on** the block, passing it through as a prop where the root is a
shared component. This has bitten us once, on all 20 CMS pages at the same time.

### Bands

Full-bleed coloured sections with re-contained inner content. Prefer the **`<Band>`**
component (§7) over hand-writing the markup.

```html
<section class="band band--forest to-full">
  <div class="band__inner">…</div>
</section>
```

Tones: `band--forest` (dark gradient, light text — headings forced white), `band--sand`,
`band--paper`. Modifiers:

- `band--centered` — caps the inner column at `--measure-wide` and centres the text
  (closing CTAs, pull-quotes).
- `band--wash` — an opt-in, barely-there ember radial for depth in a light band. Layers
  _over_ the band's existing fill, so it composes with a tone rather than replacing it.
- `band--flush` — closes a page flush against the dark footer.

`band--flush` removes the trailing stone gap with **no per-page CSS**: global `:has()`
rules zero the footer's top margin whenever one is present. A flush forest band also
fades toward `--color-forest-deep` over its lower half, so its bright corner doesn't sit
against the footer as a lit block. Use it
only on a page's **last** band.

Any page whose final element is a tinted full-bleed band **must** close flush; pages
ending on a content-width gallery or plain text already meet the page background.

---

## 6. Motion

Motion is deliberately sparse and always optional. Three systems, all in
`animations.css` except the hero's inline arming script.

### Scroll reveals

Reveals are **scroll-driven CSS animations** (`animation-timeline: view()`): a section
rises in as it enters the viewport, and reverses if you scroll back up past it. There's
no script. Where scroll timelines aren't supported, or under reduced motion, the rules
don't apply and content renders normally, so nothing is ever hidden waiting on JS. The
animation fills `backwards` only, so once a section has entered nothing from it persists.

- A section opts in with `data-reveal`.
- A grid or list opts into the staggered variant with `reveal-staggered`: each child
  starts a little later in the entry than the one before, up to the eighth (where
  `sibling-index()` is supported; elsewhere they rise together).
- `reveal-off` on `<html>` switches every reveal off, for full-page screenshots.

### The hero entrance

`.hero-enter` is added by an `is:inline` script that runs **synchronously, before the
hero paints** — a normal hoisted `<script>` would run too late and the content would
flash visible-then-hidden. Children rise in sequence; the primary button gets a gentle
`--ease-spring` settle, so the personality lands once.

### Reduced motion

Every animation has a `prefers-reduced-motion: reduce` path, and `animations.css` ends
with a belt-and-suspenders block that un-hides anything armed. **When adding motion,
add the reduced-motion case in the same change** — the guarantee here is that the site
is fully usable and fully visible without any animation at all.

---

## 7. Components

Props reflect each component's actual `Props` type.

### Page-level

| Component           | What it is                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`Hero`**          | Full-bleed cinematic header. Takes `images: {image, alt}[]` — a cross-fading, blurred, slowly drifting stack behind the headline — plus `title`, `eyebrow?`, `subhead?` and a slot for the call to action. (A `video?` path exists but no CMS field feeds it yet.) Content anchors bottom-left under a forest scrim.                                                         |
| **`Split`**         | **The workhorse.** Asymmetric portrait photo + text; photo bleeds to the viewport edge as `.to-full`. Props: `image?` (resolved `ImageMetadata`), `alt?`, `reverse?`, `tone?` (`paper`/`sand`/`forest`), `eyebrow?`, `heading?`, `class?`, `reveal?`. For a photo-led page hero, omit `heading` and put an `<h1 class="display">` in the slot. Stacks to one column ≤ 860px. |
| **`Band`**          | Full-bleed coloured section (§5). Props: `tone?` (`sand` default), `flush?`, `centered?`, `eyebrow?`, `heading?`, `class?`, `reveal?`.                                                                                                                                                                                                                                       |
| **`PageIntro`**     | Calm, photo-less reading-page header: eyebrow, `display` h1, optional italic subhead, slot.                                                                                                                                                                                                                                                                                  |
| **`SectionHeader`** | The recurring eyebrow-over-heading pair, always an `h2`. No styling of its own. Props: `eyebrow?`, `heading?`.                                                                                                                                                                                                                                                               |

### Content

| Component                          | What it is                                                                                                                                                                                                            |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`MomentsSection`**               | Portrait gallery: 3-up (2-up on mobile) grid of 4:5 tiles with an editorial stagger and hover zoom. Props: `images: {image, alt}[]` (the page owns selection and order), `heading?`, `eyebrow?`, `class?`, `reveal?`. |
| **`CardRow`**                      | A row of titled cards with body copy and an optional link. The CMS `CardRow` block maps here.                                                                                                                         |
| **`LinkCardSection`**              | A grid of navigational `.link-card` tiles (title + meta).                                                                                                                                                             |
| **`AccentList`**                   | Point cards with a moss left accent, behind the Beliefs tenets and Covenant emphases. Props: `items: {title, body}[]`, `columns?` (2 default \| 3). Renders a `<ul>` — use for sets of points, not ordered sequences. |
| **`Roadmap`**                      | A numbered step sequence with moss markers. The ordered counterpart to `AccentList`.                                                                                                                                  |
| **`Callout`**                      | A bordered aside panel — sand fill, moss left accent — for a single point of emphasis or reassurance.                                                                                                                 |
| **`Letter`**                       | The long-form letter layout (Pastor's Letter).                                                                                                                                                                        |
| **`QuoteCarousel`**                | A rotating set of `.story-quote` cards, with a pause/play button. Pauses on hover and focus too.                                                                                                                      |
| **`YouthMoments`**                 | The youth photo-and-caption band.                                                                                                                                                                                     |
| **`EventsBoard`** / **`EventRow`** | "What's On": featured grid, weekly list, rhythms. See [events.md](./events.md).                                                                                                                                       |
| **`Photo`**                        | See §9.                                                                                                                                                                                                               |

### The block layer

Two folders hold thin wrappers that expose the components above to the CMS, adapting its
flat props to each component's real shape. They are **not** a second component system —
each one delegates.

`src/components/blocks/tina/` holds the six blocks with prose inside them (`Section`,
`Split`, `Callout`, `Closing`, `Aside`, `Letter`), whose prose arrives as a `body` rich-text
tree and is rendered by `TinaChildren`. `src/components/blocks/mdx/` holds eleven of the
twelve self-closing ones, which take plain props. Where no adaptation is needed at all the
CMS key maps straight to the component — only `Roadmap` does. `registry.ts` is the map.

`PageHero` is the one that isn't a pass-through: it renders every CMS page's `hero`
frontmatter as a reversed sand `Split`, guaranteeing a consistent page opener. See
[cms.md](./cms.md) and [development.md](./development.md#cms-built-pages).

### Cards

One surface recipe — paper fill, hairline border, `--radius-lg`, `--shadow-sm`, lift on
hover — shared by `.card`, `.link-card`, `.story-quote`, `.accent-card`, `.moment-card`
and `.service-card`. `card-grid` is `repeat(auto-fit, minmax(240px, 1fr))`.

**Link cards lift on hover; static `div.card` do not.**

> The events surfaces (`.event-card`, `.rhythm`, `.event-row`) use `--radius-soft`
> and a different fill — a visibly older card look that predates the current system. New
> work should use the shared recipe.

### Buttons

Three tones and one size modifier, and that is the whole system:

| Class         | Use                                                                                     |
| ------------- | --------------------------------------------------------------------------------------- |
| `.btn`        | Moss-ink fill, white text — the page's primary action.                                  |
| `.btn--ghost` | Outlined — a secondary action beside a primary one.                                     |
| `.btn--quiet` | Stone fill — a repeated, low-emphasis action that shouldn't shout 40 times down a list. |
| `.btn--sm`    | Smaller, for dense contexts: the header, table rows.                                    |

**Compose from these rather than hand-rolling a pill.** Per-component button classes
should carry layout only (margins, block display), never appearance — padding, border
weight and shadow are the things that drift first, and a set of nearly-matching buttons
is the most visible kind of inconsistency.

On dark surfaces (`.hero`, `.band--forest`, `.split--forest`) the primary `.btn`
automatically flips to a light fill so it doesn't read green-on-green.

### Other primitives

- `.section-callout` — a sand panel with a moss left accent for asides.
- `.media` / `.media__frame` / `.media__img` / `.media__caption` — framed photo and
  figure primitives.
- `.tag` (`utilities.css`) — a non-interactive label, such as an event's category.
- `.leader-grid` / `.leader-card` (`pages.css`) — the leadership roster.

---

## 8. Header & footer

- **Header** (`nav.css`) — wordmark (a green image mask) + nav links + a "Plan a Visit"
  CTA, framing the content column: the wordmark on its left edge, the CTA on its right.
  Collapses to a hamburger ≤ 1119px. The drawer is the link list as a native
  `popover` opened by `popovertarget`, so it works without script and the browser
  supplies Escape, tap-outside dismissal and `aria-expanded`; it hangs off the header's
  bottom edge by anchor positioning. The bar is transparent at the top; a scroll
  listener adds `.is-scrolled` to frost it (translucent stone + `backdrop-filter`),
  tighten its padding, and add a hairline. A masked, blurred `::after` skirt lets content
  dissolve under it rather than meeting a hard edge.

  On pages with a hero the header is **fixed and overlays it** (driven by
  `body:has(.hero)`), and its links, wordmark and hamburger repaint white until the page
  scrolls — which is what makes the hero read full-bleed to the top of the viewport.

- **Site banner** (`SiteBanner.astro`, styles in `nav.css`) — a full-width strip as the
  header's first row, so it rides the fixed bar over the hero and is always above the
  fold. Two variants. The site notice, `clay-ink`, appears on every page while it's
  switched on in the CMS. "Live now", `moss-ink` with a pulsing dot (still under reduced
  motion), appears on the homepage during the Sunday livestream. Both are solid ink fills
  under white type, not the bar's frost, so they stay legible over any frame of the hero.
  While one shows, it takes the safe-area inset from the header, and the hero grows by
  `--hero-banner-room` so its bottom-aligned copy keeps clear of the taller bar. See
  [cms.md](./cms.md#site-notice).

- **Footer** (`footer.css`) — full-bleed forest panel on a faint grid texture: a sitemap
  of four link columns above a hairline, then church info, social links and the copyright
  line. At ≤ 860px the panel stacks and the sitemap drops to two columns. A closing
  `band--forest` flows flush into it (see `band--flush`, §5).

  Each column heading is itself the link to that hub, so the hub isn't listed twice. The
  sitemap is the persistent path to every page below a hub. The primary nav is capped
  at eight items on purpose, so pages like `/about/leadership/` or `/neighbors/care/` are
  otherwise reachable only from their hub — land on one from search and there's no way
  across. Keep its columns aligned with the nav's sections; if a new page has no footer
  column it belongs in, that's a signal about the IA, not a reason to skip the link.

- **Slim chrome** (`BaseLayout chrome="slim"`, styles in `base.css`) — for a page
  someone opens on a phone from a tag in the building, where the content is the whole
  point: the wordmark linking home, and a short footer (name, service time, address, a
  link to the full site), both on the page's own ground and in the content's narrow
  column. No nav and no script. The full header, footer and scroll-reveal each carry
  their own script inside their component (`src/components/chrome/`), so a slim page
  ships none of them. Two places use it: `/links/`, and the webmaster's manual at
  `/webmaster/`, which is for editors rather than newcomers and carries its own contents
  list. It isn't a way to make any page look cleaner — a page without the nav is a page a
  newcomer can't navigate away from.

---

## 9. Photography & the image system

**Favour portrait (4:5 or taller); avoid landscape crops.** Render every photo through
**`<Photo>`** (`image`, `alt?`, `class?`, `widths?`, `sizes?`, `loading?`,
`fetchpriority?`), which emits responsive WebP with intrinsic dimensions and renders
nothing without an image. A decorative image needs **both** `alt=""` and
`aria-hidden="true"`.

Where photos live, the photo catalog and how `alt` is resolved are in
[development.md](./development.md#the-image-system); how editors choose and describe
photos is in [the manual](./manual/add-a-photo.md).

---

## 10. Conventions & gotchas

- **Internal links** use `withBase()`; links an editor might make external use
  `resolveHref()` (`src/lib/url.ts`).
- **No `:global()`.** It's Astro syntax, and every rule lives in a plain `.css` file, where
  the browser drops the whole rule silently. A rule that needs to reach the `<img>` inside
  `<Photo>` is just a normal selector. Stylelint and `test/styles.test.ts` both catch it.
- **Prose-link `:where()` rule.** In-content links default to moss-ink via
  `:where(.site-main a:not(.link-card):not(.card))`. The `:visited` and `:hover` variants
  are written **inside** the `:where()` so they stay at zero specificity — otherwise
  `:visited` would tie `.btn` and, being later in the cascade, repaint visited buttons
  moss-on-moss. Keep any new link-state rule inside the `:where()`.
- **Full-bleed math.** `width: 100vw; margin-inline: calc(50% - 50vw)` breaks an element
  out of the shell; `html { overflow-x: clip }` absorbs the scrollbar delta.
- **Reference tokens, not literals.** Enforced by Stylelint for colour, font-size and
  border-radius. If a value genuinely has no token, add one and say what it's for.

---

## 11. Deliberate omissions

Recorded so they read as decisions rather than gaps.

- **No dark mode, and this is a real decision.** The identity is warm paper/sand/forest
  banding with photography carrying the page. The token set has no dark counterparts, and
  every on-dark override is written as a descendant of `.hero` / `.band--forest` rather
  than as a surface variable — so dark mode would mean rewriting the colour layer, and
  the result would fight the design. The audience benefit is near zero. Don't add it
  without revisiting the whole colour architecture.
- **No container queries.** Component breakpoints are ad-hoc viewport media queries, and
  there are more distinct values than there should be.
- **No `oklch` / `color-mix`.** All colour is `rgb()`, which is why tints are written as
  literal `rgba()` rather than derived.
- **No `<ClientRouter />`.** Adding it means auditing the hand-written scripts for
  `astro:page-load` first.

---

## 12. Building a page (recipe)

A photo-led section page:

```astro
---
// Components take a resolved image, not a filename.
const photo = async (file: string) => (await imageFromRef(`/assets/images/${file}`)?.())?.default
const opener = await photo('…')
const second = await photo('…')
const moments = [{ image: await photo('…'), alt: '…' }]
---

<BaseLayout title="…" description="…">
  <div class="canvas">
    <!-- Opener: portrait photo + title -->
    <Split class="to-full" image={opener} alt="…" tone="sand" reverse eyebrow="…">
      <h1 class="display">Page Title</h1>
      <p class="lede">…</p>
    </Split>

    <!-- Content in the centred column -->
    <section class="section">
      <SectionHeader eyebrow="…" heading="…" />
      <p class="measure">…</p>
      <div class="card-grid">…</div>
    </section>

    <!-- A reassurance aside -->
    <Callout>…</Callout>

    <!-- A second photo beat -->
    <Split class="to-full" image={second} alt="…" tone="paper" heading="…">
      …
    </Split>

    <!-- A gallery -->
    <MomentsSection eyebrow="Life together" images={moments} class="to-wide" />

    <!-- Closing CTA, flush into the footer -->
    <Band tone="forest" flush centered heading="Come this Sunday">
      <a class="btn" href={withBase('visit/')}>
        Plan a Visit
      </a>
    </Band>
  </div>
</BaseLayout>
```

Most pages shouldn't be hand-written at all — they belong in the CMS as MDX. See
[cms.md](./cms.md) for the block palette and which block to reach for.

---

## 13. Theme experiments (hidden)

Alternative looks can be shown on the live site without building another one. A
visitor who arrives with `?theme=…` gets the experiment; nobody else sees a trace of
it. There's no badge or toggle, and the page markup doesn't change.

| URL                        | What it shows                                                                   |
| -------------------------- | ------------------------------------------------------------------------------- |
| `/?theme=slate`            | `#48536A` as the brand colour, with a slate-navy and brass palette              |
| `/?theme=dusk`             | Slate's palette with the blue leaned toward indigo (`#4E5A80`)                  |
| `/?theme=bluefooter`       | The page stays green; only the footer panel turns Dusk blue                     |
| `/?theme=slateclose`       | The closing "Come this Sunday" band in Slate blue, fading into the green footer |
| `/?theme=montserrat`       | Montserrat for headings in place of Fraunces                                    |
| `/?theme=slate+montserrat` | Any two combine                                                                 |
| `/?theme=off`              | Back to the default                                                             |

The choice lasts for the browser tab (`sessionStorage`), so it survives clicking
around the site and ends when the tab closes.

How it works:

- An inline script at the top of `<head>` in `BaseLayout.astro` reads the parameter
  and sets `<html data-theme="…">` before first paint.
- `src/styles/themes.css` holds one `:root[data-theme~='…']` block per experiment.
  Each block only redefines tokens, so no component knows the experiment exists.
- Montserrat comes from the Astro Fonts API like the other faces, but it isn't
  preloaded. The browser only fetches it when a heading actually uses it.
- `test/contrast.test.ts` runs the AA checks against the Slate and Dusk blocks as well.
- `slateclose` scopes its overrides to `.band--flush` and feeds a `--footer-fade` token
  to the footer's background layers (`footer.css`), which is `none` unless it's set.
- `bluefooter` scopes its token overrides to `.site-footer`, so it only recolours the
  footer and stacks with the page-wide themes.

**Removing it:** delete `themes.css` and its `@import` in `global.css`, the script in
`BaseLayout.astro`, the Montserrat entry in `astro.config.mjs` along with its `<Font>`
tag and npm package, the themed loop in `contrast.test.ts`, and this section.
**Adopting an experiment** means moving its values into `tokens.css`, then removing
the rest the same way.
