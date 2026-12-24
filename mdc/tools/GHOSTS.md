# Ghosts of the MDC 2026 final: how a pilot's DVR becomes a ghost in the sim

The track `trk-mdc26r5a` ships with the ghosts of real pilots. A ghost here is not a flight recorded in the sim: it is
a timed line through the model of the hall, placed so that it is in every opening at the moment the pilot's DVR shows
him there. This file is the whole procedure, so that the next DVR can be added without reading any code.

Nothing here moves a piece of the track. Only the race settings (`race.laps`), the ghost data (`ghosts`) and the
reference line (`tools/route2.json`) are written.

## What exists

| File | What it is |
|---|---|
| `ghosts/index.json` | The pilots whose ghosts are made, in order. The FIRST is the default ghost, and the reference line of the Rounds. With `inTrack: false` (so since 1.2) the track does not carry or offer them: the Ghost row has only the player's own laps. |
| `ghosts/<id>.passes.json` | One pilot: name, and for each lap the start, the finish and the pass times read from the DVR. Hand-written. |
| `ghosts/TEMPLATE.passes.json` | A filled-in example to copy (Miquel's times, flown in retime mode). |
| `ghosts/<id>.ghost.json`, `ghosts/<id>.lapN.route.json`, `ghosts/<id>.lapN.look.json` | Generated: the ghost as shipped, and each lap's timed line and camera keys (for a side-by-side capture). |
| `tools/route2.json`, `tools/look2.json` | Generated: the reference line of BOTH laps (Miquel's race, hand-built in `build_track.js`). Lap 1 is `tools/route.json` value for value. |
| `tools/make_ghost.js`, `tools/make_ghost.sh` | The converter and its command line. |
| `tools/fly_ghost.js` | Browser harness: carries the craft round both laps against the ghost and reads the gaps back. |

The reference pilot (Miquel) has `"line": "tools/route2.json"` in his passes file: his two laps ARE the reference
line, shaped by hand from the DVR leg by leg, so his ghost is cut from it as it is. Every other pilot leaves `line`
out and gets RETIME MODE: the reference shape, flown at his own pass times, with his own shape where you give it.

## 1. Time the passes (about an hour per two laps)

Row numbers are those of `notes/gate_truth.json` (1 to 41, the order flown). Row 1 is the START/FINISH doorway.
35 rows are scored per lap: 28 gate passes and 7 poles. Rows 6, 9, 10, 11, 21 and 41 are funnels and fly-overs:
not scored, optional.

What "the pass" is, so that two people read the same frame:

- Gate, doorway, ring, hexagon, arch: the first frame in which the frame of the opening has left the picture on all
  sides (the camera is in the plane of the opening). Not the frame where it fills the picture.
- Pole: the frame in which the pole leaves the picture at the side (the craft is abeam).
- Start and finish of a lap: the same rule on the START/FINISH doorway (row 1). The finish of lap 1 is the start of
  lap 2: one number.
- Fly-over or funnel (optional rows): the frame in which the edge flown over leaves the bottom of the picture.

Read each time to 0.05 s. The frame tool used for the reference laps makes contact sheets with the time printed on
every tile: `sheets <video> <outPrefix> <start> <end> <step> <cols> <rows> <tileW>`; a step of 0.05 s around each
pass and 0.25 s between passes is enough. Times are seconds in the pilot's OWN video; nothing has to be aligned to
any other video.

Checks before going on: the times of a lap rise strictly; a lap has all 35 scored rows (2-5, 7, 8, 12-20, 22-40);
`finish - start` is the lap time the pilot remembers.

## 2. Write `ghosts/<id>.passes.json`

Copy `ghosts/TEMPLATE.passes.json`. `<id>` is a short lower-case file name; `pilot` is the name shown in the sim
(1 to 24 characters: letters, digits, space, `.`, `_`, `-`; must be unique among the pilots); `note` is shown after
the name (at most 40 characters, for example `race`, `heat 2`).

```json
{
 "pilot": "Name",
 "note": "race",
 "video": "THEIR_DVR.mp4",
 "track": "trk-mdc26r5a",
 "laps": [
  { "start": 23.75, "finish": 79.3, "passes": { "2": 24.4, "3": 25.85, "...": 0, "40": 77.85 } },
  { "start": 79.3, "finish": 133.87, "passes": { "2": 80.05, "...": 0, "40": 132.8 } }
 ]
}
```

One to four laps. Per lap, optional:

- `"shape": 1` or `2`: which reference lap gives the shape. Default 1 for the first lap (it starts from the stand:
  slow first leg) and 2 for the later ones (they start at speed).
- `"legs": { "3-4": [[x, y, z], [x, y, z, f], ...] }`: the pilot's own points between two rows, replacing the
  reference's, in document metres (x east, y north, z up, as in `notes/plan.json`). `f` is the fraction of the leg's
  time at that point (0 to 1); without it the points are spread by distance. Use it where the DVR shows a different
  line: a wide turn, an overshoot, a different side round a table.
- `"anchorUnscored": true`: also pin the times given for rows 6, 9, 10, 11, 21, 41. Without it those rows are
  ignored and the time between two scored rows is spread as the reference flew it.

## 3. Check it

```
tools/make_ghost.sh --check <id>
```

Each lap goes through the same checker as the reference line (`tools/check_route.js`): clear of every solid by
0.15 m, still clear 0.3 m either side, all 35 stations and the finish scored by a port of the sim's own scoring,
every credit within 0.1 s of the pilot's pass time. It ends `GHOST CLEAR: <id>` (exit status 0) or lists what is
wrong. A SPEED line is a warning in retime mode, not a failure: it marks a leg where the pilot's times ask the
reference shape to be flown faster than 11 m/s or slower than 1 m/s, which usually means his line there was shorter
or longer. That is where a `legs` override, or `anchorUnscored`, is worth the time.

`tools/make_ghost.sh` alone prints what would be shipped for every pilot of the index, and writes nothing.

## 4. Ship it

1. Add `<id>` to `"pilots"` in `ghosts/index.json` (first = the default ghost of the track).
2. `node tools/regenerar.cjs` regenerates the track document with every pilot's ghost inside it, the
   `ghosts/<id>.*` files, `tools/route2.json` and `tools/look2.json`. It checks both laps of the reference line
   first (`TWO LAPS CLEAR`) and writes nothing otherwise. (`tools/make_json.sh` and `tools/check_route.sh` are the
   macOS versions of the same two steps, without the seated pilots: use `regenerar.cjs`.)
3. If the reference pilot's laps changed, build the rounds again: `tools/make_rounds.sh` (`tools/ROUNDS.md`).
4. Reload `mdc/load.html`; then `node mdc/tests/funcional.mjs` from the repository root.

Limits enforced by the sim when it reads the document: at most 12 pilots, 4 laps each, 120000 characters per lap
(a 55 s lap is about 45000). Each pilot adds about 90 kB to the track document for two laps.

## 5. What the pilot sees

- "Before you fly" shows Laps 2; the HUD says `Lap 1/2`, then `Lap 2/2`.
- The Ghost row lists every pilot by name with his lap times (`Miquel, race  55.55, 54.57`), and
  `All N track ghosts` when there is more than one. The first pilot is selected the first time the track is opened.
  A different choice is remembered for this track (localStorage `webfpv.mdc.trackghost.v1`) and is not overridden
  again; the ghost setting used on the other tracks is not touched.
- Track ghosts fly a RACE, not a lap: the clock starts when the player crosses the start door and the ghost flies its
  lap 1, then its lap 2, without waiting for the player. After its last lap it stays at the finish.
- The gap shown at each gate is on that race clock (player's race time at the gate minus the ghost's), so in lap 2 it
  includes what was won or lost in lap 1. With several ghosts the gap is to the first of them.
- Everything is in the track document: no other file is fetched for a track ghost.

## 6. Checking in the sim

Serve the repository root (`mdc/GUIA.md`, "Probar en local"), open `http://127.0.0.1:8766/mdc/load.html`, then in
the page console:

```js
const r = await (await import('/mdc/tools/fly_ghost.js')).flyGhost({ slow: 1.03 })
```

The craft is carried along `tools/route2.json` 3 % slower than the pilot flew, through the sim's own race object. `r.credits`
lists every credit with the gap the sim showed (`gapMs`, and the text of the OSD) and the gap it must show
(`expectMs`); `r.laps` are the two lap times the sim took; `r.ghostTrack` is where the ghost was twice a second.
The harness puts "My times" and the stats back as they were.

## 7. Proof that retime mode works

`tools/make_ghost.sh --prove` regenerates Miquel's lap 2 from the LAP-1 shape and his lap-2 pass times only, and
compares it with the hand-built lap 2. Result of 21 Dec 2026:

- scores 36 of 36 (35 stations and the finish), lap time 54.57 s (the same), every credit within 0.090 s of the
  pass time; one speed warning (12.56 m/s for 0.3 s on bridge 1, where the lap-1 shape is longer than what he flew);
- against the hand-built lap: greatest split difference 0.080 s; distance between the two craft at the same lap
  time: median 0.11 m, mean 0.34 m, 95 % under 1.11 m, greatest 3.47 m at 11.1 s into the lap;
- more than 1 m apart in three places, which are exactly the legs that were reshaped by hand for lap 2:
  9.7 to 12.1 s (the dive and the arrival at the honeycomb), 12.7 to 13.2 s (the balloon after it), 37.1 to 37.7 s
  (the hesitation before the door).

So: a retimed ghost is at every gate at the right moment and follows the reference line; between gates it is the
reference pilot's shape, not the new pilot's, unless `legs` says otherwise. For a pilot who flew a similar line this
is within about a metre nearly everywhere.

## 8. What is derived, not measured

- Position between passes: the reference shape (see above).
- Attitude: computed from the line, not seen in the DVR. The nose follows the camera keys where the reference has
  them and the direction of travel elsewhere; the lean is what the acceleration along the line needs, capped at
  62 degrees.
- The first 0.09 s of lap 1: the reference line is in the start door at 23.84 s, the audited start is 23.75 s. The
  ghost's lap 1 is pinned to 23.75, so its lap time is the DVR's 55.55 s.
