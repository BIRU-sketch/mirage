# Adrian Vale · civilian build

[Controls](CONTROLS.md) · [Compare the builds](previews/adrian-comparison.mp4) · [Walk](previews/adrian-walk.mp4) · [Sprint, jumps and direction change](previews/adrian-action.mp4) · [Stadium gameplay](previews/adrian-stadium.mp4) · [CBE walk-in](previews/adrian-street.mp4) · [Source studies](../art/vale/REFERENCES.md) · [Capture and retargeting](../art/vale/MOTION.md)

Adrian is a fictional 26-year-old detective. The revised civilian model measures **190 cm in shoes** to the top of the head, up from the original target of about 185 cm. His hair reaches 193 cm. The new build adds width through the shoulders and chest, gives the arms, seat and thighs fuller contours and tapers the jacket into the waist.

Press **J** to deploy. Walk with **W**, hold **Z** for a jog, or hold **Shift** to accelerate through a run into a sprint. **Space** jumps from rest or in motion. Press **O** to inspect him. **M** steps through actions and **Shift + M** goes back. From Idle, two presses of **Shift + M** select Run jump, and a third selects Jump. Use **L** for slow motion, **Space** to pause and **.** to advance a single frame. The city and the studio use the same skeleton and foot solver.

[Portrait](previews/adrian-face.png) · [Full length](previews/adrian-full.png) · [Paused running jump in the desktop app](previews/adrian-jump.png)

## Character construction

The head and hand work meshes come from Dan Ulrich’s realistic animation head and realistic hand in the [Blender Studio Human Base Meshes collection](https://www.blender.org/download/demo-files/). The asset metadata in [bundle 1.4.1](https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip) identifies both as CC0. The source ZIP used here has SHA-256 `811f43accbb31a88266d932f8f5563b2d13586fca0ba2693aad1f5fe582b3515`. The extracted work meshes and original image studies are in `art/vale`. The built-in OpenAI image generation tool made the face, iris, groom, hand and tailoring reference plates. Those plates guide the sculpt and supply texture detail on the animated 3D surfaces. The separate [motion credits](../art/vale/MOTION.md) identify the six Carnegie Mellon recordings and the conversion used.

- **Face.** The revised face has a squarer jaw, more pronounced cheekbones, a wider neck, blue-grey eyes and individual stubble in the close-up mesh. Eyelids and lashes share a blink correction. Brow lift, lip tension, the asymmetric smile and gaze shift independently. Separate eye geometry, iris sampling, glints, skin roughness and baked local visibility provide the close-up detail. [Epic’s digital human breakdown](https://dev.epicgames.com/documentation/en-us/unreal-engine/digital-humans?application_version=4.27) and [material overview](https://dev.epicgames.com/documentation/metahuman/materials-and-textures) informed the separation of surfaces. The game uses custom WebGL shaders.
- **Light.** [NVIDIA’s real-time skin rendering chapter](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-14-advanced-techniques-realistic-real-time-skin) informed the balance between broad diffuse response and narrow specular highlights. Skin scattering is approximated locally. A short-range Embree bake captures occlusion in seams and facial recesses. The studio adds a filtered key-light shadow, four-sample antialiasing, an orbit camera and a separate ground shadow.
- **Hair and wardrobe.** The volume, locks and fine strands share damped motion. The jacket, waistcoat, open collar, trousers, hands, watch and shoes are generated as fitted layers in millimetres. The lapels meet a separate collar at the neck. The jacket stretches across the shoulder blades, the double vent opens over the thighs, and stitching follows the sleeve folds. A shared pose controls the wind response, elbow and knee creases, watch time and rain-darkened cloth. The suit uses joint-driven deformation and secondary motion. There is no real-time cloth collision simulation.
- **Movement.** The BVH conversion follows the complete joint hierarchy, aligns travel, measures each performer's leg length and exports phase-aligned channels. Two walk takes provide the arm timing, hip rotation, lateral transfer and spine motion. Heel and toe pivots keep each planted shoe in city space. The solver computes how high the pelvis can travel over the stance leg. A separate first step starts from the actual resting shoe. Stopping collects the feet in sequence. The gait clocks use solved displacement, so a wall can stop the animation. A run retains its push-off while decelerating. [Ubisoft’s motion matching research](https://www.ubisoft.com/en-us/studio/laforge/news/6xXL85Q3bF2vEj76xmnmIu/introducing-learned-motion-matching) informed the comparison of approaches. This small set of actions uses phase blending and procedural contact correction, with no trained network.
- **City interaction.** The walker sweeps a body volume against local collision geometry and checks the soles against the relief, roads, floors and stair treads. The chase camera tests the shoulder offset and the pull-back separately. Entry assists, lifts, the atlas and the minimap use the body location. The character can deploy to valid upper surfaces. Water and surfaces without standing room are rejected.

## Runtime and asset pipeline

The city loads Adrian only on demand. The street mesh has 36,241 triangles, the intermediate model has 113,510 and the inspection model has 389,772. All use the same 49 transforms. Projected size and a switching margin control street detail. The studio culls regions outside the close-up frame and reuses the intermediate geometry for distant full-length playback on slower hardware with adaptive quality. The close-up mesh and its matching shadow casters return when the player pauses, zooms close or saves a photo. Its stage owns a second controller so inspecting a sprint cannot move the character in the paused world.

The temporal upscaler reprojects the previous and current pose into the previous camera. It stores the difference in the same motion codes as the city. This lets a trailing wrist and a weight-bearing ankle have different histories. A separate on-foot reconstruction pass limits old background samples at the moving silhouette. The drone keeps its original reconstruction shader. Devices without room for both joint arrays mark the moving character for history rejection. No extra full-screen velocity buffer is needed.

The build runs from the packed files in `public/vale`. Regenerating the geometry is an optional authoring step. It requires NumPy, SciPy, a C++ compiler with OpenMP, the Embree 4 SDK, ImageMagick and the project's Node dependencies. The original Blender extraction is documented in `scripts/vale/extract.py`.

```sh
mkdir -p .cache/vale
bash scripts/vale/textures.sh
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=2 .venv/bin/python scripts/vale/tailor.py
node scripts/vale/lod.mjs
```

The [motion source notes](../art/vale/MOTION.md) describe the separate regeneration of `src/vale/tracks.ts`. For gameplay changes, edit `motor.ts` for physical travel, `ground.ts` for support and collision, `stride.ts` for contacts and gait timing, `running.ts` for swing trajectories, `leap.ts` for two-foot jumps, `pose.ts` for the skeleton and `lens.ts` for the follow camera.

## Validation

### What to look for

- The [side-by-side comparison](previews/adrian-comparison.mp4) pairs the last walk saved before the refit with the revised one. Both start and stop on the same input frames. The crops compensate for the different studio framing and keep the floor at nearly the same height.
- The [walk](previews/adrian-walk.mp4) covers the first step, steady travel and the last footfall from the back, side and front.
- The [action reel](previews/adrian-action.mp4) shows the transition to a sprint, a two-foot jump from rest at six seconds, a running jump at 8.25 seconds and a 180-degree turn at 11 seconds. Parts of the sprint, running jump and turn play in slow motion.
- The [stadium sequence](previews/adrian-stadium.mp4) uses keyboard input and the shoulder camera. The first jump is from rest, then Adrian walks and accelerates into a sprint. The second jump starts at full speed at 5.28 seconds. The camera tracks part of the ascent so that the landing surface stays in view.
- The [street approach](previews/adrian-street.mp4) follows a normal **V** assisted entry up the steps at CBE Headquarters and through the lobby doors. It uses the city renderer at the High preset with a scripted camera orbit.

Each clip contains 60 samples per second on a controlled clock. Interactive rates are measured separately below. The capture scripts use Chromium, Playwright and FFmpeg. Start the development server first for browser checks.

```sh
node --test --test-concurrency=1 tests/*.test.ts
node scripts/vale/gait.mjs 1.34 96
node scripts/vale/gait.mjs 7.23 96
node scripts/vale/contacts.mjs
node scripts/vale/compare-edges.mjs
W=1152 H=720 MODES=walk CHECK=1 node scripts/vale/traverse.mjs
W=1280 H=720 node scripts/vale/step-jump.mjs
W=1280 H=720 FULL=1 MS=3280 SETTLE=1490 node scripts/vale/bench.mjs
W=800 H=960 node scripts/vale/reel.mjs
W=800 H=960 ACTION=1 node scripts/vale/reel.mjs
W=1280 H=720 FPS=60 node scripts/vale/street-reel.mjs
W=1280 H=720 FPS=60 ATHLETICS=1 node scripts/vale/street-reel.mjs
```

### Movement measurements

The flat walk includes acceleration, travel and settling. At 24, 30, 40, 60, 90 and 120 Hz the largest measured shift of a planted, flat shoe between consecutive samples was 3 mm. The lower of the sampled soles stayed within 1 mm of the floor on that route. A separate stair test checks nine treads of four different sizes in both directions.

The angles below come from 96 samples of the final posed bones per cycle. Thigh pitch is measured forward from vertical in the character's side view. Ankle height is measured above flat ground.

| Gait | Speed | Knee flexion | Peak thigh pitch | Peak ankle height |
| --- | ---: | ---: | ---: | ---: |
| Walk | 1.34 m/s | 6–60° | 31° | 24 cm |
| Run | 4.48 m/s | 20–126° | 56° | 60 cm |
| Sprint | 7.23 m/s | 16–140° | 70° | 71 cm |

The 120 Hz sprint trace showed a short sideways snap of the wrist as it passed the jacket. A smoother clearance curve and a phase-controlled inward stroke reduced peak lateral wrist speed from 5.71 to 1.50 m/s. The walking wrist travels through about 40 cm along the forward axis. A lateral shuffle now uses a shorter leading contact and a staggered stance with both knees flexed. Its maximum ankle spacing was 67 cm at the slower speed and 84 cm at the faster speed.

The jump tests cover 48 combinations of speed, takeoff phase and frame rate. They compare the heights of both posed ankles during the flight, confirm a single takeoff while the key is held and check the landing compression. Seven ceiling heights test clearance at the crown. Other tests cover 80 interrupted stops and 90 turns at different speeds and phases. The collision envelope is 1.943 m standing and 1.528 m crouched.

Another 154 jumps test four tread sizes, travel in both directions, standing starts across one tread and a ramp. They sample the actual heel, ball and toe in addition to the ankle joint. In 28 moving jumps on 29 cm treads with 17.6 cm risers at 60 Hz, the largest single-frame change in ankle height at touchdown fell from 37.7 cm to 3.9 cm. The peak at takeoff fell from 22.4 cm to 4.8 cm. A regression test also covers the short tread where a descending collision check could start beneath the top face and miss the stair.

In the stadium replay, the two ankle joints stayed within 1 mm in height for 48 airborne frames from rest and 50 at 7.23 m/s. The third-person camera tracks a fraction of the rise based on the available headroom. In a separate 60 Hz test from standing, the camera at the default distance rose 40 cm, down from 81 cm. Tests cover tight zoom, a 59 cm raised landing and normal jumps at 24, 60 and 120 Hz.

### Motion clarity

The edge test compares 32 frames per speed against a four-sample antialiased 448 × 640 reference. Both temporal passes work from 280 × 400 samples of the same moving character. The numbers are root-mean-square differences in 8-bit red channel values at high-contrast edges before sharpening. Lower values mean closer agreement with this particular reference.

| View | Original reconstruction | On-foot reconstruction |
| --- | ---: | ---: |
| Idle | 25.65 | 25.69 |
| Walk | 41.76 | 32.12 |
| Sprint | 42.03 | 33.62 |

The on-foot version helped the moving silhouette most. The idle difference was small. During the walk, the mean number of background pixels per frame with an error over 22 levels fell from 20.75 to 0.56.

### Measured on the development laptop

The city test used Chromium, WebGL 2, an Intel Core i7-8650U and Intel UHD Graphics 620 on battery. The window was 1280 × 720 with the Balanced preset and adaptive quality. The test counts renderer submissions. It samples the approach for 7.33 seconds and each other view for 3.28 seconds. Each row lists the final internal size and the triangle count of each Adrian mesh used in that interval before culling. The city uses reconstruction and the studio renders to its own adaptive output.

| View | Average fps | 95th percentile | Frames over 50 ms | Internal size | Adrian triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| CBE exterior, standing | 59.1 | 16.8 ms | 0 | 782 × 440 | 36,241 |
| CBE exterior, close camera | 60.0 | 16.7 ms | 0 | 782 × 440 | 36,241 |
| Walk up the entrance and stairs | 59.9 | 16.8 ms | 0 | 782 × 440 | 36,241 |
| Lobby on arrival | 60.0 | 16.8 ms | 0 | 841 × 473 | 36,241 |
| Inspection, portrait | 59.4 | 16.8 ms | 0 | 1280 × 720 | 389,772 |
| Inspection, full length | 60.0 | 16.8 ms | 0 | 1280 × 720 | 113,510 |
| Inspection, eyes | 55.4 | 33.3 ms | 0 | 1166 × 655 | 389,772 |
| Lobby after inspection | 60.0 | 16.7 ms | 0 | 859 × 483 | 36,241 |
| Drone after leaving Adrian | 60.0 | 16.7 ms | 0 | 859 × 483 | — |

The first deployment took 2.175 s in this run. Opening inspection took 0.772 s. All rates are short samples. Streaming, other applications, power, display size and the state of the graphics driver matter. During a separate memory-constrained run, first deployment took 10.05 s, the game retained the 36,241-triangle model at close range and the city fell to 665 × 374 internally. The test now records the active mesh at each distance. Its original fixed-detail expectation timed out in that run.

An isolated 1920 × 1080 inspection test sustained 58.5 fps with a 16.8 ms 95th percentile while sprinting. Two earlier runs forced to use the close-up mesh throughout averaged 45.0 and 46.1 fps. The test checks that zooming in, pausing or saving restores all 389,772 triangles and their matching shadow geometry. With the animation at the same time, only 21 out of 6,220,800 colour channel samples differed between the paused output and the original close-up rendering, by at most 3 out of 255.

### Drone comparison

The comparison used the original city checkpoint and the revised client at five fixed views. Both ran in 1280 × 720 windows with an 832 × 468 drawing buffer. The order was revised, original, original, revised. Across ten samples per version the original averaged 59.64 fps and the revised client averaged 60.00 fps. The mean of the per-view 95th percentile frame intervals was 16.74 ms for each. The test is capped at 60 fps and cannot establish spare GPU capacity. Earlier trials under variable desktop load averaged 57.48 and 53.88 fps, respectively. The drone has no active Adrian mesh or additional render pass. The browser test checks that there are no character downloads before deployment.

```sh
W=1280 H=720 SETTLE=3200 MS=5200 CFG='{"ratio":0.65}' node scripts/bench.mjs centre headquartersVeranda birhanClear merkato jetArc
```

### City routes

On the actual CBE entrance steps, two keyboard-controlled jumps stayed airborne for 0.77 s up and 0.88 s down. The vertical difference between the ankles remained under 1 mm during both flights. The player walked to a stop on each landing. The test saves the joint samples from every controller update, including the intermediate poses in a longer frame.

The movement route from the initial stadium view now has clearance for a first walk. Broad selections from more than 16 m above the terrain check the space ahead. If the pick is against a raised pavement, the solver can choose a clear patch on that pavement. Shift + J and Alt + click still use the precise selection. A keyboard test covered 4.17 m of level ground at the stadium. Other keyboard tests included the CBE Galleria facade, the sloped approach to Birhan and the Nib lobby.

### Limits

Tight turns, abruptly reversing at speed, unusual stair geometry or catching the edge of an obstacle can still cause short corrections or clipping. Moving pedestrians and traffic are visual agents, without physical collision response against Adrian. The camera may fade him out when squeezed into a very narrow gap. The current expression controls support subtle facial motion and are not a dialogue rig. Fine cloth, hair and skin response remain approximations. The result is an original playable character and a foundation for future work. The large-scale city retains the [world model's limits](WORLD.md).
