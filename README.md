# MIRAGE · አዲስ አበባ 2057

Explore Addis Ababa in 2057. Fly above the stadium at dawn, follow the light rail into town, or land on a pavement and walk the city as detective **Adrian Vale**. MIRAGE runs in your browser from a local server on your computer.

[Gameplay video](docs/previews/adrian-stadium.mp4) · [City guide](docs/EXPLORE.md) · [Controls](docs/CONTROLS.md) · [Building the game](#build-and-share)

## Play on Windows, macOS or Linux

1. Install [Node.js with npm](https://nodejs.org/en/download) if needed. We tested Node.js 26. Use Chrome, Edge or another browser with WebGL 2 and graphics acceleration.
2. Extract **`MIRAGE-web.zip`** or use **Code → Download ZIP** on GitHub and extract that archive. Open the folder containing **`package.json`** and **`start.mjs`**. For a Git clone, use the repository root.
3. Open a terminal in that folder and run the following command.

```sh
npm start
```

Your browser opens automatically. If it stays closed, open the link printed in the terminal. It usually reads [http://127.0.0.1:5173/](http://127.0.0.1:5173/). If that port is busy, MIRAGE picks another. Keep the terminal open while playing and press **Ctrl+C** there to stop. Run the same command to play again. If PowerShell blocks npm, use `node start.mjs`.

| How you got MIRAGE | What happens on first launch |
| --- | --- |
| **`MIRAGE-web.zip`** from the developer | The game and city data are already built. With Node.js installed, you can play offline. |
| **GitHub → Code → Download ZIP** or `git clone` | The launcher installs the locked dependencies with npm, then starts the game. Allow internet access for this first step. |

<details>
<summary><strong>How do I open a terminal in the right folder?</strong></summary>

- **Windows** — In File Explorer, open the folder, type `cmd` in the address bar and press Enter.
- **macOS** — Open Terminal. Type `cd` followed by a space, drag the folder from Finder into the Terminal window and press Return.
- **Linux** — Right-click in the folder and choose **Open in Terminal**, or use `cd` to enter the folder.

</details>

<details>
<summary><strong>Trouble starting or running the game?</strong></summary>

- **Command missing** — Reopen the terminal after installing Node.js. Verify that `node --version` and `npm --version` both work.
- **Missing package.json or start.mjs** — Open the extracted folder and check for another folder inside it. Run the command where both files are visible.
- **Blank page or a file URL** — Use the server link from the terminal. Opening `index.html` directly prevents the city workers from loading.
- **Slow frame rate** — Enable graphics acceleration in the browser, restart it, then try **Esc → Graphics → Low**. Press **P** to see frame times.
- **Saved views missing** — Settings and bookmarks are stored in the browser profile at the local address and port you used. Return to the same address to recover them.

</details>

## Your first minute in Addis

![Morning flight above Addis Ababa Stadium](docs/previews/flight.jpg)

1. **Fly** with **W A S D**, drag to look around and use **E / Q** to climb or descend.
2. **Find a landmark** with **M**. Search for **CBE**, select Commercial Bank of Ethiopia and press **G** to visit. Try **V** at a marked entrance and **R** at a lift.
3. **Walk** by aiming at clear pavement and pressing **J**. Hold **Shift** to run, press **Space** to jump and use **J** to return to flight.
4. **Change the light** with **T**. Try dusk or rain. Press **H** to hide the instruments, **K** to save a photo or **?** for help.

![Adrian Vale in the inspection studio](docs/previews/adrian.png)

Press **O** to inspect Adrian. In the studio, **M** cycles movements and **L** changes playback speed. Drag to orbit, use the wheel to zoom and press **O** to return.

[Walk comparison](docs/previews/adrian-comparison.mp4) · [Running and jumping](docs/previews/adrian-action.mp4) · [CBE walk-in](docs/previews/adrian-street.mp4) · [Character design and testing](docs/ADRIAN.md)

## Build and share

From a fresh **source** checkout with Node.js 26, run the following to make one ZIP for all three operating systems. If you already ran `npm start`, you can skip `npm ci`.

```sh
npm ci
npm run bundle
```

Share **`release/MIRAGE-web.zip`**. It contains the built game, local server, controls, credits and a **START HERE.txt** guide. Recipients only need Node.js and a WebGL 2 browser. The generated ZIP stays out of Git.

| Source command | Purpose |
| --- | --- |
| `npm start -- --no-open` | Start without opening a browser tab |
| `npm run dev` | Run Vite with live reload on port 5173 |
| `npm test` | Run the offline test suite |
| `npm run build` | Check types, validate shaders when `glslangValidator` is available, and build the client and precomputed interiors in `dist/` |
| `npm run preview` | Preview the latest build locally |
| `npm run check:web` | Launch the built game in Chromium and check startup, the atlas, walking and inspection with external requests blocked |

The browser checks use `/usr/bin/chromium` by default. Set `MIRAGE_CHROME` to your Chromium executable and `URL` to test an already running server. With the development server running, `node scripts/verify-ui.mjs` exercises the interface, `npm run survey` captures flight views and `npm run bench -- dawn-flight market night` measures frame times. See the [performance notebook](docs/PERFORMANCE.md) for test conditions and results.

## How the city works

- [World](src/world) holds the geographic frame, routes, buildings, residents and streaming workers. [City data](public/world) ships with the project. Playing and building require no separate map downloads.
- [Rendering](src/render) handles WebGL 2, materials, atmosphere, shadows and temporal image processing. [Flight](src/flight), [Adrian](src/vale) and [UI](src/ui) cover movement, spatial audio, controls, the atlas and settings.
- [World tools](scripts/world) regenerate data separately. See the [database guide](docs/WORLD.md) before rebuilding from geographic sources. For other static servers, serve `dist/` at the site root and leave `.gz` files as stored.

Terrain, streets and many building footprints come from geographic data. Heights are often estimates. Interiors, residents, traffic and future developments include artistic interpretations. Selected landmarks and homes are enterable. Some buildings have exterior models only.

See the [research](docs/RESEARCH.md), [art sources](docs/ART.md) and [credits and licenses](public/NOTICE.txt), including © OpenStreetMap contributors. Keep the notices and source licenses with any distribution. Review asset rights before commercial use.
