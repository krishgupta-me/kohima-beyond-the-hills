# Kohima — Beyond the Hills

A local, scroll-driven destination film in an original Three.js gallery. Read together, The Land, The People and The Spirit move from discovery to connection and belonging.

## Run the website

The companion **Kohima - Beyond the Hills.html** is a standalone production build. Open it in a current browser. All the media, fonts and code are embedded.

For the editable Vite project, use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

For production checks and a production preview:

```sh
npm run lint
npm run build
npm run preview
```

`dist/` is the static site. To recreate the standalone version after a build, run `node scripts/standalone.mjs '/path/to/Kohima - Beyond the Hills.html'`.

## Experience

Scroll after choosing Enter. Select a chapter to jump to it, open Field notes to see the chapter’s photography credit and context, and press Escape to close the notes. Sound starts only after a user gesture. Scroll through the last gallery to return to the opening, or select Watch again.

Reduced motion and WebGL fallback use the same chapter timing and controls. For renderer testing, `?q=0` selects the highest of seven pixel-ratio presets and `?q=6` the lowest. `?film=720` or `?film=1080` selects a frame-pack resolution explicitly on the served site.

## Media and provenance

- The opening photo shows Kohima at dawn. The evening gallery uses a colour-graded photograph of the Kohima hills.
- All chapters use motion on credited documentary photographs. The credits in Field notes link to the original photos and their licenses. Adapted photographs retain their source licenses.
- Three synthesized ambient beds blend across the chapters. The return uses Krish Gupta’s supplied Kohima sonic logo. The audio beds are compositions.
- The source and rendering code are an independent implementation in React, strict TypeScript, Vite and Three.js r186.

## Edit or regenerate

Narrative and timings are in `src/story.ts`, the room and camera in `src/gallery.ts`, and the attribution register in `src/photo-credits.json`. Both 24 fps WebP variants are already included.

`scripts/pack.py` accepts a directory of extracted documentary JPEG frames via `--footage`. It reads the supplied classroom cut’s mist shot from 0.32s (38 frames), the valley from 38.65s (72 frames) and the floral detail from 42.25s (56 frames), all sampled at 24 fps. The inputs are named `mist-0.jpg`, `valley-0.jpg`, `floral-0.jpg` and so on. The generator uses Pillow and writes KBH1 chunks of up to 24 frames with a little-endian offset table.
