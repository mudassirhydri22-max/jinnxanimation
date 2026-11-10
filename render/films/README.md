# Screening room films

The Screening room and Coming attractions on the site show eighteen films, trailers and teasers by **Blender Studio** (© Blender Foundation; Elephants Dream © Netherlands Media Art Institute and Blender Foundation) as examples of the formats Jinnx makes. **None of them is Jinnx work**, and the site says so in the section intro, on the screen plate, in the bottom bar, in the player and in the footer.

Every film is released under a Creative Commons Attribution licence, which allows reuse, including commercial use, as long as the film is credited, the licence is linked, changes are noted and no endorsement is implied. The section's credits paragraph covers all four points. Keep it if you change the films.

| # | Film | Year | Licence | Official page | Source used here |
| --- | --- | --- | --- | --- | --- |
| 01 | Spring | 2019 | CC BY 4.0 | [studio.blender.org/projects/spring](https://studio.blender.org/projects/spring/) | video.blender.org, 1920x804 |
| 02 | Sintel | 2010 | CC BY 3.0 | [studio.blender.org/projects/sintel](https://studio.blender.org/projects/sintel/) | download.blender.org, 1920x818 |
| 03 | Charge | 2022 | CC BY 4.0 | [studio.blender.org/projects/charge](https://studio.blender.org/projects/charge/) | video.blender.org, 2580x1080 |
| 04 | Hero | 2018 | CC BY 4.0 | [studio.blender.org/projects/hero](https://studio.blender.org/projects/hero/) | video.blender.org, 1280x536 |
| 05 | Coffee Run | 2020 | CC BY 4.0 | [studio.blender.org/projects/coffee-run](https://studio.blender.org/projects/coffee-run/) | video.blender.org, 1920x804 |
| 06 | Sprite Fright | 2021 | CC BY 4.0 | [studio.blender.org/projects/sprite-fright](https://studio.blender.org/projects/sprite-fright/) | video.blender.org, 1920x804 |
| 07 | Caminandes 3: Llamigos | 2016 | CC BY 3.0 | [studio.blender.org/projects/caminandes-3](https://studio.blender.org/projects/caminandes-3/) | video.blender.org, 1920x1080 |
| 08 | Glass Half | 2015 | CC BY 4.0 | [studio.blender.org/projects/glass-half](https://studio.blender.org/projects/glass-half/) | video.blender.org, 1920x1080 |
| 09 | Big Buck Bunny | 2008 | CC BY 3.0 | [studio.blender.org/projects/big-buck-bunny](https://studio.blender.org/projects/big-buck-bunny/) | download.blender.org, 1920x1080 (2013 "sunflower" edition) |
| 10 | Wing It! | 2023 | CC BY 4.0 | [studio.blender.org/projects/wing-it](https://studio.blender.org/projects/wing-it/) | video.blender.org, 1920x1080 |
| 11 | The Daily Dweebs | 2017 | CC BY 4.0 | [video.blender.org](https://video.blender.org/videos/watch/7b2eff2a-35f2-4403-9d88-d0dd6e4b5ba1) | video.blender.org, 1920x1080 |
| 13 | Overgrown (teaser) | 2026 | CC BY-SA 4.0 | [studio.blender.org/projects/overgrown](https://studio.blender.org/projects/overgrown/) | video.blender.org, 2578x1080 |
| 14 | Sintel (official trailer) | 2010 | CC BY 3.0 | [studio.blender.org/projects/sintel](https://studio.blender.org/projects/sintel/) | download.blender.org, 1920x1080 |
| 15 | Big Buck Bunny (official trailer) | 2008 | CC BY 3.0 | [studio.blender.org/projects/big-buck-bunny](https://studio.blender.org/projects/big-buck-bunny/) | download.blender.org, 1920x1080 |
| 16 | Tears of Steel | 2012 | CC BY 3.0 | [studio.blender.org/projects/tears-of-steel](https://studio.blender.org/projects/tears-of-steel/) | video.blender.org, 1920x800 |
| 17 | Singularity | 2026 | CC BY 4.0 | [studio.blender.org/projects/singularity](https://studio.blender.org/projects/singularity/) | video.blender.org, 2578x1080 |
| 18 | Cosmos Laundromat | 2015 | CC BY 4.0 | [studio.blender.org/projects/cosmos-laundromat](https://studio.blender.org/projects/cosmos-laundromat/) | video.blender.org, 1920x804 |
| 12 | Elephants Dream | 2006 | CC BY 2.5 | [studio.blender.org/projects/elephants-dream](https://studio.blender.org/projects/elephants-dream/) | video.blender.org, 1280x720 |

Each licence was checked on the film's Wikimedia Commons file page, and against the end credits where the film states it (Charge, Sprite Fright, Big Buck Bunny, Wing It!). Singularity, Cosmos Laundromat and the Overgrown teaser were checked against their own end cards ("Licensed as Creative Commons Attribution 4.0", "licensed as creative commons attribution 4.0", "Available as CC BY-SA 4.0"), which settle where Commons or video.blender.org disagree. Overgrown is share-alike, so its excerpt is shared under CC BY-SA 4.0 and the site says so. Left out: Caminandes 2 (CC BY-SA, not needed), Agent 327: Operation Barbershop (based on Martin Lodewijk's comic characters, with no licence stated for the film), and the Charge teaser (no licence stated).

## Where things live

| What | Where |
| --- | --- |
| Titles, loglines, licences, links, which format each film is a reference for | `src/data/films.js` |
| The section (screen, programme, credits) | `src/components/Screening.astro` |
| The player (excerpt with sound, full film on demand) | `src/components/ScreeningPlayer.astro` |
| Behaviour | `screeningRoom` and `screeningPlayer` in `src/scripts/main.js` |
| Media | `public/media/films/` |
| Which moment of each film is used | `films.tsv` (this folder) |

## The media

For each film, `build_films.sh` writes:

| File | Used for |
| --- | --- |
| `NAME-loop.mp4` / `NAME-loop.av1.mp4` | the silent 6-second loop on the screen, centre-cropped to 16:9 at 1280x720 |
| `NAME-poster.jpg` | a still of the loop, shown first and while the loop loads |
| `NAME-clip.mp4` / `NAME-clip.av1.mp4` | the 24-second excerpt with stereo sound in the player, at the film's own aspect ratio (H.264 1280 wide, AV1 up to 1920 wide) |
| `NAME-still.jpg` | a still of the excerpt, shown in the player before it starts |

The full film is never stored on the site. "Full film" embeds it from [video.blender.org](https://video.blender.org), Blender's own PeerTube server, and the embed is only created when a visitor asks for it.

## Rebuild or swap a film

You need ffmpeg (with libx264 and libsvtav1), curl, unzip and Python 3.

```bash
cd render/films
./fetch_films.sh          # downloads the sources into render/films/src (git-ignored, about 2 GB)
./build_films.sh          # all films
./build_films.sh charge   # one film
SKIP_LOOPS=1 ./build_films.sh charge   # only the excerpt and still
```

`fetch_films.sh` uses the PeerTube REST API on video.blender.org (free, no key): `GET /api/v1/videos/<id>` lists every encoded file of a video, and the script downloads the one at the height named in `films.tsv`. To find another Blender film, search the same API, for example `https://video.blender.org/api/v1/search/videos?search=wing%20it`, or list the "Blender Open Movies" channel at `https://video.blender.org/api/v1/video-channels/blender_open_movies/videos`.

To change which moment a film shows, edit its `loop_start` or `clip_start` (seconds) in `films.tsv` and rebuild that film. To add a film, add a row to `films.tsv`, run both scripts, and add an entry to `src/data/films.js` with its licence, page and PeerTube ID. Only add films whose licence allows reuse (CC BY or CC0) and credit them the same way.
