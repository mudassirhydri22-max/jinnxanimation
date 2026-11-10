---
name: Jinnx Animations
description: An animation and illustration studio site that plays as a theatrical trailer, from leader countdown to poster billing block.
colors:
  projection-black: "oklch(0.135 0.006 60)"
  letterbox-void: "#000"
  projector-white: "oklch(0.955 0.017 85)"
  projector-dim: "oklch(0.8 0.018 80)"
  projector-faint: "oklch(0.66 0.016 75)"
  marquee-amber: "oklch(0.8 0.152 72)"
  amber-ink: "oklch(0.2 0.03 60)"
  splice-line: "oklch(0.31 0.01 70)"
  splice-line-soft: "oklch(0.22 0.008 65)"
  leader-base: "oklch(0.2 0.006 70)"
  black-raised: "oklch(0.17 0.006 60)"
  black-deep: "oklch(0.1 0.01 60)"
  error-ink: "oklch(0.36 0.15 28)"
typography:
  card:
    fontFamily: "Big Shoulders, Arial Narrow, Roboto Condensed, Helvetica Neue, sans-serif"
    fontSize: "clamp(3rem, 1rem + 9vw, 10rem)"
    fontWeight: 900
    lineHeight: 0.88
    letterSpacing: "0.01em"
  display:
    fontFamily: "Big Shoulders, Arial Narrow, Roboto Condensed, Helvetica Neue, sans-serif"
    fontSize: "clamp(3.1rem, 1.7rem + 6.2vw, 6rem)"
    fontWeight: 800
    lineHeight: 0.93
    letterSpacing: "0.005em"
  marquee:
    fontFamily: "Big Shoulders Inline, Big Shoulders, Arial Narrow, sans-serif"
    fontSize: "clamp(3.6rem, 1.4rem + 10vw, 9.5rem)"
    fontWeight: 700
    lineHeight: 0.85
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Big Shoulders, Arial Narrow, Roboto Condensed, Helvetica Neue, sans-serif"
    fontSize: "clamp(2.3rem, 1.6rem + 3.2vw, 4.6rem)"
    fontWeight: 700
    lineHeight: 0.9
  title:
    fontFamily: "Big Shoulders, Arial Narrow, Roboto Condensed, Helvetica Neue, sans-serif"
    fontSize: "clamp(1.6rem, 1.3rem + 1.4vw, 2.5rem)"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "0.02em"
  lead:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(1.2rem, 1.08rem + 0.55vw, 1.5rem)"
    fontWeight: 400
    lineHeight: 1.4
  body:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(1rem, 0.96rem + 0.2vw, 1.125rem)"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0.003em"
  label:
    fontFamily: "Big Shoulders, Arial Narrow, Roboto Condensed, Helvetica Neue, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.1em"
  timecode:
    fontFamily: "Martian Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.72rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.08em"
    fontVariation: "\"wdth\" 87.5"
rounded:
  none: "0px"
spacing:
  s-1: "0.25rem"
  s-2: "0.5rem"
  s-3: "0.75rem"
  s-4: "1rem"
  s-5: "1.5rem"
  s-6: "2rem"
  s-7: "3rem"
  s-8: "4.5rem"
  s-9: "7rem"
  s-10: "10rem"
  gutter: "clamp(16px, 4.2vw, 64px)"
  nav-bar: "56px"
  hud-bar: "40px"
components:
  button-amber:
    backgroundColor: "{colors.marquee-amber}"
    textColor: "{colors.amber-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 1.35em"
    height: "3.25rem"
  button-amber-hover:
    backgroundColor: "{colors.projector-white}"
    textColor: "{colors.amber-ink}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.projector-white}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 1.35em"
    height: "3.25rem"
  button-ghost-hover:
    textColor: "{colors.marquee-amber}"
  button-small:
    padding: "0 1em"
    height: "2.4rem"
  chip:
    backgroundColor: "oklch(0 0 0 / 0.35)"
    textColor: "{colors.projector-dim}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 0.9em"
    height: "2.5rem"
  chip-selected:
    backgroundColor: "{colors.projector-white}"
    textColor: "{colors.amber-ink}"
  ticket:
    backgroundColor: "{colors.amber-ink}"
    textColor: "{colors.marquee-amber}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 2.6em"
    height: "4.2rem"
  ticket-hover:
    backgroundColor: "{colors.black-deep}"
    textColor: "{colors.projector-white}"
  billing-field:
    backgroundColor: "transparent"
    textColor: "{colors.amber-ink}"
    typography: "{typography.title}"
    rounded: "{rounded.none}"
    padding: "0.12em 0 0.18em"
  letterbox-bar:
    backgroundColor: "{colors.letterbox-void}"
    textColor: "{colors.projector-dim}"
    height: "{spacing.nav-bar}"
  title-card-amber:
    backgroundColor: "{colors.marquee-amber}"
    textColor: "{colors.amber-ink}"
    typography: "{typography.card}"
  frame-caption:
    backgroundColor: "{colors.letterbox-void}"
    textColor: "{colors.projector-dim}"
    typography: "{typography.timecode}"
    padding: "0.35em 0.6em"
---

# Design System: Jinnx Animations

## Overview

**Creative North Star: "Coming Attractions"**

The whole site is a theatrical trailer for the studio. The hero plays on black; every section after it sits on warm daylight paper (the owner found the all-black page too dark), and the page sits between true-black letterbox bars that carry the navigation above and a burnt-in timecode below, and the story is told in title cards that hard-cut on scroll. Type is projector white set in condensed billing-block caps; marquee amber is the single action colour and is allowed to flood whole fields, from a title card to the poster that holds the enquiry form. Footage is always the hero: video runs full bleed, and every piece of text that sits on it is protected by a black scrim.

Density changes with the edit. Held shots and title cards are sparse and huge, one statement per screen; the working sections (formats, process, the brief) are tighter, ruled with thin splice lines and organised in columns. Motion follows a trailer editor's grammar: hard cuts between states, slow camera pushes on held cards, expo-out arrivals, and nothing that bounces. Film grain lies over everything like a print. Corners are square throughout, because a frame, a slate and a poster are rectangles.

The direction explicitly refuses the category default of a showreel hero over a statement and a grid of thumbnails. Every device here comes from the cinema: leader countdown, letterbox, slate, film strip with edge codes, marquee, billing block, ticket stub.

**Key Characteristics:**
- Warm paper ground for page sections, black kept for the picture: hero video, shot cards, the film strip, the screen, the players, with true-black letterbox bars fixed top and bottom.
- One action colour, marquee amber, used for actions and for whole title-card and poster fields.
- Condensed uppercase display (Big Shoulders) for everything that is billed; a calm grotesk (Hanken Grotesk) for sentences; mono (Martian Mono) only for timecode and frame data.
- Hard cuts, not fades; slow pushes on held cards; expo-out arrivals.
- Square corners, thin splice lines, film grain, no shadows.

## Colors

A nearly monochrome projection palette, warm black and warm white, with one saturated marquee amber that carries every action.

### Primary
- **Marquee Amber** (oklch(0.8 0.152 72)): The action colour. Fills primary buttons, the play cue, the hover cursor label, the active scene number in the HUD, the playhead, step numbers, the scene number on the slate and the Now Showing marquee. It also owns whole fields: the "We make it move" title card and the poster section where the brief is filled in. Selection highlight and focus rings use it on dark ground.
- **Amber Ink** (oklch(0.2 0.03 60)): The text and rule colour on amber. Used for text on amber buttons and cards, the billing-block underlines, the ticket stub's ground, and focus rings inside the poster.

### Neutral
- **Projection Black** (oklch(0.135 0.006 60)): The page ground. Title cards, Now Showing, the process section and credits sit on it.
- **Letterbox Void** (#000): True black, reserved for the letterbox bars, the hero and shot cards behind video, the film strip, the reel player and the frame caption plates. It must read as "outside the picture", slightly darker than the page.
- **Projector White** (oklch(0.955 0.017 85)): Primary text, headlines, the selected chip, the slate's lines and the screen colour of the flash frame.
- **Projector Dim** (oklch(0.8 0.018 80)): Secondary text: leads, body copy in sections, nav links at rest, captions, and the hero's "What are we making?" legend.
- **Projector Faint** (oklch(0.66 0.016 75)): Tertiary text on solid black only, never over footage: HUD text, metadata, durations, the credits' role labels.
- **Splice Line** (oklch(0.31 0.01 70)): Row dividers in Now Showing and Process, reel control borders, the post-credits frame.
- **Splice Line Soft** (oklch(0.22 0.008 65)): The quietest rule: the section break above Process and the unplayed part of the playhead.
- **Leader Base** (oklch(0.2 0.006 70)): The grey film base behind the countdown leader; it flickers a step either side while the numbers run.
- **Black Raised** (oklch(0.17 0.006 60)): Boards that sit inside the picture: the slate and the frame wells of the film strip before their footage loads.
- **Black Deep** (oklch(0.1 0.01 60)): The ticket stub on hover and focus, a step darker than the page.
- **Error Ink** (oklch(0.36 0.15 28)): The one error colour, used for both the invalid underline and the message on the amber poster.

### Named Rules
**The Marquee Rule.** Amber is the only chromatic colour in the interface. It marks what you can act on and the frames the edit wants you to stop on. No second accent; colour beyond amber comes from the footage itself.

**The Outside-the-Picture Rule.** True black (#000) belongs to the letterbox and to whatever sits behind video. Page sections never use it, so the bars always read as the edge of the frame.

**The Daylight Rule.** Page sections (title cards, Everything we animate, Now showing, Studio samples, Screening room, Process, credits) take the `.light` scope: Paper oklch(0.972 0.01 85) ground, alternating with Paper 2 oklch(0.94 0.014 82); Ink oklch(0.2 0.02 60) for text, Ink Dim oklch(0.37 0.02 62) for body copy, Ink Faint oklch(0.5 0.02 68) for metadata (5:1 on both papers); Rule oklch(0.84 0.014 78) for splice lines. Marquee amber stays the action colour for buttons and fields, but amber *text* on paper uses Amber Deep oklch(0.52 0.14 54) (5:1) through the `--accent` token. Anything that is part of the picture inside a light section (the film strip, the shot cards) takes `.dark` and keeps the original black palette. Plates on black inside light sections use the fixed `--on-dark` tokens.

**The Footage Contrast Rule.** Small text over footage is projector white or projector dim, never faint, and holds 4.5:1 against the bright frames of every shot that can play behind it, not just the poster frame. Check it shot by shot whenever a clip is swapped.

## Typography

**Display Font:** Big Shoulders (variable, 100 to 900), with Arial Narrow and Roboto Condensed fallbacks
**Marquee Font:** Big Shoulders Inline (700), for the Now Showing marquee only
**Body Font:** Hanken Grotesk (variable), with system sans fallbacks
**Mono Font:** Martian Mono (variable width, set at 87.5% or 75%), with ui-monospace fallbacks

**Character:** A billing block on top of a quiet reading voice. Everything that is a name, a title, a label or a button is condensed uppercase; anything that is a sentence is set in a plain grotesk at a calm size; numbers that count time or frames are mono.

### Hierarchy
- **Card** (250, 600 or 900; clamp(3rem, 1rem + 9vw, 10rem); 0.88): Title-card statements in the act sequence. Weight changes card to card (light, heavy, mid) the way trailer cards vary their cut.
- **Marquee** (700 inline; clamp(3.6rem, 1.4rem + 10vw, 9.5rem); 0.85): The Now Showing sign, in amber.
- **Display** (800; clamp(3.1rem, 1.7rem + 6.2vw, 6rem); 0.86 to 0.93): The hero title and section headlines (Studio samples, Process). Poster title and footer wordmark are larger one-off settings of the same voice at 900.
- **Headline** (300 to 700; clamp(2.3rem, 1.6rem + 3.2vw, 4.6rem); 0.9 to 1): Format lists (300, rising to 800 on hover) and process step titles (700).
- **Title** (700; clamp(1.6rem, 1.3rem + 1.4vw, 2.5rem); 0.95 to 1.1): Audience names, billing-block lines and the brief's input text.
- **Lead** (400; clamp(1.2rem, 1.08rem + 0.55vw, 1.5rem); 1.4): Hero offer line, section subheads and shot captions, max 30 to 40ch.
- **Body** (400; clamp(1rem, 0.96rem + 0.2vw, 1.125rem); 1.55): Paragraphs, max 44 to 48ch, in projector dim.
- **Label** (600 to 700; 0.82 to 1.15rem; 0.06em to 0.22em tracking; uppercase): Buttons, nav, chips, legends, field labels. Smaller labels track wider (0.82rem at 0.22em; 1.15rem buttons at 0.06em).
- **Timecode** (400 mono at 87.5% width; 0.69 to 0.8rem; 0.06em to 0.12em; uppercase, tabular numerals): HUD, frame captions, edge codes, step numbers, reel time.

### Named Rules
**The Billing Rule.** Anything billed (titles, names, labels, buttons) is condensed uppercase Big Shoulders. Sentences are never set in caps; they stay in Hanken Grotesk sentence case.

**The Timecode Rule.** Mono appears only for time, frame numbers, shot labels and edge codes. Never for headings, body or buttons.

**The Spaced Credit Rule.** Wide-tracked light caps (0.24em to 0.58em) are reserved for credit lines that sit under or over a big title: "presents", "Animations" in the wordmark, "Coming soon". Pull the right margin back by the same tracking so the line centres.

**The Lifted Comma Rule.** At display leading under 1, punctuation whose tail would land on the caps of the next line is set in its own span and lifted 0.12em, so "Stories," keeps its comma and "MOTION" never gains an accent.

## Layout

The page is a vertical edit of full-viewport scenes. Each section carries a scene number and name (data-hud) that the bottom bar reads out as you scroll, alongside a running timecode and a playhead that tracks page progress.

- **Letterbox:** Fixed top bar (56px, 52px under 720px) holds the wordmark, nav and Start a project. Fixed bottom bar (40px, 36px under 720px) holds the pause control, scene label and timecode. On the hero the bars open from a 2.39:1 scope crop to these resting heights as you scroll (on portrait screens the scope bars are 13% and 11% of the viewport). Full-screen scenes pad by the bar heights plus 2rem so content never hides behind the chrome.
- **Container:** 1440px max width with a fluid gutter of clamp(16px, 4.2vw, 64px), respecting safe-area insets. Media runs full bleed outside it.
- **Spacing:** A 4px-based scale (0.25rem to 10rem). Sections breathe at 7rem (4.5rem on small screens); rows inside them at 3rem; groups at 1.5rem to 2rem.
- **Hero:** 100svh, title card anchored bottom-left over a left and bottom scrim.
- **Act sequence:** Pinned stage; cards stack and cut on scroll over roughly 0.82 viewport per card. Without pinning, cards stack at 78svh each.
- **Now Showing:** Three-column rows (name, formats, media) ruled by splice lines; two columns under 1100px; one column under 720px with the media moved above the text.
- **Samples:** A horizontal film strip pinned and scrubbed by scroll on wide hover screens; a native scroll-snap strip on touch and under 900px.
- **Screening room:** One 16:9 screen with the film's notes under it and a ruled programme of nine titles beside it; under 900px the programme becomes a sideways row of ticket-sized buttons between the screen and the notes.
- **Process:** Sticky slate beside scrolling steps; under 900px the slate becomes a compact sticky strip under the nav.
- **Poster:** Centred billing block, two columns of fields, one column under 720px.
- **Breakpoints:** 560px, 720px, 900px, 960px (nav collapses to Menu), 1100px.

## Elevation & Depth

There are no shadows. Depth is cinematic: footage behind, black scrims over footage to carry text, letterbox bars fixed in front, and film grain over the whole print at a soft-light blend. Layering is expressed by z-order and by the difference between true black (outside the picture) and projection black (the picture), never by lift.

### Named Rules
**The Projection Rule.** Nothing floats. Surfaces are flat fields of black, white or amber; text on video gets a black gradient scrim, not a card or a shadow. On landscape screens it runs 78% to 0% from the left and 72% to 0% from the bottom; on portrait screens, where the title block spans the frame, it rises from the bottom at 88%, holds 56% at two-thirds height and fades out near the top bar.

**The Print Rule.** Grain is part of the material and sits over everything at 0.42 opacity, soft-light, stepping three frames at a time. It stops when motion is paused.

## Shapes

Square corners everywhere (0px). Borders are 1px hairlines (projector white at 32% to 45% on dark, amber ink on amber) or 2px rules for the billing-block underlines and the slate. The only curves come from the cinema objects themselves: the leader's countdown circles and the ticket stub's two semicircular notches with dashed perforations. Media frames are 16:9; the hero is cropped to scope (2.39:1) by the bars.

## Components

### Buttons
Blunt, billed and square, like a cinema sign.
- **Shape:** Square (0px), 3.25rem tall, 2.4rem for the small nav variant.
- **Amber:** Marquee amber ground with amber-ink label in 700 condensed caps at 1.15rem, 0.06em tracking, with an optional 0.85em arrow or play glyph drawn as inline SVG.
- **Hover / Focus:** A projector-white wipe crosses the button left to right (clip-path, 0.42s expo-out). Press nudges it down 1px. Focus shows a 2px amber outline at 3px offset.
- **Ghost:** Transparent with a 1px projector-white hairline at 45%; on hover the border and label turn amber.
- **Link arrow:** Amber condensed caps with a trailing 1px rule that extends from 1.4em to 2.4em on hover.

### Chips
- **Style:** Square, 2.5rem tall, 1px hairline at 32% white over a 35% black wash so they hold on video; label in projector dim condensed caps.
- **State:** Hover lifts border and text to projector white. Selected flips to a solid projector-white chip with amber-ink text. They are real radio inputs; on mobile the row scrolls sideways edge to edge.

### Billing Block (the enquiry form)
The brief is a poster's billing block on an amber field: "Jinnx Animations presents a [format] production, starring, based on, contact, opening, synopsis".
- **Fields:** No box. Transparent with a 2px amber-ink underline; input text in 700 condensed caps at title size. The synopsis switches to Hanken Grotesk sentence case.
- **Placeholders:** Hints in the reading voice: Hanken Grotesk 400, sentence case, at lead size, in amber ink mixed 80% with amber. An empty line must never pass for a billed name.
- **Labels:** 600 condensed caps at 0.82rem, 0.22em tracking.
- **Focus:** Underline thickens to 3px and the field takes a 14% white wash, plus a 2px amber-ink outline for keyboard focus.
- **Error:** The underline and the message below it both take Error Ink; the message is sentence case.

### Ticket Stub
The final send. Amber-ink ground, amber label in 800 condensed caps at 1.5rem with 0.12em tracking, 4.2rem tall, two semicircular notches masked out of the ends and dashed perforation lines inside them. Hover inverts to Black Deep with a projector-white label; press nudges 1px and scales to 0.99. Full width on mobile.

### Navigation
- **Top bar:** Wordmark (JINNX at 800 plus a wide-tracked "Animations" in projector dim), nav links in 600 condensed caps at 0.1em tracking in projector dim, an amber small button at the end. Hover and the current section brighten to projector white and draw a 1px amber underline from the left.
- **Mobile (under 960px):** Links and the CTA collapse into a Menu button; the menu is a full-screen black list of the five scenes in 700 condensed caps up to 4rem, arriving with an expo-out stagger.
- **Bottom HUD:** Pause motion control, scene number in amber, shot or scene name in projector faint mono, running timecode in tabular mono, and a 1px amber playhead along the top edge.

### Title Cards
Full-viewport cards in three kinds: black with projector-white type, amber with amber-ink type, and full-bleed shot with a caption bottom-left. They hard-cut on scroll; a held card pushes in slowly (scale 1 to 1.07 across its hold); cutting to the amber card fires a 0.22s white flash frame. Shot captions carry a mono "studio sample" line.

### Film Strip and Frames
Samples run on a true-black strip with sprocket perforations top and bottom and mono edge codes (JNX 24 ▸ 001) in dimmed amber above each frame. Frames are 16:9 buttons; hover pushes the footage to 1.04 and slides up an amber Play cue. Frame captions on media are mono on a black plate.

### Slate
The process section's clapperboard: diagonal black and white sticks, a 2px white-ruled board in three cells (production, scene, take). The scene number is amber. On each new step the stick claps shut and reopens with expo-out.

### Everything We Animate
The offer, stated plainly: twelve kinds of work (2D, 3D, character animation, motion graphics, explainers, book and game trailers, logo animation, product animation, social, illustration, short films and series) in a three-column grid on paper. Each tile has a 16:9 example that loops in view: a studio sample (opens the reel), a credited Blender Studio film (opens the screening player with sound), or, for logo animation, a live GSAP sting of the wordmark (amber wipe, letters rise, hard cut to black, exit). A mono plate at the top of each tile says which it is. Every tile ends in a "Start this" link that sets the brief's format.

### Coming Attractions
The trailer section, named for the site's north star. A marquee title in deeper amber on paper, then a two-column grid of cards (the first, the newest teaser, spans both columns at scope 2.39:1). Each card: a looping 16:9 picture with an amber kind tag (Teaser, Official trailer, Cinematic short), a mono credit line with licence and official-page links, a condensed title with kind, year and runtime in accent mono, one line of description, an amber Play button and a Start link that pre-fills the brief with the format and the reference. Trailers play whole in the screening player; shorts play an excerpt with the full film on request.

### Screening Room
One cinema screen and a programme board. The screen plays a silent six-second loop of the selected film; until a visitor picks a title, each loop plays once and the programme advances (held while the pointer or focus is inside). Picking a title is a hard cut: the still lands at once and the loop takes over. The selected programme row turns amber with its number. A mono plate on the screen and the HUD carry the credit (title, year, © Blender Foundation, licence, excerpt), because these films are third-party work shown as examples. The player reuses the reel dialog: the excerpt plays with sound at the film's own aspect ratio, and "Watch the full film" swaps in Blender's own embed, created only on request.

### Leader and Reel Player
The first visit opens on a leader countdown (crosshair, double ring, sweeping wedge, giant numeral) that can be skipped. The reel player is a full-screen black dialog whose bars open from the middle like a letterbox, with square 44px controls, an amber scrubber and mono timecode.

## Do's and Don'ts

### Do:
- **Do** put the navigation and the timecode in true-black letterbox bars (#000) and keep page sections on daylight paper, with black only for the picture.
- **Do** use marquee amber for every primary action and let it flood whole fields (a title card, the poster) when the edit needs a beat.
- **Do** set titles, names, labels and buttons in condensed uppercase Big Shoulders and sentences in Hanken Grotesk sentence case.
- **Do** keep mono for timecode, frame numbers, shot labels and edge codes only.
- **Do** change state with hard cuts; use expo-out (cubic-bezier(0.16, 1, 0.3, 1)) for arrivals and slow pushes for held frames.
- **Do** protect text on footage with a black gradient scrim and label every rendered loop as a studio sample.
- **Do** keep corners square and rules thin (1px hairlines, 2px for billing underlines and the slate).
- **Do** stop grain, video and scroll travel when motion is paused or reduced, while keeping every state change.

### Don't:
- **Don't** build a showreel hero over a statement and a grid of thumbnails.
- **Don't** add a second accent colour; colour beyond amber comes from the footage.
- **Don't** round corners, add drop shadows or float cards.
- **Don't** crossfade between scenes or cards, and don't use bounce or elastic easing.
- **Don't** set body copy in caps or headings in mono.
