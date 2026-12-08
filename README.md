# Kohima Tourism · Beyond the Hills

A conceptual destination identity and travel guide for Kohima, Nagaland, India. The site includes eleven destination guides, five editorial stories, five curated itineraries, searchable discovery, an interactive map and a browser-based one-to-seven-day itinerary planner. The homepage links to the three-chapter cinematic journey.

## Run locally

Use Node.js 22.12 or newer.

```
npm ci
npm run dev
```

Open the local URL printed by Vite. A production build is included in the project archive. To rebuild and serve it locally:

```
npm run build
npm run preview
```

Use an HTTP server for the production build so shared URLs and route paths resolve correctly.

## Open the bundled production website

The archive includes a built copy under `dist/`. On macOS, open **Open Kohima.command** from the extracted folder. Keep the Terminal window open while browsing. With Python 3 on any platform, you can also run:

```sh
python3 scripts/serve.py
```

The launcher opens the local URL in your browser and prints it in Terminal. The public cinematic journey animates credited photographs.

## GitHub Pages

The published site is available at [Kohima — Beyond the Hills](https://krishgupta-me.github.io/kohima-beyond-the-hills/). GitHub Pages publishes the root of the `gh-pages` branch. Set `SITE_URL` to the full Pages URL when running `npm run build`, then publish the contents of `dist` with a `.nojekyll` marker.

## Edit content and assets

| File | Content |
| --- | --- |
| `src/destinations.json` | Destination slugs, coordinates, access notes, related places and sources |
| `src/photos.json` | Photo titles, alt text, authors, original files and licences |
| `src/editorial.ts` | Experience themes, articles, visitor notes and responsible travel principles |
| `src/journeys.ts` | The five brand journeys and their editable itinerary presets |
| `journey/` | Vite project and media for the cinematic experience |
| `src/routes.json` | Top-level route titles, descriptions and social images |
| `src/styles.css` | Brand and layout tokens, responsive compositions and motion |
| `src/trip-model.ts` | Itinerary validation, local groupings and share-link format |

The logo and favicon use the supplied studio artwork. The hero lettering and decorative horn curve use SVG extracts of supplied artwork. Outfit is used for display and supporting text. The custom Contour wordmark is used as supplied artwork. Photo attribution is available under **Sources \& Photography** and linked from the footer and stories. Documentary photos are self-hosted as WebP; social previews are JPEG. The visitor sources were reviewed on 30 November 2026.

## Map and planner

The map uses Leaflet with OpenStreetMap tiles and visible attribution. Destination filters and links work through the list when tiles are unavailable. At present, the map has no offline cache or turn-by-turn routing. OpenStreetMap provides tiles on a best-effort basis. For higher-traffic deployments, specify an appropriate tile service and its required attribution in `src/map.tsx`.

Bookmarks and the current itinerary persist in local storage. Users can export text, print a clean itinerary or share a link, and clear saved data from Saved Places. A shared itinerary loads as a preview until the reader chooses to use it. Suggestions keep outings in the same area when possible and set aside separate days for strenuous treks. Current travel times, access, costs and opening hours should be checked against the linked official sources.

## Verify

```
npx playwright install chromium
npm run build
npm test
```

To test with a compatible Chromium browser that is already installed, set `BROWSER_EXECUTABLE` to the full executable path. The suite checks route and asset links, responsive layouts, keyboard navigation, map pins, search, saves, itinerary editing, export and sharing. It also runs automated axe checks on the main visitor flows.

Beyond the Hills is an independent conceptual branding project with no Government of Nagaland affiliation.

