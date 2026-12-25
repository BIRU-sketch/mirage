# Spatial database

The game reads local files in `public/world`. Release builds copy the files to `dist/world`. Binary integers are little-endian and `.gz` means gzip. East is positive X, south is positive Z. For longitude λ and latitude φ in degrees, use `X = (λ − 38.76) × 109962` and `Z = (8.98 − φ) × 110601`. Elevations are metres relative to 2200 m above sea level. These equations approximate the tangent plane over the playable area and are shared by the client and exporter.

## Tiling and height

An 80 by 80 grid of 512 m cells starts in the northwest at (−20480, −20480). Four by four cells form a bundle. Bundle IDs are row-major from 0 to 399. Within a bundle, cells are also row-major. See `src/world/packets.ts` for conversion functions. Each decompressed block or tree bundle starts with 17 unsigned 32-bit absolute byte offsets. The first offset is 68 and the last is the buffer length. Cell i uses the half-open interval from offset i to offset i+1. Adjacent equal values indicate an empty cell.

- `relief.bin.gz` is a 1537 by 1537 unsigned 16-bit grid of vertices with 32 m spacing and origin (−24576, −24576). Divide values by 20 and add 1600 for metres above sea level. The two terrain triangles share the northwest-to-southeast diagonal.
- `ortho.jpg` is a 4096 by 4096 RGB mosaic over the same buffered extent. The row index increases southward. The 3D renderer also uses `cover.bin.gz` for broad land cover over the inner playable extent.
- `mass.bin.gz` has 6144 by 6144 unsigned bytes. Each covers a five-metre square. Its extent is ±15360 m. Square the stored value divided by 12 for approximate metres of height above the surface. Ordinary buildings and the roofs of authored sites share this field. A single height per cell cannot represent the air under a skybridge.
- `trees/N.bin.gz` packs one unsigned 32-bit word per candidate. Bits 0–9 and 10–19 give local X and Z in half metres, bits 20–25 give height in half metres, and bits 26–27 select a canopy type.

## Building records

`structure.json` lists the occupied bundle IDs and exporter totals. Read `blocks/N.bin.gz` using the bundle directory above. Each cell is a concatenation of records without padding.

| Byte | Encoding | Meaning |
| --- | --- | --- |
| 0, 2 | unsigned 16-bit pair | centre X and Z relative to the cell origin, units 1/32 m |
| 4, 6 | unsigned 16-bit pair | width and depth, units 1/16 m |
| 8 | signed 16-bit | angle in units of π/32768 radians |
| 10 | unsigned 16-bit | height in tenths of a metre |
| 12–14 | three bytes | facade family, roof family and variation seed |
| 15 | byte | number of outline vertices |
| 16 onward | signed 16-bit pairs | outline points relative to the centre, units 1/16 m |

Advance by `16 + 4 × vertexCount`. The optional ring is in world axes. A zero-length ring means the oriented rectangle is used. `overview.bin.gz` concatenates 18-byte records for the highest tier, consisting of a 16-bit cell ID and the 16-byte header. The header still carries the original vertex count but the overview never includes ring data. The streaming code reuses these silhouettes until a local bundle supersedes them.

`scripts/world/sites.json` lists offline exclusions for authored architecture as [name, x, z, radius, height]. `src/world/parcels.ts` adds runtime overrides. This permits authoring and inspecting a replacement without modifying the underlying geographic record.

## Transport and place names

`streets.bin.gz` concatenates routes. Four unsigned bytes hold class, flags, lane count and width in quarter metres. Two unsigned 16-bit integers give point count and name index. Each point is a signed 32-bit X and Z pair in tenths of a metre. The class constants are in `src/world/network.ts`. Mask values 1, 2, 4 and 8 indicate bridge, one-way, unpaved and roundabout.

`flows.json.gz` contains arrays of signed, one-based indices into this ordered route array. Negative indices reverse traversal. `transit.json` contains the rail paths, stops and signal positions. The indexed names and destinations in `index.json.gz` and the sub-city polygons in `districts.json` drive search, the atlas and flight instruments. They share the same metre-based coordinates. A newly exported street file must be paired with its matching flows and name index.

The speculative Kinf service uses a list of roof identifiers in `src/world/kinf.ts` linked to the tower origins in `scripts/world/sites.json`. The atlas and the renderer use one schedule built against the graded relief. Its fleet of 19 vehicles repeats a circuit in about 1,019 simulated seconds. Each platform has 17 seconds of dwell time. The flight path uses separate eased lift, banked cruise and descent phases. Timetables follow elapsed simulation time independently of changes to the solar clock. The atlas suspends elapsed time and traffic. The waypoint and terminal strip indicate the next event at the selected platform. Tests sample the route against terrain, building mass and selected landmarks. This is a visual model for an invented 2057 city.

## Rebuilding and verifying

Run the following from the repository root with Python and uv installed. The rebuild writes to `public/world` and downloads large source assets. Use a separate working copy when comparing survey vintages.

```sh
uv venv .venv
uv pip install -r scripts/world/requirements.txt
.venv/bin/python scripts/world/rebuild.py --help
.venv/bin/python scripts/world/rebuild.py
npm test
```

The scripts use `.cache/raw` and `.cache/city`. The shipped package already contains the playable output. Do not rely on the latest upstream exports being byte-identical to the original surveys. Capture file checksums and the source date before replacing the database. The spatial tests walk the complete bundle directories, count the optional rings and compare each overview entry with the full record. [Credits and reuse terms](../public/NOTICE.txt) accompany the machine-readable data.


## Sky data

These assets are independent of the GIS pipeline. Rebuild from the project root with Node.js 26 after installing the development dependencies. The celestial catalogue and lunar scripts use the cached source files in `.cache/raw/` or fetch them on a fresh machine and verify their digests.

| Command | Gzipped product | Contents |
| --- | --- | --- |
| `node scripts/world/ephemeris.mjs` | `addis-2057.bin.gz` | 8,763 records, 12 little-endian signed 16-bit words each. See `src/world/ephemeris.ts` for the scale factors. |
| `node scripts/world/optical.mjs` | `columns.bin.gz` | 256 × 112 RGBA8. Square-root optical column lengths and visibility of the sky along the incident ray. |
| `node scripts/world/moon.mjs` | `moon.bin.gz` | 360 × 180 R8, east longitude from zero and north at the top. |
| `node scripts/world/stars.mjs` | `stars.bin.gz` | 5,044 J2057.5 approximate direction vectors, magnitude and B−V colour. Five signed 16-bit words per star. |

## Building profiles

The original height and ground polygon define each parcel. A deterministic algorithm can split taller developments into a podium, an upper bar, two wings, or terraced plates. For nonrectangular parcels the worker searches for a point from which all vertices are visible before shrinking the floor plate. Complex outlines that fail this test retain a single mass. The instance record uses a negative roof style to carry the floor count below a raised plate, so shops and paving stay at grade. The spatial test verifies support, foundations, total height and the original ground outline across the released database. It recorded 2,714 stepped structures, of which 1,352 have irregular outlines and 36 have parallel wings. These upper floors are procedural design choices.

## Market layout

Rebuild the market layer after the roads and block footprints with `node scripts/world/market.mjs`. Each 10-byte record in `merkato.bin.gz` contains x and z as unsigned offsets from (−3328, −6144) at 32 units per metre, signed bearing in half turns divided by 32768, an unsigned byte each for trade and tarp color, and an unsigned 16-bit seed. The packer considers two street edges, tests 4.01 × 3.05 m trading plots against nearby polygons, overlapping plots, carriageways and the enclosures at Grand Anwar Mosque and St Raguel Church. Poles and counters sit within this area. The overhead cloth can project past it. Placement is reproducible across levels of detail.

## Waterways and bank planting

The road mesh includes the distant water ribbon. Below 360 m above terrain, a secondary 768 m terrain square in the transport worker follows the drone on a 128 m grid. Within this patch the renderer exchanges complete 32 m terrain cells for a refined mesh. The worker inserts new edges on the waterline and top of each bank. Height displacement falls to zero at the patch boundary. Shore plants use interpolated triangle heights, as does the minimum drone clearance. A fresh terrain square is applied as a unit on the animation tick.

Run `node scripts/world/rivers.mjs` after the street, building and landmark stages. The pipeline places trees and plants near water while checking footprints, previously accepted roots, the central river walk and the transport network. `banks.bin.gz` is little-endian, with 12,801 unsigned 32-bit offsets into the decompressed array of 32-bit words. Each of the 6,400 cells has a high bank and a waterline range. A word contains 12 bits each of local east and south at 1/8 m, three species bits, and five height bits in half metres for trees or tenths of a metre for smaller plants. Waterline clusters use a shared seed to add nearby plants on the exact mesh. The packed version contains 68,135 tree origins and 293,363 smaller plant origins. As with other foliage their size and location are illustrative.

## Sky visibility and ground cover

The `openness` pass runs after `mass` in `scripts/world/rebuild.py`. Recompute both after changing significant building heights. `openness.bin.gz` is an R8 field of obstruction factors at 1, 11, 31 and 71 metres above the ground. Its four packed squares have sides of 3072, 1536, 768 and 384 samples, respectively. Each of sixteen azimuths contributes the squared sine of its highest elevation angle. A small spatial filter smooths the grid. At runtime the renderer stores this data in mip levels 1–4 of the roof texture, leaving level 0 available for the full-resolution mass data. LOD selects the receiver height explicitly.

The paving worker constructs a local exclusion mask from walls, street edges, footpaths, watercourses and civic sites. A one-metre world lattice supplies two independently sized and wind-animated plant cards per accepted root. The vertex shader varies type and density with land cover and local noise. The 56 m root patch moves in steps of 16 m. Geometry fades between 21 and 42 m. Root slopes come from the same triangles as the ground. A 448-square R8 field darkens the soil below each pair. On devices with only 16 or 17 fragment samplers the river shader omits this field and the extra gravel texture. The cards, their distribution and local soil tint are artistic interpretations.

## Cloud sampling

`python scripts/world/dither.py` regenerates `public/art/offsets.bin` from the fixed seed. This 16 KiB R8 texture stacks sixteen 32 × 32 slices, with a cyclic temporal distance and wrapped spatial distances. Each of 256 ranks occurs 64 times in the full tile. An interleaved ray sees the next slice when it is scheduled again four integrations later. `tests/air.test.ts` checks the distribution and compares selected low and high spatial and temporal harmonics.

## Forecourts and parking

`python scripts/world/rebuild.py --from-stage plots` prepares the frontage layer from the existing source cache and built world. `plots.py` reads closed parking areas and exclusion polygons for gardens, playing fields and other incompatible sites. `courts.mjs` tests plots against the road network, relief, tree positions, building envelopes, reserved landmarks, markets and previously accepted rows. Bays in mapped lots are tested against the original outline. Other rows face a nearby road and require sufficient space for a path or vehicle access. Separation uses oriented boxes and a second centre-line distance check at road ends. These are conservative visual placement rules. Any driveways, seats, car spaces and planting arrangements are fictional.

The current extract has 170 eligible mapped open lots. 79 receive fitted rows and a draped surface matching the lot outline. 14 have a proposed connection to a street. Across the city, 13,030 rows in 1,336 cells provide 16,385 places for a stationary car and 26,034 planted trees. The simulation selects a time-dependent fraction of the spaces for cars. The airport and stadium have their own layouts.

`courts.bin.gz` starts with 6,401 unsigned, 32-bit little-endian byte offsets. Each row uses two unsigned 16-bit positions at 32 units per metre relative to the containing 512 m cell, bearing as a signed 16-bit angle with 32,768 units per half turn, a byte each for type and number of 2.8 m modules and a 16-bit seed. The last offset points at a UTF-8 JSON array of source lot outlines and optional drive lines. The street worker makes and clusters small geometry from the rows. Active cells supply the stationary traffic batches. A parallel instance stream inserts the same roots into the ordinary tree renderer. See `tests/courts.test.ts` for slope, separation, indexing, service access and finite-geometry checks.

## Athletics and public space

`src/world/sportPark.ts` defines the Kazanchis athletic centre. The lookup for terraces and contact heights, footprint exclusions, tree rows and the distance-based route all use local metres. The three-lane loop has a horizontal centreline of 800 m. A painted service crossing shares the road toward its southern end. Sample points along the surrounding path are checked against oriented building envelopes, including adjoining parcels with centroids beyond the park.

`src/world/sportPark.ts` and `gardens.ts` grade the DEM before it is transferred to the workers. The main flight controller also takes the maximum height of nearby constructed surfaces. Roofs are never treated as a general flight floor.

## Authored silhouettes

Run `.venv/bin/python scripts/world/rebuild.py --from-stage mass --through openness` after changing major sites. `volume.mjs` projects triangles in the first two detail levels onto 16 subpixels per five-metre cell and keeps heights supported by at least four samples. This prevents a single light pole filling a cell. The openness stage uses the same graded terrain. There is no extra texture fetch in flight. Each chart below shows a 380 m square, north up, with brighter areas denoting taller structures.

![Previous and current estimates for the stadium, Science Museum, Commercial Bank, Addis Sport Park, The Weavers and Abeba Tower, left to right](previews/heightfields.png)

## Atlas photographs

`src/world/scenes.ts` pairs the curated destinations with time, lens and weather. `node scripts/atlas-stills.mjs` runs a separate local capture server and renders one WebP per place, using actual game geometry. Pass one or more scene IDs to update individual photos. Review `.cache/views` before copying the selected files into `public/views`. The viewer only changes the world lighting when Match light is enabled or a saved camera view is recalled. The current positions of animated objects can differ from an earlier exposure.

## Remote sensing and the forest

`scripts/world/canopy.py` uses HTTP byte ranges from two ETH 3-degree GeoTIFFs and keeps only the 30 relevant TIFF blocks in sparse files. It reprojects to 4,096 × 4,096 cells over the playable region, dividing the filtered heights by the fraction with data. Values with less than half of their support in known territory become unknown. It checks the conversion of both coordinate axes.

The satellite stage fetches the red (B04) and near-infrared (B08) bands from the same acquisitions as the true-colour image. `vegetation.py` verifies red-band scaling against each TCI, then computes (B08 − B04) / (B08 + B04) per 10 m sample. The offline grid retains 16,777,193 valid samples out of 16,777,216. Gaps fall back to visible colour. This is an estimate of growing vegetation at one date. It cannot identify a tree or distinguish a field from a park by itself.

`land.py` combines this index with the earlier canopy height estimate, visible colour, roads and occupation. The 400 bundles now contain 3,729,575 candidate tree positions. `scripts/world/plant-check.py` found 46,716 of them on cells with a valid index below 0.15 (1.25%), down from 93,636 out of 3,604,910 (2.60%). This measures agreement with the fitted imagery. The real tree count is unknown. The application makes additional exclusions for authored landmarks. It supplements this inventory with planted rows and gardens and with the river system.

`woodland.py` spreads the projected area of each crown, applying an overlap model before averaging coverage to a 20 m grid. `cover.bin.gz` contains 2,048 × 2,048 four-byte cells in north-to-south rows. The channels encode greenness, building fraction, a combined road and cropland field, and crown coverage. In blue, values above 128 represent paved road coverage. Below 128 they encode crop confidence. The shader decodes and interpolates the signed distances from 128. `foliage.bin.gz` supplies a repeating 1,024 × 1,024 field of surface direction, openness and relative height for a 640 m square of synthetic crowns. The terrain shader combines the two. Run `.venv/bin/python scripts/world/rebuild.py --from-stage canopy --through atlas` to reproduce from the earlier cached inputs.

## Home compounds

After regenerating `blocks`, `trees` and `courts` run `node scripts/world/homes.mjs` or include the `homes` stage in `rebuild.py`. The offline bake uses the same region index as parking, the oriented envelopes of neighbouring buildings, road and footway reservations, planting, court aisles, park outlines and authored zones. It rejects steep sites and deep concavities, looks for a supporting wall and tests different widths, offsets and depths in front of it. The accepted rectangle indicates space to dress, not a legal property boundary. This is a conservative layout against the model. It cannot check unmapped paths, identify real homes, or guarantee clearance of all edge cases, vegetation overhang and moving actors.

The 560,551 accepted strips in `yards.bin.gz` include 163,495 aligned to a mapped road. They break down into 222,251 open, 67,819 metal, 62,354 limewash, 17,293 stone, 9,130 terrace and 181,704 small veranda sites. These invented details mix locally with the actual size, shape and height of the building. There is no resident database. The wire format uses 6,401 little-endian U32 offsets followed by sorted 7-byte records per cell. U16 is the footprint's cell-local byte offset divided by four. U8 selects the ring edge, I8 shifts by quarter metres along the facade, U8 width and depth are eighth metres and U8 selects the design. The worker reuses each loaded building bundle and reads the directory once, on demand.

A dedicated 128 m page around the camera uses the site's lighting and surface program with the lettering sampler reassigned to gate leaves and walls. These packets cannot include signs. Smaller groups within a page are culled with a short shadow guard. Survey a fixed frontage using `node scripts/survey.mjs hCourt hLime hZinc hRock hTeak hWalk bunaA yardPepper`. Household activity is constrained to level open strips. As with people in the gardens, population, daylight and rain affect use. Pressing a flight key never changes the weather.

### Optional GPU-ready sheets

The offline desktop and local browser probe `EXT_texture_compression_bptc`. When present and the device supports at least 4096 pixels per axis, the game fetches BC7 KTX1 sheets. Otherwise it uses WebP, JPEG and a canvas drawn with bundled Ethiopic and Latin fonts. The satellite chart requests the source orthophoto on demand when terrain is compressed. A damaged or missing KTX falls back individually. The 34 KTX files use about 120 MiB on disk, including the full mip chains. The lists in `src/world/sheetIndex.ts` define the source names and target sizes. The [WebGL BPTC specification](https://registry.khronos.org/webgl/extensions/EXT_texture_compression_bptc/) requires both base dimensions to be divisible by four. The writer resamples 1254-pixel sheets to 1280 pixels and box-filters odd mip sizes in both axes. The shader's leaf vector and land classification inputs stay on the original path, as does the high-contrast glass triptych. Each compressed sheet belongs to one upload in one context. After upload the texture keeps its sizes and drops the large backing buffer. Avoid mutating or reuploading one of these sheets. Recreate it from its source file if a new WebGL context is required.

Run with the local dev server up and rebuild after changing the mosaic, house textures, any transit names, font files, illustrations or signs. ImageMagick, a C++17 compiler and OpenMP are offline dependencies. The writer clones a pinned version of [bc7enc_rdo](https://github.com/richgel999/bc7enc_rdo) in the local tool cache on first use. The encoder is absent from the runtime.

```sh
node scripts/world/letters.mjs
bash scripts/world/encode.sh .cache/ktx/letters.png
cp .cache/ktx/letters-7.ktx public/gpu/letters.ktx
npm run sheets
# One changed sheet, for example
npm run sheets -- interiors
node scripts/verify-sheets.mjs
node scripts/verify-textures.mjs
INVALID=1 node scripts/verify-textures.mjs
URL='http://127.0.0.1:5173/?textures=source' node scripts/verify-textures.mjs
```

### National Palace and landscape placement

The east-facing court, forecourt grade, fan of approaches, basins and public walks share a metric frame in `src/world/jubilee.ts`. The upper and lower courts use a common heightfield with the camera, surface mesh and pedestrian solver. The forecourt is blended into the DEM once before distributing samples to workers. The four lower water terraces have separate horizontal surfaces, vertical moving water sheets and camera floors. The ceremonial fountains use a smaller share of the existing ballistic jet system. Hybrid plots remove overlapping building observations without modifying the source extracts.

The architectural drafter can carry explicit roots. `Fabric.tree` records position, height and a species code. A copy or placement transforms roots with the mesh. The architecture worker transfers planting lists with the affected site layers. The grove renderer selects the same close branch models and distance impostors as in a forest. This replaces faceted ornamental palms at the museum, the theatre, the monument, the town hall and the palace. Plants near the palace appear above the clipped lawns and outside both porticoes. Garden visitors follow three routes. The clock interval is fictional and has no connection to museum opening times.

## Reconciling the source inventories with streets

`blocks.py` fuses the observations into `.cache/city/frontage/source`. It keeps the source totals, height metadata and packed outlines. The next stage, `streetfront.py`, reconciles them with the street layer in the game’s local metre coordinate system. It uses the same rounded grid and road widths as the runtime. Street widths are often estimates, especially on local lanes. These are modeling decisions for the 2057 scene. The operations do not establish surveyed boundaries, road ownership or actual demolition.

The serving layer has 1,120,780 forms derived from 1,124,161 source records. 187,108 records went through the adjustment pass. Subtracting the paved corridors left no usable piece of 6,269 and produced 2,888 additional pieces on divided lots. No observation at least 23 m high lost its entire representation. 309,583 forms have detailed perimeters and 4,146 appear in the long-distance skyline index before the landmark exclusions. The original source totals remain in `structure.json` under `stats`. Counts after reconciliation are under `frontage`. Survey, deduplication and rendering use distinct units.

A spatial tree finds collisions on street bends and at crossings. Wall cuts use mitered joins with a limited extension, a small allowance for quantization, and square ends flush with the axis endpoint on service roads. The near and far representations share a frame. An irregular outline keeps its own perimeter up close. A rectangle can replace it only if the perimeter and area both agree within tolerance. A designated landmark replacement is protected against changes to its selection point. The structure inventory, atlas, skyline, street-level mesh, collision walls and cast shadows share the same block stream. A coarse distant box can still enclose a corner or internal yard that the detailed view leaves open.

The tests below use a private staging directory so a complete build can be compared against the running game. Run them from the project root after the data acquisition stages. A normal full rebuild also runs `streetfront`. The later stages for materials, plants and urban details remain necessary.

```sh
.venv/bin/python scripts/world/streetfront.py --stage .cache/city/frontage/trial/world
.venv/bin/python scripts/world/frontage.py --visible --world .cache/city/frontage/trial/world
node scripts/world/survey-feet.mjs
.venv/bin/python scripts/world/footpaths.py source trial
```

The street check uses actual near outlines and the road ribbon widths. Bridges, paths, driveways classified as paths and hand-built sites fall outside that check. The local, collector, arterial, highway and rail layers have no remaining intersections in this test. 464 forms still touch the rounded service-road envelope. Many service axes terminate at loading doors. The check ignores vehicles, street furniture, trees, visitors and variations in elevation. Keep those limitations in mind when interpreting the numbers.

When changing the layout, regenerate the market pitches, banks, paved courts and yards. Yard keys are byte offsets in a cell. An old yard file is incompatible with a changed stream even if the visible block count appears similar. The `MIRAGE_WORLD` environment variable lets the offline layout scripts, the affected unit tests and the browser inspection scripts read a staged directory with fallback to unchanged layers. Set `OUT` for each output explicitly and `BANKS` for the river script. Use `node scripts/world/rivers.mjs --verify` to recompute planting and compare the decompressed records without overwriting anything.

## Folding roofs over irregular outlines

Material code zero stays flat. Regular lots retain their two planes, overhangs and gable or hip ends. For other measured and clipped outlines the crease follows the long axis of the oriented rectangle. The decoder chooses one height and slope for the instance and the detailed shell. The detailed sheets follow the exact outline. The slight extra run in their slope absorbs coordinate quantization.

`src/world/design/fold.ts` splits the perimeter at each intersection with the ridge. Sorted crossings connect in pairs along the inside of the polygon. Following the boundary to the next crossing, transferring to its partner and continuing on the same side yields the closed loops for triangulation. A re-entrant court can thus have independent ridge caps on several wings. The low housing wall absorbs the additional vertex and retains its existing bay and doorway UVs. Other facades use separate cladding. Trim, projecting drip edges and ridge closures appear on the close mesh.

Run `node scripts/rooflines.mjs --all`. In the 23 December data, 286,273 rendered irregular plates carry a pitched material and 11,015 have more than two ridge crossings. Their total horizontal coverage is about 47.40 km². The area, upper-face winding, side and slope checks passed. The layout and slope of this inferred sheet metal or tile work remain artistic decisions.

## Street surfaces

The low four bits of the flags byte retain elevation, one way, unbound and roundabout flags. Bits 4–6 hold zero for no material, then 1 asphalt, 2 concrete, 3 setts, 4 paving blocks, 5 earth, 6 gravel or otherwise unbound, 7 paved without further qualification. Bit 7 marks an estimated class. `Network` decodes these independently. Routing, vehicle schedules, market selection and the housing pipeline see their original transport flags. The surface is passed to the road shader on the same four-float attribute as before.

The inventory includes 65,512 roads and paths and 602 rail, water or airfield records. Of the road and path records, 3,986 carry usable mapped finishes. Another 1,515 follow an aligned continuation. For the rest, `scripts/world/finishes.py` combines broad art direction by road class with nearby evidence, variation by location and continuity across aligned segments. All inferred records keep bit 7 set, including continuations. Estimates are for the 2057 scene. Neither those estimates nor the generic `paved` and `unpaved` tags establish the exact materials on the real streets. The release process compared the complete 4,165,304-byte expanded network with its previous version after masking the new nibble. Every other bit matched.

`streetSection`, `footStrip` and `Ride` share the lane triangle layout. Formal raised walks on main roads use a 150 mm step away from junctions. Selected residential frontages use a lower step. Kerbs taper down near through traffic. The approach profile, gully positions, drain covers, paving joints and cycle paint are procedural. They do not describe measured drainage works or accessibility.

## Reservoirs and fields

The basins pass follows the road, occupancy and spectral grids. The four encoded surfaces use the November 2025 green and near-infrared bands, the terrain model and the local street and building masks. Water levels have been regularised for the simulation. Place names for the north pool and the small pond on the Yeka hillside are descriptive.

| Section | Surface elevation in metres | Wet area on the 4 m grid in m² |
| --- | ---: | ---: |
| Gefersa | 2586 | 1,320,176 |
| Upper Gefersa | 2603.65 | 157,648 |
| Dire | 2553 | 1,466,960 |
| Yeka | 2663.05 | 21,472 |

Read `basins.bin.gz` as little-endian data beginning with the ASCII characters MRWL and two unsigned 16-bit words for version 1 and count. Each section has signed 16-bit west and north offsets, unsigned 16-bit columns and rows, float32 elevation above sea level, one byte each for optical family and grid pitch in metres, and two reserved bytes. The following eight-bit cell centres store signed distance in half metres with a bias of 128. Positive is wet. The atlas reads this same buffer. Relief beneath the water is lowered slightly, preserving the original source cache.

Run `.venv/bin/python scripts/world/cultivation.py` to refresh the cached 10 m WorldCover window. `woodland.py` acquires it when absent. Two sparse TIFFs cover the 40.96 km square. Only the byte ranges touching the study area are populated. Class 40 provides evidence for tillage. The acceptance field suppresses isolated pixels, canopy, buildings, paved roads, the airport and central open grounds. The integral of the resulting weight is 766.19 km² in the current version. Simulated furrows and plot edges do not define legal parcels. The ground retains the 2025 optical colour and vegetation readings.

At the historic Aba Samuel reservoir the game follows the Akaki. A softened outline influences bank depth and width along the river. The bank builder scatters additional groups of reeds and small plants in the shallows. Use `node scripts/world/rivers.mjs --verify` to compare the compiled records with a rebuild.

## Flight clearance and interiors

A 0.246 m sphere represents rotor clearance. `flight/sweep.ts` tests both plane offsets of a triangle, finite edge cylinders and endpoint balls. `flight/airspace.ts` retains the remaining tangent motion after each impact. The maximum step at boost is 102.4 m. A 5 mm separation keeps resting contacts stable at the outer city limits. Motion uses the original indexed geometry, independent of rendering order, face masking or occlusion. Terrain, water and pedestrian decks still supply the underflight limit. Scenery such as foliage, moving people and vehicles is outside this building collision layer.

`flight/hull.ts` builds a stackless bounding volume hierarchy in the architecture and parcel workers. Each leaf references at most twelve triangles. A streamed district already has oriented proxy envelopes before the final detail arrives. The same release path retires the GPU tile, open apertures, temporary rooms and collision records. Direct travel from the atlas replaces the flight pose without sweeping through the intervening kilometres.

A low-altitude neighbourhood keeps up to four furnished addresses active. `world/floorplan.ts` resolves the compound edge, atlas door, lot grade and cross-sections through the measured footprint. It selects a clear local rectangle for the common furniture layout while retaining the actual perimeter for plaster, floor and ceiling. `world/residence.worker.ts` prepares the contents, fixtures, collision index and three-dimensional exposure field. Doors are reversible triangle cuts. Shared UV interpolation keeps the material continuous at the lintel. A release restores the original index bytes. The exterior colour, shadow, depth and collision passes share that index array.

Run `node scripts/world/house-audit.mjs` to exercise the planner across the 399 geographic bundles. The December 23 run found 1,088,598 plans in the domestic and mixed-use appearance classes 0–7 after 233 landmark exclusions. Its 121,705 multilevel plans included 120,240 with space for a stair run and 118,671 with space for a car. The footprint classification is inferred. These totals describe layout generation, not a census of households or a claim that every doorway has been visited. Tiny structures and irregular outlines can have only a few items. Remaining caveats include tight courts, unusually steep slopes, stacked roofs and the exact fit in narrow buildings.

The shared `design/circulation.ts` module builds a lift well, cabin and landing details. `flight/lift.ts` drives closing, vertical travel and opening. `render/elevators.ts` binds the moving meshes and collision surfaces and handles the call panel. While travelling the pilot can look around. The camera follows the car in world coordinates. At a landing the drone regains independent translation.

`node scripts/impact.mjs` checks flight sweeps against the live CBE tower and Abrehot. `node scripts/homes.mjs` inspects streamed addresses and entry routes. `node scripts/lifts.mjs` flies the drone to the cabin, takes it upstairs, flies back out, and calls the empty lift from downstairs. These browser studies use the development server only.

### Commercial addresses and floor plans

The expanded planner covers building appearance classes 0–12. It can choose a dwelling, a staffed business, a gallery, a guest wing or a public hall on the same parcel. A total of 1,120,387 eligible footprints passed the December 23 plan-generation run across all 13 classes. This is a geometry-planning count. It does not represent individually surveyed interiors.

Regenerate the tenant and map index after rebuilding the parcels with `.venv/bin/python scripts/world/rebuild.py --from-stage directory --through directory`. The Python pass extracts names from the geographic cache. The JavaScript pass writes `directory.json.gz` with entrance views and offsets in the live building bundles. Run `node scripts/world/access-audit.mjs` and `node scripts/world/hallways.mjs` to test the resulting routes. The small set of illustrated homes is tied to its actual parcel ID in `world/gazetteer.ts` and needs a new visit check when bundle offsets change.

For a tower, the arrival pose, stairs, floor geometry and indoor plan use local coordinates in the same site frame. For a furnished flat the floor map reads the very triangles sent to collision. `V` aligns with a door and `I` expands the plan. A published map card retains its own geographical pose when a pilot chooses Viewpoint instead of Fly inside.
