---
name: Postcard & Recipe Diary
description: A magical personal diary on a walnut desk, holding postcards home and a kitchen of recipes.
colors:
  ink: "#3a2e28"
  pencil: "#6b5d53"
  paper: "#fbf5e8"
  rule: "#ddd0b8"
  desk-walnut: "#3a271c"
  cloth: "#2f4a3a"
  cloth-deep: "#1f3428"
  brass: "#c9a45c"
  seal: "#9e2f2a"
  peach: "#f2a582"
  sage: "#a3c492"
  sky: "#9fcbe3"
  butter: "#f4d77b"
  onway: "#2c6a8e"
  arrived: "#3b7442"
  lost: "#ab3328"
typography:
  display:
    fontFamily: "Homemade Apple, Segoe Script, cursive"
    fontSize: "clamp(1.4rem, 6vw, 2.6rem)"
    fontWeight: 400
    lineHeight: 1.6
  title:
    fontFamily: "Kalam, Segoe Print, Bradley Hand, cursive"
    fontSize: "1.2rem"
    fontWeight: 700
  body:
    fontFamily: "Kalam, Segoe Print, Bradley Hand, cursive"
    fontSize: "1.075rem"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Special Elite, Courier New, monospace"
    fontSize: "0.74rem"
    fontWeight: 400
    letterSpacing: "0.07em"
rounded:
  page: "3px"
  fore-edge: "10px"
  cover: "14px"
spacing:
  tap: "44px"
  flow-x: "1.05rem"
  entry-gap: "1.6rem"
components:
  seal:
    backgroundColor: "{colors.seal}"
    textColor: "#f6cdbf"
    size: "66px"
  button-primary:
    backgroundColor: "{colors.seal}"
    textColor: "#fff5ee"
    height: "{spacing.tap}"
    padding: "0.4rem 1rem"
  button-paper:
    backgroundColor: "#fffdf7"
    textColor: "{colors.ink}"
    height: "{spacing.tap}"
  input-line:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "0"
  ingredient-label:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    width: "88px"
  ingredient-label-active:
    backgroundColor: "{colors.butter}"
---

# Design System: Postcard & Recipe Diary

## Overview

**Creative North Star: "The Book on the Desk"**

The app is one physical diary lying on dark walnut: green bookcloth with brass, warm grained paper inside, and scrapbook collage (washi tape, paper clips, postmarks, stamps) used sparingly. Navigation is the book itself: the lock opens the cover, a 3D page turn moves between the Recipes (left) and Postcards (right) pages, and the kitchen is reached through a stove of four burners that lead to four table tops.

Every illustration is inline SVG drawn in code (art.js) in a single hand-inked watercolour style; no raster artwork ships beyond the PWA icons, so there is no raster provenance to record. Data stays plain inside the charm: journal entries, the recipe book and the forms are quick to read and edit on a phone.

**Key Characteristics:**
- Materials, not panels: walnut, bookcloth, laid paper, kraft, washi, wax.
- One pen: sepia ink lines at one width through the `#ink` wobble filter; colour comes as watercolour washes through `#wash`.
- Three written voices: handwriting, typewriter, cursive.
- Gentle, lively motion that disappears entirely under reduced motion.

## Colors

Warm sepia neutrals on paper, a deep green-and-brass binding, one wax-red accent, and five light watercolour washes.

### Primary
- **Wax Seal Red** (seal): the only action colour. The add seal, primary dialog buttons, the bookmark ribbon, focus outlines and `accent-color`.

### Secondary
- **Bottle-Green Bookcloth** (cloth, cloth-deep): the cover and the binding that frames every open spread.
- **Cover Brass** (brass): corners, lock, nameplate rim, cover tooling, seigaiha tape.

### Tertiary
- **Watercolour Washes** (peach, sage, sky, butter): illustration fills, washi tape, wavy underlines (peach), highlighter and selection (butter).
- **Postmark Inks** (onway, arrived, lost): only on the round postmark that states a postcard's journey.

### Neutral
- **Sepia Ink** (ink): text and every drawn line.
- **Pencil** (pencil): secondary text, dates, captions, quiet links.
- **Laid Paper** (paper): every page, label, dialog and form.
- **Ruled Line** (rule): notebook rules, dashed dividers.
- **Walnut Desk** (desk-walnut): the ground behind the book.

### Named Rules
**The One Wax Rule.** Seal red marks the thing you do (add, save, open, the ribbon), never decoration.
**The Washes Are Light Rule.** Peach, sage, sky and butter are fills and highlights; text is always ink or pencil on paper.

## Typography

**Display Font:** Homemade Apple (with Segoe Script)
**Body Font:** Kalam (with Segoe Print, Bradley Hand)
**Label/Mono Font:** Special Elite (with Courier New)

**Character:** The owner's handwriting carries content, a typewriter stamps facts, and a looping cursive titles chapters. All three are self-hosted woff2 in fonts/.

### Hierarchy
- **Display** (Homemade Apple 400, clamp(1.4rem, 6vw, 2.6rem), 1.6): cover title, page labels "Recipes"/"Postcards", journal title, kitchen title, recipe book title, dialog titles. Tilted 1.5 to 5 degrees.
- **Title** (Kalam 700, 1.1 to 1.3rem): chapter headings with a peach wavy underline, recipe section heads, dish-tree nodes, burner tags.
- **Body** (Kalam 400, 1.075rem, 1.45): notes, names, ingredients, every input value.
- **Label** (Special Elite 400, 0.62 to 0.85rem, 0.04 to 0.14em, uppercase on form labels): dates, datelines, postmarks, stamp text, nameplate and form labels, counts.

### Named Rules
**The Three Voices Rule.** Handwriting for what the owner wrote, typewriter for dates and facts, cursive only for titles. Never cursive for data or inputs.

## Layout

Phone first. The signed-out cover is centred and sized to fit about 80dvh (width min(88vw, 420px, 80dvh at 3:4.15)). The open spread is two equal pages, min(96vw, 1060px) by min(82dvh, 740px), each a size container. The postcards journal is one page on phones and a two-column, two-page spread at 900px and up (120px gutter with a centre crease). Journal entries rotate through four asymmetric layouts (photo left, photo right, full-width offset, photo right with tall margin) so consecutive pages never repeat. The stove is sized to the first screen (min(94vw, 560px, (100dvh - 12rem) at 300:330)). On a kitchen table the recipe book is centred; on phones the dish index fills the table (min 55dvh) and a dish's ingredients run in one scrolling row along the table edge, on desktop they lie scattered in two columns either side of the book (200px | book | 200px). Touch targets are at least 44px; the seal and dialog actions respect safe-area insets. Breakpoints: 640px (form grid), 900px (spreads and table layout).

## Elevation & Depth

Depth is physical: objects lying on objects. Soft drop shadows lift paper off the desk, stacked 1 to 3px offset bands in paper tones show page edges, and inset gradients shade the gutter. There are no hard dark offset shadows.

### Shadow Vocabulary
- **Lying on the desk** (`0 22px 34px -12px #000b`): books, recipe book, cover.
- **Page stack** (`3px 3px 0 #ece2cd, 6px 6px 0 #e0d4bb`): the visible edge of the pages under a page.
- **Gutter** (`inset 26px 0 26px -18px #5a3e2a70`): the inner edge of each page.
- **Pasted item** (`0 8px 14px -8px #3a2e2899`): photos, stickies, snapshots on a page.
- **Prop on the table** (`drop-shadow(0 8px 6px #0000004d)`): SVG props, cookware, ingredients.

### Named Rules
**The Paper Edge Rule.** Offset bands are only ever paper tones under a page, never ink-dark.

## Shapes

Paper is nearly square (3px), the fore-edge is rounded (10px), the cover softer still (5px 14px 14px 5px). Collage shapes come from masks: zigzag-torn ends on washi tape and tags, perforated edges on stamps, a grunge mask on postmarks, a notched ribbon. Hand-drawn controls use uneven radii (dialog buttons `255px 15px 225px 15px / 15px 225px 15px 255px`, the seal `47% 53% 50% 50% / 52% 46% 54% 48%`). The nameplate is a true oval (`50% / 42%`). Inputs have no box, only an underline.

## Components

### Closed book (sign in)
Green cloth cover with grain and weave, brass corners, a tooled brass inner border and the cursive title in brass. An oval brass-rimmed paper nameplate holds the Name and Code lines. A leather strap crosses the fore-edge with the brass lock on it; the lock is the submit button, labelled "Open". Wrong code shakes the lock; success springs the shackle, slides the strap away and swings the cover open (rotateY -165deg).

### Spread
Two paper pages inside a cloth-deep binding, typewriter dateline at the top. The red ribbon bookmark at the bottom edge signs out.

### Portal stamps
Left page: the steaming-pot stamp top-right, a hand-drawn arrow curving to the left edge, cursive "Recipes". Right page: the postage stamp lower-left, an arrow to the right edge, cursive "Postcards", a faint postmark and airmail tape. Stamps are perforated white paper that sway gently and lift 6px on hover or focus. Tapping turns the page toward that side.

### Journal entries
A paper snap (7px white border, tilted by `--tilt`) with an optional second photo tucked over its corner, handwritten "to" line, note, typewriter dates and a round postmark (On its way / Arrived with days travelled / Lost as a rectangular stamp). Washi tape or a paper clip pins each entry; small margin doodles drift. The whole entry is one button that opens it for editing. Chapters per month carry a peach wavy underline; a butter sticky note shows the count.

### Piles and name tabs
Safely-home postcards appear as one journal entry per person, in the same four asymmetric layouts as other entries, but the photo is a pile: up to three cards, newest on top, each lower card offset 9px and turned. Words give the latest note, the count home and an "on average" postmark. The main page shows the four most recent people (right-hand column on wide screens); everyone else is reached through pastel name tabs (Kalam reading across, five names plus "+N") stuck on the page's right edge under the flags and clips. Tabs open an address-book list; a name opens that person's own journal page.

### Real-book details
Photos are fixed with washi tape, a paper clip or four dark photo corners. After every journal entry the margin gets either a pencil note in Homemade Apple ("i miss home ♡", "miss mama's cooking", "wish you were here", …) or a pencil sketch (house, envelope, tea, plane with a moving dotted trail, mailbox, sun and palm, heart, stamp), alternating sides. A dashed stitch line runs down the gutter. A gold bookmark ribbon hangs over the top of every book (spread, journal, kitchen, recipe notebook) and sways gently.

### Around the book (900px and up)
Phones show only the book; wide screens show what lies around it, fixed to the viewport and tucked partly under the book. First page: a mug of tea with steam, a pencil, loose paper and a sticky note. Postcards: a quill with an ink spill dripping by its nib, an ink bottle, ruled loose paper and three sticky notes on the walnut desk. Kitchen: a gingham napkin, three tasting spoons with sauce, sauce smudges, and flour drifting over the book's edges.

### Stove and sweet table
The kitchen is an open diary on the terrazzo counter, and the drawings fill the pages. Left page: the stove, multiplied into the paper; from 900px the full four-plate stove with Main (big pot) top left and Appetizers (oil pan) bottom right, on phones a two-plate hob with Main above Appetizers. Right page: a sketched wooden table top seen from above. Desserts take the top half: a mixing bowl with a whisk in it, a stand mixer, and a deliberate mess of flour, batter drips, chocolate chips, sprinkles and eggshell. Drinks take the bottom half: a big jar with ice, lemon and a ladle, a drinks dispenser and two cups. The pieces are separate SVGs laid out per screen size. On arrival the cookware is set down plate by plate and the table pieces one by one, then tags, notes and stickers appear.

### Tables
Each category is its own top-view surface: butcher block (Main), marble with flour (Dessert), mint café tile (Drinks), rattan with banana leaf (Appetizer), each with its own oversized props bleeding off the edges. A taped paper title names the table.

### Recipe book
A single paper page bound in brown leather on its left edge with a pink margin line. The index lists dishes with photo thumbnails, dot leaders and part counts. A dish shows its photo, a cookbook dish tree (the dish as a typewriter root, one inked branch per part, each part a highlighted handwritten node) and per-part tabular recipes: a pencil-ruled table with solid ink border, dashed inner rules, ingredients as rows and actions as merged columns. Ingredients around the book and table rows highlight each other in butter.

### Dialogs
The back of a postcard or a notebook page: paper with grain, cursive title, typewriter uppercase labels, underline-only inputs in Kalam with a butter focus line, ruled textareas, a sticky action bar with a dashed top rule. Buttons: seal red primary, paper secondary, wavy-underlined red text for delete. Photo slots are dashed pick areas that become framed snapshots. Recipe parts are index cards with hand-drawn step numbers.

### Seal
The fixed add button: a 66px irregular wax disc in seal red with an inner ring and a plus. Tilts on hover, presses on active. One per screen, bottom right.

### Page flags and clips
Translucent index flags read across and are stuck 12px onto the page's outer edge (the right: the spine is on the left); the book leaves a 50px margin there (64px at 900px and up) for the rest. Colours: pink back, green home, orange for the other section, and one per recipe table (peach main, yellow appetizer, lilac dessert, blue drinks). Flags are solid sticky-note paper, 38px tall. On phones everything runs down the right edge (60px margin) in one column: on the postcards the Names note on top and the name tabs at the bottom. At 900px and up the postcards' flags move to the left edge (64px margin), as their right edge holds the names: a butter "Names" note on top of the name tabs. Last in every flag column is a red notched ribbon flag, **close**, which turns back to the first page and closes the diary there. Table flags use the user's category words (main, appetizer, dessert, drinks). Back follows where you came from (a person's page goes back to the postcards page or the list of names). Below a gap, wooden pegs (groove between the jaws, steel spring at the outer end) do something with the page: search, print, manual; the manual peg is bigger. The rule they set: whatever is attached to the book is a control, whatever lies around it on the desk or counter is decoration. The old in-page back links stay in the markup but are hidden.

### The sword bookmark and the closed diary
A long silver sword after Tolkien's Andúril (seven stars between a crescent moon and a rayed sun on the blade, upswept guard, teardrop pommel; drawn from the book's description, not the film prop) hangs in the first page's gutter on a chain that runs up off the book; it is drawn half again as big as at first (its tip far down the page). Tapping it leans in: the book swells and blurs behind, and the blade grows out of the sword to fill the screen (guard running off both sides, steel down the middle, point at the end). The blade runs on well past the engraving (one and a half screens of bare steel, then a long point), so it feels long as you scroll. The diary's manual is engraved on the steel in Special Elite capitals cut into the metal, between the blade's sun, stars and moon. Back zooms out into the sword again. "The blade shall guide you" is pencilled on the right page with an arrow to it. The closed diary on the sign-in page wears the same things on its edges: three flags and two name tabs between the pages, two wooden pegs, the sword's handle above the top edge and a gold ribbon out of the bottom.

### Page lengths and folds
Every page is the first page's length (`--page-h`: 82svh, 460 to 740px) or a whole number of them, long enough for its writing and the flags on its edge (`fitPages`, refitted when a page grows). Each extra length is paper taped on below (two strips of tape across every crease; dark valley, light ridge, faint wrinkles). The book's cover (the wide journal's green board, the recipe books' brown spine) is only as long as the first page; the taped-on paper hangs below it.

### Page turns
`liftPage` copies the page you leave (the whole scene, clipped to that page) onto a leaf over the new page, which is already rendered underneath. The fold starts the moment you leave, while the next page is fetched: a longer page folds up one length at a time from the bottom (560ms each; lengths below the screen fold at once; under them is bare desk, the real page is clipped to its first length), rests 220ms, and only then is the next page drawn underneath. It then turns over its spine where it is (1000ms; it no longer slides down to the new page's top), and the new page's entrance animations are delayed until it is uncovered: forward to the left, back to the right. A one-page book (the recipe books, the journal on phones) going back instead brings the page before over from the left. The recipe books are top-bound spiral notepads (black wire coil through punched holes, kraft back board one page long): inside one, a page flips up over the spiral (rotateX around the top edge) and going back the page before comes down over it. When the next page has another shape than the one turning (left or width off by more than 8px, e.g. the kitchen spread to the phone journal), the old book is kept as a still copy with blank paper under the turning page, the new page stays hidden, and when the turn (and any riffle) is over the copy fades out as the new page fades in (380ms). The diary (first page, postcards, kitchen spread) and each recipe notepad are separate books: changing book puts the old one aside (it slides off, 750ms) and slides the new one in (700ms). The wide journal turns only the half next to its gutter. Pages sit in book order (kitchen before the first page, postcards after it, deeper pages later); a jump between the kitchen and the postcards adds five blank leaves riffling after it, with a riffle sound.

### Tool, method and cutting board
On a recipe page each part opens with what it is cooked in (a pebble-shaped label, "in the Kuali") and how (a peach highlighter label, "goreng"), then a wooden cutting board titled *Preparation* listing each ingredient with its cut in seal red, then the get-ready rows and the table.

### Depth and touch
Tilt (deviceorientation, or the mouse on a computer) sets `--tx`/`--ty` (-1..1) on `#main`; each layer moves by its own `--z` (book 0, postcard piles 3px, bookmark 4px, cookware 7px, stickers 9px, desk things 12px, flour over the book 18px), plus any `--dx`/`--dy` from dragging. Draggable: stickers and desk things, saved per device (`diary-places`). Pile tops spring back with a damped spring (k .07, damping .84). The closed diary is a CSS 3D box (covers, spine, three page edges, 24px thick); drag turns it, release eases it home. Particles (steam, oil spits, flour) share one canvas above the book (z 5). All of it is off under reduced motion.

### Sound switch
A 44px brass disc with a speaker glyph, bottom left, opposite the seal. Waves when on, a cross when off (`aria-pressed`).

### Sound
All sounds are synthesized in `sound.js` (Web Audio: filtered noise and short sine tones), no audio files. Each place has its own voice: paper swoosh for page turns, metal clicks for the lock, a low thump for the cover and seal, boiling bubbles for Main, oil crackle for Appetizers, whisk strokes for Desserts, pouring and ice for Drinks, a pop for ingredients, pen scratch for saving, a tear for deleting, and a soft paper tap for any other button. Sounds stay short and quiet (master gain 0.55); landing sounds are capped so a full page never becomes a clatter.

### Motion
Paper settles with a slight overshoot (`cubic-bezier(.3, 1.5, .5, 1)` on hovers and ingredients); turns use `cubic-bezier(.45, .05, .25, 1)` (page turn 1000ms, heavy 1150ms, fold 560ms per length, opening cover 1600ms while the closed book slides from a quarter right to the middle in 1900ms); default entrances are 600ms `cubic-bezier(.2, .7, .2, 1)` with entries staggered 70ms. Idle loops are slow and small: stamp sway 7s, doodle drift 8 to 10s, steam 3.2 to 4.4s, burner glow 3.4s. Arrows draw themselves once. Under `prefers-reduced-motion: reduce` every CSS animation and transition is removed and the JS `play`/`wait` helpers resolve instantly, so every scene appears complete and still.

## Do's and Don'ts

### Do:
- **Do** draw new illustrations as inline SVG with `.k` ink strokes (1.6px, non-scaling, `#ink` filter) and `.w` watercolour fills (`#wash` filter).
- **Do** pin new paper items with washi tape (`.t0` to `.t4`) or a paper clip, and tilt them a few degrees.
- **Do** keep every input in Kalam on an underline, with typewriter uppercase labels.
- **Do** keep tap targets at 44px or more and keep save, edit and delete visible as plain controls.
- **Do** route every animation through `play`/`wait` or CSS so reduced motion stills it.

### Don't:
- **Don't** add a header bar, tab bar or a list of flat cards; navigation is the book, stove and pages.
- **Don't** use seal red for decoration or the watercolour washes for text.
- **Don't** use cursive (Homemade Apple) for dates, names, ingredients or inputs.
- **Don't** ship raster illustrations or invented sample photos; art is code.
- **Don't** use dark hard offset shadows; edges are paper-toned bands, depth is soft.

### Keeping it light
Parallax offsets are set on the few moving layers (stickers, desk things, bookmark, cookware), not on `#main`, so a tilt restyles only them; tilt input is rounded to steps of .04 so hand tremble does no work, and it holds still while a page turns. Moving layers carry `will-change` so their ink-filtered drawings are rasterised once. The copies inside a page turn have every animation switched off. Steam runs at about 30 frames a second on a 1x canvas and makes no new puffs during a turn or under a dialog. Flags are plain translucent colour (no blend modes), and the sword close-up dims the book instead of blurring it.
