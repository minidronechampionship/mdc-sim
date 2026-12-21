# Alignment, capture v3 (capture and grade; report only, nothing in the track or sim was edited)

Date: 19 Dec, capture 05:02-05:20, video 05:22. Graded from stills only (see "Not verified").
Grader read: 113 DVR|sim pairs at 0.5 s steps (23.3 to 79.3 s), 123 pairs for the 41 audited rows (t-0.3, t, t+0.3), 45 extra
pairs at doubtful moments (26.5-27.0, 29.0-29.95, 33.4, 33.6, 34.8-35.4 at 0.05 s, 36.5, 37.1, 52.2-52.55, 54.1, 54.4, 59.15-59.5,
62.6, 62.9, 68.9, 69.05, 70.5-72.0, 79.2), a cinematic overview (DJIG0389 every 4 s, 0 to 176 s) and nine larger cinematic stills
(12, 20, 24, 36, 64, 112, 150, 153, 168 s) against twelve full-size sim frames.
Sheets: <scratch>/finish/grader3v/ (pass_00..08.jpg, half_00..07.jpg, fine_a/b/c.jpg,
cineA/B.jpg, simA/B.jpg, cine/ov_00..01.jpg).

## Run
- tools/make_json.sh: 768 elements (624 block, 48 table, 58 chair, 9 pole, 1 startPads, 1 xmasTree, 13 gate, 6 hoop, 7 hexGate,
  1 doubleStack), 35 sequence entries, 202 route points, 11 lights. JSON md5 a216fb0c... (v2: 763 elements, 200 points.)
- tools/check_route.sh: ROUTE CLEAR. 36 of 36 stations score in order in the sim's own geometry (least 0.399 m inside an edge,
  poles 0.515 m); 28 of 28 gate passes, 7 of 7 poles, 6 of 6 funnels/fly-overs matched to the audit; worst centre offset 0.019 m,
  worst time error 0.090 s, speed 0.36 to 9.85 m/s (four declared hovers), closest solid 0.200 m on the line and 0.108 m with the
  line shifted 0.3 m sideways. Two documented plan corrections (honeycomb cells B and D). Off the plan: rope frame 0.70, ring 2
  0.41, pink hexagon 0.45, fly-over row 9 0.67, row 10 0.73 (limit 0.75), row 11 0.30.
- tools/check_route.sh --selftest: SELF-TEST PASSED, all 47 injected faults reported.
- t0 = 23.3, t1 = 79.48. __fly.capture(23.3, 79.48, 30): 1686 sent, 0 failed, busy false at the end. On disk: 1686 files, names
  exactly sim_<ms> for n/30 steps, 1686 distinct md5, smallest 13.9 kB. Two size jumps over 30 % (79.233, 79.300: entering the
  start door, a real scene change). The pane was hidden, so the capture ran at about 1.5 to 2 frames/s (18 minutes), not stalled.
- Console: one ERR_CONNECTION_RESET in this load (a frame POST that was retried; failed stays 0), the rest marked as from earlier
  page loads. Warnings not listed.
- Video: compare/side-by-side-v3.mp4 (1686 frames, 1920x720, 30 fps, sim frames missing 0, DVR frames missing 0).
- Previous frames (1686) moved to <scratch>/finish/frames-prev-v3/.
- Browser tab "seed" is left on the sim (sim-fork/index.html?map=custom&craft=whoop65&still=28.3).

## Verdict
All 28 gates and 7 poles in the audited order, on the right floor, in the right direction. No row and no leg is wrong.
Rows: 40 match, 1 near, 0 wrong (R3: 38 / 3 / 0; v2: 39 / 2 / 0). Legs: 20 match, 2 near (R3: 18 / 4).
The two rows that were near since R3 (stand / lower square, fly-over of the tree) now agree. What the pilot would still object to,
in order of weight:
1. Door onto bridge 2, 29.3 to 29.6 (row 5). Sim: two tall white slabs (about head-of-door high) stand either side of the path
   in front of the lattice wall and cover it; with the door surround they make a white corridor. DVR: the lattice wall is open on
   both sides right up to the door frame, with only low white units below the lattice. New since v2 (or made visible by it).
2. Round the tree, 71.5 to 72.0. DVR looks past the tree at the west side (white cube shelf, red chair, door) with the white
   hexagon at the left edge; the sim already looks down the nave with the pink hexagon right of the tree. About 30 to 40 degrees
   of yaw for half a second. 71.0 to 71.3 (board) and 72.3 onward agree.
3. GEMFAN from the gallery (52.2 to 52.6, 54.1 to 54.4). Better than v2 (readable, mirrored, low and left of the box gate, about
   a fifth of the picture). DVR: about a third of the picture and it runs on behind the lower-left of the gate; in the sim it
   stops left of the gate and is partly off the left edge.
4. Sim still a touch early at openings: 29.85 (DVR in the jambs, sim out), 38.2, 68.95-69.05, 69.8 (arch), 77.85, 79.2-79.3.
   About 0.1 s; inside the checker's limit.
5. Violet from the ring room seen through the west lattice and door at 50.9 to 54.3 (DVR: white lattice holes, blue only on the
   door's LED strip). At 62.8 to 63.1 the blue on the left is right: the DVR has it too.
6. East-room shelving by the stair head (76.3 to 77.3) is pale grey with beige books; the DVR has black frames with coloured
   spines there.
7. Tree: reads as a Christmas tree, but the star with its halo is large and bright yellow close up (35.0-35.2, 72.9-73.3); the
   real tree (cinematic 12-24 s) is slim, dark, with small warm lights and a small topper.

## a. Passes and poles (41 rows)
| n | t | item | grade | why | fix |
|---|---|---|---|---|---|
| 1 | 23.75 | start doorway | match | pad and seated figures at 23.45, yellow-lit jamb at 23.75, room at 24.05 | |
| 2 | 24.45 | start-room pole (right) | match | pole on a table, shelves, right turn; sim less rolled | |
| 3 | 25.85 | upper square | match | square ahead at 25.55; at 26.15 stand, black tables, windows on the same sides (DVR looks more steeply down) | |
| 4 | 29.22 | lower square | match | was near. 28.92: square the same size in both (about a quarter of the width), door behind; 26.9-28.3 post, beamed ceiling, lattice agree. 26.5-26.8: DVR is a rolled blur close to the frame, sim upright 2-3 m off | sim shows a black table on the left at 28.3-29.1 where the DVR has a white cabinet: move it 1 m west or drop it |
| 5 | 29.75 | doorway onto bridge 2 | near | door, gallery and clerestory right; at 29.75 both are in the jambs (was early). But 29.4-29.6: verdict 1 | the two tall cabinets / wing walls either side of the path before door D-W at y 26.8: lower to about 1.1 m (below the lattice base as seen) or set them 1 m further apart; keep the surround no deeper than the wall |
| 6 | 30.95 | bridge 2 funnel | match | boards open like a funnel, clerestory wall, frame ahead | |
| 7 | 31.45 | blue LED-rope frame | match | frame, dark boom, yellow chairs; sim frame larger at 31.25 (nearer) | |
| 8 | 33.2 | green ring | match | ring on a tripod in front of the three-light end window, passed at the left rim | |
| 9 | 34.9 | fly-over: mini DRONE board | match | iFLIGHT above, board with yellow m / red D / CHAM at 34.6-34.8, LED bar across the bottom at 34.9 in both | iFLIGHT cloth is red in the sim, orange in the DVR |
| 10 | 35.2 | fly-over: tree, hexes, arch | match | was near. At 0.05 s steps 34.9-35.15: tree bottom left of centre, pink hexagon just right of centre, white hexagon low left, in both. Sim about 0.07 s ahead at 35.25 (hexagon gone, DVR still has it at the bottom) | shrink the star and halo |
| 11 | 36.65 | fly-over: honeycomb, 180 turn | match | honeycomb under, red wall, turn | |
| 12 | 38.2 | honeycomb 1 | match | rack ahead at 37.9, TV box above, counter left, red wall right | |
| 13 | 39.27 | honeycomb 2 | match | white cell lower left at 38.97, red wall left | |
| 14 | 40.55 | honeycomb 3 | match | in the pink cell over the white one | |
| 15 | 41.88 | honeycomb 4 (white) | match | white cell fills the DVR, its rim passes the sim | |
| 16 | 43.95 | slalom pole 1 (right) | match | pole right, shelving left, table row | |
| 17 | 45.45 | slalom pole 2 (left) | match | | |
| 18 | 46.7 | slalom pole 3 (right) | match | green pole, then the view across the nave (46.7-47.0) as in the DVR | |
| 19 | 47.6 | slalom pole 4 (left hairpin) | match | poles, rope and shelving wall at 47.6-47.9 | |
| 20 | 49.17 | slalom pole 5 (right) | match | plant left, flag right; sim still has the pole right of centre | |
| 21 | 50.95 | fly-over: GEMFAN banner | match | banner large at 50.65, along the gallery at 50.95 | |
| 22 | 52.63 | box gate, upper | match | gate before the bright end window, lattice right, mirrored GEMFAN low left | verdict 3 |
| 23 | 54.52 | box gate, lower | match | | |
| 24 | 54.95 | ring-room doorway | match | blue LED jamb, BETAFPV table | |
| 25 | 55.95 | ring 1 | match | | |
| 26 | 56.45 | ring 2 | match | | |
| 27 | 57.28 | LED doorway out | match | VCI on the railing | |
| 28 | 58.96 | LED doorway, east room | match | the slab at 59.2-59.5 is now pale and reads as a shelf end | |
| 29 | 59.62 | east-room pole (left) | match | | |
| 30 | 60.68 | LED doorway back out | match | dark VCI cloth with orange letters ahead | |
| 31 | 62.72 | pink LED doorway | match | hexagon, KONEX and board behind it; blue on the left in both | |
| 32 | 63.42 | aisle-mouth hexagon | match | bright white; sim hexagon larger at 63.0-63.3 (sim nearer) | |
| 33 | 64.75 | aisle-end ring | match | KONEX DRONE over mini DRONE, very close to the DVR | |
| 34 | 67.53 | floor ring | match | parapet beyond, right into the stair | |
| 35 | 68.95 | stair-bottom doorway | match | lintelled opening, hall and arch through it; sim out of it about 0.1 s early | |
| 36 | 69.85 | white floor arch | match | tree, hexagon, board far left | |
| 37 | 70.95 | hexagon east of the tree | match | board left of centre at 71.0-71.1, right edge at 71.25, in both | |
| 38 | 73.26 | pink hexagon west of the tree | match | tree left, arch below, TV box ahead | |
| 39 | 76.0 | yellow square, stair head | match | two pale cloths with mirrored red lettering in the landing window | |
| 40 | 77.85 | doorway onto bridge 1 | match | sim out about 0.1 s early | |
| 41 | 78.7 | bridge 1 funnel | match | start door and seated figures ahead | |

Totals: match 40, near 1, wrong 0. Gates flown 28 of 28, poles 7 of 7, funnels/fly-overs 6 of 6 (check_route.sh; the pictures agree).

## b. Legs (0.5 s steps)
| from | to | grade | why | fix |
|---|---|---|---|---|
| 23.3 | 23.75 | match | pad, seated figures, yellow door; no green glow any more | |
| 23.75 | 25.85 | match | long room, arched windows left, lattice right, curved parapet at 24.8 | |
| 25.85 | 29.22 | match | was near. 26.3, 26.9-28.8 agree (post, beams, lattice, square); 26.5-26.8 as in row 4 | |
| 29.22 | 31.45 | near | verdict 1 at 29.3-29.6; 29.8-31.3 agree | see row 5 |
| 31.45 | 33.2 | match | end gallery, three-light window, yellow chairs | |
| 33.2 | 35.2 | match | iFLIGHT, board, under bridge 2 | sim has finished the turn at 33.3; DVR still has the ring at the upper left until 33.8 |
| 35.2 | 36.65 | match | nave: TV box ahead, red wall left, counter right | |
| 36.65 | 38.2 | match | hang south-west of the rack at 37.3 | |
| 38.2 | 41.88 | match | three U-turns, right sides each time | |
| 41.88 | 43.95 | match | grey shelving close on the left at 42.8-43.3 | |
| 43.95 | 49.17 | match | was near. 44.3-45.8 shelving left; 46.7-47.0 across the nave; 47.3 end wall; 47.6-48.3 shelving wall | |
| 49.17 | 50.95 | match | plant, clock, broadside flag (49.8 very close), climb | at 50.3 the sim looks up at the banner from below |
| 50.95 | 52.63 | match | along the gallery, lattice left, black tables, yellow chairs | violet in the door and lattice (verdict 5) |
| 52.63 | 54.52 | match | north along the gallery at 53.3, back at the gate 53.8-54.3 | at 52.8-52.9 the DVR looks across the void, the sim up the nave; GEMFAN (verdict 3) |
| 54.52 | 57.28 | match | ring room | sim lilac, DVR deeper blue |
| 57.28 | 62.72 | match | two void crossings with the banners on the right rails, east room | |
| 62.72 | 64.75 | match | | |
| 64.75 | 67.53 | match | glazing left, dark then white shelf ends right | |
| 67.53 | 70.95 | match | stair down, doorway, arch, tree zone | |
| 70.95 | 73.26 | near | verdict 2 (71.5-72.0); the rest agrees | look keys 71.4-72.1 about 35 degrees further right (toward the west wall and the cube shelf), back on the pink hexagon by 72.3 |
| 73.26 | 76.0 | match | chairs, plant, stair at 73.8; flight with the flags at the top | |
| 76.0 | 79.48 | match | east room, lattice door, bridge 1, start door | |

Legs: match 20, near 2, wrong 0.

## c. Look
| what | grade | why | fix |
|---|---|---|---|
| nave proportions | match | long narrow nave, galleries, two bridges | |
| lattice walls | match | | square piers; real has round columns with capitals (cinematic 64, 112) |
| clerestory | match | one wide window per bay | |
| roof | match | white pitched roof, trusses | |
| side-room ceilings | match | beams at 27.0-28.3 | |
| galleries, bridges, voids | match | glass floors, parapet boards, TV box under bridge 1 | |
| end window (entrance end) | match | was near in v2. Three tall lights with a transom | |
| west stair (down) / east stair (up) | match | fine steps, white walls, lintelled door | |
| Christmas tree | match | tiers, baubles, star: unmistakably a Christmas tree | verdict 7 |
| banner: iFlight | match | place, readable, letter size | orange rather than red |
| board: mini DRONE CHAMPIONSHIP (ground) | match | yellow m, red D, CHAM at the DVR's size; back face (ini / RONE / PIONSHIP) as in cinematic 20 and 150 | |
| floor strip 'mini DRONE' | match | 33.3-33.6 | |
| banner: GEMFAN | near | from the nave fine (50.6-50.8); from the gallery verdict 3 | about 1 m further toward the gate (or back on the rounded corner as plan.json had it) and about 1.4x wider; keep the mirrored back. Position is a guess from two views |
| banner: BETAFPV | match | | |
| banners: VCI (two) | match | orange with dark letters west, dark with orange letters east | |
| banners: Team BlackSheep (two) | match | 58.3, 61.8 | |
| banner: KONEX DRONE | match | light blue, white letters | |
| banner: mini DRONE CHAMPIONSHIP (aisle end) | match | was near in v2. 'mini' as tall as 'DRONE' | |
| feather flag: Federacio Aeria Catalana | match | broadside, readable, 49.3-49.8 | |
| banners: stair-landing window (RUSHFPV) | match | two pale cloths, mirrored red lettering, right place; narrower than the DVR's, which fill the window | the word itself is still read from blurred frames |
| wall lettering 'la factoria de recursos docents' | match | small pale grey, no longer a landmark that the DVR lacks | not found in the DVR |
| Serveis panel, Treball en grup, SORTIDA, red poster | match | seen at 34.6, 70.8, 69-73, 36-41 | cinematic-only items |
| slalom on tables | match | short poles, one straight row, table tops, thin rope | |
| honeycomb | match | cells under a bar on two stands | cinematic 168 may show five outlines; people stand in front, not settled |
| arch | match | | |
| furniture at the bridge-2 door | near | verdict 1 | see row 5 |
| shelving | near | grey metal and muted books on the ground floor and in the west room agree; verdict 6 | dark frames and coloured spines on the east-room stacks by the stair head |
| clock, plants | match | plant at 49.3-49.5 larger than the DVR's | |
| lighting | near | white and bright like the DVR, no peach wash, red wall pale with a red soffit, aisle orange inside the aisle only; verdict 5 remains | ring-room lamps shorter range or further from the lattice |
| box gate colour | match | rainbow dots; DVR blue-white at 52.3, pink at 54.2 (a cycling gate) | |
| seated pilots | near | stacks of boxes | nothing better in the format |

## R3 open items
| item | now |
|---|---|
| 1 board letters too small | resolved |
| 2 stand-off 26.8-28.3, no ceiling beams | resolved (26.9-28.9 agree, beams built); 26.5-26.8 remains a short mismatch |
| 3 slalom view 44.2-44.8 and hairpin 47.6 | resolved, including v2's 46.8-47.0 |
| 4 tree dead centre at 34.9-35.2 | resolved (tree left, hexagon right of centre as in the DVR; about 0.07 s early at 35.25) |
| 5 board in the right third at 70.95-71.3 | resolved |
| 6 peach wash / violet behind the lattice / red wall too red | peach resolved; red wall resolved; violet NOT resolved (50.9-54.3) |
| row 4 lower square | resolved |
| row 10 fly-over | resolved |
| row 19 hairpin | resolved |
| leg 41.88-43.95 red wall instead of grey shelving | resolved |
| leg 70.95-73.26 | board resolved; new, smaller miss at 71.5-72.0 (near) |
| side-room ceiling plain | resolved |
| east stair coarse | resolved |
| bookshelf colour | resolved except the east-room stacks by the stair head |
| green ring and aisle hexagon pale | resolved |
| doorway 29.7, sim out early | resolved at 29.7-29.75; still out about 0.1 s early at 29.85; the fix brought the tall white slabs (verdict 1) |
| dark slab at 59.2-59.6 | resolved (pale, reads as a shelf end) |
| green glow at 23.3 | resolved |
| sim finishes the turn at 33.3, DVR at 33.6 | not resolved (minor) |
| RUSHFPV text not read | mirrored red lettering seen at 75.7-76.0, consistent; not proven |
| wall lettering not found in the DVR | still not found; now small and pale in the sim |
| GEMFAN back unmirrored? | mirrored; size/place from the gallery still near |
| v2 extra: end window, aisle-end 'mini', stair-flag cloth colour | all resolved |

## Pilot statements (re-read before finishing)
1 two floors: yes. 3 nothing in glass counted: sequence equals the audit. 4 tree: reads as a Christmas tree (verdict 7 is polish).
5/6 board flown over: yes (row 9). 7 every banner: every banner of BUILD section 5 is in the capture, at its place and readable;
GEMFAN's gallery view is the one near. 10 slalom: short poles on table tops, one straight row, same space. 12 size: field
22 x 34 per BUILD and the page's frame (w 22, d 34); not re-measured. 13/14 plan: not reshuffled; honeycomb and pink-hexagon
departures are the documented ones.

## Not verified / guesses
- I did not watch side-by-side-v3.mp4 at speed; everything is from stills. No judgement on flicker or motion.
- "Flyable as a race" rests on check_route.sh (36 of 36 stations) and BUILD 11a/12a; I did not fly it, and nobody has flown it by
  hand with physics.
- The second DVR (DJIG0382) was not compared. Honeycomb cells of passes 1-3 remain the builder's reading.
- Timing finer than 0.3 s rests on the checker, except the 0.05 to 0.1 s pairs listed at the top.
- What the tall white slabs at 29.4 are in the document (cabinets or wing walls) was not looked up; the fix is written for either.
- All fix numbers (metres, degrees, seconds) are estimates from the tiles.
- The cinematic is a night video; colours of cloths and shelving were judged from the race DVR only.
