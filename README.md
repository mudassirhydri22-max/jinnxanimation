# Jinnx Animations

The studio site for Jinnx Animations: trailers, illustration and motion graphics for authors, brands and game makers.

The whole page plays like a film trailer. A countdown leader runs on the first visit, letterbox bars open onto a reel of rendered loops, title cards cut as you scroll, formats are listed as three cinema "screens", a screening room shows open films by Blender Studio as examples of each format, the process is a clapperboard that claps on every step, and the enquiry form is set as a movie poster's billing block.

Built with [Astro](https://astro.build) (static output) and [GSAP](https://gsap.com) (ScrollTrigger and SplitText, both free since GSAP 3.13).

## Run it

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve the built site
```

Node 18.20.8 or newer.

## Deploy

**Vercel:** push this folder to a GitHub repo, then "Add New Project" in Vercel and import it. Vercel detects Astro; no settings needed. Or run `npx vercel` in this folder.

**Anywhere else:** run `npm run build` and upload `dist/` to any static host (Netlify, Cloudflare Pages, S3, cPanel).

## Before you go live

1. **Domain.** Replace `https://jinnxanimations.com` in `astro.config.mjs`, `src/layouts/Base.astro` (canonical, Open Graph, JSON-LD), `public/robots.txt` and `public/sitemap.xml`.
2. **Email.** `hello@jinnxanimations.com` is a placeholder. Change it in `src/scripts/main.js` (`CONFIG.email`), `src/components/Poster.astro`, `src/components/Credits.astro` and the JSON-LD in `src/layouts/Base.astro`.
3. **Form delivery.** By default "Send the brief" opens the visitor's email app with the brief filled in. To receive briefs directly, create a free form at [Formspree](https://formspree.io) or [Web3Forms](https://web3forms.com), copy `.env.example` to `.env`, and set `PUBLIC_FORM_ENDPOINT` to the form URL. On Vercel, add the same variable under Project Settings, Environment Variables.
4. **Social image.** `public/og-image.jpg` (1200 x 630) is a still from the ember loop with the headline. Swap it for a frame of your own work when you have one.
5. **Your own work.** The hero, title cards, studio samples and reel are original studio samples rendered for this build, and each one is labelled "studio sample". When you have client work, swap it in (below) and drop the labels for real projects.
6. **The Screening room.** Its twelve films are by Blender Studio, not Jinnx, shown under Creative Commons Attribution licences. Keep their credits and the note that they are not Jinnx work. When you have enough work of your own you can replace them or drop the section (remove `<Screening />` and `<ScreeningPlayer />` from `src/pages/index.astro` and the Screening links in `Chrome.astro` and `Credits.astro`).

## Where the words live

| Section | File |
| --- | --- |
| Nav, letterbox bars, HUD, mobile menu, intro countdown | `src/components/Chrome.astro` |
| Hero: headline, offer, format chips | `src/components/Hero.astro` |
| Title cards that cut on scroll | `src/components/ActOne.astro` |
| Everything we animate: the twelve kinds of work, each with an example | `src/components/Services.astro` |
| Now showing: the three screens and their formats | `src/components/NowShowing.astro` |
| Studio samples film strip | `src/components/Samples.astro` |
| Coming attractions: trailers, a teaser and cinematic shorts | `src/components/Attractions.astro`, data in `src/data/films.js` (`attractions`) |
| Screening room (open films by Blender Studio) | `src/components/Screening.astro`, titles and credits in `src/data/films.js` |
| Screening room player | `src/components/ScreeningPlayer.astro` |
| From script to screen (slate + steps) | `src/components/Process.astro` |
| The poster and billing-block form | `src/components/Poster.astro` |
| End credits and post-credits scene | `src/components/Credits.astro` |
| Reel player | `src/components/ReelPlayer.astro` |
| Page title, description, meta | `src/layouts/Base.astro` |
| All styling (colour and type tokens at the top) | `src/styles/global.css` |
| All motion and behaviour | `src/scripts/main.js` |

Format names used by the chips, the "Start a ... project" links and the "Start this" links in `Services.astro` must match an `<option>` in the form's Format list in `Poster.astro`.

The page is light: sections sit on warm paper and black is kept for video, the film strip and the players. The colour tokens are at the top of `global.css`; a section turns light with the `.light` class (`.light--alt` for the second paper), and anything inside it that should stay black takes `.dark`.

## Videos

All footage lives in `public/media/`. Each shot has:

| File | Used for |
| --- | --- |
| `NAME-1080.mp4` / `NAME-1080.av1.mp4` | wide screens and high-density displays |
| `NAME-720.mp4` / `NAME-720.av1.mp4` | everything else in landscape |
| `NAME-portrait.mp4` / `NAME-portrait.av1.mp4` | phones in portrait (centre crop, 608 x 1080) |
| `NAME-poster.jpg` / `NAME-poster-portrait.jpg` | still frame shown before the video loads |

The script picks AV1 where the browser decodes it smoothly (about half the size) and H.264 everywhere else, so keep both. Shots: `ember`, `ink`, `form`, `vista`, `planet`, `words`. The full reel is `reel-1080`, `reel-720` (+ `.av1.mp4`) and `reel-poster.jpg`.

To swap in a clip of your own, keep the file names (or add a new name and use it in `data-shot="..."`), then encode it:

```bash
# from a 1920x1080 master, 6 to 10 seconds, no audio
ffmpeg -i master.mov -an -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart NAME-1080.mp4
ffmpeg -i master.mov -an -vf scale=1280:720 -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart NAME-720.mp4
ffmpeg -i master.mov -an -vf crop=608:1080:656:0 -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart NAME-portrait.mp4
for f in NAME-1080 NAME-720 NAME-portrait; do
  ffmpeg -i $f.mp4 -c:v libsvtav1 -preset 6 -crf 38 -g 48 -pix_fmt yuv420p -movflags +faststart $f.av1.mp4
done
ffmpeg -ss 2 -i master.mov -frames:v 1 -vf scale=1280:720 -q:v 4 NAME-poster.jpg
ffmpeg -ss 2 -i master.mov -frames:v 1 -vf crop=608:1080:656:0,scale=540:960 -q:v 4 NAME-poster-portrait.jpg
```

If you replace the reel, update `REEL_MARKS` in `src/scripts/main.js` (the second each shot starts at, used when someone presses a sample frame) and the duration shown in `Samples.astro`.

## Our work

The studio's own animated pieces, made in-house with AI tools in the pipeline: animated shorts, a storybook film and promos. Animation only: the movie-style (cinematic) samples are on jinnxbookpress.com's Book Trailers page. Titles, kinds, runtimes and notes are in `src/data/work.js`; the section is `src/components/Work.astro`. Every card plays a silent six-second loop, and pressing it opens the whole piece with sound in the Screening room player, credited to Jinnx Animations. A piece with a longer cut (`fullId`, e.g. Two Homes, One Child) plays the short cut first and offers "Watch the full film".

Media is in `public/media/work/`, built from the masters by `render/own/build_own.sh` (list in `render/own/own.tsv`):

```bash
SRC=/path/to/masters OUT=public/media/work bash render/own/build_own.sh          # all, skips what is built
SRC=/path/to/masters OUT=public/media/work bash render/own/build_own.sh cookie   # one piece
```

Each piece becomes a 6 s loop (H.264 + AV1), a poster, the whole film with sound and a still. Whole films are H.264 only, up to 1280 wide (720 for vertical ads), at CRF 26: that plays on every browser and phone, AV1 would be about 40% smaller but took hours to encode on a 4-core PC (the measurements are in the script). HEVC, 60 fps and 4K masters all come out as 8-bit 30 fps or less. To add a piece: put the master in the masters folder, add a line to `own.tsv`, run the script for it, and add an entry to `work.js` with the same id.

## Screening room

Twelve short films by Blender Studio, released under Creative Commons Attribution: Spring, Sintel, Charge, Wing It!, Hero, Coffee Run, Sprite Fright, The Daily Dweebs, Caminandes 3: Llamigos, Glass Half, Big Buck Bunny and Elephants Dream. Some of them also illustrate styles in Everything we animate.

Coming attractions adds trailers and cinematic work from the same studio: the Overgrown feature-film teaser (2026, CC BY-SA 4.0), the official Sintel and Big Buck Bunny trailers (CC BY 3.0), and excerpts of Tears of Steel (CC BY 3.0), Singularity and Cosmos Laundromat (CC BY 4.0). Trailers play whole in the player; the shorts play a 24-second excerpt and offer the full film from video.blender.org. They are shown as examples of each format, with a credit and licence on every one, and the page says plainly that Jinnx did not make them.

- The screen plays a silent six-second loop of each film; pick a title in the programme to cut to it.
- "Play excerpt" opens a 24-second clip with sound in the player.
- "Full film" plays the whole film from video.blender.org, Blender's own video server. Nothing is loaded from there until a visitor asks for it.
- "Start a game trailer" (and the like) jumps to the brief with that format selected and the film added to the synopsis as a reference.

Media is in `public/media/films/`. How the films were sourced through Blender's free PeerTube API, the full credit table, and how to rebuild or swap a film are in `render/films/README.md`.

## Motion and accessibility

- The countdown leader plays once per browser session and can be skipped with any key, click or scroll.
- "Pause motion" in the bottom bar stops every video and loop, and remembers the choice.
- Visitors with "reduce motion" switched on get a calm version: no countdown, no pinned scrolling, posters instead of autoplay.
- Background clips are decorative and hidden from screen readers; every sample has a labelled play button.
- Sound only plays in the Screening room player, after a visitor presses Play excerpt; it has its own mute control. The screen's loops are silent and follow Pause motion like every other clip.

## Fonts

Self-hosted in `public/fonts/` (Latin subset, WOFF2): Big Shoulders and Big Shoulders Inline (display), Hanken Grotesk (text), Martian Mono (timecode). All are under the SIL Open Font License; the licence files sit next to the fonts.

## Project files

```
public/            fonts, media, favicon, grain texture, robots.txt, sitemap.xml
render/            the toolkit that rendered every studio clip (see render/README.md),
                   and render/films/ for the Screening room films
src/components/    one file per section
src/data/          films.js (Screening room titles, licences, links)
src/layouts/       Base.astro (head, meta, intro flag)
src/pages/         index.astro (section order)
src/scripts/       main.js (GSAP, video, form, reel)
src/styles/        global.css
PRODUCT.md         who the site is for and what it must never claim
DESIGN.md          the visual system (colour, type, motion, components)
```
