# Render toolkit

Every clip on the site was rendered by these scripts: real-time graphics code (WebGL shaders, a fluid simulation, particles) stepped frame by frame in headless Chromium and encoded with ffmpeg. Nothing here is stock footage or AI-generated video. Use it to re-render a shot with different colours or timing, or as a starting point for new loops.

You need Python 3 with Playwright (`pip install playwright && playwright install chromium`), Pillow, and ffmpeg with libx264 and libsvtav1.

| Shot | Scene file | What it is |
| --- | --- | --- |
| ember | `scenes/ember.js` | smoke plume lit from below, rising embers and sparks |
| ink | `scenes/ink.js` | two inks dropped into a dark tank (stable-fluids simulation) |
| form | `scenes/form.js` | raymarched chrome ring in a studio with a sweeping light bar |
| vista | `scenes/vista.js` | illustrated dusk valley: layered mountains, mist, lanterns, birds |
| planet | `scenes/planet.js` | ringed gas giant, starfield and anamorphic flare |
| words | `scenes/words.js` | "Once upon a time" assembling from embers, then burning away |

```bash
# preview a few stills of one scene (fast, small)
python3 render.py ember --w 960 --h 540 --still 1.0,4.0

# render 1080p masters and encode 1080 / 720 / portrait MP4s + posters into out/media
bash queue.sh ember:36 ink:30 form:60 vista:48 planet:36 words:84

# the words shot has its own stacked layout for phones
python3 render.py words --w 720 --h 1280

# title cards and the full reel, plus AV1 twins of every clip
python3 cards/render_cards.py
bash build_media.sh
```

Copy the results from `out/media/` into `../public/media/`. Each scene loops seamlessly over 8 seconds at 24 fps (the smoke and ink use a one-second crossfade at the seam; the rest are mathematically periodic).
