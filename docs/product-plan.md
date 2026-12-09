# Product plan

Updated 2026-12-09, building on the product ideas of 2026-10-30. These are
directions for making the BRO XML Viewer more useful, roughly in build order.
They are plans, not commitments. The PostHog events (`files_processed`,
`bro_location_loaded`, `layer_toggled`, `chart_option_changed`, ...) and
session replays should keep deciding the order.

## Principle: a focused viewer, in layers

Viewing GEF and BRO XML files is the product. Everything else is a layer
the user opts into, and nobody meets a layer they did not ask for.

1. **View.** Drop a file or pick a location on the map and read it. No
   account, no project, no setup. This stays exactly as quick as today.
2. **Compare.** Select several files and show them side by side on a shared
   NAP or TAW level, or along a profile line. A mode you switch on, not a
   thing you create.
3. **Keep.** Save the loaded files and comparisons as a project, to come
   back to later. Only offered once there is something worth keeping.

Scope:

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

## 1. Layout: a bigger map, panes that appear when needed

Replay shows heavy map use, but the map lives in the narrow left column at a
fixed 600px height (`app/components/map-section.tsx`). Move to an app window
with panes, in the spirit of Apple Notes or Bear, but start with two panes
and add the third only for users who keep projects.

Default, for every visitor:

```
┌──────────────────┬──────────────────────────────────────────┐
│ Files            │ Workspace                                │
│                  │  [Map] [Chart] [Split]                   │
│ ▪ CPT000…364     │ ┌──────────────────────────────────────┐ │
│ ▪ BHR000…12      │ │  map                                 │ │
│ ▪ sonde3.gef     │ ├──────────────────────────────────────┤ │
│                  │ │  selected chart                      │ │
│ [drop files]     │ └──────────────────────────────────────┘ │
└──────────────────┴──────────────────────────────────────────┘
```

After the first "Save as project", a projects pane appears on the left
(collapsible, like Bear's sidebar):

```
┌───────────┬──────────────────┬──────────────────────────────┐
│ Projects  │ Files & views    │ Workspace                    │
│ Site A    │ VIEWS            │                              │
│ Site B    │  ↗ Profile A–B   │                              │
│           │ FILES            │                              │
│           │  ▪ CPT000…364    │                              │
└───────────┴──────────────────┴──────────────────────────────┘
```

- **Files (middle).** The file table becomes a compact list: type icon,
  name or BRO ID, depth, date; sorting in a menu. Upload and drop happen
  here. Saved views only show up here inside a project.
- **Workspace (right).** Map, chart or split. The map is both navigation and
  content, so split is the default on wide screens. Address search and
  registry layers move inside the map.
- **App window.** The page fills `100dvh` and each pane scrolls on its own.
  The marketing header becomes a slim bar; the footer moves to `/info`.

Things to protect:

- **Keep the map mounted.** Hide it rather than unmount it when switching to
  a chart, so MapLibre doesn't initialise again.
- **SSR of `/:broId`.** Object pages must still render server-side, with the
  canonical link and edge caching intact.
- **Mobile.** Panes become pages you step through: (projects →) list →
  workspace. Check the mobile share in PostHog before investing here.
- **Analytics continuity.** Keep event names, so before and after can be
  compared.

## 2. Comparing: side by side and profiles

Comparing is a mode on the files already loaded, not something to create
or name.

- **Side by side.** Select two or more CPTs or boreholes in the list and
  choose "Side by side". Each gets a column on a shared vertical axis:
  depth, NAP or TAW. `app/util/nest-plots.ts` already composes Plot panels
  on a shared depth axis, and `app/util/chart-axes.ts` already derives NAP
  elevation.
- **Vertical datum.** NAP for Dutch data (BRO is always NAP). TAW for
  Belgian data: GEF and DOV XML from Flanders (section 11). Read the datum from the file
  header; never convert between NAP and TAW silently, because the offset is
  not a constant. Files on different datums cannot share an axis without an
  explicit choice from the user.
- **Profile line.** See section 4. Also a mode: draw a line, look, close it.
- Leaving the mode returns to the plain viewer with nothing left behind.
  The state can live in the URL (see below), so it is shareable without
  saving anything.

## 3. Keeping: projects (optional)

For users who return to the same site. Never required, never in the way.

- **Entry point.** A "Save as project" action once more than one file is
  loaded or a comparison is open. Before that, no projects UI exists.
- **Projects in IndexedDB.** A project is a name, a list of files and its
  saved comparisons (profile lines, axis ranges, layers switched on). Store
  the original GEF/XML bytes, not parsed objects, and parse again on open,
  so parser improvements reach old projects and there is no internal format
  to migrate. Registry objects can be stored as a BRO ID, or as XML to work
  offline. localStorage is too small for this (about 5 MB, strings only).
  The session store (`app/state/session-files.ts`) gets a persistence layer
  underneath that only switches on inside a project.
- **Storage choice.** TinyBase for the project metadata (projects, views,
  file references, settings) is worth considering, especially if
  cross-tab sync or shared projects come later. File bytes go in plain
  IndexedDB keyed by content hash, not in TinyBase. Call
  `navigator.storage.persist()` when the first project is created.
- **Export as a zip.** The original GEF/XML files plus a small
  `project.json`. Anyone can open it with or without this app.
- **Privacy.** Uploaded files never leave the browser. Say so in the UI;
  it matters to consultants with client data.
- **Print styles** for the detail panel.

## URLs and sharing

A registry object has a permalink; a set of objects does not yet.

- **Share links.** A URL that encodes BRO IDs, view options and a profile
  line, so a colleague can open "these six CPTs at NAP scale" without
  anyone saving a project. Uploads cannot travel in a URL.
- Keep `/:broId` as a path. It gives one canonical, cacheable, indexable
  URL per object. The loader already sets `rel="canonical"`, redirects to
  the canonical ID and sends `Cache-Control`.
- Use query parameters for state around it: `/?ids=CPT…,BHR…&nap=1` for a
  set, `/CPT…?view=split` for view state on one object. The canonical link
  stays on the bare path.
- Consider a sitemap of popular object pages. The sitemap now only lists
  `/`, `/info` and `/feedback`.

## 4. Profile line and site loading

Everything today is per object. Geotechnical work is about a site. Both
features below are part of the "compare" layer: modes, not projects.

- **Length profile (fence diagram).** Draw a polyline on the map and set a
  corridor width (e.g. 25 m). Every loaded CPT and borehole inside the
  corridor is projected onto the line.
  - x-axis: distance along the line; y-axis: m NAP or m TAW, each column starting at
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

## 5. Context layers for the profile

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

## 6. Exports that land in existing tools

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

## 7. Registry discovery

The map shows locations but little else. The bigger map from section 1
makes this pleasant.

- **Filters** by date, depth, quality regime and bronhouder.
- **Nearby objects** list with distances when something is selected.
- **GMW and GLD on the map.** Only CPT, BHR-GT and BHR-G have tile layers
  now.
- **Links between related objects:** a well to its level data, a borehole
  to its lab samples, a dissipation test to its CPT (with t50 as an
  optional derived value).

## 8. Interpretation overlays

Dutch engineers expect derived values on a CPT. Keep them on the classic
plot, switchable and labelled, and out of the profile.

- Friction ratio, Robertson soil behaviour type, NEN 9997-1 table 2.b
  classification.
- Simple correlations such as undrained shear strength or relative density.
- For boreholes, a consistency check against a neighbouring CPT.

## 9. Data quality

Nobody else offers this for BRO data.

- The depth-coverage chart, now behind the `bore-interval-coverage` flag.
- CPT zero-load drift chart.
- Flag depth gaps and IMBRO/A objects in the file list.
- **Parser warnings** shown clearly per file and exportable. Builds on
  `app/util/gef-warnings.ts`.

## 10. Parser fixes to check

Open Geotechniek Studio adapted our gef-parser and bro-xml-parser and lists
these as their own additions. Check whether they are bugs in ours, using
their public GEF and BRO test files:

- Trailing column separators at the end of a GEF line treated as valid.
- Windows-1252 decoding, with a note of where characters were converted.
- Warnings for unknown units.

## 11. Flanders: DOV XML and Belgian GEF

GEF is used in Flanders too, and the Databank Ondergrond Vlaanderen (DOV)
has its own XML format. Supporting both makes the viewer useful on both
sides of the border, and nobody offers a quick DOV file viewer.

- **DOV XML parser.** A separate package next to gef-parser and
  bro-xml-parser, so other tools can use it too. Start with CPTs
  (sonderingen) and boreholes (boringen); groundwater and lab data later.
  Collect public sample files first and check the published schema.
- **Belgian GEF.** Already readable. Check that Belgian headers parse
  cleanly: the coordinate system code, Lambert coordinates and TAW heights.
- **Coordinates.** Belgian Lambert 72 (EPSG:31370), and Lambert 2008
  (EPSG:3812) in newer data, next to RD. Add the proj4 definitions;
  `app/util/coordinates.ts` assumes RD today.
- **Heights in TAW.** Belgian data uses TAW. Plots and the side-by-side
  view take the datum from the file (see section 2). A profile that crosses
  the border needs an explicit choice from the user, never a silent
  conversion.
- **Lithology.** Belgian descriptions do not follow NEN 5104. They need
  their own mapping to colours and patterns, next to
  `app/util/bro-lithology.ts` and `app/util/nen-lithology.ts`.
- **Map.** A layer of DOV locations, like the BRO registry tiles, and a
  Flemish basemap (Digitaal Vlaanderen). Check DOV's services, terms and
  licence before loading from them.
- **Profile line.** Compute distances in a metric projection that fits the
  line, so profiles work in Flanders and across the border.
- **Site.** Decide whether Flanders gets its own front door, like the
  existing `bro.*` and `gef.*` split in `app/site/site-config.ts`, or stays
  part of the GEF site.

## Housekeeping

- README: the map uses MapLibre, not Leaflet; remove or deliver the CSV/JSON
  export for BRO data.
- There are no tests in the repository. Add them at least around the
  profile projection and the project persistence.

## Build order

1. Two-pane layout with the bigger map; no projects UI (1).
2. Side by side on depth, NAP or TAW, plus share links in the URL (2).
3. Profile line and polygon loading (4).
4. Optional projects in IndexedDB, with zip export (3).
5. GEF export in gef-parser (6).
6. Context layers: GeoTOP and measured GLD first, LHM once the licence is
   clear (5).
7. Registry filters and nearby objects (7).
8. Flanders: check Belgian GEF first, then the DOV XML parser, Lambert
   coordinates and a DOV map layer (11).

Interpretation overlays (8), data quality (9), the parser checks (10) and
the Belgian GEF check (11) can slot in between whenever there is a gap;
none of them depend on the layout.
