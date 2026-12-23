# BUILD: what `build_track.js` builds, where, and why

Built from the accepted plan (`notes/plan.json`, pilot statement 14) and the audited lap (`notes/gate_truth.json`).
Document frame = plan frame: x 0 (counter side) to 22 (red side), y 0 (projection-screen end) to 34 (entrance end), z up.
Field exactly 22 x 34 (`field.exact`), hall height 13 (the plan's ridge), bare room, ambient 1.25 (daytime, as in the race DVR).
Run `tools/make_json.sh` (writes the JSON, `tools/route.json`, `notes/sim_passes.json`, `tools/load.html`), then
`tools/check_route.sh` and `tools/check_route.sh --selftest`.

NOT DONE HERE: nothing was looked at in the sim or the browser (the brief forbade it). Everything below about how it
LOOKS is untested; what is tested is geometry and timing, by `tools/check_route.sh`.

## 1. The building (all axis-aligned `block` pieces)

| piece | where | from |
| --- | --- | --- |
| Upper floor slab, z 3.4 to 3.8 | x 0-8.8 and 13.2-22 (side rooms + the two galleries), bridge 1 y 16.0-18.0, bridge 2 y 25.7-28.1 (pale: glass floor) | plan spaces |
| Three voids | x 8.8-13.2, y 0-16, 18-25.7, 28.1-34: left open from the ground to the roof | plan |
| Gallery edges | white fascia z 3.0-3.4, glass as a LOW pale kerb (0.3 m, solid) + thin handrail at 1.1 m and posts (drawn only) | plan: fascia + glass; glass cannot be drawn see-through |
| Bridge parapets | solid white boards 1.2 m high on both edges of both bridges (the two 'funnels') | plan |
| Rounded gallery corners | two small slab steps at the SW, SE and NW corners | plan gallery_corners |
| Lattice walls | x 6 and x 16, z 3.8-8.6, look `lattice`, with a 1.0 x 2.1 m opening and a white surround at y 2.4, 7.3, 12.1, 17.0, 26.8, 31.6 on both sides | plan doors (door rule) |
| Ground nave walls | x 6 and x 16, z 0-3.4, solid; the ONLY openings are the two stair doorways (y 21.3-22.5, 2.8 m high) | plan walls; aisle blocks are UNKNOWN so they are closed |
| Columns | 6 per side on the column lines: pier 0.5 m below, 0.4 m column above (square, not round) | plan columns |
| Clerestory | solid band z 8.6-10.8 on both lattice lines, one 3.4 m window per bay (7 per side) | plan clerestory |
| Roof | white, stepped pitch from 10.8 at the eaves to 13 at the ridge; 6 truss ties; lean-to ceilings over the upper side rooms (6.6 at the outer wall to 8.0 at the lattice, three steps) | plan dimensions; step shapes are mine |
| End walls | tall window at BOTH ends, one segmental arch over three straight lights with thin mullions and a transom (library photo bcum-carrussel-5) (z 4.8-10; at the screen end since 22 Dec 2026: the 'projection screen' was a curtain in the DVR, the library photo shows the same window; the small window that sat above the screen is gone too), clock door with clock and two glazed openings, south-gable window of the upper east room | plan windows / landmarks |
| Upper outer walls | 14 low arched windows per side (two per bay) + the east stair landing window | plan (itself a guess) |
| Vestibule | white box x 8.6-13.4, y 32.6-34, 3 m high, two glazed doors on its lobby face | plan |
| West stair (race: DOWN) | plinth of 3 treads in the nave (x 6-7.1, top 0.6), 8 stepped blocks climbing WEST from x 6 to the landing at x 0.7, white side walls, stairwell hole x 0.7-5.4 in the slab, parapets | plan G-STAIR-W / U-STAIR-W |
| East stair (race: UP) | mirror image, climbing EAST from x 16 to x 21.3, hole x 16.6-21.3 | plan G-STAIR-E / U-STAIR-E |
| Furniture | service counter, timing screen, red wall with tables and red chairs, catalogue desks, jigsaw table, defibrillator, display shelf, Serveis panel, plant, armchairs, notice board, sofas, round table, lockers, shutters, grid panels, end-on bookshelves and crew tables in the nave south, potted tree; upstairs: black-top gallery tables with yellow chairs, trolley and carts, pink pole, start mat, pads and pilots' chairs, shelf stacks, cabinets | plan landmarks (counts kept modest: 40 tables, 39 chairs) |

## 2. Set pieces and the lap (order, kind, colour = gate_truth; position = plan lap rows)

28 gate passes + 7 poles are in `doc.sequence`, in the audited order; funnels (rows 6, 41) and fly-overs (rows 9, 10, 11,
21) are timed route points only. `notes/sim_passes.json` has one row per audit row.

- Plain doorways (rows 1, 5, 35, 40): `gate` with `unbuilt:true`, no outline. LED doorways (24, 27, 28, 30, 31): `gate` with `portal:true`, dotted.
- Two-square stand (rows 3, 4): two `gate` pieces on one spot, upper (centre z 5.8) flown north, lower (4.4) flown east.
- LED-rope frame (7): a 1.2 x 1.8 m dotted blue gate (the audit's 'leaning square'; the lean is not modelled).
- Rings (8, 25, 26, 33, 34): `hoop`. Arch (36): `hoop` with `arch:true`, 1.8 x 1.45 m, yaw 45 degrees. Hexagons (12-15, 32, 37, 38): `hexGate`.
- Honeycomb: four flat-top cells (1.15 across the corners, 1.0 across the flats) tiled like a real honeycomb at y 15.0: A at x 11.0 (centre z 2.0), B at 11.86 (1.5), C at 12.72 (2.0) and D, the bright white cell, at 12.72 directly UNDER C (centre 1.0, on its own stand); bar at 2.6 on two tripods at the plan's ends (10.3, 14.2). Passes: A north, B south, C north, D south. This differs from plan.json and the audit in two points, see section 4.
- Slalom: five 1.7 x 0.8 m tables in ONE straight row at x 14.0, y 2.65-12.35; 1.5 m LED poles standing on the tops at y 11.5, 9.5, 7.5, 5.5, 3.5; LED rope along the tops; two spare poles (not in the order) at the row's ends.
- Box gate (22, 23): `doubleStack`, colour `cycle`, dotted; upper opening then lower, both heading south.
- Yellow square (39): floating 1.2 m gate over the top steps of the east stair.
- Christmas tree: `xmasTree` at (11.2, 25.0), 2.8 m high, radius 0.7 since fix round 2 (section 10). Start pads on the west gallery at (7.5, 17.0).
- Lights (12): three white daylight fills, red wall, blue-violet ring room, orange aisle, warm start room, green ring, pink hexagon, pink doors, red doors, honeycomb.

## 3. The racing line (`tools/route.json`, 192 points after fix round 1, 23.30 to 79.48 s)

Read leg by leg from 0.1 s frames of DJIG0381.mp4 (19 sheets of 30 frames, 23.0 to 79.9 s:
`<scratch>/build/builder/dvr/`). What the frames fixed, beyond the plan's drawn path:

- 26.0-26.5 the turn after the upper square is to the LEFT (west windows come round on the right).
- 33.3-34.9 the dive starts east of the hall axis and is centred by 34.0; under bridge 2 between its soffit and the board.
- 35.0-35.4 the pink hexagon is right of centre and the tree left: the line is at x about 10.7, not 11.
- 36.7-37.0 the 180 after the honeycomb fly-over is to the LEFT (red wall sweeps past).
- 38.3-38.6 right-hand turn under bridge 1; 39.3-39.6 left turn; 40.6-40.9 left three-quarter turn (counter, then red wall).
- 43.0-49.2 the weave is wide (the quad crosses the table row between poles; the fourth pole is wrapped by a left hairpin).
- 49.2-50.0 potted tree on the left, feather flag on the right, clock on the left, then a steep climb at the corner.
- 53.0-53.5 the 360 at the box gate is tight: north again just east of the gate's post, left at the lattice.
- 67.5-67.9 the quad turns right round the END of a white parapet into the stairwell; 76.0-76.2 it turns right straight off the top of the east stair.

Honest limits: positions between gates are my reading of a fisheye picture against the plan, good to perhaps a metre.
The flythrough camera looks along the line, so wherever the real quad slid sideways or backed up the sim will look
where it is going instead (26.8-28.9 above all: the real quad backs away from the stand facing it; the line creeps
toward the stand at 1.0 to 1.3 m/s so that the stand stays ahead).

## 4. Deviations from plan.json

| what | plan | built | why |
| --- | --- | --- | --- |
| Ring room, ring 2 (row 26) | (3.6, 6.9) | (3.7, 6.5), turned 21 degrees toward the door | From ring 2 to the door at y 7.3 there are 0.83 s and a 90 degree right turn; at y 6.9 the turn has a 0.4 m radius. Smallest move that makes it flyable. Plan confidence low-medium. |
| Stairwell parapets, screen-end side | full length of the hole | open over the top 1.2 m of each flight (west: x 0.7-1.9; east: x 20.1-21.3) | The lap turns into the west stairwell round the end of the parapet (67.5-67.9) and out of the east one at the top (76.0-76.2). With the plan's 0.7 m landing there is no way in. The flights themselves are as in the plan. |
| Team BlackSheep banner, west glass, north pair | centre y 12.6 (range 12-15) | y 12.2 | It is dead ahead under the door on the crossing (61.5-62.2). |
| Potted tree | (13.6, 2.2) | (13.7, 1.2) | It must be on the quad's left after pole 5 while the line passes south of the last table. |
| Honeycomb, white cell D (row 15) | fourth column, (13.5, 15), centre z 0.9 | (12.72, 15), centre z 1.0, directly under cell C, sharing an edge | Checker's re-cut of DJIG0381 at 0.05 to 0.1 s: seen from the screen end (37.3-38.1, 39.7-40.5) and from the tree end (38.6-39.2, 41.0-41.8) the white cell hangs straight below an upper cell; at 40.4-40.5 the quad enters the cell whose bottom edge is the white cell's top edge (the audit's own words for pass 3). plan.json's text also calls C 'above the low cell'; only its drawing puts D 0.8 m further east. A, B, C keep the plan's x. |
| Honeycomb pass 2 (row 13) | cell A again (11.0, 15, 2.0) | cell B (11.86, 15, 1.5) | 39.00-39.20: the white cell fills the left of the frame, its right-hand corner meets the bottom edge of the cell being entered, and cell C is above the white cell. That is B (next to the C/D column), not A (1.7 m away). It also makes the 38.3-38.6 right-hand U-turn a plain U-turn instead of a loop back onto its own line. The audit and plan give 'medium' for the cell. tools/check_route.js lists both honeycomb corrections under PLAN_FIX and holds the pieces to 0.2 m of the corrected place. |
| Upper east outer windows by the stair | 19.98-21.33 and 22.38-23.73 | 19.98-21.25 and 22.55-23.73 | Cut where the landing window (21.3-22.5) is. (The first build had moved them 0.6 m.) |
| Tables at the last doors | not in the plan | gallery table moved from y 31.0 to 30.3 (east), room table from (5.0, 31.2) to (4.3, 30.0) (west) | The first build stood them 0.35 m in front of doors D-E6 and D-W6. |
| Pink hexagon west of the tree (row 38) | (9.6, 25.0) | (10.05, 25.0) | Repair round. Race DVR 72.7-73.1: its east edge is against the tree's branches (the sim had a metre of air between them); 35.0-35.15: tree just left of centre and the hexagon just right of it, about a metre apart. 0.45 m, inside the checker's 0.75 m. |
| GEMFAN banner | on the rounded SW corner glass at (9.0, 0.8), facing NE | on the outside of the west gallery edge glass, x 8.87, y 1.35-3.75, facing east | Repair round. Race DVR 50.2-50.9 at 0.1 s: the cloth is on the edge glass with the balustrade running on to its right; from the gallery (52.4, 54.2) it is a large mirrored cloth left of the box gate. How far north it reaches is a guess (section 12). |
| Fly-over points 9, 10 (repair round) | (11, 27.1) at 34.9, (11, 24.9) at 35.2 | (10.84, 27.75) and (10.45, 25.38) | The DVR is about 0.1 s behind the old line here (section 12): at the audited times the quad is still short of the board and of the tree. 0.67 and 0.73 m from the plan points. |
| Fly-over points 10, 11 (first build) | x 11.0, x 11.6 | x 10.7, x 11.3 | Frames (see section 3). Route points, not pieces. |
| East-room pole pass | line at (19.3, 9.6) | line at (19.3, 9.3); pole unchanged at (18.3, 9.3) | So the pole is abeam at the audited time. |
| Aisle ring (row 33) | (0.9, 12.1) | (0.95, 12.15), yaw 137 degrees | Flown while turning right. |
| Floor ring (row 34) | (1.2, 20.4) | (1.15, 20.4) | Line fit. |
| Columns | round | square blocks | Blocks only. |
| Glass balustrades | 1.1 m clear glass | 0.3 m kerb + handrail | As the brief asks. |
| Hexagon sizes | 1.0 across flats | 1.1 wide x 0.95 high (0.92 x 0.8 for the low white one) | Plan sizes, rounded. |

No impossible speed was forced by the audited times: every leg fits between 1 and 11 m/s on the plan's distances
(slowest: the creep at the two-square stand and the slalom, about 2 m/s; fastest: 9.5 m/s under bridge 1).

## 5. Banners, flags and printed boards (pilot statement 7)

All are `block` with look `banner`, never solid. Times are race DVR (DJIG0381.mp4) unless marked cine (DJIG0389.mov, from the plan).

| banner | text | cloth / ink | place (x, y), bottom z, size, facing | seen |
| --- | --- | --- | --- | --- |
| Championship board | mini DRONE CHAMPIONSHIP | dark / yellow | (11.0, 27.1), 0.6, 2.6 x 1.7, north and south | 33.4-34.9; 71.0-71.2; cine 151.0-153.4 |
| Floor strip | miniDRONE | yellow / red | (11.0, 28.9) flat on the floor, 2.4 x 0.6 | 33.5-34.7 |
| iFLIGHT | iFLIGHT | orange-red / white | (11.0, 28.13), 4.0, 2.5 x 0.8, north | 33.4-34.8 |
| GEMFAN | GEMFAN | white / navy | x 8.87, y 1.35-3.75 (west gallery edge glass), 3.6, 2.4 x 1.35, east, back mirrored (repair round; was on the corner) | 50.2-50.9; back 52.2-54.5 |
| VCI, west glass | VCI | orange / black | (8.86, 7.3), 3.95, 1.8 x 0.9, east | 56.6-57.9 |
| Team BlackSheep, east glass | TEAM BLACKSHEEP | red-orange / white | (13.14, 7.3), 3.95, 1.8 x 0.9, west | 57.9-58.5 |
| VCI, east glass | VCI | orange / black | (13.14, 12.1), 3.95, 1.8 x 0.9, west | 60.6-61.3 |
| Team BlackSheep, west glass | TEAM BLACKSHEEP | red-orange / white | (8.86, 12.2), 3.95, 1.8 x 0.9, east | 61.4-62.2 |
| KONEX DRONE | KONEX DRONE | navy / light blue | (0.1, 12.1), 5.1, 1.9 x 1.0, east | 63.5-64.8 |
| Championship banner, aisle window | mini DRONE CHAMPIONSHIP | dark / orange | (0.1, 12.1), 3.9, 2.3 x 1.15, east | 63.5-65.2 |
| BETAFPV cloth | BETAFPV | white / blue | (3.72, 1.5), 3.82, 1.4 x 0.74, east | 54.7-55.5 |
| Feather flag | FEDERACIO / AERIA / CATALANA (three panels on a white 0.75 x 2.9 m cloth) | white / blue | (10.3, 2.0), 0.3, north and south | 49.1-50.0 |
| East stair window banner | RUSH FPV (two lines; the real thing is two flags side by side, each lettered RUSHFPV sideways) | blue-grey / red-orange | (21.9, 21.9), 4.3, 1.15 x 1.35, west | 75.2-76.1; read at 75.60-75.95, mirrored through the cloth |
| Serveis panel | SERVEIS ELEVADOR | white / grey | west ground wall, y 26.0 | cine (plan) |
| Treball en grup door | TREBALL EN GRUP | dark / white | east ground wall, y 27.3 | cine (plan) |
| Wall lettering | la factoria de recursos docents | white / grey | east ground wall, y 3.0, z 2.2 | cine (plan) |
| SORTIDA sign | SORTIDA | green / white | (17.6, 23.0), 5.9 | cine (plan) |
| Red poster | quote marks | red / white | red wall, y 16.6 | cine (plan) |

Plain (no text legible): blue ring posters at doors D-W1 and D-W3, blue sign at D-E6, cork notice board.

## 6. Guesses (not established by any frame I checked)

- Honeycomb: the cell flown on each pass (A, B, C, D) is now read from re-cut frames (section 4) and I hold it with good confidence; the rack's absolute x (A on the hall axis) and the cell size (1.0 m across the flats) are the plan's and are good to about half a metre.
- Direction and size of every U-turn between gates beyond what section 3 lists; the height flown everywhere (set from what leaves the top or bottom of the frame).
- All interior furniture of the upper west room (stacks, cabinets, tables): the plan marks it race-DVR-only. No partitions and no glass corridor wall are built.
- Shelf rows in the upper east room, table positions on the galleries, crew tables: placed to agree with the frames in general, not surveyed.
- Stair-window banner: 'RUSHFPV' is read from mirrored, blurred letters in six frames (75.60-75.95); medium-high confidence. Colours from the same frames.
- Vestibule door positions on the box; lean-to ceiling heights; roof step shapes; fascia depth below the soffit (0.4 m built, plan says about 1 m: kept shallow so the lap clears under the gallery edges).
- Pole `passSide`: CORRECTED in fix round 4 (section 11). In the sim `passSide` is the side of the pole the QUAD is on, the opposite of what was written here, and it is ignored altogether when the pole has `yawOverridden:true`. See section 11a.
- The second spare slalom pole and both spares' places (plan: '+2 spare poles', no positions).
- `floating:true` on raised gates and `decor:true` on the unflown pieces are taken from the discarded generator's usage; not re-tested.

## 7. What the checker verifies, and one thing it found in the sim

`tools/check_route.sh` rebuilds the flythrough spline exactly as `sim-fork/src/flythrough.js` does and checks clearance
(0.15 m) from every solid, gate centres (0.2 m), directions, audited times (0.1 s), pole sides, speed (1 to 11 m/s), and
the sequence against gate_truth (count, order, kind, colour, level, floor) and plan.json (0.75 m). `--selftest`
injects 34 faults one at a time; each must be reported under its own tag.

Found while replicating the camera: `buildLine` in flythrough.js adds the last sub-step of every span to its distance
table twice. The camera therefore runs at half speed for 1/24 of a span at every route point (a few centimetres) and
is about half a sub-step short of each route point at its time. It is small (the checker's time errors include it),
but it is a real stutter in the sim video. Not fixed: the brief forbids editing sim-fork. The checker measures speed over
0.1 s windows for this reason and prints the slowest instant separately (0.66 m/s).

## 8. Independent check (second engineer, after the build)

Done without the browser. Method and result:

- Regenerated and re-ran both scripts; the generated JSON was byte-identical to the builder's before any change.
- Three extra faults injected in scratch copies of `build_track.js` (not among the 34 of `--selftest`): a slab over
  the west stairwell (reported SOLID), pass 3 sent through cell A (reported PLAN), lattice door heads lowered to
  0.9 m (reported SOLID at all 9 doors flown). A milder version (heads at 1.2 m, 0.2 m above the line) passes,
  correctly: the limit is 0.15 m.
- plan.json against the document, by script and by reading: all 55 landmarks, 12 lattice doors, 4 ground doors
  (as panels: the aisles behind are unknown), 12 columns, 3 voids, 2 bridges with boards, both stairs, 36 window
  rows, clerestory, all banners with their texts. Misses found and fixed: the two east windows by the stair (0.6 m
  off), and the items in section 4. Still off by design: potted tree 1.0 m (section 4), crew tables as a 2 x 3
  cluster round the plan's rectangle.
- Walk-through script (scratch `sanity.py`): no solid inside any void core from z 3 to 10 except the 3 m
  vestibule; upper floor present everywhere the plan has floor and absent over both stairwells (only the top
  step shows there); every lattice door opening free from 3.9 to 5.7 m with wall either side and above; stair
  doorways free; steps rise 0.2/0.4/0.6 (plinth) then 1.0 to 3.8 in 0.4 m steps to the landing; roof and
  lean-to ceilings closed. Found and fixed: tables in front of doors D-E6 and D-W6; the yellow square hung in the
  air (two drawn legs added down to the step).
- The lap against the race DVR: 224 moments (every 0.25 s, 23.5 to 79.25 s) of the line's place, heading and
  height were laid beside the DVR frame of the same time (8 sheets), plus 0.05 to 0.1 s re-cuts of the honeycomb
  and the stair window. Floor, heading and what is ahead / left / right agree everywhere except where the real
  quad yaws ahead of or against its travel (26.8-28.9, the U-turns, 51.5-52.0 where it faces the lattice while
  drifting north, 71.25 where it already faces the tree). The one real error was the honeycomb (section 4).
- Not checked by anyone yet: the picture in the sim (rendering, banner legibility, lighting), the sim's own
  colliders and pass scoring, and the side-by-side video.


## 9. Fix round 1 (after the first graded capture: 35 match, 6 near, 0 wrong rows; 10 of 22 legs near)

Method: every spot was looked at as a pair, the race DVR frame beside a sim still at the same t (`__fly.pose(t)`, `__fly.grab()`),
four batches of 36, 36, 32 and 8 stills. No full capture was run. Sheets are in
`<scratch>/build/fix1/` (`v_b*.jpg`, `v_c*.jpg`, `v_d1.jpg`).
The original generator is kept beside them as `build_track.r0.js`.

### 9a. Look of the building
- Colour cast: a bare hall is now lit white with a neutral cel ramp and grey air (engine, section 6g of CONTRACT.md). Walls `#f4f4f1`,
  ceiling `#fbfbf8`, slabs white structure with a 5 cm carpet layer on top, so soffits are light, not navy. doc.ambient 1.0; the three
  white fills are at 0.35 to 0.4 (at 0.8 to 0.9 the stairs and walls burnt out to plain white).
- Roof: tie beam, king post, queen posts, stepped rafters at each column line, purlins and a ridge beam (non-solid).
- Clerestory: one wide segmental-headed window per bay (`archWindow`). The grader suggested pairs; the frames at 57.3 to 61.2 show one
  wide three-light window per bay, so one per bay it stays.
- West outer windows on the upper floor are tall and arched (UF+0.08 to UF+2.7), as at 65.4 to 66.9.
- Shelves are white metal (`#e4e4df`); the first three stacks of the upper west room and all upper east room shelves are dark.
- Stairs: 16 steps, pale treads and plinth. Door surrounds deepened.
- Added scenery: round clock above the exit door, two potted plants (15.5, 23.4) and (13.7, 1.2), a 2 x 2 cluster of black tables at
  (1.3 to 2.7, 27.95 to 28.65), orange chairs at the slalom tables, three block pilots and chairs by the start, a red-lit wall panel
  (now plain `#e2553f`, not emissive).
- Lights (12, the limit): three white fills, red wall, ring room violet `#5a50ff` 3.6, aisle orange `#ff7a1a` 3.6, start room yellow,
  green ring, pink hexagon, west stairwell warm, east stair white 0.3, honeycomb glow.

### 9b. Set pieces and banners
- LED tubes are thin: default 13 mm, poles 16 mm (were 30 and 22), dotted pitch wider.
- Blue rope frame: clear height 1.55 (was 1.8), with a stepped sloping boom and a mast.
- Christmas tree: height 3.3, radius 0.85, darker greens (superseded in fix round 2: 2.8 and 0.7, section 10). The plan said 2.5 m; at 72.0 the top is just under the gallery soffit (3.4).
- Championship board: black cloth 2.4 wide, z 0.6 to 2.5 at y 27.1 (plan top 2.3), three rotated columns "mini" (yellow), "DRONE"
  (orange-red), "CHAMPIONSHIP" (pale blue), red LED bar on top, tripods. Floor strip with "mini" and "DRONE".
- iFLIGHT: orange-red cloth 2.9 x 1.05 on the bridge 2 parapet with white lettering 1.7 x 0.45.
- Feather flag "Federació Aèria Catalana": white, dark lettering reading up the cloth, at (11.3, 2.35) turned 45 degrees
  (plan (10.3, 2.0)); it is broadside on the quad's right at 49.3 to 49.9.
- VCI west glass: orange with dark lettering (57.3). VCI east glass: dark mesh with orange lettering (61.0). Team BlackSheep `#ea5a2a`.
- KONEX at the aisle end: blue `#2a4f86` with pale lettering above a window; below it black cloth with "mini", a large "DRONE", "CHAMPIONSHIP".
- Stair window: two dark blue-grey cloths with "RUSHFPV" in red-orange reading up the cloth (76.0).
- The spare sixth slalom pole was removed.

### 9c. The line and the camera
- Lens: fov 138, fish 42. Bank gain 0.4, limit 35 degrees. Less look-into-the-dive.
- The line builder counted the first sub-step of every span twice (engine and checker both); fixed in both.
- Start: launch pad at (8.3, 17.0) (plan 7.5), lift-off 23.3 to 23.55 as a declared hover, the door 0.09 s late (inside the 0.1 limit)
  so that 23.75 is still short of it. Straight through the door before the right turn.
- 26.0 to 28.9: after the upper square the line loops left and comes back to face the two-square stand by 26.8, then creeps.
  This is a declared hover (26.7 to 28.95, floor 0.3 m/s); `tools/check_route.js` accepts declared hovers of at most 3 s.
- 33.6 to 34.9: dive re-timed with points at 34.3, 34.6 and 34.78; fly-over marks 9 and 10 moved 0.1 to 0.15 m west.
- 36.7 to 37.3: the 180 after the honeycomb swings out to (12.05, 13.3) and comes back facing the rack.
- 41.9 to 43.9: the exit of the white cell stays in the nave longer before the first pole.

### 9d. Still not right (seen in the last stills)
- 23.75: the sim is in the door, the DVR about a metre short of it. 24.0 to 24.5 the sim is more upright.
- 26.25 to 26.75: the real quad flips round over the black tables looking down at the stand; a camera that looks along its line
  cannot. By 26.75 the sim faces the stand, but from further away and level.
- 34.9: the DVR has the red LED bar across the bottom of the frame; the sim has already lost the board under the camera and shows
  the tree dead ahead. The board's letters are smaller and thinner than the real fat block letters.
- 38.2: the DVR has the honeycomb close on the right; the sim is already looking down the nave.
- 42.8 to 43.2: the DVR is among the shelf ends on the left; the sim shows the red wall there instead.
- 62.7: the aisle hexagon is about half the DVR's apparent size (the sim is further back at that moment).
- 64.75: the KONEX cloth and the window are there but the sim looks along the corridor; the DVR is rolled toward the cloth.
- 73.26, 78.7: the sim is past the pink hexagon already; at the finish it is still over the bridge where the DVR is low by the lattice.
- People are three boxes each; chairs and tables are stock pieces.

## 10. Fix round 2 (after the second graded capture: 33 match, 8 near, 0 wrong rows; 7 legs near)

Checked with stills only: `load.html?fly=1&still=<t>`, `__fly.pose(t)`, each still set beside the race DVR frame at the same t.
No full capture was run. `tools/check_route.sh` prints ROUTE CLEAR and `--selftest` passes (34 of 34 faults caught) on the
final tree: 652 elements, 197 route points, 11 lights, worst audited time error 0.090 s, closest solid 0.200 m.

### New mechanisms

- **Look keys** (`tools/look.json`, written by `make_json.sh` from `look([[t, yawDeg, elevDeg], ...])` runs in
  `build_track.js`; read by `sim-fork/src/flythrough.js`, optional, `look=<url>` overrides). Where the DVR lens does not
  point along the travel direction (backing away, crabbing, hanging, tight turns) a run of keys sets the camera heading
  and elevation; blended in and out over 0.3 s. The route, gate order and times are untouched and `check_route.sh`
  ignores the keys. Runs: stand-off 26.1 to 28.75, fly-over 34.85 to 35.6, honeycomb arrival 36.7 to 37.6, leg to the
  slalom 42.25 to 43.4, hairpin 47.45 to 48.85, gallery approach 51.2 to 52.4, box-gate loop 52.7 to 54.25, tree circle
  71.1 to 72.9, after the pink hexagon 73.4 to 74.3.
- **Banner `mirror: true`** (scene.js, trackdoc.js, model.js): the far face of a thin cloth shows the print the wrong way
  round. Used on GEMFAN (readable from the nave at 50.6, backwards from the gallery at 52.4 and 54.2) and on the two
  stair-window flags (backwards from inside at 76.0).
- **Block `tilt`** (degrees, only on `solid: false` blocks): leans a drawn-only block. Used for the rope-frame boom.
- Stock documents carry none of these fields and are drawn as before. vendor, dist, src/fc and the physics are untouched.

### What changed, by spot

- **Stand-off 25.85 to 29.2**: the line now climbs beside the stand, turns round over the black tables and backs away
  high with the lens up (ceiling in the top half at 27.0 to 28.0), then drops in front of the yellow square. Two declared
  hovers. Matches the DVR at 27.0 to 28.8; at 29.0 the sim is nearer the square than the DVR (the pass time is audited).
- **Rope frame (bridge 2, 31.0 to 31.4)**: 0.9 x 1.5 at (14.2, 26.8), no lit boom; a dark boom rising to the south from
  a 1.4 m mast. Size and slope now read like the DVR; the sim view is more rolled than the DVR.
- **Green ring (32.1 to 33.0)**: yaw 145 deg, paler mint, thinner tube, approach from the east so the tall end window is
  behind it at 33.0. At 32.4 the ring is still right of the window in the sim (DVR: in front of it).
- **Championship board (34.5 to 34.9)**: the three small columns replaced by what the frames show: a huge yellow 'm', an
  orange-red 'D' and pale-blue 'CHAM', lying on their side across the top metre of a black cloth. Matches at 34.8.
- **Fly-over and tree (34.9 to 35.6)**: line moved 0.15 m; lens turned down 10 to 18 deg; tree 2.8 m, radius 0.7. The
  tree is on the LEFT heading south in the DVR, so the line stays WEST of it (the grader's hint said east). Still off:
  the sim tree is larger and nearer the centre of the picture at 35.0 than in the DVR, and gone by 35.2 where the DVR
  still has it at the lower left. Not moved further: rows 9 and 10 are audited times and plan positions.
- **Honeycomb pass 1 (36.9 to 38.1)**: the quad hangs south-west of the cells (declared hover 37.2 to 37.75) looking
  north-east. Closer than round 1; the DVR is still about half a metre closer at 37.3. Pass 3 hang and gate time nudged.
- **Leg to the slalom (42.3 to 43.6)**: seven end-on white shelves along the east aisle and four strip lights under the
  east gallery soffit; lens leads the turn.
- **Hairpin (47.5 to 48.9)**, **gallery approach (51.2 to 52.4)**, **box-gate loop (52.7 to 54.3)**: look runs; the loop
  is a tight left 360 beside the gate's east post; two chairs dropped to clear it. West gallery has 11 black tables.
- **GEMFAN**: 2.0 x 1.0 at (8.95, 0.9), yaw 140 deg, mirrored back (plan: 2.3 x 1.0). At 52.4 the DVR has it low and
  large just left of the gate; in the sim it is smaller and further left. Position not re-derived.
- **West stair foot (68.8 to 69.1)**: 0.9 m doorway with deep jambs and a concrete lintel, alternating tread tones.
  At 68.95 the DVR is still between thick walls; the sim is already out (gate time shifted 0.07 s, the limit is 0.1).
- **Tree circle (71.1 to 72.9)** and **after the pink hexagon (73.4 to 74.3)**: lower, tighter line with look runs.
  73.5 to 74.3 match (armchairs, plant, stair). At 71.3 to 71.9 the DVR passes closer to the tree than the sim.
- **Shelves**: east-room shelves near the stair and the two nearest the pole are dark-framed, the rest white (the DVR
  at 76 to 77 shows black frames there; the grader's hint said white).
- **Lights**: 11 (limit 12). Point lights in the engine pass through walls and floors, so the green-ring, pink-hexagon
  and honeycomb lights were removed and the rest given short ranges. Stills at 30.5, 30.9, 77.4 and 78.2 show no pink or
  tint on the bridges. This is mitigation, not occlusion.
- **Aisle hexagon (row 32)**: stronger peach, thinner tube. Looked at once at 63.3 only.

### Still guesses or not done

- 'RUSHFPV' on the stair-window flags: large red-orange mirrored lettering in both DVRs, consistent with it, not proven.
- GEMFAN position along the corner glass; honeycomb hang distance; how deep the stair-foot passage is.
- The end window behind the green ring is an arched grid in the model and a tall three-light window in the DVR.
- Seated pilots are boxes, columns are square, the feather flag is a rectangle.
- Nothing was checked in motion: stills only.



## 11. Fix round 4 (the lap could not be completed; camera look; board; lights; remaining near legs)

### 11a. Poles now score (the blocker)

Cause, read in the sim's code (`sim-fork/src/trackbuilder/faces.js` markerPassDir, `path.js` buildKnots, `elements.js`
virtualApertureDims, `src/game/trackdoc.js`, `src/game/race.js`): a pole is scored as a square that stands on the pole's
foot with its inner edge ON the pole, on the side given by the pole's own yaw when `yawOverridden:true` (then `passSide`
is ignored), else on the side `passSide` names, which is the side the QUAD is on. Width = max(0.71, 2 x clearance + 0.36),
height = max(width, pole height). Every pole had yaw 0 and yawOverridden, so every square stood on the +x side: the
start-room pole and slalom poles 2 and 4 are passed on the other side and never scored (3 of 36 stations).

Fix (`round()` in build_track.js): each pole's yaw now points from the pole to the route point where the line passes
it; clearance = max(0.6, that distance) so the line is in the middle of the square; `passSide` is written in the sim's
meaning as well. Squares: start pole 1.56 m (line 0.51 m from the pole), slalom 1/3/5 1.86 m (0.75), pole 2 2.16 m
(0.90), pole 4 3.26 m (1.45: the hairpin swings wide there; the square was widened, the line was NOT brought in),
east-room pole 2.36 m (1.00).

Checker (`tools/check_route.js`, section SCORE): a port of the sim's station geometry and pass test for EVERY sequence
entry (square, ring, hexagon, arch, portal, double stack, pole), direction included, walked in order on the line at
2 ms, plus the lap-closing pass of the first station. Fails when a station never scores, scores more than 0.5 s from its
audited time, or the line is within 0.15 m of the opening's edge. 11 new self-test faults. Before the fix it reported
exactly the three poles; now 36 of 36, least edge distance 0.399 m (gates), poles 0.515 m.

Checked against the real sim, not only the port: station centres from `window.__race().gates` equal the port's to
5e-7 m; and `tools/fly_race.js` feeds the flythrough line to the sim's own Race object: 36 credits in order, one lap of
55.46 s, also with the whole line shifted by +-0.25 m in x, y, z and (+-0.2, +-0.2, +-0.15). This is the line as a
point, not a quad flown with physics by a person: nobody has flown it by hand.

### 11b. Camera look

- Route points may carry a 5th and 6th value (heading and pitch in degrees), `pt(x, y, z, t, yaw, elev)`; consecutive
  points with look values form a run. Runs (these and the timed `look([...])` runs) are now interpolated with a monotone
  cubic instead of straight segments. A point without them behaves as before. CONTRACT.md section 8.
- The 'double-counted last sub-step' in buildLine: already gone since round 1. Measured: speed 1 to 12 ms either side of
  every route point shows no half-speed step. Nothing changed there.
- Look/line changes from the DVR frames: stand-off 26.0-29.0 (now within a metre of the post, below its top, lens 40-45
  degrees up at the beamed ceiling until 27.8, backing off and sinking after); honeycomb arrival and both U-turns lead by
  0.1-0.2 s, the hang 0.35 m lower; slalom 44.0-46.0 lens kept on the row and the shelving wall; hairpin yaw 0.25 s
  earlier; aisle 62.75-63.5 lens 12 degrees up and two timed points so the hexagon is still small at 63.0; ring 64.2-65.15
  lens on the KONEX cloth; tree circle 70.95-72.9 closer to the trunk; bridge 1 at the finish 78.0-79.25 flown above the
  board tops, lens up.

### 11c. Championship board

Letters are now blocks that fill their panel (banner option `fill`): north face yellow 'm' about 40% of the cloth width,
red 'D', pale 'CHAM', LED bar kept; south face 'ini' / 'RONE' / 'PIONSHIP' reading downward (banner option `down`). At
71.3 the board's back no longer fills the right third: that was the line (too far from the tree), not the board's size.

### 11d. Lights and LED pieces

Doc lights have no occlusion, only a range. Aisle orange: two lamps of range 1.25 / 1.45 m inside the aisle plus a
self-lit floor strip (was one lamp of range 3.9 that washed the west room). Ring room: same strength, moved to the outer
wall, range 3.4-3.5 (short of the lattice at x 6). Red wall: paler panel (#efc0b6), one weak lamp, and a self-lit soffit
panel under the east gallery. LED option `rim` (dark housing behind a lit tube) on the green ring, the aisle hexagon and
the aisle-end ring so they keep an edge on white.

### 11e. Other near items

- Fly-over 34.9-35.2: line moved west to the limit the plan allows (row 10 at x 10.3) and yawed 3-4 degrees right. STILL
  NEAR: in the DVR the pink hexagon passes under the centre, in the sim it is right of centre. Closing it needs the
  hexagon/tree moved against plan.json or the row moved past 0.75 m; not done.
- Leg 41.9-43.3: line under the gallery edge half a metre sooner; grey metal shelving close on the left; soffit glow.
- Shelving: every shelf has muted (paper/grey) books (`muted`), ground floor and east room on grey metal.
- Beams under both lean-to ceilings (28 each side, drawn only) and a plate along the lattice wall.
- Stairs: 20 risers of 0.16 m (were 16 of 0.2) with nosing lines.
- KONEX cloth 2.4 x 1.5 m, light blue, over the aisle-end window.

### 11f. Still guesses / not done

- Pole 4's square is 3.26 m wide instead of the line coming closer to the pole.
- Beam spacing (1.2 m), beam size, the soffit glow's extent and every colour value are read by eye from the DVR.
- The ring-room violet is weaker than the DVR at 55.6-56.4 (kept short so it does not show through the lattice).
- 62.8: the sim is about a metre further into the room than the DVR; at 63.4 the hexagon is already out of the sim's
  picture (audited pass 63.42 is kept).
- 71.0-71.15: the board is right of centre in the sim, left of centre in the DVR.
- The `rim` housing makes the green ring look double-edged close up (33.0); the DVR ring is plain white there.

### 11g. Harness hooks added (no effect on play)

`window.__raceObj()` (main.js) and `__fly.eye(t)` (flythrough.js), used by `tools/fly_race.js`; `tools/fix_shots.js`
poses and saves stills to compare/frames/fix_<ms>.jpg; `tools/stations_check.json` is a dump of the checker's stations.

### 11h. Self-test

`tools/check_route.sh --selftest`: 45 of 45 injected faults reported (34 old + 11 SCORE). One old fault had to be
re-aimed: 'Christmas tree grown to 4 m and moved under the dive' put the tree at x 10.8; the fly-over line is now at
x 10.3, so the fault missed the line and was reported as MISSED. It now moves the tree to x 10.35.


## 12. Repair round (after the race check and capture v2: 39 match / 2 near rows)

Stills only, no full capture. Final state: `tools/check_route.sh` ends ROUTE CLEAR, `--selftest` 47 of 47. Pair sheets
(race DVR | sim at the same t) are in `<scratch>/finish/repair/sheets/`
(`b_*` before, `a*`, `c*`, `d*` in between, `e1`-`e3` final); the files as they were before this round are in
`.../finish/repair/orig/`.

### 12a. Contact 0.3 m off the line (the one real fault of the race check)

- Cause: the end-on shelf units east of the slalom reached x 15.05 and the line passed poles 1, 3 and 5 at x 14.75,
  so a quad 0.3 m wide of the line scraped them (43.4, 46.6, 49.2 s). The units are now 0.6 m deep (x 15.3-15.9, race DVR
  45.4-45.8 and 48.2-48.8 shows them well back from the tables) and the line passes those poles at x 14.63 (0.63 m from
  the pole; squares 1.62 m). The spare pole moved to y 2.95.
- Two-square stand: the hang at 27.0-27.4 was 0.33 m from the upper square's west post; now 0.55 m.
- LED-rope frame 0.98 m wide (was 0.9); pink hexagon flown square (see 12b).
- New check `OFFSET` in `tools/check_route.js`: the line shifted 0.3 m left and right of travel must keep the craft's
  centre 0.10 m off every solid. On the round-4 track it reported the four shelf units, the stand, the pink hexagon and
  the rope frame, the same places the sim's own contact test found. Two self-test faults added. Least gap now 0.108 m.
- In the sim itself (flythrough page, the sim's own colliders through `__nearSolid` / `__segmentCrossesAny`, the sim's
  own Race object): on the line and at +0.3 and -0.3 m, 36 credits in order and a closed lap each time, no segment
  through a solid, least centre-to-surface gap 0.325 m on the line and 0.139 m at either offset (was 0 and 0.037).
  This is geometry, not a contact run with the physics: the craft was not carried through the sim's frame loop this time,
  and nobody has flown it by hand.

### 12b. Fly-over 34.6-35.3 and the pink hexagon (row 10, was near)

Read at 0.05 s. Three causes, not one: (1) the sim was about 0.1 s ahead (in the DVR the board's LED bar leaves the
bottom of the picture at 34.95-35.0, the soffit leaves the top at 35.12, the tree goes out at 35.25-35.3): the route
points from 34.3 on are 0.1-0.65 m further north at their times; (2) the pink hexagon stands nearer the tree than the
plan drew it (section 4): moved 0.45 m east, and the line is back at x 10.45-10.8 instead of 10.3; (3) the lens: no crab,
straight at the TV, nose up 13 degrees under the bridge and 4 down after (read from where the TV sits in the picture).
Still about 0.07 s ahead at 35.15-35.3 (tree and hexagon leave the picture a little early); the plan limit (0.75 m from
the plan point at the audited time) stops it there.
The approach to the hexagon at 72.2-73.26 comes from the north, face on, with the tree against its left edge as in
the DVR. At 73.1-73.2 the sim is still about 0.08 s ahead.

### 12c. Other rows and legs

- Stand 26.5-27.0: at the stand by 26.8 (route points at 26.55 and 26.78, look keys 0.1 s earlier). The mast is at the
  squares' north edge and stops under the upper square. At 28.9-29.1 I measure the lower square at 21 / 26 / 40 % of
  the DVR picture and 24 / 31 / 51 % in the sim (the grader's 40 % against 25 % is not what the frames show), so that
  part is unchanged.
- Doorway onto bridge 2: in the door 0.095 s after the audited 29.75 (DVR: 1.4 m short at 29.7, between the jambs at
  29.8). The sim is still out of the jambs about 0.05-0.1 s early; the same holds, less, at other doorways.
- Slalom 46.5-47.7: the lens looks west across the nave at the crew tables while passing pole 3 (46.6-47.0), is back on
  the end wall by 47.2 and on the shelving wall by 47.6.

### 12d. Look

- Entrance-end window: three tall lights between mullions with a transom, upper lights blue-tinted (was one arched grid).
- GEMFAN: section 4. From the nave it matches 50.3-50.9; from the gallery it is now a readable mirrored cloth at the left
  edge at 52.4-52.6 but still smaller than in the DVR at 52.4 and hidden at 54.2.
- Aisle-end board: yellow 'mini' as tall as 'DRONE', one row, 'CHAMPIONSHIP' under 'DRONE'.
- Stair-window flags: pale blue-grey cloth, red lettering. Wall lettering: half size, pale grey (cinematic only).
- East-room shelves by the pole all pale grey (the dark slab at 59.2-59.4). Start pads pale, no green glow; the launch
  mat is a small pale mat ahead of the pad. Slalom rope thin. Ring-room lamps a little bluer and stronger.
- Christmas tree (engine, `christmasTree` in sim-fork/src/render/scene.js, fork-only type): lights 0.6 of the size and
  about twice as many, star 0.065 of the height with a smaller halo. Radius 0.75 (the plan's).

### 12e. Guesses and what is not done

- GEMFAN's reach along the edge glass (y 1.35-3.75) and that it is on the edge rather than on a chamfered corner.
- The pink hexagon's 0.45 m is read from two views by eye; it could be 0.3 to 0.6.
- Fly-over pitch keys, the slalom look keys and the window proportions are read by eye from the frames.
- Violet seen through the west lattice holes (51.3-54.3) is left: it is the lit room seen through the holes, the DVR
  shows some blue there too; the room itself is still paler than the DVR at 55.6-56.4.
- Seated pilots are still boxes. The cinematic (night) look was not re-checked.

## 13. Pilot corrections of 20 Dec (PILOT_NOTES 15 to 22): only these seven items were changed

The pilot reviewed `compare/side-by-side-final.mp4` and named seven things; note 22 says to touch nothing else. Evidence
frames: race DVR lap 1 and lap 2, DJIG0382, the cinematic. Stills of each item beside the DVR frame at the same time:
`<scratchpad>/corr/apply/cmp/` (session scratch, not kept). Track id is now `trk-mdc26r5a`; 973 elements, 203 route points.

### 13a. What changed
- **Slalom (notes 15, 16).** Was one straight row of five tables at x 14.0 with all five poles on it and an un-flown
  spare pole 0.55 m from pole 5. Now four table blocks and the five poles in a ZIG ZAG: 1 (14.05, 11.3) east,
  2 (13.0, 9.1) west, 3 (14.05, 6.9) east and 4 (13.0, 5.7) west on opposite corners of ONE block, 5 (14.0, 3.5) east.
  The spare is deleted: it is the only sim pole with no counterpart in the footage, and it is what shows beside pole 5 in
  the side-by-side at 24.6-26.0. FIVE poles are still rounded, R L R L R (both laps of DJIG0381 and DJIG0382 lap 1 show
  five passes), so `gate_truth.json` is unchanged. LED rope runs pole to pole over the tops (blue, red, blue), sagging
  between tables. Three upright white dividers on the tables (drawn only). The line passes east of 1, 3, 5 (x 14.65,
  as before), west of 2 and 4 (x 12.4), and crosses west over the top of the pole 3/4 block at y 6.25-6.4.
- **Yellow square at the east stair head (note 17).** Was centred on the stair axis, 0.4 m up on two legs, at x 20.6.
  Now ON the floor (bottom tube on the top step), 1.15 m square, at (21.1, 21.55): its right post 0.3 m right of the
  stair's right edge, 0.4 m of air on its left. No legs. Still flown (the DVR has the top tube overhead at 76.0),
  heading east-south-east, at UF + 0.78; the two route points after it moved (now (21.52, 21.2), (21.42, 20.5)) and the
  line rejoins the old one at (20.2, 19.3).
- **Two-high box gate (note 18).** Now stands ON a desk: two black-top tables (x 6.27-7.67, y 3.55-4.95) under it,
  bottom bar on the table top. Openings UF + 0.77..1.77 and UF + 1.81..2.81 (were 0.55 m lower, on the floor). The
  approach, the two passes and the loop between them are up to 0.55 m higher; the plan of the line is unchanged.
- **East-room pole (note 19).** Now stands on the north-east corner of a block of two dark-top tables just inside
  door D-E2 (foot at UF + 0.75, tube 1.4 m). Position and line unchanged; the line passes 0.35 m over the table top.
- **Red LED rope (note 20).** One red rope under the racing line from the ring room to the bookshelf-aisle hexagon:
  ring-room floor, west gallery floor, hung across the south void between the banners (sagging 0.7 m), east gallery
  floor, over the tables to the pole's foot, back along the floor to D-E3, east gallery, across the void, west gallery,
  to the hexagon. Drawn only, 2.5 cm. It replaces the two straight ropes that only crossed the void.
- **Bridge 2 (note 21).** A canopy of nine fairy-light strings across the bridge between the parapet tops (x 9.7-11.3,
  1.1-1.2 m above the deck, small dim bulbs, drawn only). The blue LED-rope gate is 0.88 x 1.05 m (was 0.98 x 1.5),
  stands on the floor at (13.9, 27.0) (was (14.2, 26.8)), yawed 22 degrees north of east, with a leaning mast and a boom
  sloping down to the south. One route point added before it and the one after it moved; the line rejoins at (15.05, 28.5).

### 13b. New deviations from plan.json and from the footage
- Slalom poles 2 and 4 are 1.08 m and 1.02 m from their plan.json rows (which are the straight row the pilot rejected):
  `PLAN_FIX` rows 17 and 19 in `tools/check_route.js`, citing note 16. Pole 3 is 0.60 m, the yellow square 0.61 m and
  the blue gate 0.45 m from their plan rows (inside the 0.75 m limit).
- Blue gate: the footage reads about 0.7 m wide; 0.88 m is the narrowest that passes the checker's 0.3 m offset test.
  Its lean in its own plane is not modelled (the frame is upright; only the mast and boom lean).
- Yellow square: in the DVR its right post is taped to the end of the stair's right-hand wall. The sim's stairwell
  parapet stops 1 m short of the stair head (the lap needs that gap to turn right), so the post stands free.
- Red rope: laid only where the footage shows it (56.5-63.2 s of the lap). The pilot's words were "as much of the track
  as possible"; elsewhere the floor is seen without a rope (start room, both bridges, nave, stairs, tree zone), so
  nothing was laid there. The short red wall-wash bars at the foot of the red wall were not added.
- The yellow square and the east-room pole are still drawn dotted; the footage shows continuous tubes (not asked for).

### 13c. Checker
- `PLAN_FIX` gained rows 17 and 19. Three self-test faults were re-aimed because the pieces they used moved: "slalom
  tables raised" now selects the new tables; "slalom pole 4 clearance" uses 0.1 m (the line is now 0.62 m from the pole);
  "pole overflown" uses slalom pole 1 (the east-room pole's foot is now 0.35 m under the line).

### 13d. Guesses
- Every slalom position (x +/- 0.3 m, y +/- 1 m), the table footprints, which tables carry dividers, the rope colours
  by stretch. That "one extra pole" means the spare is an inference.
- Desk under the box gate: footprint and that it is exactly two tables. Table block under the east-room pole: footprint.
- Red rope way-points on the floors (it snakes), its start in the ring room, the run from D-W3 to the hexagon, the sag.
- Canopy: its extent along the bridge, the number of strings, bulb colours and brightness.
- Blue gate: yaw angle (15 to 35 degrees is supported), the 0.2 m northward offset, its x.
- Yellow square: how far right it sits (the footage supports 0.5-0.9 m of air on its left; the sim has 0.4 m).

## 14. Repair round after capture c1: NOT applied (pilot accepted trk-mdc26r5a)

The graded capture c1 (notes/ALIGNMENT_C1.md) rated three corrections match (15, 18, 19) and five near (16, 17, 20, 21a, 21b),
none wrong; the race check credited 35 of 35 with no contact. A repair round was asked to move the near items closer to the DVR.
Before it started the pilot flew trk-mdc26r5a and said "The track looks good now!" (PILOT_NOTES 25: layout accepted, do not move
pieces or change the building unless the pilot asks). The repair would have moved slalom poles 3 to 5, the stair-head square and
the blue gate and re-drawn the rope and the fairy lights, so nothing was changed: build_track.js, the document, tools/route.json
and the app-build copy are as they were (document md5 c01fb75b51a9d2f1180ede5ab3f85956, same as the file the server serves).

Open differences from the DVR, kept for when the pilot asks (all from ALIGNMENT_C1.md, distances are estimates from stills):
- 16 slalom: pole 5 about 1.2 m too close to pole 4; the line leaves pole 4 about 0.35 s early; pole 3 about 0.4 m off.
- 17 stair square: about 0.3 m too far right, turned east-south-east instead of square to the stair, about 1.15 m against 1.0 m.
- 20 red rope: flat matte band instead of a thin glowing dotted rope; red bars at the foot of the red wall not built.
- 21a fairy lights: thick grey wires and saturated bulbs; the real ones are small, dim, white / pale cyan / violet.
- 21b blue gate: closed lit square with a detached mast; the real one is a stand, a short boom and rope down the right side,
  centred on the doorway, about 0.7 m wide (sim 0.88 m).

## Edición MDC 1.0.6 (2026-12-23)

Manda sobre lo de arriba en lo que toca:

- Nave, lado del mostrador, y 0 a 14: fuera las seis mesas blancas y las cuatro librerías de canto. Del DVR de la R4 (DJI
  0018, 9-17 s; 0017, 47 s): cuatro parejas de mesas negras (y 3,2, 5,6, 8,0 y 10,4), librería, puerta y librería entre cada
  dos columnas, y el monitor pegado a la punta del mostrador (y 13,75; estaba a 12,3). La cuadrícula de las tandas (de una
  foto de otro año), en la pareja del monitor, donde se ven las tarjetas R8, R3 y R1. Distancias a ojo, ± 0,5 m.
- Sala de los aros (DJI 0002, 35-66 s): ocho estanterías a paso de 1,3 m (y 0,95 a 9,95), testeros de cristal en x 2,5 y
  carteles 23 a 38. Aros: tubo claro que resplandece y borde azul de tramos (`blueEdge`); un `hoop` que no puntúa no se dibuja.
  Los colores de puertas y aros han de caer en la clase de la auditoría (`hueClass`), o `check_route.js` da COLOUR.
- LED: `led()` va a 22 mm (era 13) y `ledPole()` a 28 (era 16); los blancos sobre pared blanca llevan `rim`. No bajarlos
  para igualar el vídeo: la cámara de día los apaga, y el piloto los quiere vivos.
- Luces que cambian: `fade: [color, color]` en `led()` (paletas AMBAR, VIOLETA, PANAL, ROSA, HIELO) y el arcoíris `cycle`; el cambio lo hace la tarjeta gráfica (`src/mdc/neones.js`). Fijas a propósito: las blancas, las rojas y las azules.
- Pared del slalom (DJI 0018, 4-16 s): espejo de la del mostrador. Librerías 61 a 66 desde la pared roja, `wallDoor()` de cristal
  mate y `darkDoor()` de cristal transparente; las caras son `mdc/img/puerta-*.png`. La de y 12 estaba abierta ese día y su
  rótulo no se ve en ningún vídeo: va cerrada y solo con los puntos. Las comillas de la pared roja son una puerta, no un póster.
- Mostrador y Serveis (DJI 0017, 9 y 46-50 s; DJI 0001, 124 s): `cabinet()` y `darkDoor(…, true)` en la pared oeste. La puerta de
  Serveis estaba abierta: va cerrada, y su rótulo es una suposición a partir del tótem.
- Soportes de salida (DJI 0017, 23-25 s, y una foto de otro año): `startPads` con `color` y `fade` = tres trípodes con panel de
  11 x 16 cm a 10 grados (src/mdc/piezas.js). Los pads van a UF + 0.72; el suelo del piloto es el de siempre (`attract.pies`).
- Alas de arriba, y 22.7 a 34. Oeste (espai de silenci): DJI 0017, 27-35 s, y la foto de bibliotecnica.upc.edu/bcum/serveis/espais.
  Este: solo la butaca y la ventana salen en vídeo (DJI 0017, 36-37 s); el mostrador de información, las estanterías y las mesas
  los nombra esa web, y su sitio es una suposición. Las estanterías que tapaban el eje de la puerta (y 26.8) fuera.
- Pantallas: `mdc/img/emision-final-manresa.jpg`, 20 fotogramas del directo (s 7800, 9541 a 9546, 10200, 8280 a 8285 y
  14000) en cuadrícula de 4 x 5; el orden y los tiempos, en `src/mdc/pantallas.js`.
- Puentes (`bridgeFloor`): cristal de 10 cm entre vigas de 30; los paneles de los lados van de 3,4 a 5,0 y tapan el canto.
- Barandillas: look `glass` (`vidrio()` en `src/mdc/piezas.js`), bloque macizo de 1,1 m; un solo material translúcido, sin
  tinta. La cuerda roja pasa ahora por encima del canto (`HB`).
- Fuera el poste de los dos cuadrados (fila 3) y el palo y la barra del marco azul (fila 7).
- Escalera este: tira de led amarilla y tres flechas en el suelo; no son del recinto, son una ayuda al piloto.
- Bloques `foliage` (la copa, con volumen: ancho = fondo) y `whoop` (un whoop posado): `src/mdc/piezas.js`.
