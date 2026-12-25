# MIRAGE · አዲስ አበባ 2057

Phase 2 puts detective **Adrian Vale** on foot in Addis Ababa. Start above the stadium at first light, fly down to a street and press **J** to deploy. Press **O** to see his face and tailoring in the inspection studio. All imagery, meshes, fonts and animation data are served locally.

![Adrian Vale in the inspection studio](docs/previews/adrian.png)

## Walk with Adrian

**W A S D** walks, **Z** adds a jog and **Shift** accelerates from running to sprinting. Press **Space** to jump, **C** to crouch and **Q** to change shoulders. The wheel moves the camera. Use **V** to approach a doorway and **R** at a lift. **J** returns to the drone.

**O** opens inspection, **M** cycles movements and **L** changes playback speed. Drag to orbit, right-drag to pan and scroll to zoom. Use **1–6** for close views or **H** for a clean frame. Press **O** or **Escape** to return.

See the [full controls](docs/CONTROLS.md), [before and after walk](docs/previews/adrian-comparison.mp4), [run and jumps](docs/previews/adrian-action.mp4), [stadium gameplay](docs/previews/adrian-stadium.mp4), [CBE walk-in](docs/previews/adrian-street.mp4) and [character build and validation notes](docs/ADRIAN.md).

![Morning over the stadium, captured in the desktop build](docs/previews/flight.jpg)

## Launch

**On this machine** run `./release/MIRAGE-linux-x64/MIRAGE`. Keep the executable in its folder. The packaged desktop build has a local origin and works without a dev server.

**Live development** uses [127.0.0.1 port 5173](http://127.0.0.1:5173/). The game needs WebGL 2, hardware acceleration for playable frame rates and a keyboard and mouse or gamepad. On a fresh checkout with Node.js 26, use `npm ci` and `npm run dev`. Run `npm run desktop` in another terminal to follow the same changes in Electron. Development reloads try to preserve the camera and weather. A fresh launch opens at the stadium.

- `npm start` builds the web client and starts the installed Electron runtime.
- `npm run build` type-checks the project and generates `dist/` for a static origin at the root of a web server. Serve binary `.gz` files as stored. The loader can also recognize already-decompressed data.
- `npm run package` assembles a native desktop folder and tests the staged executable before replacing the previous release. Linux x64 with Electron 43 is the tested target. Runtime discovery looks for a local Electron package, the system executable or `MIRAGE_ELECTRON`. Use `npm install --no-save electron@43` on a clean development system without Electron.
- The preview session on the development machine uses a transient user service named `mirage-live`. If the port is already in use by this service, open the link directly. `systemctl --user stop mirage-live` stops that instance. Use `npm run dev` to start another.

## Fly

| Input | Action |
| --- | --- |
| W A S D | Move relative to the camera. Level flight is available in camera settings. |
| Drag or arrow keys | Look around |
| Right mouse button | Toggle mouse capture. Escape releases capture. |
| E or Space / Q or C | Rise / descend |
| Wheel / Alt + wheel | Set cruise speed / adjust lens |
| Shift / Z | Boost / precision movement |
| V | Line up with a nearby door. Press again to fly inside. On a selected atlas card, begin the approach from the street. |
| I | Expand or close the indoor floor plan. Clicking the indoor minimap also works. |
| R | Call a lift from its landing or open the destination list in the car. Choose a floor or enter its number. |
| [ / ] or Page Down / Page Up | Move one floor inside a lift |
| Home / End | Ride to the ground / top floor |
| M | Open the atlas. Drag to pan and use the wheel to zoom. |
| T | Set time, season, weather and clock speed |
| Escape / ? | Settings / controls |
| P / H | Performance graph / hide instruments |
| X | Remove waypoint |
| B | Save camera position, lens and world conditions in the atlas |
| K / F | Save a clean PNG at the current drawing size / full screen |
| Shift + K | Freeze a moment for a four-sample PNG. Escape cancels the exposure. |

**High-resolution photos** use the long-edge size selected in the Flight panel, either 1,920, 2,560 or 3,840 pixels. Your lens and aspect ratio stay fixed, even when adaptive rendering is active. Flight resumes after the image is read back. Encoding can finish in the background. This captures the visible scene, including the meshes that are currently loaded.

A standard gamepad uses the left stick for movement, right stick for looking and triggers for height. Audio starts after interaction. Fly low over the riverside promenade, through Merkato during trading hours or above forest along the Entoto ridge to hear the local mix. Rain on low roofs is strongest near the eaves. Settings and saved places are local to the current app or browser profile.

## Find your way

Open **M** and try `CBE`, `መርካቶ`, `Entoto` or `9.0106, 38.7613`. Choose a location to frame a landmark, inspect the streets or jump overhead. Right-click anywhere to mark a point. The map, satellite and elevation layers use the same coordinates as the 3D world. The clock in the HUD uses East Africa Time.

Browse the atlas photos with **[** and **]** or the arrows on a place card. A jump keeps your current weather and lens by default. To recreate a photo, select **Viewpoint**, enable **Match light** and press **G**. The clock pauses at the photographed hour, with the same season, weather and lens. Moving objects keep their own schedules.

For a view of 2057, try **Layers → Show Kinf route** or search **ክንፍ**. Select a rooftop and choose **Waypoint**, then **G**. Watch the boarding lights change, follow a shuttle over the city or descend to the older streets underneath. The stop card shows time to the next departure or arrival, and clicking the strip selects the next stop. Flight traffic pauses while the atlas is open.

Select **Dashen Bank Headquarters**, **Nib Bank**, **Zemen Bank**, **Awash Tower** or **Wegagen Tower**. Choose **Fly inside** or press **V** on the card. The drone starts on the street, waits for the doorway and flies through it with collision enabled. Manual steering takes over. From a nearby roof or side street, **V** first lines the drone up with a real opening. Press **W** to fly in yourself. Look level and release **Z** and **Shift** for help climbing the steps.

![Main entrance at Commercial Bank of Ethiopia](docs/previews/cbe-gate.jpg)

**I** opens a larger floor plan. Try **CBE Galleria · Skybridge** to follow the covered link to the conference centre, or **CBE Galleria · Cinema** for the screening rooms. In the main tower try **CBE · Coffee Lounge**. To visit other businesses search for a specific name, such as **Dembel**, **CBE Finfine** or **Ethiopian Skylight Hotel**. Hotel room numbers and floor plans use the same numbering as the lift.

![Edna Mall gallery](docs/previews/edna-gallery.jpg)

![Sheraton Addis lobby](docs/previews/sheraton-arrival.jpg)

Try **Ayat · Open House** to enter from the street. Choose **Viewpoint** and press **G** on **Aware · Eucalyptus**, **Aware · Loft**, **Ayat · Living Room**, **Ayat · Home Office** or **Kirkos · Saffron** to inspect furnished rooms directly. The apartments use a mix of contemporary layouts, wall paints, cabinetry, sofas, lighting and floor finishes. Room plans and furnishings are fictional. A return visit to the same floor loads the same choices.

![A fitted kitchen and living area in Aware](docs/previews/aware-living.jpg)

![A second flat in Aware](docs/previews/aware-loft.jpg)

![An Ayat apartment with a blue feature wall](docs/previews/ayat-room.jpg)

Jump to **National Theatre · Foyer**, **Stalls** or **Stage**. Climb the wide red stair and use the two long aisles to reach the stage. The lift to the side galleries and balcony is at the right end of the foyer. The instrumental rehearsal changes direction and distance as you fly. It is audible during opening hours when ambience is enabled.

![Inside the Ethiopian National Theatre](docs/previews/theatre-stalls.jpg)

In **National Museum · History**, fly left for the stairs or right for the lift at the rear. The lower level houses the **Dinkinesh** display. Two upper galleries overlook the ceremonial furniture. Use **[** for B1 from the entrance floor and **Home** to come back to G.

![From the upper gallery of the National Museum](docs/previews/museum-gallery.jpg)

Search **CBE · Panoramic Lift** on the atlas and press **G** for the doorway. Fly straight ahead into the cabin. Press **End** to watch the city fall away through the glass on the way to **Level 48**. Reverse out with **S**, then turn around for the scale model. **Home** takes a boarded drone back to street level. The lobby and summit are interpretations of the [bank’s public visitor concept](https://combanketh.et/cbeapi/uploads/80th_Anniversry_Book_889029e4db.pdf#page=23).

![Reception, Commercial Bank of Ethiopia](docs/previews/reception.jpg)

Try **La Gare · Waiting Room**. Look beside the barred ticket window for a small locomotive. Fly south to **La Gare · Platform** and through either open door of the turquoise carriage.

![Platform at the old railway station](docs/previews/la-gare.jpg)

At **Bole · Departures**, fly around the check-in islands and follow the blue signs toward the apron. **Bole · Gate B15** starts by a boarding desk, and **Bole · Baggage Claim** starts alongside belt 2.

![The check-in hall of Terminal 2](docs/previews/bole.jpg)

At **Science Museum · Solar System**, fly up the centre of the lobby and around the planets to the glass lift. Follow either side of the ring to find the aviation lab, 2057 shuttle, scale model of the Abay dam, seed library and the miniature Addis terrain table. Above the labs, look for **Science Museum · Art Gallery** and the light sculpture. The roof paths open from the top of the rotunda.

![The planets above the visitor desk](docs/previews/rotunda.jpg)

![The Abay display](docs/previews/abay.jpg)

Fly west to the silver sphere or search **Dome Theatre · Orbit**. That viewpoint opens in the seating bowl. Look up for a 132-second film about Earth and Saturn, projected across the curved ceiling. The programme loops in real time while the game is active. A photo matches a moment in the programme, so the sky can differ when you arrive.

![Earth on the planetarium dome](docs/previews/planetarium.jpg)

Try **African Union** with **Match light** or go straight to **AU Conference Centre**. The gold Africa relief stands between the two raised entrances to **Nelson Mandela Hall**. Follow the ground floor north for the Commission Tower lift or south to the meeting wing. Search **House of African Memory** to visit the imagined 2057 archive in the older headquarters.

![The assembly chamber viewed across the gallery](docs/previews/mandela.jpg)

At **Addis Ababa City Hall**, fly up the plaza steps, through the clock tower arcade and into the foyer. Pass the reception desk on either side and turn toward the two rear entrances to **City Hall Theatre**. Use **Match light** on its card for the evening performance. The theatre lift is on your right when facing the stage. In the foyer, follow the signs to the **Municipal Library** in the west wing or the **City Design Studio** and **City Hall · Café** in the east. For **City Hall · Council**, take the foyer lift to the top floor.

![View under the pendant installation in City Hall](docs/previews/municipal.jpg)

North of Menelik II Square, search **St George · Steps** and climb the octagonal plinth. There are three entrances and a full circuit around the closed sanctuary. **St George · West Entrance** faces the painted screen. Try **St George · Morning Light**, select **Match light** and then move time forward with **T** to watch the stained glass cast colour across the floor.

![West entrance of St George Cathedral](docs/previews/giorgis-west.jpg)

At **Adwa · Hall of the Drum**, turn either way past the bronze relief to climb a curved stair. The lift is behind the right flight. Leave by the paired doors and go down the steps to **Pan-African Hall**. The two narrow entrances beside the stage connect to the lower seating. Turn around at the stage to see the sweeping balcony or search **Adwa · Balcony**.

![The drum and curved relief at the Adwa Victory Memorial](docs/previews/negarit.jpg)

On the south side of the memorial, fly through the ground-floor arcade of **Arada Building**. Search **Arada · Coffee Arcade** for the coffee counter or turn around to find the bookshop. Use the lift to visit **Arada · Photographs** one floor up. Press **End** in the lift for the reading room. Compare the brass model with the building outside, then look out of the north windows over the museum garden.

![Arada Building seen from the north](docs/previews/arada.jpg)

Search **Abrehot · Atrium** to see the library garden, reading tables and galleries. **Abrehot · Lift** puts you at the ground-floor lift. Fly into the car, press **End** and turn around as you rise. The library has three upper floors. Call the car with **R** if it's elsewhere. Walls, pillars, floors, railings and roofs participate in drone collision, so use doors and landings.

![Abrehot Library, looking across the atrium](docs/previews/atrium.jpg)

To trace a street across time, start at **Lion of Judah · La Gare** and head north on Churchill Avenue. Look for the pedestrian gardens at the **Ethiopian National Theatre** and its other Lion of Judah. Fly southwest on Ras Abebe Aregay Street between **Awash Tower** and the bronze facade of **Nib Bank**. **Wegagen Tower** stands back across the light railway by the stadium.

Fly to **National Palace** or search **Jubilee**. Choose **Match light** for a morning view over the formal gardens. Descend across the two fountain pools, pass through the date palms to the southern portico and circle the northwest corner to see the lower cascades.

![The National Palace and gardens](docs/previews/palace.jpg)

Enter either portico or search **National Palace · State Stair**. Take the red carpet to the split landing. Both side flights lead to **National Palace · Apartments**. Go left at reception for the library and **National Palace · Map Room** or right through the banquet hall to the exhibition. The lift in the north wing also goes down to **Palace Museum · Medals** and the terrace overlooking the cascades.

![The south staircase](docs/previews/palace-interior.jpg)

![Detail of the map room](docs/previews/palace-map.jpg)

Across Menelik II Avenue, search **Africa Hall**. Fly up the steps and through the paired doors. From reception go right to the lift or left to the stairs. Rise one level for the assembly, two for **Africa Hall · Gallery**. At **Africa Hall · Highland Light**, look down at the polished tiles and move the clock from morning to 15:30 on a clear day. The coloured projection moves with the sun.

![Africa Hall in session](docs/previews/africa-gallery.jpg)

![Light through original 2057 glazing](docs/previews/highland-light.jpg)

Look for **UNECA · Marble Hall**. To the right of Information you'll find **UNECA · Registry**, a small exhibition of early office equipment. The stairs to the left lead up to **UNECA · Bridge** and the rear doors of Africa Hall's chamber.

![The marble lobby](docs/previews/eca.jpg)

![Africa Hall from the plaza](docs/previews/africa-hall.jpg)

At **Shema Tera**, descend into the lane and follow a fabric delivery past the stalls. Look for companions walking beside the handcarts and turning at the junction. Use **T** to try a shower and then move the clock past 19:30 to see the end of the trading day.

Search for **Buna in Aware** or **ጀበና**. Select **Viewpoint** and **Match light** for an afternoon visit. With population enabled, neighbors gather on the sunny side of the house. Try a shower, then fly across **Kirkos Courtyard** and **Ayat Lanes**. Entrances and activities are fictional, based on street photographs and the spaces around mapped buildings.

![Coffee in a courtyard in Aware](docs/previews/aware.jpg)

To find a training group, search **Addis Ababa Stadium** and visit the track in the morning or late afternoon. Glide along the western home straight or cross to the practice courts beside Stadium station.

In Kazanchis, search **Addis Sport Park** for a flight over the courts. Follow the lanes along the east side of the pitch to the swimming pool, then turn west past the bronze sculptures. Look for training groups near sunrise and before sunset.

![Addis Sport Park from the southeast](docs/previews/sport-park.jpg)

Search for **Stadium Taxi Stand** to drop beside the restored blue-and-white cars on Ras Mekonnen Avenue. The lineup changes with the hour. The vehicle conversions, shelter and destination displays are projections for 2057.

Try **Bantyiketu River Walk** for a low flight over three arched footbridges between the stadium and Ghion. **Kebena River** or **ቀበና ወንዝ** takes the drone to a planted bend farther east. Hold **Q** to drop to 1.35 m above the water, then use **Z** for precise movement. The two river views include proposed 2057 earthworks and planting.

For water, try crossing **Friendship Square** close to the fountains. Look down while hovering low and move forward gently to leave a trail of ripples. **T** lets you see the same water during a shower. At the rivers, watch foam move around bends and catch along the edges. The deep reservoirs have wind waves and shallows with a refracted bed.

![Daylight on the show fountain at Friendship Square](docs/previews/water-show.jpg)

![Night jets and surface reflections](docs/previews/night-fountain.jpg)

![Pool lanes at Addis Sport Park](docs/previews/swimming.jpg)

Search **Upper Gefersa** and fly under the shelter roof. Drop to just above the reservoir to look for blue-winged geese. Try **Gefersa Reservoir**, **Dire Reservoir** and **Yeka Lake** for the other shores. **Aba Samuel Wetlands** follows the Akaki around cultivated land south of the city. High reflections include a mirrored view of the banks when the GPU supports it.

![Timber lookout on Upper Gefersa](docs/previews/gefersa.jpg)

![Reservoir under a rain shower](docs/previews/gefersa-rain.jpg)

![The shallows of Upper Gefersa](docs/previews/gefersa-bank.jpg)

For a street-level flight, search **Shema Tera** or **ሸማ ተራ**, select **Viewpoint** and press **G**. Try **Mesob Tera** for basketry or **Shekela Tera** for pottery. In the morning, look for porters moving stock along the covered trading lanes. Press **T** to return at 20:00 for closed stalls, street lamps and illuminated shopfronts. Stall placement and trading hours are imagined.

![Interactive city atlas](docs/previews/atlas.jpg)

Use **B** while flying or choose **Save drone view** under **Saved** in the atlas. A thumbnail, heading, pitch, altitude above the terrain, field of view, time, season and weather are stored with the point. Rename views on their cards and find them again with the search box. Select **As saved** and press **G** to recall a view. The clock pauses at the recorded time. Traffic and weather animation continue to move. Up to 48 views and 128 total bookmarks fit in a local collection, subject to browser storage limits.

The **Local** reflection setting updates a six-direction view of nearby buildings and streets. **Terrain** uses the relief and building height field. **Sky** skips those extra lookups. Choose **After rain** with temporal lens effects and local reflections to see nearby traffic and pedestrians in puddles. The effect uses the previous frame and fades to the neighborhood reflection at the edge of the screen. Adaptive mode can reduce these details on a busy street. The [performance notebook](docs/PERFORMANCE.md) records test conditions, tradeoffs and repeatable flight paths.

With Natural or Cinema lens effects, **Temporal upscaling** combines multiple frames into a larger output. Auto uses this when adaptive resolution is on. Choose On to use a reduced render scale with a fixed target size. Press **P** to check the internal resolution, display resolution and frame durations. If moving objects leave trails, compare the Off setting.

## Inside the world

- `src/flight` holds flight dynamics, settings and a spatial mix of local and synthesized audio.
- `src/world` contains the metre-based geographic frame, place index, route and transit models, mesh builders and worker entry points. `design/` contains authored architecture, vehicles, residents and street details.
- `src/render` owns WebGL resources, streaming visibility, instancing, materials, sun shadows, weather, atmosphere and temporal image processing.
- `src/ui` contains the flight deck, map renderer, search and control panels. `desktop/` serves the production client to a sandboxed Electron window.
- `public/world/` is the playable dataset. A normal build needs no GIS downloads. `scripts/world/` contains the separate offline processing pipeline. See `rebuild.py --help` before regenerating. The pipeline requires its Python dependencies, a large raw-data cache and network access on the first run. Live sources change over time.
- [Geography and visual research](docs/RESEARCH.md), [art sources](docs/ART.md), [database format](docs/WORLD.md) and [credit and licensing notices](public/NOTICE.txt) describe what was measured, estimated and invented. The dataset includes © OpenStreetMap contributors. Preserve the notices and source licenses when distributing the build.

## Validation

Run `npm test` for offline checks and `npm run shaders` with `glslangValidator` for GLSL checks. With the dev server running, `node scripts/verify-ui.mjs` exercises the application, `npm run survey` captures a set of flight views and `npm run bench -- dawn-flight market night` measures frame times and draw counts. These scripts use Chromium at `/usr/bin/chromium` or `MIRAGE_CHROME`. Set `W` and `H` for the viewport and `LABEL` for benchmark reports in `.cache/`. `npm run desktop:check` runs the offline startup test.

Additional interactive checks are `node scripts/verify-audio.mjs`, `node scripts/verify-album.mjs`, `node scripts/verify-shower.mjs`, `node scripts/verify-photo.mjs`, `node scripts/verify-frames.mjs`, `node scripts/verify-kinf.mjs`, `node scripts/verify-probe.mjs`, `node scripts/verify-rain.mjs`, `node scripts/verify-market.mjs`, `node scripts/verify-rivers.mjs`, `node scripts/verify-meadow.mjs` and `node scripts/verify-plans.mjs`. These run in temporary Chromium profiles. The flight hooks used for measurements are left out of the release.

This is an exploratory city model. The terrain, street alignments and large footprint inventory have geographical sources. Many outlines are simplified, most heights are estimates and facade detail, residents, traffic and 2057 developments are synthesized. The model combines enterable homes and selected public interiors with exterior-only structures. The dataset spans several years. Neither street-level survey accuracy nor commercial art clearance should be assumed.
