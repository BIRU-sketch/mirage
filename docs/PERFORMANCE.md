# Flight performance notebook

## Reference PC and test method

Development measurements on 21 December 2026 used an Intel Core i7-8650U, four physical cores, 7.6 GiB of system RAM and Intel UHD Graphics 620 on Linux. The game uses a WebGL 2 context through ANGLE on Mesa. The repeatable browser tests run the local development build in a separate headless hardware-accelerated Chromium session. The desktop launcher was tested separately in earlier builds. Timings depend on graphics drivers, power, thermals, background load and browser scheduling. Short averages cannot establish sustained 60 FPS.

The game uses the native screen pitch for instrument text, the reticle and the atlas. The shaded 3D drawing buffer can change size independently. The buffer reported below is the final size of a sample. On an adaptive setting, its initial size can differ. Frame duration percentiles are intervals between requestAnimationFrame timestamps. Hitch count includes each gap longer than 50 ms. Walking, trains, road traffic, shadows, and atmospheric changes remain active when the drone hovers. The map pauses the 3D loop.

```sh
npm run dev
# In a separate terminal
W=1366 H=768 MS=7500 SETTLE=3300 LABEL=flight npm run bench -- dawn-flight market bank night hills airport
W=1366 H=768 MS=6100 SETTLE=3200 LABEL=civic npm run bench -- dawn-flight hallNight museum garden2 market
W=1366 H=768 MS=7200 SETTLE=3200 LABEL=cost node scripts/trace.mjs hallNight garden2 dawn-flight
node scripts/trace-report.mjs cost
```

Local measurements are saved in `.cache/<label>.json`. Poses are defined in `scripts/survey.mjs`. A track ending in `-flight` holds forward for the measurement interval. Set `MIRAGE_CHROME` to a Chromium executable and `URL` to the dev server address when using other paths. The instrumentation relies on development-only hooks. GPU numbers, where available, are sampled by WebGL timer queries. They include driver scheduling and have different semantics from JavaScript submission times. Performance tests share a desktop with other applications.

## Rendering experiments

The first optimization was to draw opaque geometry ahead of the full-screen sky. Depth rejection eliminated sky shading over most of the foreground in low flights. The initial test rose from roughly 42 to 60 FPS. In a separate 1280 × 720 experiment under heavy load, high-quality temporal resolve and lens effects at native pitch fell to 19–32 FPS. With these passes bypassed the same scene reached 46.6 FPS. This led to a lower-cost spatial edge filter. It remains available with temporal upscaling off in constrained flight. The later reconstruction experiment below changed the default. Increasing render scale is independent of raising detail.

An early battery-power comparison at 1280 × 720 motivated a conservative integrated-GPU starting point, lighter optics, and skipping redundant world-matrix traversal on the scene of world-space objects.

| Track | Earlier FPS | Adjusted FPS | Earlier p95 | Adjusted p95 |
| --- | ---: | ---: | ---: | ---: |
| Forward over the stadium | 26.1 | 34.9 | 83.4 ms | 50.0 ms |
| Merkato at low altitude | 40.8 | 43.7 | 33.4 ms | 16.8 ms |
| Central city at night | 36.7 | 47.6 | 50.0 ms | 16.8 ms |

### AC power, 1366 × 768

An intermediate build after Bole airport and before the later civic landmarks. Balanced adaptive, 3.3 s to settle, then 7.5 s per view. Startup took 4.44 s. The peak browser JS heap reported during this run was 273 MiB. Browser texture, driver and worker memory are separate.

| Scene | FPS | p95 | Worst | Hitches | Final buffer |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dawn flight | 59.6 | 16.7 | 66.7 | 1 | 1099 × 618 |
| Merkato | 60.0 | 16.7 | 16.8 | 0 | 1099 × 618 |
| CBE | 60.0 | 16.7 | 16.8 | 0 | 1162 × 653 |
| Night | 60.0 | 16.8 | 16.8 | 0 | 1225 × 688 |
| Entoto | 60.0 | 16.7 | 16.8 | 0 | 1288 × 724 |
| Bole International | 60.0 | 16.7 | 16.8 | 0 | 1351 × 759 |

### Battery power, 1366 × 768

After the museum compound, Menelik II Square, City Hall and Friendship Square. Balanced adaptive, 3.2 s to settle, then 6.1 s per view. Startup took 10.51 s. The final buffer in most samples was near the configured minimum. A p95 of 16.8 ms conceals a small number of very long pauses, particularly around the civic sites.

| Scene | FPS | p95 | Worst | Hitches | Final buffer |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dawn flight | 54.3 | 16.8 | 333.3 | 2 | 890 × 500 |
| City Hall, night | 40.4 | 16.8 | 466.7 | 6 | 846 × 476 |
| National Museum | 59.8 | 16.7 | 33.4 | 0 | 846 × 476 |
| Friendship Square | 36.1 | 16.8 | 449.9 | 10 | 846 × 476 |
| Merkato | 43.5 | 16.8 | 283.3 | 8 | 846 × 476 |

These two runs also differ in scene order, software revision and background load. They do not isolate power as the sole variable. An instrumented replay recorded a 319 ms gap between callbacks at City Hall. The separate host clock and the browser's 10 ms timer kept running. The returning frame used about 9 ms in the instrumented JavaScript functions. The test did not identify a matching 319 ms JavaScript task. The follow-up pacing experiment measures submitted frames rather than treating every browser callback as a displayed frame.


### Submission queue experiment

On a 1366 × 768 battery session over Friendship Square, two fixed-resolution (75%) samples with no submission limit diverged significantly. The first achieved 60 FPS with a maximum of two outstanding fences. A repeat later in the session achieved 30.1 FPS with a peak of 35 outstanding fences and median observed fence age of 1.1 s. Skipping 3D rendering entirely left the page callbacks running at roughly 60 Hz. Counting callbacks alone is not a measure of game throughput.

The production limiter uses a zero-timeout [WebGL sync poll](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext/clientWaitSync) on [fences](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext/fenceSync) submitted at the end of each draw. It defers new 3D draws while three remain outstanding and leaves map navigation and browser input responsive. The completion interval in logs includes driver reporting latency and the time to the next callback. It is not an input-to-display measurement. Startup uses [Three.js parallel shader compilation](https://threejs.org/docs/pages/WebGLRenderer.html#compileAsync) where available, and does not count initialization against a freshly created fence.

A repeat with the submission limit active and the laptop still on battery used 1366 × 768, 2.75 s to settle and 5.66 s samples. The observed peak outstanding count was three. The worst gaps fell sharply at the cost of a lower submitted frame rate during some passes. Clock and load variability remain. CPU speeds around 700 MHz were observed during these tests.

| Scene | Submitted FPS | p95 | Worst | Hitches | Deferred callbacks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dawn flight | 28.4 | 66.7 | 83.4 | 24 | 91 |
| City Hall, night | 37.0 | 33.4 | 50.1 | 1 | 131 |
| Friendship Square | 43.6 | 33.4 | 50.0 | 0 | 92 |

Images are decoded before the draw and the driver is asked to compile the primary shader programs while simulation data loads. In a cold run, the camera-to-first-frame interval dropped from 10.88 s to 1.22 s. Total loading was 20.06 s in that run compared with 18.64 s before the change, so these data do not establish a reduction in total startup latency. The loader now exposes the separate preparation stage.

### Draw submission and view-dependent geometry

At a 1120 × 630 viewport we recorded submissions for a series of stationary camera poses using `scripts/ledger.mjs`. Each uses the same metre-scale assets with moving vehicles, people and weather. The second run combined the distant skyline into a single stream, restricted the terrain index to visible regions, reduced distant street detail, and submitted smaller visible sets of storefronts and utility poles. The extra cost of shadows and the newer reflection capture is outside the primary scene counts.

| Pose | Original draws | Revised draws | Original triangles | Revised triangles |
| --- | ---: | ---: | ---: | ---: |
| Stadium at dawn | 237 | 145 | 412,470 | 262,612 |
| City Hall at night | 166 | 130 | 480,385 | 316,193 |
| Friendship Square | 269 | 135 | 427,344 | 275,782 |
| Merkato | 166 | 127 | 492,144 | 351,188 |
| Central Addis at night | 209 | 123 | 329,310 | 188,037 |

The intermediate Merkato capture with the terrain, streets and skyline changes included 136,166 triangles for shopfront and balcony detail. Limiting submission to visible clusters used 50,355 triangles there. The counts vary a little with asset readiness and passing traffic. The near and far view limits can change with the adaptive preset.

### Local reflections

The new view-dependent pass shares building and road geometry. It updates one face per submission and swaps the completed cube after six faces. The previous cube loses influence as the camera moves away. The local test checks a west-facing façade at about 13 m, open sky in the upward direction, a jump from the financial district to Bole Airport, and changing to the lighter method. The old sample had zero weight until the replacement was ready.

```sh
W=1040 H=585 node scripts/verify-probe.mjs
W=1366 H=768 MS=4060 VIEWPOINT=dawn ORDER=1221 LABEL=glassRun node scripts/reflections.mjs
```

On battery, the repeat used a fixed 1099-pixel buffer width and about 164 m of travel with each method. Additional calls and triangles are arithmetic means per submitted frame. The capture refreshes only on changes to the scene, lighting or viewpoint. This experiment does not show a reliable performance win for either setting. The default on Balanced is Local.

| Mode in play order | FPS | p95 in ms | Additional draws | Additional triangles |
| --- | ---: | ---: | ---: | ---: |
| Terrain | 30.7 | 66.7 | 0 | 0 |
| Local | 36.4 | 66.6 | 3.9 | 9,734 |
| Local | 26.7 | 66.7 | 5.4 | 13,306 |
| Terrain | 26.8 | 50.1 | 0 | 0 |

The production bundle uses [Vite's build options](https://vite.dev/config/build-options.html) and [Rolldown's module groups](https://rolldown.rs/reference/OutputOptions.codeSplitting) to put the Three.js core and renderer in separately cacheable modules. The shader checker runs as part of the build with glslangValidator installed. The desktop smoke test runs the resulting bundle without the dev server.

## Surface visibility, depth and ambient occlusion

The GPU diagnostic uses [asynchronous WebGL 2 timer queries](https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/). Results from disjoint periods are discarded. It logs nanosecond query results converted to milliseconds. Detailed mode instruments contiguous batches by object name. Opening and closing a query itself costs time. Use separate runs to measure frame pacing and avoid summing percentiles from different passes.

```sh
W=1366 H=768 MS=3400 LABEL=timerPass node scripts/gpu.mjs dawn anwarCourt
W=1366 H=768 MS=2220 PER_GROUP=1 LABEL=drawGroups node scripts/gpu.mjs dawn anwarCourt market hills
W=1366 H=768 MS=2060 CAPTURE=1 ORDER=01234 LABEL=depthA node scripts/depth-study.mjs anwarCourt dawn market
W=1366 H=768 MS=2450 ORDER=2002 LABEL=depthControl node scripts/depth-study.mjs dawn market anwarCourt
W=1120 H=630 MS=2250 ORDER=0220 CONFIG='{"adaptive":false,"resolution":100}' LABEL=occlusion node scripts/occlusion.mjs coffee anwarCourt
```

At 1099 pixels wide the initial timer run attributed 8.56 ms per frame to the hand-drawn landmarks at Anwar. The opening view used 4.17 ms for landmarks and 2.88 ms for mid-distance buildings. At Entoto terrain was the largest component at 5.78 ms. The short readings varied with shared GPU load.

The experiment inverts the usual optimization of reducing triangle count. A first draw writes only depth, using the same vertex shader and geometry. Hidden fragments can then avoid the expensive reflection and material code. All five cases preserve the geometry. Mode 0 includes the old conditional alpha discard, mode 1 uses opaque signs, mode 2 adds a depth draw for landmark shells and nearby building outlines, mode 3 includes all landmark details and mode 4 includes mid-distance instances. Timings below are arithmetic means for the main colour pass including its depth draws, excluding postprocessing.

| First trial, mean ms | 0 | 1 | 2 | 3 | 4 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Anwar courtyard | 17.00 | 17.17 | 11.40 | 10.45 | 11.30 |
| Downtown | 14.83 | 13.78 | 11.08 | 13.47 | 13.37 |
| Merkato | 13.11 | 12.97 | 11.21 | 11.73 | 12.17 |

The implementation uses mode 2 with an additional detail pass for substantial landmarks within 192 m. Mode 4 submitted over 600,000 triangles at Merkato. It was less effective than limiting the depth draw to the larger occluding surfaces.

Repeating in order 2, 0, 0, 2 at 1,099 pixels wide gave mean GPU timings of 12.75 / 13.93 / 13.49 / 12.28 ms downtown, 11.36 / 13.26 / 13.27 / 10.95 ms in Merkato and 10.44 / 17.67 / 17.99 / 10.33 ms at Anwar. At Anwar the corresponding submitted rates were 58.3 / 44.5 / 45.3 / 60.0 FPS. The Anwar series was restarted separately after an interrupted benchmark. A terrain lookup approximation tried at Entoto gave no reproducible improvement and was dropped.

Ambient occlusion is attached to the Natural and Cinema image pipelines. Disabled lens effects bypass it entirely. The detailed mode gathers 16 samples at half width and height. Auto can use 8 at one-third dimensions or turn off the pass on a constrained integrated GPU targeting 60 FPS. At 1120 × 630, before the depth optimization, the detailed mode reduced frame rate at the mosque courtyard from 41.1 to 34.8 FPS in a short trial. The test script accepts 0 for off, 1 for automatic and 2 for detailed.

## Temporal upscaling

The 3D world renders at a controlled budget and the HUD stays at native pixel density. The Auto mode reconstructs a larger 3D image when adaptive resolution is active. A 16-position jitter pattern and the previous view-projection matrix align samples. Depth disagreement and neighbourhood clipping reject stale samples, while dynamic objects reduce local history weight. The neighbourhood is small to conserve bandwidth. At thin silhouettes, on glass and around independently moving pixels this can produce shimmer or trails. With upscaling off, the fast path uses spatial filtering at the internal size.

For the first image comparison we rendered a fixed downtown view at 62% of 1366 × 768 and compared each output with a 145% supersampled reference downscaled to the viewport. At the same internal resolution, spatial filtering measured 25.81 dB PSNR, temporal filtering at input size 26.16 dB and reconstruction at output size 27.80 dB. This measures similarity to a stationary render of this scene. It does not measure motion stability or resemblance to photography.

```sh
W=1366 H=768 LABEL=quality MS=1470 SCALE=62 ORDER=0214 PNG=1 node scripts/reconstruction.mjs dawn market
magick compare -metric PSNR .cache/shots/quality-dawn2.png .cache/shots/quality-dawn4.png null:
W=1366 H=768 MS=7400 SETTLE=3610 LABEL=tempo node scripts/bench.mjs dawn-flight market kinf night
```

An initial test of the 60 FPS target, on mains power before the additional Sengatera models, compared three versions. Each ran a short series of flights in a new browser. The controller changes both scene detail and internal resolution. These are submitted frames per second. In the last test there were no gaps above 50 ms. The p95 for the moving downtown shot was 33.4 ms.

| Scene | Previous adaptive spatial | Auto with full output | Auto with constrained output |
| --- | ---: | ---: | ---: |
| Downtown in flight | 52.1 | 46.3 | 51.7 |
| Merkato | 59.7 | 56.4 | 58.2 |
| Kinf deck | 58.8 | 55.8 | 59.6 |
| Night | 59.7 | 54.9 | 57.3 |

The first test ended at 1000 × 562 in flight and 846 × 476 in the other views. The second used 712 × 400 internally and 1366 × 768 at presentation. The third used 710 × 399 and 1179 × 662. Thus the Auto option on this GPU initially limits enlargement to 1.66× on each axis at a 60 FPS target. The explicit On setting allows up to 2×, subject to a pixel limit. The browser still scales the 3D canvas to the full window.

## Crossing tile boundaries

During a battery test with the new Theatre and banks, GPU frequency sampled near 600 MHz and the CPU frequently ran at 500–800 MHz. A 1366 × 768 test submitted an average of 32.9 FPS flying downtown, 39.8 at the Theatre, 45.4 in Merkato and 37.5 at night. There were 16 gaps above 50 ms on the first 6.35-second flight. These conditions are substantially different from the earlier mains-powered runs.

A follow-up trace showed costs in both the renderer and the CPU simulation. The scene now splits routes into intervals of at most 126 metres. Interval distances follow the direction of travel, while a half-open selection window preserves ordering for vehicles crossing joins. Visibility tests keep an audible neighbourhood around the drone even when it looks away. Signal queues and service schedules remain independent of camera direction. The background traffic sound bed estimates expected occupancy from the combined road length and flow density in range.

At a median CPU frequency of approximately 700 MHz, the recorded JS cost of traffic per submitted frame fell from 3.94 to 3.00 ms in the moving downtown shot, 3.47 to 2.48 ms at the Theatre and 2.66 to 1.68 ms at night. These times include only the traffic update. The diagnostic's count of browser animation callbacks includes callbacks where submissions were deferred, so use the separate bench script for the actual submitted frame rate.

A geometry worker now sends a sphere along with new road and decoration meshes. In two instrumented flights the longest main-thread bounds calculation fell from 13.5 ms to 0.8 ms. Paving updates stage eight 128-row uploads to a second texture before changing the centre uniform and texture together. The command `node scripts/verify-paving.mjs` compares all 4,194,304 bytes of a completed texture with the incoming data and checks that a partially written texture was never in use. It passed at three different camera positions. Readback is confined to this test.

The next large upload proved to be a character texture. On a flight where the first pedestrian came into view late, the texture upload stalled for 39.4 ms. Portraits and wardrobe sheets are now uploaded during loading. The next instrumented flight recorded a maximum texture upload of 1.1 ms. The largest frame submission fell from about 90 to 18.4 ms of JavaScript wall time in those two traces. Scheduling, simulation and the GPU still contributed to longer end-to-end frame intervals.

On 22 December the first mains-powered run with the new bank towers, stepped buildings and road windows used Chromium 159 on the UHD 620. Over 6.2 s after a 3.56 s settling period, 1366 × 768 balanced mode submitted 44.7 FPS in the downtown flight, 59.0 in Merkato before the new shops, 58.7 at night and 59.8 in the hills. Internal shading was 710 × 399 with a 1179 × 662 temporal output. These are short samples on a shared desktop. GPU clock, temperature and other applications vary between runs.

## Market crowds

Before populating the trading lanes, the first dense row test at 1366 × 768 submitted 43.8 FPS looking down from 9 metres, 57.6 FPS on the street and 50.5 FPS at Mesob Tera. Its 10–60 metre resident models were expensive in groups. The next version replaced roughly 1,000–1,500 triangles per middle-distance character with 286–329. The transition distances respond to field of view and the graphics budget. A second run measured 52.1, 53.2 and 56.5 FPS respectively. In the elevated sample the controller also increased the shaded resolution to 782 × 440. The improvements varied by camera position. Both runs lasted 6.2 s after a 3.56 s settling period. More pedestrians, handcarts, clothing details and night lights were added after these two tests.

To check the market directly, use `W=1244 H=700 node scripts/verify-market.mjs`. This exercises the atlas in English and Amharic, selects a viewpoint, moves to the trading street, verifies the morning handcart instances and returns to that same spot at 20:00. It compares day and night populations and writes five captures to `.cache/shots/`.

## Local lighting

The world grid stores eight light references in each 5 × 5 m square, packed as 12-bit pairs. 128 × 128 squares cover a 640 m neighbourhood. Up to 4,095 two-texel sources occupy the final rows of the same RGBA32F texture. Night materials select lights by world position, evaluate distance, surface direction and the fixture's distribution, then add wet or polished highlights. A single depth-tested point draw adds bloom around visible bulbs. A tile refresh, a 39 m camera displacement or an abrupt flight change can invalidate the local selection. Daylight, high altitude and a 264 m distance cutoff avoid most spill-light work.

The system approximates unshadowed local lights. Walls and roofs do not cast a separate shadow from each fixture. Dense groups of lights share a limited number of slots. The moving sun uses separate cached shadow maps. The test `node --test tests/lighting.test.ts` checks fixture placement, grid boundaries and the packed index limit.

A controlled test at 1366 × 768 and 60% internal scale froze the simulation, turned temporal upscaling and contact shading off, then alternated the grid off / on / on / off for 1.84 s per segment. Values below average the two segment results. The GPU timer covers the colour pass.

| Camera | Active sources | Off FPS | On FPS | Off GPU median ms | On GPU median ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| National Theatre | 1,196 | 58.9 | 51.6 | 9.80 | 14.06 |
| Merkato | 1,894 | 60.0 | 59.2 | 5.11 | 5.95 |
| La Gare | 1,229 | 60.0 | 58.7 | 4.40 | 8.25 |
| Wet road | 1,239 | 60.0 | 58.7 | 5.18 | 8.19 |
| Aerial | 648 | 59.5 | 58.1 | 7.86 | 9.70 |

In a second test with lighting always on, the lower detail path used four of the eight light slots close by and two beyond 84 m. The Theatre median moved from 15.19 to 14.04 ms and Merkato from 8.16 to 6.16 ms. At the wet road the change was only 0.20 ms. The lower budget is used with the fast lens or reduced detail. To reproduce, run `W=1366 H=768 MS=1890 WAIT=756 ORDER=1221 SCALE=60 PNG=1 CAPTURE=1 node scripts/light-study.mjs theatreNight marketNight wetRoad night`. Change ORDER to 0110 to compare off and on. The short samples are sensitive to system load and clock speed.

## Wall visibility and district batches

The building worker sends the endpoints and vertical extents of opaque walls with the detailed footprint mesh. An angular lookup selects up to three nearby candidates per bearing. A single front-facing quad has to cover the entire test cylinder for a rejection. A gap between buildings cannot become a solid occluder. District tests expand the cylinder to account for a bounded change in eye position since the last visibility pass. Street actors use the current camera. A separate source mesh stays available for sunlight and reflection views.

In `scripts/visibility.mjs`, 0 disables both passes, 1 enables the street actor pass, 2 uses district batching without occlusion and 3 combines them. The comparison alternated 0 / 3 / 3 / 0. On the UHD 620 with a 1366 × 768 viewport, 69% render scale, FX=1, no contact shading or upscaling, the two-run mean for each mode was as follows.

| Camera | Triangles before → after | Calls before → after | Main GPU pass median ms before → after | FPS before → after |
| --- | ---: | ---: | ---: | ---: |
| Dawn | 373,943 → 356,121 | 223 → 183 | 11.45 → 11.07 | 56.6 → 57.4 |
| Trading street | 617,220 → 476,758 | 159 → 118 | 14.95 → 13.91 | 51.8 → 53.2 |
| Mesob Tera | 611,226 → 507,342 | 203 → 163 | 13.91 → 13.19 | 54.4 → 55.4 |
| National Theatre at night | 475,664 → 439,338 | 234 → 195 | 16.30 → 16.68 | 46.7 → 46.7 |
| Wet road | 392,019 → 324,831 | 211 → 171 | 12.17 → 11.20 | 57.0 → 56.6 |

The primary benefit was freeing geometry capacity. Frame rate changes were small. With a frozen simulation and effects disabled six actor-only comparisons matched exactly. For these tests use `W=1366 H=768 MS=0 ORDER=01 SCALE=86 CAPTURE=1 PNG=1 node scripts/visibility.mjs marketRoad market mesob theatreNight wetRoad station`. Use ORDER=03 for district packing as well. A small number of coplanar pixels can change in the combined pass.

In 6.04 s moving traces, batching alone took an average 1.05, 0.90 and 0.92 ms per frame on the CPU along the downtown, trading street and wet road routes. Caching with a motion margin reduced this to 0.28, 0.35 and 0.30 ms. The angular index took 0.03–0.14 ms. The second flight measured 47.3, 57.2 and 59.5 submitted FPS. The standard deviation across runs was not measured. The new stadium was added afterward.

## Doorway study and river pass

On 22 December, `node scripts/roof-study.mjs` sampled 146,194 rendered building forms from 18 central bundles. The units of measurement were 170,000 ground-floor wall bays. A single business can occupy many bays. A single foundation elevation had left 25,556 sampled thresholds below local grade and 46,769 over 0.65 m above it. Aligning the shop floor with the local street profile reduced median elevation over grade from 0.333 m to 0.145 m, and the 99th percentile from 3.548 m to 0.241 m. The new sample recorded zero below grade and zero above 0.65 m. This geometric test uses the DEM under each bay and does not model obstacles along an approach.

The first adaptive river patch at (−128, −3584) used 37,402 triangles. Clipping the triangles to the water and crest contours allowed a coarser initial subdivision without visible zigzags. The second pass used 22,290 triangles and took about 18 ms on a warm worker in a single local sample. Region masking further reduces the submitted vertex work. `tests/rivers.test.ts` checks edges, winding, plan area, planting heights and the exchange with the concentric terrain.

After adding pedestrian bridges and planting, the balanced Chromium pass on AC power used `W=1366 H=768 MS=6700 SETTLE=3910 node scripts/bench.mjs dawn-flight quay kebena marketRoad night`. Each sample used a 712 × 400 scene buffer and a 1182 × 664 reconstructed output scaled into the window. Figures apply to this specific UHD 620 run.

| Camera | Submitted FPS | p95 interval in ms | Mean triangles | Mean draw calls |
|---|---:|---:|---:|---:|
| Morning downtown flight | 46.4 | 33.4 | 386,076 | 178 |
| Bantyiketu River Walk | 56.7 | 33.2 | 317,248 | 150 |
| Kebena channel | 59.8 | 16.8 | 243,832 | 76 |
| Merkato street | 56.6 | 33.3 | 406,390 | 101 |
| Downtown night | 53.8 | 33.3 | 280,591 | 158 |

One interval exceeded 50 ms during the night sample. These are submitted frames, which can include GPU queueing. They do not measure input-to-photon latency.

## Visible walls, sky light and ground cover

GPU queries on the UHD 620 after the waterway pass showed how different the bottlenecks can be. In a 1366 × 768 run the morning downtown camera spent 3.91 ms on landmark draws and 2.64 ms on distant districts, on average. At the market 2.75 ms went to crowds and 1.63 ms to the road surface. The mean cost attributed to river terraces was 1.61 ms at the quay. The query wrappers can disturb normal batching.

`W=1366 H=768 MS=1890 ORDER=130031 CAPTURE=1 PNG=1 node scripts/wall-study.mjs dawn hills` renders closed low-detail boxes, pairs of camera-facing walls and a third alternative with delayed drawing. Keeping both roof faces while rotating each wall into view saved five triangles per instance. The downtown submission fell from 403,355 to 376,720 triangles and the hillside view from 274,751 to 241,446. The hillside sample stayed at 60 FPS. Timing differences were too small and variable to claim an overall frame-rate gain. The complete prototype is still used for shadow and reflection cameras.

`W=1366 H=768 SCALE=64 MS=1720 ORDER=0110 node scripts/shelter-study.mjs dawn marketRoad leghar` compared the added sky visibility term with the same cameras and sun shadows without that term. Both sets ran between 57.1 and 60 FPS on AC. A strength of 0.79 kept detail in narrow streets. Use `SOIL=1` with `field quayAir ghionLow` to compare the stochastic soil texture with straight tiling.

`W=1366 H=768 MS=1530 node scripts/verify-meadow.mjs` alternates the local plant layer off, on, on, off at 64% fixed resolution with screen contacts disabled. It also checks that the layer turns off above its useful range.

| Ground camera | Available roots | Submitted pairs | GPU mean off, ms | GPU mean on, ms |
|---|---:|---:|---:|---:|
| Ghion field | 5,850 | 1,735 | 13.23 | 12.93 |
| Tree cover | 7,962 | 2,145 | 10.02 | 11.54 |
| Promenade | 2,949 | 824 | 12.20 | 13.33 |

These are means of the two main-camera timings per condition. Runs are noisy on this power-limited integrated GPU. The dense tree view costs about 1.5 ms more in this sample. The first row is within run-to-run noise.

## Road vehicles

`scripts/motors.mjs` stages one model at a time on a real road in development. Use `TURN=012345` for different angles or `LEVEL=0` to inspect an intermediate mesh. The closest models use about 7,700–9,200 triangles each, with wheel openings, separate mirrors, glass and mapped cabin detail. The second tier uses the same parametric profiles with fewer samples and fewer than 780 triangles. Colour, plate series and wheel rotation travel with the vehicle. The angular speed uses the distance covered along the route divided by rolling radius. Airfield parking remains a separate placement system.

`W=1366 H=768 MS=4260 SETTLE=3120 node scripts/bench.mjs stadiumLot2 stadiumLot marketRoad wetRoad streets` compared a fixed distance threshold and earlier mid-range shell against a projection-dependent range and compact geometry. Both were balanced, adaptive AC runs. The reconstruction input settled at 712 × 400.

| Camera | Fixed threshold, FPS | Revised distance bands, FPS |
|---|---:|---:|
| At the parked cars | 46.9 | 50.4 |
| Above the lot | 53.0 | 53.7 |
| Merkato | 57.9 | 56.9 |
| Wet street | 59.5 | 58.4 |
| Afternoon street | 60.0 | 58.6 |

The first view submitted 494,402 then 446,608 triangles per frame on average. The gain is local to the lot. A subsequent GPU profile with `PER_GROUP=1 SITES=1` attributed about 2.62 ms to the two nearest passenger car classes across both tiers and 0.37 ms to the entire local shadow pass. The overhead view spent more on pavement and details in the stadium grounds.

`node scripts/road-contact.mjs` walks 1,394,567 points on the compiled local, collector, arterial and highway network, including ramps. The median absolute difference between the terrain-only estimate and the new paved position was 3 mm. At the 99th percentile it reached 96 mm. Two tightly folded road edges initially produced a height discrepancy above 33 cm between the axle midpoint and road centre, one over 7 m. A bounded interpolation fallback brought the worst in that run to 24.7 cm. This is approximate visual suspension. A long vehicle can still overhang at a tight corner. `tests/ride.test.ts` checks heights against the actual triangle buffer in both directions and across four combinations of medians and bridges.

## Wet streets

`W=1366 H=768 LOCK=712 MS=1850 ORDER=012210 CAPTURE=1 LABEL=wetC node scripts/wet-study.mjs wetMitt wetBole wetMarket` freezes the clock, scene scale and lens. 0 uses the former wet road shader, 1 adds water pockets and different probe mip levels, and 2 also traces into the last frame of scene color and depth. The camera remains fixed on the crossing, storefronts or stalls. Two samples per mode, on AC. Times are GPU queries around the primary color draw in ms. The display, shadows, probe update and upload costs are outside that query.

| Location | Old | Pockets | Pockets and rays | Short rays, separate run | FPS with short rays |
| --- | ---: | ---: | ---: | ---: | ---: |
| Stadium taxi stand | 11.82 | 12.43 | 13.61 | 12.80 | 54.4 |
| Bole | 7.46 | 6.89 | 8.29 | 9.03 | 58.7 |
| Merkato | 8.78 | 10.47 | 11.17 | 11.53 | 55.7 |

The second run used `ORDER=1221`. Its corresponding no-ray times were 12.90, 8.45 and 10.72 ms, illustrating run-to-run variation. The inexpensive path skips the weakest contributions, takes at most six depth samples and two refinement steps, and still catches the undersides of parked cars and the legs of moving shoppers. The more expensive path takes up to ten plus three. All rays lose objects that leave the frame or become occluded. Refreshing the local cubemap's mip chain after face six keeps the secondary reflection softer over rough paving. `node scripts/verify-rain.mjs` exercises motion, a cut and changes to reflections, weather and lens mode. It checks WebGL errors and whether both textures point to the immediately preceding frame.

## Street crowds and foot contact

A close walker now uses about 8–10k triangles. Street, middle and distant representations use about 2.6–3.1k, 286–329 and 70–83 respectively. The previous 5.5 m margin for a moving shadow was admitting the full-detail version of several people behind the camera. The new margin still draws those shadow casters, using their middle models when they lie outside a conservative 1.29 m sphere around the body. This change leaves the part of the crowd in front of the drone intact.

`W=1366 H=768 SCALE=52 MS=1940 ORDER=0110 PNG=1 CAPTURE=1 LABEL=castA node scripts/crowd-study.mjs marketRoad wetMarket taxiStreet` on the UHD 620 compared the two margins in the direct lens with a frozen clock.

| View | Walker triangles before | After | Main pass before, ms | After, ms |
| --- | ---: | ---: | ---: | ---: |
| Market morning | 211,291 | 153,838 | 10.33 | 9.04 |
| Market shower | 210,819 | 161,859 | 11.63 | 9.73 |
| Taxi stand | 20,386 | 17,979 | 9.84 | 9.45 |

The two PNGs matched exactly at each fixed pose. Moving shadows may still differ during a flight. These are paired short GPU samples and CPU frequency, scene content and shader compilation can disturb the order of results. Separate diagnostic queries before this change attributed about 3.33 ms to walkers, seated people and porters in wet Merkato and 0.65 ms at the taxi stand.

`node scripts/footing.mjs` compared 704,827 successful walking positions in both directions, with three longitudinal checks per position. 951 tight bends or degenerate tangents required fallback. The old terrain-height estimator and the new strip approximation had respective 95th percentile errors of 61.59 and 0.64 mm relative to the tessellated pavement. The largest residual on the new path was 136 mm. The metric omits sole clearance, overlapping surfaces, lateral offset across a bend and hand-placed plazas. It measures alignment to the rendered strips. The straight-line kinematic test samples 1,001 phases of each cycle and checks for drift under 0.5 mm at the supporting point.

`W=956 H=574 TURN=4 CYCLE=02468ace GAIT=1 node scripts/portraits.mjs 0 3 6` stages eight poses per walking, shopping and running model. For head and clothing registration, compare `TURN=017258` at `LEVEL=0` and `LEVEL=3`. `node scripts/portrait-color.mjs` samples the cheek/temple colors on the fictional reference sheets. The resulting tones live in `moving.glsl`.

## Temporal reconstruction and motion

The comparison renders a 1024 × 576 canvas from 618 × 347 shaded pixels. Each sample uses the real city, a controlled camera, a fixed 16-step jitter sequence and no contact pass. A second render of the same view at **2048 × 1152** is reduced with a box filter and the same presentation curve, with sharpening disabled on that reference. The score is luma PSNR against that reference. Flicker measures RMS change in the signed luma error between consecutive frames, in 8-bit output units. It includes sampling noise and real changes in filter error. These are development diagnostics with readbacks. Timing these readbacks would greatly understate interactive performance.

| View | Earlier filter, dB | New filter, dB | Earlier flicker | New flicker |
| --- | ---: | ---: | ---: | ---: |
| Dawn hover | 28.45 | 30.29 | 6.92 | 2.35 |
| Merkato hover | 31.30 | 33.68 | 6.23 | 1.26 |
| Dawn turning 0.128°/frame | 26.93 | 27.48 | 15.52 | 14.25 |
| Streets turning 0.128°/frame | 31.58 | 32.64 | 8.59 | 7.49 |

The earlier filter used the same improved facade sampling for this comparison. Hovers here used an experimental fast version before a minor smoothing adjustment. The turn used five-tap Catmull–Rom reconstruction. Replacing this with bilinear interpolation lost 0.53 dB and 0.62 dB in the two turn tests. For the facade study alone, reducing the effective filter width from 1 to 0.34 shaded texels raised dawn hover from 28.36 to 30.48 dB and the street view from 32.62 to 35.43 dB. On a moving camera the narrower width reduced the dawn turn's flicker from 15.08 to 14.25. The live material derives the width from the output ratio.

With motion enabled and the older facade sampling, correcting the actors' movement and explicitly clearing uncovered pixels reduced the taxi stand's error variation from 5.02 to 1.72 and the market's from 6.67 to 5.61. A variant scoring 5.00 in the market left a very visible trail along the lower edge of a white shawl. It was rejected. Relative motion is per actor, so fine errors remain at the edges of hands, wheels, turns and moving shadows.

On battery, the UHD 620 at roughly 600 MHz took 3.15–3.16 ms for the full new reconstruction pass at a 1181 × 664 output, shading from a 712-pixel-wide source. Testing for a stationary camera and going straight to a single history lookup on static surfaces brought this down to 1.03 ms at dawn and 1.25 ms at the market. The older reconstruction cost 1.60 and 1.58 ms respectively. These are WebGL GPU timer medians for this pass in isolation.

To repeat, keep the server running and run each command separately.

```sh
W=1024 H=576 ORDER=z0 WARM=32 FRAMES=16 node scripts/temporal-study.mjs dawn marketRoad
W=1024 H=576 ORDER=z0 WARM=17 FRAMES=14 SHIFT=.128 node scripts/temporal-study.mjs dawn streets
W=1024 H=576 ORDER=z0 WARM=16 FRAMES=14 TIME=.024 node scripts/temporal-study.mjs marketRoad taxiStreet
W=1024 H=576 ORDER=0123 BIAS=1,.73,.51,.34 node scripts/temporal-study.mjs dawn streets
W=1366 H=768 LOCK=712 node scripts/filter-cost.mjs dawn marketRoad
```

The `z` fixture models the original resolve, `0` is the current build, and `BIAS` switches the digits to indices into the list of filter widths. `STEP=.29` tests 29 cm of lateral camera displacement on each frame. `SHIFT` is yaw in degrees per frame and `TIME` advances the simulation in seconds per frame. The first and last evaluated frames and the initial reference are saved in `.cache/shots`.

## Branches and overdraw

The closest broadleaf model has 3,948 triangles and the smaller version has 610. The geometry is shared. One instanced draw per visible species per detail level holds the placements. A second draw tests the alpha masks against depth before any lighting. The color shader runs with equality testing and no alpha discards. Both use the same transform and culling policy. An early test accidentally culled a coverage mesh independently at the world origin. It produced an appealing timing number but erased the trees when looking away from the origin. We discarded that run and paired every later measurement with screenshots.

| Scene | Added tree triangles in the color pass | Direct, ms | Depth first, ms | Image agreement, dB |
| --- | ---: | ---: | ---: | ---: |
| Under the canopy in Friendship Park | 56,746 | 21.00 | 11.60 | 51.08 |
| In a crown on the ridge | 19,502 | 14.56 | 11.63 | 58.27 |
| Beside the pavilion | 20,702 | 8.96 | 9.50 | 54.77 |
| Stadium taxi rank | 3,118 | 18.82 | 14.25 | 51.34 |

Short 1.43 s WebGL timer medians for the main scene draw on battery, with a 712-pixel-wide shaded image. The prepass repeats the tree vertices. It is most useful at close range with multiple layers of overlapping foliage and can be a loss at smaller coverage. The taxi test was particularly noisy. Image agreement is RGB PSNR between timed captures. Jitter phase and streaming state can change independently during the comparison.

```sh
W=1366 H=768 STUDY=1 ORDER=12 CAPTURE=1 PNG=1 MS=1430 node scripts/canopy-study.mjs gumWalk figWalk ridgeGrove taxiStreet
```

## Cold compilation and launch

On 22 December the laptop was on battery (GPU around 600 MHz), with a 1366 × 768 Chromium development window. These runs enabled a CPU profile and WebGL call instrumentation. A fresh profile is deliberately tougher on shader compilation than reusing the same application profile.

| Milestone | Fresh, s | Reload, s |
| --- | ---: | ---: |
| Before launch changes | 24.44 | 13.62 |
| Generate landmark geometry in a worker | 21.44 | 12.15 |
| Request all artwork while reading terrain | 22.31 | 12.64 |
| Submit the actual five city materials early, match geometry keys, separate texture upload | 21.42 | 11.94 |

Each row is one paired run. Frequency and cache state fluctuate. The corresponding later unprofiled development runs reached the ready marker in about 18 seconds. There is no evidence that reordering image decode alone made startup faster. Matching the presence of both vertex positions and normals and the output color space reduced the initial program count from 44 to 39. An early attempt to request compilation before reading the GPU anisotropy limit blocked on the first synchronous query for five seconds. Reordering only that query shifted the wait to the next image upload. The current startup prepares the simulation and UI in that time, defers the bitmap uploads until linking has completed, and still performs them before flight.

The isolated serial-link run spent about 11.75 seconds compiling and linking, including 2.22 s in the shared landmark program. Using a uniform for the maximum length of the terrain reflection search changed the five principal programs' cumulative link time by less than a second. Removing the search entirely would also discard the fallback reflections. The measured gain didn't justify changing that feature.

```sh
W=1366 H=768 PROFILE=1 GL=1 SHOT=1 RELOAD=1 node scripts/launch-study.mjs
LABEL=serial SERIAL=1 node scripts/launch-study.mjs
node scripts/programs.mjs .cache/serial0-programs.json
```

Serial mode forces a blocking link query per program. It is only for attribution. Normal gameplay uses asynchronous link completion where available.

## Terrain bands and battery power

At 1366 × 768 with a locked 712-pixel-wide source and detail 0.74 on battery power, the highlands shader was the dominant cost at high altitude. One diagnostic at Entoto took 6.38 ms median for that draw. Removing the projected roof relief cut it to 2.71 ms but left the distant city flat. Bypassing the grass, soil and paving samples in a dynamic branch left the cost at 6.33 ms. A separate program for the six outer rings eliminates the street lights, metre-scale slope reconstruction, stochastic soil samples and local textures. The same indices, roof field, relief normals, illumination, sky access, cloud shadows and satellite colours remain. The near program blends to the means of the measured materials by 1,258 m. The minimum horizontal distance of an outer ring is 1,264 m. Above 2,510 m relative to the 2,200 m world datum all patches use the lighter program.

Paired GPU runs on the UHD 620 compared the previous shader with this implementation, in forward and reverse order. Each number averages two 1.16 s samples of steady flight in place, with the atmosphere clock frozen. Raw colour checks use two submissions with identical projection and actor buffers, outside the timing loop. The rightmost column compares the new universal program against the split, with 1,139,200 byte values in each RGBA buffer.

| View | Previous FPS | Split FPS | Values differing by more than 1 |
| --- | ---: | ---: | ---: |
| Entoto hills | 44.3 | 46.7 | 42 |
| Down from 6.8 km | 42.3 | 52.8 | 0 |
| East approach | 43.8 | 48.9 | 26 |
| Stadium | 38.0 | 38.9 | 30 |
| Ridge trail | 57.4 | 57.4 | 0 |

The maximum individual difference was 42 steps at the hill view. Differences averaged below 0.0003 of a byte step in every view. `W=1366 H=768 ORDER=0110 MS=1160 node scripts/terrain-study.mjs hills birds air dawn ridgeWalk` repeats the check with the current full shader and split version. Tests also check every batch across extreme lens angles, the boundary of the map, handoff above the entire relief and the inner hole for the finer river terrain.

## Low sun and light shafts

The air is integrated analytically at each surface. Soft light shafts use a second table above the sky-view lookup, reusing one texture unit. At each direction, four channels record the shadowed fraction across consecutive 46, 116, 297 and 767 metre segments. The fragment shader combines only the portions between the drone and the visible surface. The two static cascades provide the blockers. The angular filter has independent depth channels, keeping distant shadows away from nearby subjects.

On battery, `W=1366 H=768 ORDER=0110 LOCK=712 FORCE=1 PROFILE=beams MS=1540 WAIT=427 node scripts/beam-study.mjs backlit gumLight dawn` forced a full volume redraw on every frame. The 96 × 54 pass took 0.79–1.02 ms median GPU time across the three views. The sunward stadium view averaged 41.0 FPS with the pass disabled and 37.7 with it forced on. The shaded grove averaged 38.8 and 36.4. Unconditionally drawing it even behind the sun reduced the launch view from 36.9 to 33.5 FPS. This motivated angular gating on the compact balanced profile and reusing the visibility field under small translations. Larger profiles evaluate a grid up to 160 × 90. The direction cache refreshes after a change in either static shadow map.

## Photos

A quick photo uses the live canvas. A high-resolution photo runs four offset camera projections against private colour and depth targets. The pilot and clock pause during the exposure. The final target flips image rows in the shader, then WebGL reads back into host memory asynchronously. The code restores the flight uniforms and releases per-exposure targets, including on cancellation.

A 1,184 × 666 Chromium viewport on battery produced 1,920 × 1,080, 2,560 × 1,440 and 3,840 × 2,160 PNGs in 2.95, 3.92 and 7.44 seconds respectively. Measurements extend from the shortcut to a saved PNG in the automated test directory. All three returned to the same count of 52 WebGL textures. The test interrupted a fourth exposure and succeeded in saving a quick photo afterwards. The initial test used live puddle history. A follow-up adds one half-resolution ray source to wet stills.

`W=1184 H=666 node scripts/verify-photo.mjs` exercises the actual download, dimensions, projection restoration, texture counts and cancellation path. Large captures require temporarily more GPU and system memory and depend on the loaded scene.

A separate cloud plate for each still sample now uses up to 49 steps and 1,440 pixels on the long edge. A second run at the same viewport on battery in the stadium, wet market and morning skyline took 2.78, 3.93 and 7.89 seconds. Texture counts immediately before and after each exposure were 54/54, 56/56 and 56/56, including a wet ray source in the middle shot. Cancellation and a subsequent quick photo passed. The elapsed times vary with machine load and the visible material set.

## Volumetric clouds

The timing harness draws just the cloud layer with the production shaders. `W=956 H=538 ORDER=01 DETAIL=.91 FRAMES=30 MS=1 PNG=1 LABEL=cloud node scripts/cloud-study.mjs morning noonSky summit over vapor lowSun` rendered at an internal 406 × 228 on battery. The original interleave branch gave neighboring GPU lanes different work. The second version packs a quarter of the rays into a contiguous half-width, half-height pass, then reprojects, filters and combines at the original tile resolution.

| View | Branch median GPU ms | Packed median GPU ms |
|---|---:|---:|
| Morning | 2.988 | 1.691 |
| Midday | 3.803 | 1.456 |
| Summit | 1.754 | 1.064 |
| Above cloud | 2.174 | 1.091 |
| In cloud | 3.704 | 0.973 |
| Low sun | 1.701 | 2.412 |

The single low-sun result regressed. Lower quartiles were 1.66 and 1.31 ms there. Timing is sensitive to scheduling and clock changes. The packed route switches on after a few uninterrupted integrations. Large view jumps trigger a complete evaluation.

A moving camera needs different feedback from a stationary one. Over 42 steps at a heading change of 0.64 degrees, a 6 m climb and 4 m of translation each step, we compared the last moving 956 × 538 image with the settled camera at the same pose. Weighting the newly sampled ray and its immediate neighbors more during motion raised the in-cloud PSNR from 29.67 to 40.48 dB. Pixels with any channel off by more than 12 steps fell from 91,767 to 4,422 of 514,328. In the morning view the result improved from 35.97 to 39.16 dB. These numbers measure agreement with the engine's own settled view.

### Close reflections under load

The reduced-detail tier can retire the static district probe and retain six steps through the previous raw colour and depth targets. `W=1366 H=768 LOCK=712 DETAIL=.70 MS=1690 ORDER=1221 node scripts/wet-study.mjs wetMarket wetBole bankEvening`, on battery, recorded second-half and first-half timing variations. In Bole the two ray-enabled median main-pass costs were 7.05 and 6.90 ms, compared to 6.40 and 6.12 ms for the wet material alone. In the market the two costs were 9.96 and 10.00 ms, bracketed by 14.00 and 9.26 ms without rays. The evening bank run varied from 7.21 to 21.97 ms already in the control samples. No speedup is inferred. The most visible gain is in the reflection of the feet of shoppers, previously lost at the lowest detail factor. The Sky setting and disabled effects continue to skip the feedback path.

`W=1088 H=612 LOCK=96 node scripts/verify-shower.mjs` matches the pose, gait and identity of umbrellas to their walkers across five wet views in Merkato. It checks that a dry street clears all three batches and that draped parking and stationary car batches load after moving to a different part of the city.

## Face visibility in the financial district

On 23 December, `W=1366 H=768 ORDER=0110 MS=1150 LOCK=822 DETAIL=.92 node scripts/facing-study.mjs dawn stadiumPitch banks trackEast stadiumPool2 taxiStreet` compared the static index against a conservative camera-facing subset. The scene and prepass used 393,330 → 334,525 triangles over Stadium Station, 503,750 → 410,493 at the pitch and 391,816 → 343,655 by the banks. Track and taxi readbacks matched. In the other four poses the maximum byte differences were 7, 7, 38 and 87. The last pose had 12 channels differing by more than 32. Preserving input triangle order substantially reduced differences on coplanar surfaces. A separate size cutoff caused holes, so the renderer retains even small visible faces. The directional shadow and reflection views have separate coverage. The moving camera uses a wider reuse guard than the original static comparison.

`W=1366 H=768 ORDER=0110 MS=3020 LOCK=712 DETAIL=.78 node scripts/flight-study.mjs dawn dusk` measured two short routes on battery at fixed reduced resolution, before the courtyard work. Each pair is in chronological order. The dawn control runs returned 52.7 and 58.3 FPS. The two filtered runs in between returned 60.0 and 58.0 FPS and averaged 275,800 submitted triangles. The first three dusk runs were all at 60.0. The final control was at 25.6 with the GPU at only 471 MHz, versus 915–1,013 MHz during the first three. A previous run under contention was around 18–21 FPS. The change consistently reduced geometry. A constant FPS increase is not established.

## Branch depth

`W=1366 H=768 ORDER=0110 MS=1004 WAIT=435 CAPTURE=1 FLIGHT=1 LOCK=822 node scripts/forest-study.mjs pineLoop ridgeTop pineValley` compared view-facing crown shading with explicit branch depth fragments. Averages of the two median GPU times in ms were 15.98 vs 19.77 on the loop, 19.26 vs 30.67 on the ridge, and 15.94 vs 16.81 over the valley. The machine was under load and the runs were short. The depth write is enabled on Ultra only. Lower presets still have the offline branch structure, relief, height, foliage normals and ambient shading.

## Native texture storage on the UHD 620

December 23. The base-level RGB errors from `scripts/world/encode.sh` compared to decoded source pixels were as follows. BC1 was smaller but lost too much detail in the land cover. The 4×4 blocks and the complete chain to 1×1 are verified before a texture is used. The statistics for channels include alpha.

| Sheet | BC1 dB | BC7 dB | BC7 channels off by more than 8 levels |
| --- | ---: | ---: | ---: |
| Regional mosaic | 33.35 | 41.57 | 0.224% |
| House fronts | 34.21 | 44.80 | 0.090% |
| Gates and walls | 34.23 | 43.95 | 0.143% |
| Lettering | — | 56.44 | 0.00273% |

In the browser, `W=1312 H=738 CAPTURE=1 LOCK=1174 node scripts/texture-study.mjs dawn hills pineAbove hZinc hTeak` compares the first three textures with the original JPEG/WebP route. At 1174 × 660, BC7 had mean absolute differences of 0.071, 0.129, 0.206, 0.100 and 0.107 RGB levels out of 255 respectively. PSNR ranged from 53.28 to 57.67 dB. A direct repeat of the reference also changes a small number of pixels, so isolated maximum differences are less useful.

`W=1366 H=768 COLLECT=1 SETTLE=1720 node scripts/memory-study.mjs dawn hTeak bunaA marketRoad pineAbove dawn` reads proportional set size from the test process and its descendants after requesting JS garbage collection. These are snapshots, including the test browser and harness. The texture estimates count unique uniforms reachable from the scene. They omit some render targets and cannot measure compression or caches internal to the driver.

| Stop | Browser tree, source MiB | First three BC7 MiB |
| --- | ---: | ---: |
| Dawn | 1487 | 1428 |
| Gate | 1500 | 1435 |
| Buna | 1527 | 1466 |
| Market road | 1585 | 1512 |
| Forest | 1475 | 1414 |
| Dawn, return | 1522 | 1470 |

The scene's estimated texture allocation went from 446.37 to 366.37 MiB on arrival. At the gate, where all three sheets were in use, it went from 456.89 to 368.79 MiB. CPU array backing rose by 29 MiB. Under concurrent desktop load `GL=1 RELOAD=1 node scripts/launch-study.mjs` recorded a first visit and reload of 13.62 / 9.47 s with these three sheets, 16.22 / 10.16 s without. Driver entry time in texSubImage2D was 644 / 698 ms and 980 / 916 ms respectively. Timing instrumentation itself carries a cost. These are illustrative trials, not a prediction of loading time.

The lettering pass adds a 2048 × 4096 sheet rendered offline with the bundled fonts. On another run after adding this fourth sheet the scene inventory at dawn was 334.37 MiB. PSS was 1427 MiB there, 1456 at the gate, 1486 in the market. The additional 32 MiB saving in texture storage is clear. Browser memory is noisier, including an increase at the gate relative to the three-sheet run. `scripts/verify-textures.mjs` tests hardware selection, mip counts, fallback and an actual satellite layer reload.

## Desktop contention and presentation

The 23 December runs below used an active desktop on AC. At the 1366 × 768 Balanced default with the Palace and the four BC7 sheets, the initial page took 14.84 s. The GPU clock was around 1 GHz and still high after the isolated test browser closed. The test measures frame submissions to the browser. It cannot tell which frames reached the physical panel.

```sh
W=1366 H=768 MS=6460 SETTLE=3290 node scripts/bench.mjs dawn-flight dusk-flight marketRoad taxiStreet stadiumLot2 ridgeWalk jubFountain jubSteps
W=1366 H=768 FACTOR=.70 LOCK=710 MS=2850 SETTLE=2480 FLY=1 PER_GROUP=1 node scripts/gpu.mjs dawn dusk marketRoad jubSteps
```

| View | FPS | p95 frame, ms |
|---|---:|---:|
| Moving downtown, morning | 23.6 | 66.7 |
| Moving downtown, evening | 27.8 | 50.1 |
| Merkato | 36.1 | 50.0 |
| Taxi stand | 33.9 | 50.0 |
| Stadium lot | 33.9 | 50.0 |
| Ridge | 34.2 | 50.0 |
| Jubilee, fountain | 33.7 | 50.0 |
| Jubilee, stairs | 34.9 | 49.9 |

The asynchronous queries include delays from scheduling and the compositor. `scripts/hardware.mjs` separately reads [DRM client counters](https://docs.kernel.org/gpu/drm-usage-stats.html) for the diagnostic Chromium process tree only. When supported, render-engine time divided by submitted frames includes presentation and browser work. It is an estimate because the driver can have frames in flight at both boundaries.

`W=1366 H=768 MS=2810 WAIT=791 ORDER=024420 FLY=1 node scripts/dispatch-study.mjs dawn dusk marketRoad` held the input at 710 × 399. At 1178 pixels wide the test browser accumulated 11.5, 11.7 and 11.0 ms of render-engine time per frame, roughly 31–32% of wall time. 1065 pixels measured 10.8, 11.0 and 10.4 ms respectively. The 951-pixel variant took 10.7, 10.7 and 10.6 ms and softened close faces. With [desynchronized presentation](https://developer.chrome.com/blog/desynchronized/) enabled the measured 1178-pixel values were 13.1, 13.0 and 12.9 ms. The hint was accepted but the results don't support enabling it. A [direct framebuffer blit](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext/blitFramebuffer) also forfeited grading without a convincing savings across districts. Results depend substantially on system load.

## People and street clearances

A ten-instant run of `scripts/street-life.mjs` at 1,232 × 693 on the same street in Merkato compared the original clothing with independent tops, skirts and shawls and the new sling-bag model. Among roughly 45 nearby figures in the frustum, the mean number of distinct body and clothing combinations went from 18.9 to 38.6 before the walking routes were revised. Submitted geometry went from 471,883 triangles in 128.6 calls to 473,231 triangles in 132.1 calls. This measures the variety of codes among nearby models, including figures another object could obscure. It does not assess how many outfits a person can distinguish at that distance. Clothing and portraits fit in the existing instance stream. The second clothing sheet shares the texture binding with the first.

A later run compared 48 instants in six views at population 1.3, covering the two sharpest bends, a short cross street and a straight shopping lane. The final loop system in that run used a single continuous distance for a group and corrected the stride rate for the inner and outer turn. No tracked pair in the sample was closer than 0.545 m in plan while less than 0.5 m apart vertically. The script measures the centre points of nearby residents facing into the camera frustum. Baskets, bags, cargo carts, arms and umbrellas extend beyond them. These observations do not constitute collision guarantees.

```sh
W=1066 H=600 WAIT=540 POP=1.3 RES=56 FRAMES=1 \
TIMES=$(node -p 'Array.from({length:48},(_,k)=>(.697*k).toFixed(2)).join(",")') \
node scripts/street-life.mjs teraBend teraCross teraLeft teraEast teraCentre marketRoad
```

### Geometry comparison

The source set included 98,115 effective near outlines extending at least 1 m into a local or larger ground road or ground rail corridor after hand-built replacements. The first cut left 16 such intersections. A test of 42% of the first sidewalk allowance sacrificed too much shoulder room. A bidirectional perimeter comparison eliminated the surviving rectangular intrusions, and limited miter joins made the outside of bends safer. The final pass includes service access. Counts below come from `scripts/world/frontage.py`, `survey-feet.mjs` and `footpaths.py`. The latter two use the actual pavement triangles at near-drone distance, both sides of each eligible route and independently selected offsets. All stages use one frozen set of sample points per path variant.

| Near map | Current path inside wall | Current path less than 28 cm from wall | Source outlines without a usable remnant |
| --- | ---: | ---: | ---: |
| Original | 75,308 | 86,458 | 0 |
| Initial clearance | 238 | 1,517 | 6,584 |
| Narrow clearance | 7,408 | 78,768 | 4,464 |
| Both perimeter directions | 6 | 920 | 5,757 |
| Mitered joins and service roads | 0 | 9 | 6,269 |

The current path sample contains 852,371 accepted positions. Against the same original map the earlier sidewalk offsets placed 76,107 of 852,481 positions inside a wall. The smallest wall distance on the revised survey was 23.15 cm. Service driveways, elevated spans, footpaths, authored sites, other pedestrians and street furniture are outside the walker comparison. These are measurements of the simulation.

## Distant landmark detail

`W=1366 H=768 STUDY=coverage COMPARE=1 FLY=1 ORDER=013310 LOCK=710 FACTOR=.7 MS=2520 WAIT=876 node scripts/dispatch-study.mjs dawn dusk stadiumPitch jubSteps` repeats four moving camera segments. The experiment estimates projected coverage for individual surfaces with conservative depth per orientation bin. Modes 1 and 3 use 0.22 and 0.68 pixel linear thresholds. It retains glass, light sources, signs, flags and long thin features. A separate offscreen comparison draws three versions at one simulation instant, before the lens.

| Camera | Unchanged GPU ms | 0.22 | 0.68 | Unchanged triangles | 0.22 | 0.68 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Morning | 10.97 | 11.14 | 11.15 | 241,945 | 228,980 | 217,434 |
| Evening | 11.78 | 10.60 | 10.58 | 241,540 | 228,413 | 218,190 |
| Playing field | 9.93 | 10.11 | 9.86 | 248,344 | 241,259 | 230,663 |
| Palace approach | 8.86 | 8.82 | 8.75 | 242,955 | 234,188 | 225,121 |

These GPU times are means of two segment means, measured from the Chromium process tree under competing graphics load. Counts are the mean of the final scene draws. At dawn, 4 pixels had a change above 24 code levels in the first comparison and 99 in the second. The less accurate draw showed a substantial improvement on only one route. I kept the existing fully detailed orientation filter. The experiment is isolated in `scripts/experiments/coverage.ts`. An earlier debug counter subtracted the previous per-draw count despite Three's automatic reset. The table uses the end-of-segment frame counter instead. The offscreen comparison now checks the reset policy.

`STUDY=components` tests flat shaders, omitted layers and the early depth pass. It intentionally changes visibility and describes the cost of alternative scenes. In two samples at dawn the full scene averaged 9.20 ms, constant landmark colour 8.49 ms and omitting the entire landmark set 7.94 ms. The cheaper shader made the market slower in the same run. These diagnostic results did not justify a feature change.

## Irregular roofs

`node scripts/rooflines.mjs --all` measures coverage and triangle count. A first attempt discarded tiny slivers and had one mixed plane and forty excessive gradients. An offset seam with exact planar slopes fixed both issues. Triangulating the full gable separately on every plate consumed 6,581,859 roof and cladding triangles. Folding low frontages into the existing wall vertices reduced that to 2,843,393. The former flat plates used 1,215,877. Counts span the city and exclude close trim. The renderer submits a small local subset.

## The cost of the footway profile

Two initial 1366 × 768 trials with 817 × 459 shaded pixels were run on successive builds. At the wet stone lane the apparent gain from 30.2 to 39.7 FPS correlated with the test browser receiving a larger share of graphics time, from 34% to 52%. Raw GPU work rose from 11.16 to 13.02 ms. A paired experiment followed within one browser.

`W=1366 H=768 LOCK=817 FACTOR=.85 COMPARE=1 STUDY=curbs ORDER=0314541302 MS=1780 WAIT=785 node scripts/dispatch-study.mjs dawn taxiStreet settsWet gravelE` alternated the complete profile (0), flush margins (1), a reduced shoulder shader (2), both reductions (3) and two tighter geometry cutoffs (4–5). A separate comparison rendered exactly the same instant and weather offscreen. These are arithmetic means of the four route means.

| Mode | GPU ms | FPS |
| --- | ---: | ---: |
| Full | 12.65 | 32.6 |
| Flush | 12.73 | 32.6 |
| Reduced shading | 12.35 | 36.7 |
| Both reductions | 12.82 | 31.4 |
| 176 m | 12.91 | 33.3 |
| 99 m | 12.74 | 34.9 |

GPU clocks varied substantially, even within this second session. Modes 2 and 5 had one pass each per camera, others two. The time differences do not reliably separate the first two versions. Flush margins saved about 16,000 triangles by the taxis but changed 9,259 pixels by more than 24 levels in at least one component. Removing the shoulder material changed 18,625 at the stone lane. Advancing the medium strip to 176 m saved about 30,000 triangles in the aerial camera. The change also affected 697 pixels there and gave no consistent GPU improvement. The full profile remains in use.

## Woodland shadows after a climb

`W=896 H=504 PREFIX=step node scripts/canopy-study.mjs` exercises a change from 390 to 1,287 m above ground while the regular quarter-second tree update is pending. Before correction, 17 casting cells contributed to the destination's light map. The next tree update retired all 17 and left the light map untouched. The old silhouette persisted even four seconds after arrival. A large displacement now refreshes the observer position before drawing shadows. The lighting version also tracks accumulated observer displacement and foliage settings. The shadow vertex program reduces the submitted population by root distance between 675 and 1,250 m. A stand can be skipped only when its entire bounding sphere lies outside this radius. The repeated flight drew zero cells in the new light map at 1,287 m.

## Reservoir rendering

The 24-bit camera depth buffer can assign the same value to the surface and its supporting terrain at high altitude. With the terrain drawn last, the 854 m view over Gefersa showed dark bands. At 2,120 m large parts of the water disappeared. `W=960 H=540 ORDER=01234 node scripts/lake-study.mjs gefAll direHigh gefTop gefWest` compares later rendering with float depth, an offset and the direct canvas. Drawing the water second on tied depth resolves both the post-processed and direct views. The existing depth formats remain suitable.

`W=1280 H=720 LABEL=shoreB MS=1490 node scripts/reflect-study.mjs waterBush reedBird reedAir gNorth gefTop direDam dawn` measured the first version of the bank reflection on the Intel UHD 620, unplugged. The 3D source was locked to 713 × 401, reconstructed at 1,183 pixels wide. The reflection target was 288 pixels wide. Each measurement deliberately forced a fresh capture on every submission. Median GPU times were 0.81, 0.77, 0.94, 0.82 and 0.52 ms respectively at the four low Gefersa sites and Dire. The two control sites, high Gefersa and central Addis, submitted no reflection. At waterBush and reedBird, the capture stress test averaged 58.7 and 60.0 FPS over 88 and 90 intervals. These are brief static scene samples before adding waterfowl. No sustained flight rate is implied.

Reprojection uses a wider mirrored perspective. A position or heading change typically reuses the last image until it exceeds the error budget. The real cloud texture is sampled when the reflected ray lies inside the main lens. Other directions use an approximation from the same weather field. Tall sites outside the loaded districts and fine details under the water have no reflected mesh.

## Indoor flight and collision

On the local UHD 620 in Chromium, `W=768 H=432 node scripts/impact.mjs` repeated each movement 1,200 times after warm-up. The 333 authored layer indices occupied 4,805,536 bytes. The nearby streamed indices added 176–272 kB at the two camera sites. Representative cost per continuous movement was 15 μs in open air, 64–116 μs for two directions at the CBE tower, 70 μs through Abrehot's door and 295 μs for a path with three contacts. These are means over repeated paths, separate from GPU time.

`W=1366 H=768 MS=4160 SETTLE=3480 node scripts/bench.mjs homeAyat homeNight homeCoffee porchAyat cabLib topLib` measured adaptive presentation after streaming. In this run the game rendered from 710 × 399 samples to a 1065 × 599 output within a 1366 × 768 browser. Results include frame pacing. They are specific to this integrated GPU and current load.

| Location | Mean FPS | 95th percentile frame interval (ms) |
| --- | ---: | ---: |
| Ayat living room | 53.3 | 33.3 |
| Ayat during night rain | 53.5 | 33.4 |
| Kirkos sitting room | 58.1 | 16.8 |
| Ayat threshold | 59.8 | 16.8 |
| Ground floor of Abrehot | 59.3 | 16.8 |
| Abrehot upper gallery | 57.8 | 16.8 |

The test measured hovers at these locations after settling. It does not include jumps to a new district or worker warm-up.

## Lobby overdraw

On the UHD 620 at 1280 × 720 viewport, fixed 793 px render width, `node scripts/polish-study.mjs` repeats a moving heading sweep in the bank reception with the planar reflection on, off, off and on. Initial measured rates were 33.1, 33.1, 31.9 and 34.4 fps. The capture took about 0.55 ms at the median. Grouped GPU queries pointed to shading architecture that the room would cover.

Interior geometry now shares an early depth pass with a common depth-only shader. Repeating the four 2.4 second samples yielded 58.3, 60, 60 and 60 fps, 16.8 ms at the 95th percentile in those runs. A separate static grouped GPU profile (793 px wide, 0.91 detail factor) measured reception shading at 2.048 ms median after the change, previously 4.927 ms. Visible landmark shading fell from 2.042 to 0.451 ms with depth rising from 0.802 to 1.126 ms. The improvement is specific to the pose and workload. System load, clocks and streaming affect live flights.

## Indoor visibility at Terminal 2

The additional floor at Bole exposed unnecessary work. Passengers, fittings and the rear surfaces of the terminal occupied the same draw budget even when a concrete slab intervened. The worker now partitions opaque geometry into compact groups by position and direction. The colour and depth passes share one dynamic list. Reflection, glass and collision keep their own complete lists. Visibility to a different storey tests the projection of a bounding box onto the intervening slab against each possible opening.

At 860 pixels of input width the measured sum of GPU pass times changed from 22.14 to 16.97 ms at check-in, 17.25 to 12.75 ms at gate B15, 18.70 to 15.17 ms at baggage claim, and 19.80 to 16.05 ms above the check-in islands. This comparison preceded the change to interior lighting. There was no change to the lifting and contact solver.

The room worker now bakes the warm and daylight terms and dominant vertical direction into the accessibility texture. Windows, screens, railings and plane reflections respond to the live environment. The public-room and terrain-cutout shaders are prepared during loading. Before that change the first terminal run included a 1.93 second browser long task. In the following check, the worst presented interval in each of the six samples was at most 33.5 ms.

`W=1366 H=768 MS=4660 SETTLE=2810 LABEL=roomWarmed node scripts/bench.mjs addCheck addMain-flight addClaim addGate lgWaiting addCheck`

That local UHD 620 session measured 49.8, 50.2, 58.9, 60.0, 58.3 and 54.4 fps respectively. The input was 782 × 440 at the first stop and 712 × 400 thereafter. Temporal reconstruction produced output sizes of 1299 × 730 and 1182 × 664. Those are short adaptive samples on this machine. Frame delivery varies with memory contention, power state, traffic and browser scheduling.

The sign grid is now eight columns by forty rows on a 4096² BC7 sheet. All previous cell IDs are preserved. The compressed and canvas versions use the same grid.

## A plenary session

On this UHD 620, an early Africa Hall run at 1366 × 768 with adaptive settings gave 44.1 fps over the seated gallery. A second adaptive test reached 50.5 fps after reducing geometry in distant rows, adding an intermediate seated model with portrait detail, and testing both chairs and people against the actual slab openings. The second run also reconstructed to a smaller output. For a controlled check, the following GPU measurements use the same 712-pixel input width, detail 0.8372, output width 1181 and the same four camera positions. Per-draw GPU counters carry overhead. The figures are sums of amortized GPU passes in milliseconds, excluding CPU time.

| Survey pose | Earlier | With culling |
| --- | ---: | ---: |
| afZoom | 18.20 | 15.73 |
| afTurn | 17.26 | 15.02 |
| afEntry | 16.38 | 12.24 |
| afAmber | 12.90 | 12.27 |

The source settings were `W=1366 H=768 MS=2490 SETTLE=2640 LOCK=712 SITES=1 PER_GROUP=1 node scripts/gpu.mjs afZoom afTurn afEntry afAmber`. These figures predate the opening of the adjoining offices. The prebuilt triangle collision mesh retains seats even where their draw batches are disabled.

### National Palace, 23 December

On Intel UHD 620 at 1366 × 768, GPU timer queries at a fixed 712 wide input measured the following sums of pass costs per presented frame. This is diagnostic evidence of GPU work only. Frame pacing includes uploads, CPU work and host scheduling.

| Location | First version | Walls, floor openings and outdoor visibility |
| --- | ---: | ---: |
| Map room | 12.63 ms | 10.29 ms |
| Banqueting hall | 15.75 ms | 15.84 ms |
| Apartments | 12.69 ms | 8.15 ms |

The first map room sample still drew outside geometry on 57 of 121 frames while other storeys loaded. An entry in the dining room frustum held back the improvement. The later version tests the projected door rectangle and the sight line through an intermediate slab. For safety a room opts into outdoor suppression only with opaque windows. Terrain, street and transit simulation continue behind occluded walls.

On a cold map jump the Palace worker took 1957, 811 and 1882 ms to generate the three levels in priority order. A second cold process reading compressed room packets reported 474, 72 and 472 ms, which includes the local fetch. Those figures exclude shader, texture and display waits. The packet stores exact 32-bit coordinates, image coordinates, collision bounds, a lighting volume, material and visibility data. An equivalence test compares the decoded arrays with a fresh generation. See `npm run galleries` for the development cache and `npm run build` to include those assets in the distribution. Source changes invalidate the development cache. Repeated office floors stay procedural.

The reflective floor and nearest wall mirror each use a short index list with their own frustum. The wall mirror is a perspective view through a precise pane-sized near plane. Once the camera stops moving relative to the pane only a material change in daylight needs a recapture. The mirrors show static opaque room geometry, excluding live visitors.

### Science Museum and Dome Theatre

A 132-second real-time screening, including 12 browser screenshots, produced 7,633 frame samples, 57.5 fps, median 16.7 ms, 95th percentile 21.2 ms and 99th percentile 35.6 ms. The longest gap reached 194.2 ms with captures active. The test ran in a 1366 × 768 viewport on Intel UHD 620 with adaptive resolution. See `scripts/dome.mjs`.

The largest cold stall in the Science Museum was 1599.8 ms when a change to the development cache key was missing from the running server. Updating the watched inputs restored the compressed room load. The next arrival saw a 66.7 ms maximum in the same hover test and improved from 21.0 to 45.9 fps. A later pass under memory contention reached only 28.8 fps. All were short samples. A hover cannot measure continuous flight.

The architecture, doors and collision hulls stay in the scene. Approaching the Palace, planetarium or Science Museum from outside, the pilot can see indoor geometry through the actual cuts in the single-sided facade. A conservative cone around each doorway rejects objects not visible from the exterior. Door-facing visitors and their seats share the same cones. The highest approach now releases complete indoor floors. The selection band is wider on departure so a small height change near its edge does not reload all floors.

### Art residency, 23 December

Local desktop textures use 34 full BC7 chains. On the route below the estimated texture sizes include the shader uniform resources. Reported JS backing storage is a separate CDP counter, measured after requesting garbage collection. Process proportional set size (PSS) includes the Chromium test tree and harness. Swap and graphics allocations differ by driver and load. These counters overlap and should not be summed.

```sh
W=1366 H=768 COLLECT=1 SETTLE=2820 node scripts/memory-study.mjs dawn scPark labGate labOrbits labMap dmOrbit scPark dawn
W=1120 H=630 CAPTURE=1 node scripts/verify-sheets.mjs
```

| View | Original four sheets, textures MiB | Extended, textures MiB | Extended, backing MiB | After releasing uploaded sheets, backing MiB |
| --- | ---: | ---: | ---: | ---: |
| Stadium | 364.71 | 217.92 | 413 | 310 |
| Science Museum lobby | 439.68 | 243.14 | 484 | 368 |
| Relief table | 442.11 | 245.57 | 490 | 374 |
| Dome Theatre | 441.80 | 245.26 | 488 | 372 |
| Campus from above, on departure | 366.99 | 220.20 | 420 | 317 |

The lobby used 1,401 MiB PSS plus 322 MiB of proportional swap in the first run. The final pass measured 1,496 MiB PSS and zero swap for the test tree there. The eight paired renders freeze the simulation during each comparison and switch selected texture uniforms for the next draw. RGB mean absolute differences over the frame ranged from 0.021 to 0.663 levels out of 255. The skyline comparison measured 39.0 dB, the dome 50.72, the market 50.78 and the courtyard in Aware 58.2. Isolated high-contrast edges differ more. Foliage opacity changes can move a silhouette at one pixel. The raw leaf vector sheet, land classification and stained glass stay on the bitmap path.

## Indoor streaming in dense groups of buildings

The AU buildings cluster around one centre. Distance from a bounding cylinder alone kept unrelated rooms in memory. For sites with opaque outer glazing, `approach` measures distance to the actual three-dimensional openings. The outdoor radius is 52 m with a 14 m retention band. Speed adds up to 41 m. Indoors, the pilot's current building takes priority and adjacent doorways use a 20 m range. Car travel can request destination landings independently.

`scripts/memory-study.mjs`, 1366 × 768, 2.34 s settling, explicit collection, same pose sequence before and after. Numbers are active room packets, geometry MiB and V8 backing-store MiB. These quantities overlap. Process memory varies with other applications, and this run does not measure frame rate.

| Camera | Rooms, before → after | Geometry | Backing stores |
| --- | --- | --- | --- |
| Foyer | 6 → 2 | 238.48 → 214.99 | 369 → 344 |
| Nelson Mandela Hall | 7 → 2 | 247.29 → 212.50 | 378 → 340 |
| Commission offices | 7 → 4 | 241.41 → 205.16 | 377 → 339 |
| Press centre | 6 → 2 | 246.64 → 212.70 | 378 → 340 |

The repetitive Commission office floors sample emitted energy on a three-times coarser lattice per axis and reconstruct with trilinear interpolation before tone compression. Contact occlusion retains its full resolution. On two floors, the mean absolute channel error against the reference was 0.47 levels out of 255, RMS 1.07 and peak 30. About 1.3% of channels moved by more than three levels. The ceremonial floors retain the full calculation.

Arada uses this same light calculation on 12 office floors. Compared against the full-resolution calculation on three different layouts, mean absolute error was 0.266–0.278 out of 255, RMS 0.641–0.658 and peak 18. The largest fraction above three levels was 0.39%. In a Node worker-equivalent draft, the first of these rooms took 214 ms and the next two took 96 ms and 118 ms. The arcade, exhibition and lounge are precomputed at full resolution. Compressed Arada assets fell from 22.8 MiB for 15 floors to 4.5 MiB for three. Timings vary with power mode and contention.

## Modern interiors and moving water, 24 December

The directory was checked with `node scripts/world/access-audit.mjs`. All 892 matched addresses passed the entrance and exit sweep. The test also exercised 5,352 lift stops and 4,580 stair runs. `node scripts/world/hallways.mjs` checked 1,694 paths on 367 floors at 236 properties, covering 419 room doors and eight shopping-gallery stairs. `COUNT=480 node scripts/world/apartments-audit.mjs` sampled 480 variable footprints and tested 2,436 swept movements. A projecting door leaf obstructed the transverse corridor in the first version. Parallel pocket doors passed the second set of sweeps. These are geometry checks, separate from whole-browser flight tests.

The reservoir mesh follows the pilot in one-metre steps. It hands back to the distant mesh where wave amplitude has fallen to zero. The first near grid used 73,728 triangles. Giving only the inner 32 m square full half-metre spacing and using a metre outside it reduces that to 32,768 triangles. Secondary ripples use analytical slopes. The pressure trail records at a fixed interval, independently of the display refresh rate. The trough bound is tested against the 0.1 m terrain clearance.

The first pass with geometric jets and the original dense wave grid was timed on battery with `W=1224 H=688 MS=1870 SETTLE=3450 CAPTURE=1 LABEL=shoreTimeA node scripts/bench.mjs jetArc upperJet jetNight waterLevel rainCut openCalm poolLow`. Adaptive rendering was active. This is a short diagnostic, not a sustained frame-rate guarantee.

| View | Internal resolution | Average FPS | p95 frame time |
| --- | --- | ---: | ---: |
| Friendship Square lake | 782 × 440 | 40.0 | 50.1 ms |
| Flag fountain | 636 × 357 | 29.2 | 66.6 ms |
| Fountain at night | 636 × 357 | 32.6 | 50.0 ms |
| Bantyiketu | 636 × 357 | 29.7 | 50.0 ms |
| Gefersa shower | 636 × 357 | 29.0 | 50.1 ms |
| Gefersa open water | 636 × 357 | 30.3 | 66.6 ms |
| Sport Park pool | 636 × 357 | 32.6 | 50.0 ms |

A final fixed-camera pass used the second grid, moving jet cores, landing spray and dynamic wave lift. To repeat it, run

```sh
W=902 H=508 WAIT=628 LABEL=surface-motion CANDIDATES=scripts/water-views.json MOTION=water-show,swimming,open-water,canal,storm node scripts/atlas-stills.mjs never
```

Each view is held still at simulation time 52 s and sampled again at +280 ms and +637 ms. The measurements below are mean absolute differences in the lower central crop on a scale of 0–255. The crop can include nearby spray, birds and lighting changes. This is a motion regression check, not a water-quality score.

| View | +280 ms | +637 ms |
| --- | ---: | ---: |
| Friendship Square | 1.35 | 2.11 |
| Bantyiketu | 1.41 | 1.98 |
| Sport Park | 14.14 | 16.00 |
| Gefersa | 4.56 | 19.36 |
| Gefersa in rain | 1.68 | 3.75 |

The 17 tall speculative buildings also passed `node scripts/world/suite-audit.mjs`, covering 762 levels and 2,115 units. The earlier Linux build cached 102 public galleries. Its startup test validated the local map, location results, all 32 required startup texture names and the aerial layer.
