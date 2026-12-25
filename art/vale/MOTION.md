# Adrian Vale · Source motions

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

The [Carnegie Mellon University Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/) permits use in research and commercial projects. Bruce Hahne placed no additional restrictions on his MotionBuilder BVH conversion. The [BVH archive](https://github.com/una-dinosauria/cmu-mocap/tree/master/data) and its [conversion notes](https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt) document the conversion and usage terms.

| Performance | Take | First frame | Frames in cycle |
|---|---|---:|---:|
| Walk, relaxed (68%) | [07_03](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/007/07_03.bvh) | 57 | 148 |
| Walk, brisk (32%) | [07_01](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/007/07_01.bvh) | 58 | 131 |
| Jog | [02_03](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/002/02_03.bvh) | 53 | 92 |
| Run | [09_01](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/009/09_01.bvh) | 40 | 88 |
| Backwards walk | [113_01](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/113/113_01.bvh) | 219 | 165 |
| Low walk | [136_09](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/136/136_09.bvh) | 429 | 157 |

Frames refer to the 120 Hz motion after the calibration pose. Save the six linked source files in `.cache/vale/cmu/` under their original filenames to regenerate `src/vale/tracks.ts` with `.venv/bin/python scripts/vale/performance.py`. With take IDs as arguments the script instead measures speed and left and right strike candidates. The checked-in track arrays are enough to run the game.

The retargeter resolves the complete parent chain, measures the leg length and aligns travel with the character's local forward axis. It derives pelvis and shoulder angles, vertical and lateral weight shifts, trunk inclination, foot opening, upper and lower arm directions, ankle height, reach and pitch. Crossfading across the stride boundary and mixing in part of the opposite side half a cycle later keep the original asymmetry. The player drives phase through distance, gait and stance duration. Planted contacts are stored in city coordinates. Jump, landing, idle, attention, crouch, finger flexion, turns, hair and coat response are additional authored and procedural motion.

The [American Academy of Physical Medicine and Rehabilitation's description of normal gait](https://now.aapmr.org/biomechanics-normal-gait/) informed the division into support and swing. Each 1.34 m/s walking cycle here lasts about 1.08 s, with 60.8% in support. The retargeter retains the original arm timing but reduces shoulder extension and forearm lift for a relaxed walk. Heel contact, ball pivot, toe release and the first stride from rest are separate constraints. The stance leg sets the available pelvis height. A second solver checks heel, ball and toe against the actual step or slope. When decelerating from a run we finish the push-off before switching to the longer walking support period.

## From the recordings to the player

At a steady walk the knee flexes under load, extends as the hips pass over the shoe and folds much further as the heel rises. The head tracks the gaze while the chest turns across the pelvis. Arm timing comes from the blended walk. The animation keeps small differences in wrist angle, hand closure and weight between the two sides. The first and last steps start from the positions of the shoes in the city. The last two placements account for how far the controller still has to travel before it stops.

At 4.48 m/s the running leg folds behind the hip as the shoe leaves the ground. Holding Shift brings the speed to 7.23 m/s. The heel then recovers higher and earlier, the thigh drives further forward and the foot starts moving back before contact. `running.ts` fits cubic trajectories to swing and counter-swings the opposite arm. The stroke anticipates the damped elbow response. [Sprint mechanics research](https://pubmed.ncbi.nlm.nih.gov/34168688/) and the [stride measurements in Table 5](https://jhk.termedia.pl/pdf-158511-84799?filename=Kinematic+Stride.pdf#page=7) informed the pose checks. Adrian runs at a lower speed than the track athletes in that study.

Space triggers a two-foot jump from rest or in motion. `motor.ts` allots 188–222 ms for the dip and push before applying the vertical impulse. `leap.ts` rolls both shoes over the toes, drives both knees on the same clock and begins extension from the estimated time to the floor. The ankles can be staggered in depth. Ground height is checked per foot. A fall from an edge retains the split-leg stride. Landing absorbs the impact through the hips and knees and hands the next step back to the gait controller.

Use `node scripts/vale/gait.mjs 1.34 48` to read the angles and distances in the final posed skeleton. Values are in thousandths of a cycle, degrees and millimetres. `node scripts/vale/contacts.mjs` checks timed actions. `FROM=.25 TO=.7 HZ=60 node scripts/vale/contacts.mjs walk` isolates the first step.
