# Rounds: flying the heats of the real race again

The track `trk-mdc26r5a` can replay every heat of the race it was built from: all the pilots of a heat as ghosts on
one race clock, or all but one, whose place you take. This file says where the data comes from, how to build it
again, what is measured and what is not, and how to give one pilot a ghost from their own video.

Paths are relative to `mdc/` unless they begin with `src/`. The set that ships holds the **18 two-lap races**
(Round 1, Round 2, Final Round); qualifying and training were left out on the pilot's word (`--classes` brings them
back, see "Build it again"). The text below still describes the timed sessions, for whoever does.

Nothing here moves a piece of the track. The track document gets one pointer (`rounds: "mdc26"`, written by
`build_track.js`); the data is in files beside it. Format and sim behaviour: `notes/CONTRACT.md` section 10.

## Which race this is

The race is **MiniDrone Championship, Round 4, Biblioteca UPC Manresa, 12 Dec 2026**:

- times: FPVScores event `https://fpvscores.com/events/HBHZG6pplU` (18 pilots, 30 heats);
- stream: `https://www.youtube.com/watch?v=fe-AOyuGzFY` (4:02:11; the two-lap rounds begin at 0:52:30).

The links first given (FPVScores `iLVZTzmQ4t`, YouTube `Tx4HnGEpvt0`) are the 2025 edition in the same library: other
pilots, other heats, and the video is a 4-minute highlights reel. That event is not used.

## What exists

| File | What it is |
|---|---|
| `<data>/fpvscores_2026/raw/round_h<H>_r<R>.json` | FPVScores' own answer for each heat and round, cached once, read-only. The source of every time. **Not in the repository** (see "Where the sources are"). |
| `<data>/fpvscores_2026/rounds.json` | The class of each heat. Not in the repository. |
| `<data>/stream/index.json` | When each run starts in the stream (the on-screen clock at zero), and which tile is which pilot. Not in the repository. |
| `<gates>/h<H>r<R>.json` | The gate-by-gate reading of one heat from the live stream: per pilot and lap the moment of each of the 34 scored rows and of the timing gate, with crashes, stops, restarts, re-flown gates and the reader's notes. **Not in the repository** (reader's prose and working notes; only the numbers below are published). |
| `tools/make_rounds.py`, `tools/make_rounds.sh` | The builder. Python 3, no network. |
| `tools/rounds_gates.py` | What the builder does with the gate readings: the clock, the table, the motion (below). |
| `tools/check_rounds.mjs` | Node, no browser: flies every ghost with the sim's own code and measures when it crosses each station. |
| `rounds/mdc26/index.json` | Generated, about 19 kB: classes, heats, pilots, and per pilot the holeshot, the laps, the place, the remarks, and how far his times run behind his picture in the stream (`ld`). What the menu shows. |
| `rounds/mdc26/gates.json` | Generated, about 81 kB: per pilot and heat the table of station times and the knots of the motion. Numbers and one-letter codes only. |
| `rounds/mdc26/shapes.json` | Generated, about 89 kB: the reference pilot's two laps (the same bytes as the track's first ghost) and the three pads. |
| `rounds/mdc26/overrides.json` | Optional, hand-written: pilot-heats that have a ghost of their own (below). |
| `rounds/mdc26/own/*.json` | Generated from the overrides: one pilot's own line for one heat, loaded when that heat is opened. |
| `src/game/rounds.js` | The sim side: reads the two files, retimes the laps, orders the heat at a gate. |
| `tools/fly_round.js` | Browser harness: flies a heat without a pilot and measures where the ghosts were. |

## How the data flows

1. FPVScores gives, per pilot and heat: a **start entry** (the time from the start signal to the first crossing of
   the timing gate, the holeshot) and one entry per **lap** (crossing to crossing). The timing gate is the
   START/FINISH doorway.
2. `tools/make_rounds.sh` turns that into `index.json`. Rules, all in `make_rounds.py`:
   - classes `Round 1`, `Round 2`, `Final Round` are two-lap races (`kind: race`); `Quali` and `Trainnings` are timed
     sessions (`kind: timed`): **every recorded lap is flown, nothing is capped** (the most any pilot has is 3);
   - two crossings less than 25 s apart are **not a lap** of this track (the fastest lap of the day is 30.385 s; these
     are 0.3 to 20 s: the gate triggering twice, a turn back). They are kept as `skip`: the ghost waits that long in
     the gate, dimmed, because the timer's clock ran on. A `skip` with nothing after it is dropped;
   - an entry over 600 s is a placeholder typed in by the race director (one: FPVScores shows 9997.113 s) and is left out;
   - a race pilot with fewer than two full laps is `dnf`; nothing is invented for the rest of that flight;
   - `rank` is the order shown in the sim: in a race, full laps first, then the time from the start signal. It equals
     FPVScores' position except in B Final, where FPVScores counts two false triggers as two laps; in a timed
     session it is FPVScores' own order;
   - a missing or zero start entry (three cases) is flagged and the sim assumes 1.9 s;
   - every time is taken **as FPVScores shows it** (the page rounds the timer's value to the ms; the cached integer
     beside it is the same value cut off, 1 ms less in about half the entries). `totalMs` is FPVScores' own total
     where every entry of the seat was kept, else the sum of what is flown;
   - `REMARKS` in `make_rounds.py` holds what is known about single entries beyond their numbers; each is shown on
     that pilot's row. Two so far: Tuckie in B Round 2 (the stream overlay showed P3 with one lap, "Last: 87.17", at
     clock 03:04.50, while FPVScores has two laps and P2, its lap numbers 332, 336, 337 showing a later edit; FPVScores
     is followed), and Ixaaqui in Tanda 3 (start entry 70.852 s equal to girino's lap in the same heat, and a lap of
     28.747 s, faster than the day's fastest lap of 30.385 s: flown as published, marked doubtful).
3. `shapes.json` takes the reference laps from the track document (`doc.ghosts[0]`), so it must be built after
   `node tools/regenerar.cjs`.
4. In the sim, picking a heat builds each ghost on the spot (`buildRoundPack`): pad to gate in the holeshot, lap 1
   along the reference lap 1 (which starts from the stand), every later lap along the reference lap 2 (which starts
   at speed), each at the constant speed factor that makes it last the FPVScores time.

## Gate by gate: the readings of the live stream

Since 1.0.7 every pilot of the 18 races has a reading of the stream: when he passed each of the 34 scored rows and
the timing gate in each lap, and what happened between (crash, stop on the floor, restart, video loss, off the line,
a gate missed and flown again). `tools/make_rounds.sh --data <dir> --gates <dir>` turns that into `gates.json`.
Without `--gates` the builder stops; `--no-gates` builds the older set (lap times only, one constant speed per lap).

The 34 rows are stations 0 to 33 of the track's sequence in order (rows 2-5, 7, 8, 12-20, 22-40 of the reading);
station 34 is the timing gate, which closes the lap.

### The clock

The readings are on the clock drawn on the stream, which runs ahead of the race timer by a few tenths, differently
for each pilot and heat. Everything the sim flies is on **the race clock: zero at the start signal, as FPVScores
has it**.

1. **The pilot's lead** is the mean of FPVScores' time minus the reading at his flying crossings of the timing gate
   (the lap ends). Two that differ by more than 0.3 s cannot both be the lead: the smaller is taken. A value outside
   0 to 1.5 s is not a lead. A pilot with no lap end takes the lead of his start crossing.
2. **Each crossing of the timing gate.** The end of a lap is FPVScores' own time when the reading plus the lead
   agrees with it within 0.3 s, and the reading plus the lead when it does not (list below). The START is always
   FPVScores' own time, except for the pilots named in `START_FROM_TILE` (`tools/rounds_gates.py`): the four the
   pilot gave as wrong on the timer (three starts logged late and one jump start, in the list below). A few tenths
   between the reading and the timer at the start is not enough to contradict the timer; the builder prints a
   `START` note when it follows the timer against the reading (one case, below).
3. **Every other reading** gets the lead, plus the small difference at the crossing before and after it, shared out
   in proportion between them, so a lap that is anchored at both ends lasts exactly what FPVScores says.
4. **Reading bias.** `stream_gates.md` found plain doorways read 0.08 s late with the first reading rule and changed
   the rule; the files say which rule they used. Only the calibration heat (h20r1) was read with the first rule and
   says its values are uncorrected, so its doorway rows (the timing gate, rows 5, 24, 35, 40) are taken 0.08 s
   earlier. No other file is corrected (h15r1 says its rows 5, 24, 35, 40 were read a third way and not corrected;
   h23r1 repeats the note of h20r1 but its own notes give the corrected rule). The smaller biases found (poles and
   LED doors 0.04 s early) are not applied.
5. **Readings closer than the line allows.** Two consecutive readings that would need more than 11 m/s on average
   along the reference line, or, on a stretch under 3 m, more than 1.6 times the faster of its two neighbours (and
   over 7 m/s), are moved apart by just enough, half each (a crossing of the timing gate is never moved). 177 of
   3248 readings moved, the most by 0.115 s: inside what the reading claims (0.1 to 0.5 s). The builder prints the
   count per pilot (`spread`).

Crossings where the reading is flown and FPVScores is not (the builder prints `t` after such a crossing):

| Heat, pilot | Crossing | Flown | FPVScores | Why |
|---|---|---|---|---|
| h13r1 accifpv | start | 2.05 | 2.439 | timer logged the slow pass from the pad late |
| h18r1 Drwhoop | start | 1.46 | 1.884 | the same |
| h22r1 7s3nr3 | start | 2.42 | 2.874 | the same |
| h16r1 girino | end of lap 2 | 89.51 | 89.930 | timer 0.42 s late; lap 2 is 43.36 s by the gate, FPVScores 43.785 |
| h29r1 Ixaaqui | end of lap 2 | 77.04 | 78.452 | the timer did not take the pass: lap 2 is 35.21 s by the gate, FPVScores 36.623 |
| h26r1 Tuckie | end of laps 1 and 2 | 88.18, 167.56 | 2.83, 3.40 | the timer counted his one slow pass of the start three times and nothing after; laps 86.28 and 79.38 s |
| h26r1 accifpv | start | -0.735 | 0.899 | jump start: through the gate before the signal (1.10 s before the stream's clock starts) |

**h20r1 Tuckie's start is FPVScores' (2.344 s).** The reading with his lead (0.74 s at his two lap ends) says
2.66 s, 0.32 s later, a hair over the 0.3 s limit, with readings good to 0.1 to 0.25 s. He is not one of the
pilots given as wrong on the timer, so the timer is followed and his lap 1 is FPVScores' 62.80 s. The price: his
lead is 0.34 s at the start and grows to 0.74 s over lap 1 (rule 3 shares the difference out), so against the
stream his ghost is not on one offset during that lap. To fly his start from the reading instead, add
`'h20r1:Tuckie'` to `START_FROM_TILE` and build again: that is the pilot's call.

Three more things the readings settle: Rojas in h24r1 did not finish (FPVScores' one entry is a placeholder);
Naitinain in h17r1 has no lap (FPVScores' one "lap" is under 25 s: the start counted twice); in h26r1 Tuckie's lead can only
be taken from his start (0.73 s), where it runs large: his two lap ends could be up to 0.3 s earlier.

### How far each pilot's times run behind his picture

The lead is not one number. Per pilot and heat it is the median, over the stations read, of the time flown here
minus the reading as it is in the file; the builder prints it (`behind the picture`) and ships it as `ld` (ms) on
the seat in `index.json`, one derived number a seat. It is what has to be added to the stream's clock for that
ghost to pass each gate when his picture does. On the day it runs from 0.31 to 0.74 s, and 20 of the 51 are over
0.45 s:

| Heat | DRONE 1 | DRONE 2 | DRONE 3 |
|---|---|---|---|
| h13r1 | | accifpv 0.32 | Laia 0.31 |
| h14r1 | Markytus 0.46 | FERRAN 0.42 | Tuckie 0.46 |
| h15r1 | Ixaaqui 0.35 | nukel 0.38 | guima 0.32 |
| h16r1 | Bladebreaker 0.43 | 7s3nr3 0.49 | girino 0.43 |
| h17r1 | Rojas 0.39 | Nykus 0.40 | Naitinain 0.48 |
| h18r1 | Drwhoop 0.49 | Jaume 0.53 | Blessed 0.45 |
| h19r1 | FERRAN 0.35 | accifpv 0.38 | |
| h20r1 | Tuckie 0.67 (0.34 at the start, 0.74 from the end of lap 1) | nukel 0.38 (his own line) | Laia 0.37 |
| h21r1 | Markytus 0.45 | Bladebreaker 0.53 | guima 0.39 |
| h22r1 | Ixaaqui 0.51 | 7s3nr3 0.47 | Naitinain 0.49 |
| h23r1 | Blessed 0.37 | Nykus 0.47 | girino 0.36 |
| h24r1 | Rojas 0.62 | Jaume 0.44 | Drwhoop 0.41 |
| h25r1 | FERRAN 0.69 | | Laia 0.74 |
| h26r1 | Bladebreaker 0.44 | accifpv 0.37 | Tuckie 0.73 |
| h27r1 | guima 0.48 | nukel 0.39 | Naitinain 0.37 |
| h28r1 | Markytus 0.58 | Nykus 0.62 | 7s3nr3 0.64 |
| h29r1 | Rojas 0.44 | Ixaaqui 0.43 | girino 0.39 |
| h30r1 | Blessed 0.40 | Jaume 0.34 | Drwhoop 0.36 |

Inside one heat two pilots can differ by 0.36 s (h26r1: Tuckie 0.73, accifpv 0.37; h20r1 from lap 2 on), so no
single offset lines up a whole heat with the stream: a ghost that looks 0.3 s late beside his picture while another
is on time is this, not a wrong reading.

### The motion

A ghost is a list of knots (a moment, a place on the line). The place is kept as the moment of the reference lap at
which the reference pilot was there. `src/game/rounds.js` (`GateFlight`) measures the line along itself and joins
the knots with a monotone cubic in distance against time: the ghost is at each knot at its moment, never overshoots
one, stands still between two knots at the same place, and its speed has no jumps. Distance, not the reference's
own speed, is what is interpolated: the old constant-factor retiming multiplied the reference pilot's bursts (up to
18.5 m/s); now the top speed along the line is 13.7 m/s. That is along the line only: a fall, the climb back from
the floor and the move to the side of a gate add to it (measured in the sim by a verifier: up to about 15 m/s for
half a second, on a 5 m climb from the floor).

- **Stations**: one knot each, at the table time.
- **Crash or stop on the floor**: two knots at one place, from the crash to the restart. The place is where the
  pilot would be at his own pace (the median of his time against the reference's over his clean stretches) since
  the last station, never past the next one. The ghost drops to the map's own floor there in 0.6 s, sits level, and
  climbs back to the line in 0.5 s from the restart. Without a restart it stays: that is a DNF.
- **A hit without landing** (the reader's "did not land" or "no landing"): held in the air for the time the
  reader gives.
- **Off the line** (a wide loop, a second approach): held in the air and dimmed where it left, shortened if it
  would not leave time to fly the stretch. Where the pilot went is not drawn.
- **A gate flown again** (first pass then a later clean one, a miss and a return, an extra honeycomb passage with
  its time): the ghost passes the gate at the first moment, goes on a little, comes back along the line dimmed and
  nose first, and passes again at the table time. The way back was not read; only the two moments were. When the
  moments leave no room on the line at 11 m/s the extra one is moved between its neighbours or dropped.
- **Beside a gate**: where the reader's note says which side (ten cases, `SIDES` in `tools/rounds_gates.py`) the
  ghost is moved 0.8 m to that side (0.9 m over, 0.6 m under) around that moment; where it does not, it is dimmed.
- **Video loss**: nothing to read; the ghost flies on between the readings either side, dimmed.
- **Jump start**: the count runs below zero, and a pilot the stream shows leaving early leaves early.
- **Before the start gate**: from the pad at the signal (or 1.8 s before a holeshot over 4 s, or when the reader
  timed the lift-off), a straight climb: drawn, not measured.

Where a pilot rests is the map's own surface under the line at that spot: a table or a stair when the line passes
over one (a verifier counted 8 rests on the table by the box gate), and the gallery when the line is on the gallery, even where
the reader saw him fall over the rail to the floor below (four cases: h13r1 accifpv at tile 21.5, h21r1
Bladebreaker at 25.2, h15r1 Ixaaqui at 55.7, h18r1 Jaume at 72.3). The moment is the reading's; the level is not.
A row lost to a video dropout between two rows that were read is placed between them in the reference's
proportion and marked inferred (`i`); the menu row counts them.

Not drawn: the pilot's real line anywhere (wide turns, hovers in place, which honeycomb cell, where he went while
off the line or after a crash before coming back to the gate), what he did after the finish, and collisions between
pilots (each is on its own as a hit). The reader's line notes are not used except for the ten sides above.

### Check it without a browser

```
node tools/check_rounds.mjs      # one line per pilot; ends ROUNDS FLIGHT CHECK OK
```

It builds every heat with `buildRoundPack`, moves each ghost through its race in 4 ms steps and measures when it
crosses the plane across the line at each station, against `gates.json`: 3248 crossings, worst 5 ms, mean 0.05 ms.
It also checks that a ghost that went down sits still below the line and that a DNF stays down, and prints top
speed and acceleration along the line. Acceleration is under 40 m/s2 on 98 % of the stretches between knots; the
rest are stops and starts squeezed between two readings a tenth apart (up to about 300 m/s2), which a pilot will
see as a twitch, not as speed.

## What is measured, and what is not

- **Measured** (by the race timer, published on FPVScores): the holeshot and every lap time. A ghost is in the timing
  gate at exactly those moments, except the crossings listed under "The clock".
- **Read from the stream** (one reader, audited by a second; 0.1 to 0.5 s each): when each pilot passed each gate,
  when he crashed, stopped and took off again, which gates he flew twice. The gap the OSD shows at a gate is the
  player's time against that reading.
- **Not measured, drawn**: the LINE. It is the reference pilot's, not where that pilot flew, and so is the exact
  spot of a crash along it (see "The motion"). In B Round 2 nukel flies the line rebuilt from his own video; in his
  other two heats (C Roun 1, C Final) the line is still his own, because the reference line IS his, retimed to that
  heat's readings.
- **Not measured, drawn**: the pad-to-gate leg (a straight climb), the pad each ghost sits on when the player has
  taken the middle one, the attitude, the seat colours, and the three-second count before GO (the real start
  procedure was not timed).
- Laps faster than about 34 s need a mean of more than 6.5 m/s along the reference line (the builder lists them as
  FAST); those pilots flew a tighter line than the reference, so their ghost is faster than they were over the
  ground. The speed of a ghost at any one place is not a measurement.
- B Final: FPVScores lists Tuckie P1 with "2 laps" in 0:03.405. Those are two re-triggers of the gate (0.937 and
  0.569 s). The stream shows him fly both laps: the sim ranks Bladebreaker P1 (1:58.99), Tuckie P2 (2:47.56) and
  accifpv P3 (one lap, then down), and says so on each row.
- The order shown on the day's screen and FPVScores differ for Tuckie in B Round 2 (screen: P3 with one lap;
  FPVScores and the readings: two laps, P2). The row says so.
- A pilot who did not finish is placed after those who did, by laps closed and then by stations passed.
- In a timed session the place (`rank`) is FPVScores' own, which counts such crossings too (Tanda 5 lists Blessed P1
  with no full lap; Tanda 4 Tuckie P1). Trailing short crossings are not flown, so three timed totals are shorter
  than FPVScores' (Tanda 3 Ixaaqui, Tanda 6 guima, Tanda 4 Tuckie).
- Heat and class names are FPVScores' as typed there ("A Roun 1", "Trainnings"); pilots are FPVScores callsigns
  ("Adri" is the name field: that callsign is empty; one board row spells Tuckie "Tucky").

## Lap-time-only sets: the other events of the season

The final has a full stream, so its set is gate by gate. Rounds 1, 2 and 3 of 2026 have **no full stream**: of each
pilot only the race timer's holeshot and lap times are known (FPVScores). Their sets (`rounds/mdc26r1/`,
`rounds/mdc26r2/`, `rounds/mdc26r3/`) are the older format, which `src/game/rounds.js` still flies:

- **What a ghost does.** It leaves its pad at the start signal, is in the timing gate at the holeshot, and then flies
  each lap along the track's reference line at the one constant factor that makes the lap last what the timer said
  (lap 1 along the standing-start lap, every later lap along the flying lap; a three-lap race flies the flying lap
  twice). A holeshot over 4 s waits on the pad and leaves late. A crossing under the event's minimum lap is not a
  lap: the ghost waits it out in the gate, dimmed.
- **What is true and what is not.** True: the moments at the timing gate, and so the finishing order and the gaps
  there. Not known, and not shown: anything inside a lap (crashes, stops, where the pilot was at any gate), each
  pilot's own line, and which timer node sat on which pad. A pilot who did not finish flies the laps the timer has
  and no further; where the race really ended is not known. The Rounds screen says this in its own
  words (the `...:laps` keys of `src/mdc/rondas.js`), and so does the Ghost row.
- **The reference line is drawn, not flown.** In the final it is nukel's own two laps from his video. Here it is a
  line drawn through the gates and timed from what little video exists: round 3 at one pilot's gate passes in his
  onboard video, round 2 by a pace model fitted to one onboard video, round 1 by the same model with **the gate order
  itself unconfirmed** (no video shows a whole lap). Each set's `provenance` says which. A lap much faster than the
  reference lap runs the ghost faster over the ground than the pilot flew: the builder lists those as `FAST`.
- **Files.** `index.json` and `shapes.json` only: no `gates` field, no `gates.json`, no `own/`, and no `x`, `xs`,
  `ev`, `q`, `ld`, `line` or `stream` on a seat or a heat. Three seats a heat at most, on timer nodes 0, 1 and 2.
- **Pads.** The three stands are the track document's `startPads` piece, in a row across it; seat 0 is on the left
  of a pilot looking where the piece faces, as in the final. Flown with everyone, a heat of three puts the middle
  seat's ghost on the floor one step further along the row (the player has the middle stand).
- **In a pilot's place.** Any seat can be taken, as in the final: that pilot is left out and the others fly. nukel
  flew rounds 2 (4 heats) and 3 (7 heats) and not round 1. His ghost there is a lap-time ghost like the rest: there
  is no video of his to rebuild a line from.

### The source: the cleaned heats

The builder does not read FPVScores' pages for these events. It takes one private file per event, the **cleaned
heats**: the official race classes only (training and qualifying left out), already in the shape of `index.json`,
with the placeholders, false crossings and stray rounds of FPVScores dealt with by the same rules as the final (over
600 s is a placeholder; under the minimum lap is not a lap; fewer full laps than the race has is a `dnf`; neither a
start nor a lap is a `dns`; rank is full laps, then the time from the start signal). Whoever builds the set keeps
that file and how it was made; it holds more than the menu needs (standings, a list of every correction), so it is
not in the repository. What it must carry: `set`, `event` (ending in the date, like `3 Oct 2026`), `raceLaps`,
`minLapMs`, `source.times`, `classes`, `pilots` and `heats`.

The minimum lap is per event: 22 s in round 1, 14 s in round 2, 17 s in round 3 (the final: 25 s). Round 2 keeps one
doubtful lap as published (14.134 s, flagged on its row).

### Build and check

```
node <track folder>/tools/regenerar.cjs         # only if that track or its reference line changed
tools/make_rounds.sh --heats <heats.json>       # writes rounds/<set>/index.json and shapes.json, prints every heat
tools/make_rounds.sh --heats <heats.json> --check    # compares disk with the heats, writes nothing
node tools/check_rounds.mjs --set mdc26r1,mdc26r2,mdc26r3    # ends ROUNDS LAP TIME CHECK OK: <set>, once per set
```

- `--heats` is a separate path of `make_rounds.py`: nothing of the final's build runs and `rounds/mdc26/` is not
  touched. The set is the one the heats name; the track is the document in `mdc/` whose `rounds` field is that set
  (`--track <doc.json>` to name another). It stops, and writes nothing, on anything the sim would drop in silence:
  a name or a heat id out of form, a fourth seat, two pilots on one node, a lap the minimum lap contradicts, an end
  or a rank that does not follow from the laps, a lap count that is not the track's.
- `check_rounds.mjs --set` builds every heat with the sim's own code, with everyone and in each pilot's place, and
  moves every ghost through its race in 4 ms steps. It measures when the ghost passes the plane across the line at
  the timing gate, against the holeshot and every lap end of the timer (683 crossings in the three sets, worst
  4.8 ms, which is the step). It also checks that the set is the track's and the shapes are the track ghost's
  bytes, that the sim reads everything written, that the reference laps close, that no two ghosts start on one spot
  and that in a pilot's place every ghost starts on a pad. It cannot check what is not known: where a pilot was
  between two crossings.
- `node tests/funcional.mjs --solo=pruebas` looks at every registered event again, and the event list
  (`events.json`, `GUIA.md`, "Pruebas") is where an event's own doubts are said to the pilot.

## Build it again

```
node tools/regenerar.cjs                        # only if the track or the reference ghost changed
tools/make_rounds.sh --data <dir> --gates <dir>           # writes rounds/mdc26/, prints every heat and every flag
tools/make_rounds.sh --data <dir> --gates <dir> --check   # compares disk with the sources, writes nothing
node tools/check_rounds.mjs                               # flies every ghost and measures it (no browser)
tools/make_rounds.sh --data <dir> --no-gates              # the older set: FPVScores lap times only (replaces gates.json)
```

`--gates` (or `MDC_ROUNDS_GATES`) is the folder with one `h<H>r<R>.json` per heat, private like `--data`; a race
class has no gate readings for the timed sessions, so `--classes` with "Quali" or "Trainnings" needs `--no-gates`.

`--classes` names the FPVScores classes that go into the set, in menu order. Its default is the three race classes,
which is what ships. A class left out takes its heats, its pilots and its remarks with it.

The remarks on a seat (`flags`) and the event's date are written in English in `index.json`. The sim says them in
Spanish and Catalan through `src/mdc/rondas.js` (`AVISOS`, `rondaPrueba`), which recognises each sentence; a new or
reworded remark needs its line there, or it shows in English.

### Where the sources are

The builder reads FPVScores' answers from a folder that is **not in this repository**: they are FPVScores' own
pages, with more about each pilot than the menu needs (account ids, name fields), so only what the menu shows
(callsigns, places, times) is published here, in `rounds/mdc26/index.json`. The gate readings are kept the same
way: the reader's files hold prose about each flight and working notes, so only the times and the codes the sim
flies go to `rounds/mdc26/gates.json`. Whoever built the set keeps the folder
(Miquel, miquelferrarons); `--data <dir>` or `MDC_ROUNDS_DATA` says where it is, `data/` beside `tools/` by default
(keep it out of git). Without it the set that is committed still flies: the sim reads only `rounds/mdc26/`.

To fetch FPVScores again (another event, or corrected times): the endpoint is
`https://fpvscores.com/events/<code>/round.json?heat=<H>&round=<R>&name=<heat name>`, one request a second, saved as
`<data>/fpvscores_2026/raw/round_h<H>_r<R>.json`. Another race on the same track is another set: a new folder under `rounds/`, and the document's `rounds`
field names the one to use.

## Give one pilot a ghost from their own video

With a DVR of a pilot's heat the ghost can be at every gate at the right moment, and on that pilot's own line where
you draw it. This uses the ghost tools as they are (`tools/GHOSTS.md`):

1. Time the passes in the video and write `ghosts/<id>.passes.json` (GHOSTS.md sections 1 and 2; give `legs` where
   the line differs). Do NOT add the id to `ghosts/index.json` unless the pilot should also ship as a track ghost.
2. `tools/make_ghost.sh --check <id>` until it ends `GHOST CLEAR`.
3. Write the ghost file: `tools/make_ghost.sh --write <id>` writes `ghosts/<id>.ghost.json` and nothing else.
4. Name it in `rounds/mdc26/overrides.json`, keyed `<heat id>:<name as in the menu>`:
   ```json
   { "h20r1:nukel": "ghosts/<id>.ghost.json" }
   ```
5. `tools/make_rounds.sh --data <dir> --gates <dir>`. A seat with an override keeps FPVScores' times and is not
   flown from the gate readings. It refuses the file when the lap count differs from FPVScores or a lap is more than 0.5 s
   off (not the same flight), copies the laps to `rounds/mdc26/own/` and marks the seat. In the sim that pilot's laps
   are then the DVR's line, each flown in the FPVScores lap time (a video times a lap a few hundredths off the
   gate's clock; the sim stretches the lap by that much, so the pilot is in the timing gate when the timer says), the
   holeshot is still FPVScores', and the menu says "the line rebuilt from their own onboard video".

Heat ids are `h<FPVScores heat>r<round>`; `tools/make_rounds.sh` prints them all.

**One override is set.** The reference ghost "Miquel" (55.55 s and 54.57 s) is FPVScores' nukel in B Round 2 (0:55.555
and 0:54.604): the lap times match no other entry of the day, and the pilot confirmed it (pilot note 27). So
`rounds/mdc26/overrides.json` holds `"h20r1:nukel": "ghosts/miquel.ghost.json"`, and in that heat nukel flies the line
rebuilt from the pilot's own onboard video. In his other two heats nukel flies the gate readings along the reference
line, which is that same line of his.
`ghosts/miquel.ghost.json` is only read, never written, by this.

## Check it in the sim

Serve the repository root (`mdc/GUIA.md`, "Probar en local"), open `http://127.0.0.1:8766/mdc/load.html`, then in
the page console:

```js
const m = await import('/mdc/tools/fly_round.js')
const p = await m.probeRound({ heat: 'h26r1' })            // a second: every ghost through its whole race
const r = await m.flyRound({ heat: 'h30r1', slow: 1.0 })   // in real time, with the craft carried along the line
```

For a heat of another event, load that event first (`mdc/load.html?event=r3`) and pass its track's line; the lap
boundary points are then where that line is credited the timing gate, for as many laps as the set races. A line
with fewer laps than the race (round 2: a line of two laps, a race of three) has its last lap flown again:

```js
const r = await m.flyRound({ heat: 'h52r1', as: 'p10', route: '/mdc/mdc-2026-r3-alguaire/tools/route2.json' })
```

The sim stops the round clock when the craft's own results come up, so the crossings a slower ghost still had to
make are listed in `r.unmeasured`; with a `slow` large enough for the craft to finish last, every crossing is
measured. The page must be in front: a hidden tab gets no animation frames and the flight does not advance.

`probeRound` arms the heat and asks each ghost where it is at every 5 ms of the race, with the map's own floor:
`p.ghosts[]` has `worstOffMs` (station crossings against `gates.json`), `down` (when it sat on the floor and how far
below the line), `endsDown` (a DNF) and `dimSeconds`.

It picks the heat through the menu's own actions, waits for GO, carries the craft along the reference line and notes
where every ghost is on every frame. `r.ghosts[].crossings` compares, per ghost, when it was closest to the
reference line's lap boundary points with the FPVScores time (`offMs`); `r.credits` are the gaps and places the sim
read; `r.resultsText` is the line of the results screen; `r.ghosts[].down` is when the sim had each ghost on the floor. `as: 'p10'` takes a pilot's place. "My times", the stats and
the round pick are put back.

## Not done yet

- Each pilot's own line. Every ghost but nukel's follows the reference line; the readings only say when.
- A second reading of the stream by another reader for more than the audited samples.

## Limits

- At most three pilots flew per heat; the menu and the pads assume that. The player takes the middle stand, so in a
  three-pilot heat flown with everyone the middle seat's ghost waits on the floor beside the stands (four craft, three
  stands). In another pilot's place every ghost has a stand.
- The gap and place are read at gates, not between them.
- A timed session has no result line: it is flown as practice.
- The ghosts do not collide with anything and do not react to the player.
- A round's laps file under the track's normal records, like any other run on it.
