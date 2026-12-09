# Product plan

Updated 2026-12-09, building on the product ideas of 2026-10-30. These are
directions for making the BRO XML Viewer more useful, roughly in build order.
They are plans, not commitments. The PostHog events (`files_processed`,
`bro_location_loaded`, `layer_toggled`, `chart_option_changed`, ...) and
session replays should keep deciding the order.

## Principle: a focused viewer

The app shows what is in the files and in the registry. It does not design
anything.

- **In scope:** reading, comparing, placing in context, exporting, checking
  data quality.
- **Out of scope:** pile, foundation and sheet pile calculations; soil models
  that fill in layers between locations; site plans and drawing tools;
  editing measurements; a project file format of our own.
- **Interpretation** (Robertson, NEN 9997-1 classification) only as
  overlays you can switch on, clearly labelled, with the raw data primary.
  Never in the length profile.
- **Model data** (GeoTOP, LHM) only as background layers you can switch on,
  visibly separate from measurements and labelled as model output.
- **Speed is a differentiator.** Protect it as features land.

## 1. Layout: a three-pane app window

Replay shows heavy map use, but the map lives in the narrow left column at a
fixed 600px height (`app/components/map-section.tsx`). Replace the current
two-column page with a three-pane layout in the style of Apple Notes or Bear.

```
┌───────────┬──────────────────┬──────────────────────────────────┐
│ Projects  │ Files & views    │ Workspace                        │
│           │                  │  [Map] [Chart] [Split]           │
│ ● Session │ VIEWS            │ ┌──────────────────────────────┐ │
│   Site A  │  ↗ Profile A–B   │ │  map                         │ │
│   Site B  │  ▥ CPTs 1–6      │ │                              │ │
│           │ FILES            │ ├──────────────────────────────┤ │
│ + New     │  ▪ CPT000…364    │ │  selected chart / profile    │ │
│           │  ▪ sonde3.gef    │ └──────────────────────────────┘ │
│           │ [drop files]     │                                  │
└───────────┴──────────────────┴──────────────────────────────────┘
```

- **Projects (left).** "Session" at the top for unsaved work, the default
  for anyone who drops in a file. Collapses or hides, so new users see two
  panes.
- **Files and views (middle).** The file table becomes a compact list: type
  icon, name or BRO ID, depth, date; sorting in a menu. Views (profiles,
  side-by-side sets) above the files. Upload and drop happen here.
- **Workspace (right).** Map, chart or split. Unlike a notes app the map is
  both navigation and content, and a profile needs map and chart together.
  Split by default on wide screens. Address search and registry layers move
  inside the map.
- **App window.** The page fills `100dvh` and each pane scrolls on its own.
  The marketing header becomes a slim bar; the footer moves to `/info`.

Things to protect:

- **Keep the map mounted.** Hide it rather than unmount it when switching to
  a chart, so MapLibre doesn't initialise again.
- **SSR of `/:broId`.** Object pages must still render server-side, with the
  canonical link and edge caching intact.
- **Mobile.** Panes become pages you step through: projects → list →
  workspace. Check the mobile share in PostHog before investing here.
- **Analytics continuity.** Keep event names, so before and after can be
  compared.

## 2. Projects and shareable work

A registry object has a permalink; a set of objects does not.

- **Projects in IndexedDB.** A project is a name, a list of files and its
  views (profile lines, axis ranges, layers switched on). Store the original
  GEF/XML bytes, not parsed objects, and parse again on open, so parser
  improvements reach old projects and there is no internal format to
  migrate. Registry objects can be stored as a BRO ID, or as XML to work
  offline. localStorage is too small for this (about 5 MB, strings only).
  The session store (`app/state/session-files.ts`) gets a persistence layer
  underneath.
- **Export as a zip.** The original GEF/XML files plus a small
  `project.json`. Anyone can open it with or without this app.
- **Share links.** A URL that encodes BRO IDs, view options and a profile
  line, so a colleague can open "these six CPTs at NAP scale". Works for
  projects with only registry objects; uploads cannot travel in a URL.
- **Privacy.** Uploaded files never leave the browser. Say so in the UI;
  it matters to consultants with client data.
- **Print styles** for the detail panel.

### URLs

- Keep `/:broId` as a path. It gives one canonical, cacheable, indexable
  URL per object. The loader already sets `rel="canonical"`, redirects to
  the canonical ID and sends `Cache-Control`.
- Use query parameters for state around it: `/?ids=CPT…,BHR…&nap=1` for a
  set, `/CPT…?view=split` for view state on one object. The canonical link
  stays on the bare path.
- Consider a sitemap of popular object pages. The sitemap now only lists
  `/`, `/info` and `/feedback`.

## 3. From one object to a site

Everything today is per object. Geotechnical work is about a site.

- **CPTs side by side** on a shared depth or NAP axis, each in its own
  column. `app/util/nest-plots.ts` already composes Plot panels on a shared
  depth axis, and `app/util/chart-axes.ts` already derives NAP elevation.
  This is the first step towards the profile.
- **Length profile (fence diagram).** Draw a polyline on the map and set a
  corridor width (e.g. 25 m). Every loaded CPT and borehole inside the
  corridor is projected onto the line.
  - x-axis: distance along the line; y-axis: m NAP, each column starting at
    its surface level (`getSurfaceLevel` in `app/types/bro-data.ts`).
  - Boreholes as narrow lithology columns in the existing colours; CPTs as a
    qc trace (Rf optional) in a fixed-width band.
  - Show each location's offset from the line.
  - Vertical exaggeration control and a shared depth range.
  - Click a column to open that file.
  - Export as SVG/PNG with the existing download buttons, and the line as
    GeoJSON.
  - No connected layers between locations: that would be interpretation.
- **Load everything inside a polygon** on the map. The registry tiles and
  the `/:broId` loader do the hard part. Shares the map drawing code with
  the profile line.

## 4. Context layers for the profile

All switchable, all labelled as model output, all secondary to the
measurements.

- **GeoTOP lithology** behind the columns. TNO voxel model, 100 × 100 ×
  0.5 m, most likely lithology class per voxel, CC-BY, over OPeNDAP at
  `https://www.dinodata.nl/opendap/GeoTOP/geotop.nc`. Check CORS; it may
  need to go through the Cloudflare worker.
- **Measured groundwater.** GLD levels from nearby GMW wells as points.
  GMW/GLD are already parsed.
- **LHM (Landelijk Hydrologisch Model).** Deltares and WENR for
  Rijkswaterstaat; 250 × 250 m cells, 8 model layers.
  - GHG and GLG as dashed lines; the head in the first aquifer below the
    Holocene as a line. That shows where the deeper water pushes up harder
    than the water table, without any uplift calculation.
  - LHM is aimed at average and dry conditions. Label its GHG as a regional
    model estimate, not a design high water level; measured GLD stays
    leading.
  - The 8 layers are schematised aquifers and aquitards, not lithology.
    Show heads as lines, not as a layer model.
  - Delivery: convert the grids once to Cloud-Optimized GeoTIFF on R2 and
    read cells with range requests through the existing `geotiff` library.
    No backend needed.
  - **Open:** formats and licence on the NHI data portal. The licence
    decides whether we may host the data again. Check before building.
- **Ground surface from AHN** under the profile. Off by default; useful for
  spotting a wrong surface level in a file.

## 5. Exports that land in existing tools

CSV (GEF only) and GeoJSON exist.

- **GEF export.** D-Series, Plaxis and most Dutch in-house scripts read
  GEF. Build it as a writer in `@bedrock-engineer/gef-parser`, next to the
  reader, and test it by reading the output back with our parser and
  pygef.
- **CSV/JSON for BRO data.** The README promises it, but only GEF has a CSV
  export today.
- **One-click PDF report** per object or per loaded set. The marketing card
  advertises PDF reports as a paid service, so a basic free version doubles
  as a lead magnet.
- **One Excel workbook** for all loaded objects.

## 6. Registry discovery

The map shows locations but little else. The bigger map from section 1
makes this pleasant.

- **Filters** by date, depth, quality regime and bronhouder.
- **Nearby objects** list with distances when something is selected.
- **GMW and GLD on the map.** Only CPT, BHR-GT and BHR-G have tile layers
  now.
- **Links between related objects:** a well to its level data, a borehole
  to its lab samples, a dissipation test to its CPT (with t50 as an
  optional derived value).

## 7. Interpretation overlays

Dutch engineers expect derived values on a CPT. Keep them on the classic
plot, switchable and labelled, and out of the profile.

- Friction ratio, Robertson soil behaviour type, NEN 9997-1 table 2.b
  classification.
- Simple correlations such as undrained shear strength or relative density.
- For boreholes, a consistency check against a neighbouring CPT.

## 8. Data quality

Nobody else offers this for BRO data.

- The depth-coverage chart, now behind the `bore-interval-coverage` flag.
- CPT zero-load drift chart.
- Flag depth gaps and IMBRO/A objects in the file list.
- **Parser warnings** shown clearly per file and exportable. Builds on
  `app/util/gef-warnings.ts`.

## 9. Parser fixes to check

Open Geotechniek Studio adapted our gef-parser and bro-xml-parser and lists
these as their own additions. Check whether they are bugs in ours, using
their public GEF and BRO test files:

- Trailing column separators at the end of a GEF line treated as valid.
- Windows-1252 decoding, with a note of where characters were converted.
- Warnings for unknown units.

## Housekeeping

- README: the map uses MapLibre, not Leaflet; remove or deliver the CSV/JSON
  export for BRO data.
- There are no tests in the repository. Add them at least around the
  profile projection and the project persistence.

## Build order

1. Three-pane layout with the "Session" project only (1).
2. Projects in IndexedDB, zip export and share links (2).
3. CPTs side by side, then the length profile and polygon loading (3).
4. GEF export in gef-parser (5).
5. Context layers: GeoTOP and measured GLD first, LHM once the licence is
   clear (4).
6. Registry filters and nearby objects (6).

Interpretation overlays (7), data quality (8) and the parser checks (9) can
slot in between whenever there is a gap; none of them depend on the layout.
