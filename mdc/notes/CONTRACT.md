# MDC fork: document extensions (the contract between the engine patch, the track generator and the capture tool)

Project root: <project>
- sim-fork/            local private clone of WebFPV (GPLv3). NEVER push, never commit unless told. Upstream CLAUDE.md there is background, not our rules.
- build_track.js       track generator (plain JS, no imports, run through macOS JXA by tools/make_json.sh because `node` is broken here)
- mdc-2026-final-manresa.json   generated track document
- tools/               make_json.sh, check_route.sh, serve.py (serves the project root on http://localhost:8765, no-store), sheets.swift
- notes/map_*.md       code maps of the sim (file/line level). READ THE ONES FOR YOUR AREA FIRST. notes/map_critic.md has corrections that override the others.
- DVR reference: <videos>/DJIG0382.mp4 (712x480, lap 1 = 28 s to 88 s). Contact sheets of lap 1 at 0.5 s steps:
  <scratch>/dvr/l1_00.jpg .. l1_06.jpg (each tile is time-stamped).
  Frame tool: <scratch>/sheets <video> <outPrefix> <start> <end> <step> <cols> <rows> <tileW>

Everything below is OPTIONAL in a document. A stock document (none of these fields) must build, render, collide and fly exactly as before.
Units are document metres (x east, y north, z up; yaw 0 faces +x, yaw PI/2 faces +y), as in the stock schema v3. The sim scales micro docs by MICRO_SCALE itself.

## 1. Room (doc.field)
- field.height: number, metres. Ceiling height of the hall (stock 4). Range 2.5 to 16. Colliders, ceiling mesh, lights follow it.
- field.exact: true  -> the hall is exactly the field rectangle (0..width, 0..depth), no 10 x 12 base and no grow/runoff logic.
- field.room: { wall:'#rrggbb', floor:'#rrggbb', ceiling:'#rrggbb', bare:true }
  bare:true removes the stock dressing of the hall (posters, sponsor boards, wordmarks, beams/strip lights if they would look wrong, stock furniture)
  so only the document's own pieces are seen.
- doc.lights: up to 12 of { x, y, z, color:'#rrggbb', intensity (default 1), range (metres, default 8) }: coloured local light that visibly
  tints nearby surfaces (purple room, orange aisle, cyan wing). Implementation is free (point lights, or a cheap fake) as long as surfaces near
  the light read clearly as that colour and far ones do not.
- doc.ambient: number 0..2 (default 1), scales the hall's general light, so a document can make coloured zones read.

## 2. New element type `block` (the building material)
{ id, type:'block', name, position:{x,y,z}, yaw, dims:{ width, depth, height }, color, emissive, glow, look, solid }
- An oriented box with the same axes convention as the stock `barrier` (width along the piece, depth its thickness, height up).
- position.z is the height of the box's BOTTOM face above the hall floor. It is kept (never "seated" to the floor), in every class. No legs are drawn.
- dims are uncapped (up to 60 m), minimum 0.02.
- yaw may be any angle. Quarter-turn yaws must collide as exact boxes on all six faces (fly under, land on top, hit sides). Other yaws may fall
  back to whatever stock oriented collider is closest (document which).
- solid: default true. false = drawn only, no collider (for glow panels, window panes, decals).
- color: '#rrggbb' base colour (default a neutral white-grey). emissive: '#rrggbb' self-lit colour; glow: number 0..3 strength (default 1 when
  emissive is given). Emissive pieces should bloom on High quality and must still look lit on Low/Medium.
- look: one of
  'plain'   flat cel-shaded colour.
  'lattice' a perforated screen wall: a white panel pierced by a regular grid of triangular holes (a "celosia"), see the DVR at 34.0 s, 61.5 s,
            64.5 s, 86.5 s. Holes are see-through (alpha test), in a 0.5 m repeating square module with a solid frame between modules.
            Pattern scale is fixed in metres, not stretched with the panel. Collides as a solid box.
  'window'  a bright daylight window: emissive pale sky colour with dark mullions dividing it into panes, top edge arched when the piece is
            taller than wide. See 35.0 s, 37.0 s, 63.5 s.
  'shelf'   a bookshelf face: horizontal shelves with rows of many-coloured book spines (procedural). See 59.0 s, 66.0 s, 73.0 s.
  'screen'  a dark panel with a thin bright bezel (a wall TV).
  Textures are procedural (CanvasTexture), no image files, no brand marks.

## 3. Per-piece colour on stock types
- gate, hoop, hexGate, doubleStack, pole, horizontalPole, startPads: `color:'#rrggbb'` = LED colour. The frame is drawn as an emissive tube in that
  colour (visibly thicker than stock: `tube` = tube radius in metres, default 0.02) that blooms on High. Gate pass detection, apertures, the
  next-gate highlight and colliders are unchanged.
- gate only: `portal:true` draws no legs/feet and no bottom bar: just the lit left, top and right edges (a doorway outlined in LED strip).
- table, chair, banner, barrier: `color:'#rrggbb'` overrides the stock colour.
- any element: `raised:true` exempts it from seating, so position.z is kept in a race document (a gate standing on the upper floor).

## 4. Loader
tools/make_json.sh also writes tools/load.html: opened at http://localhost:8765/tools/load.html it fetches /mdc-2026-final-manresa.json, writes it to
localStorage `webfpv.trackbuilder.autosave.micro.v1`, REMOVES `webfpv.share.import.micro.v1` (it shadows the autosave), and goes to
/sim-fork/index.html?map=custom&craft=whoop65 (add any extra query it was given, e.g. load.html?fly=1 -> ...&fly=1).

## 5. Route (tools/route.json, written by make_json.sh)
An array of [x, y, z, t]: the racing line in document metres, z above the hall floor, t = the DVR time in seconds at which the pilot is at that
point on lap 1 (28.0 at the start door, about 88.0 back at it). Strictly increasing t. The flythrough camera follows a Catmull-Rom spline through
these points, timed by t, so the sim video and the DVR stay in sync.

## 6. Christmas tree, lettered banner, arch, rainbow and pixel LEDs (engine round 2)
All optional, micro documents only, same rules as sections 1 to 3: a document with none of them is the bytes and the picture it always was.
notes/test_doc.json (field 28 x 12 m) has one of each, in its east half (x 17 to 28).

### 6a. Element type `xmasTree`: a decorated Christmas tree
{ id, type:'xmasTree', name, position:{x,y,z}, yaw, dims:{ height, radius } }
- THE TYPE NAME IS `xmasTree`, NOT `tree`: `tree` is already a stock freestyle-map asset (dims size/variant) and could not be taken over.
  As a convenience, in a micro race document an element written as type:'tree' whose dims has neither `size` nor `variant` is READ as an
  xmasTree (and written back as 'xmasTree'). Prefer writing 'xmasTree'.
- dims.height: total height to the tip of the star, default 2.6, held to 0.3 to 12. dims.radius: radius of the lowest skirt, default 0.9,
  held to 0.1 to 5. (dims.width / dims.depth are derived = 2 x radius and written back; never author them.)
- position.z is the height of the foot above the hall floor and is kept (never seated), like a block. yaw only turns the bauble pattern.
- Drawn: short brown trunk, five overlapping dark-green cone tiers, about 50 small lit baubles (warm white, red, gold; placed
  deterministically from the tree's position and height), a lit gold five-point star on top with a soft halo. No colour fields.
- Solid: trunk post, seven spheres up the axis inscribed in the tree's cone, a ring of eight capsules round the lowest skirt, a thin
  capsule up to the star. Not a deck (nothing lands on it), not in the flying order.

### 6b. Block look `banner`: cloth with lettering
{ type:'block', look:'banner', dims:{ width, depth, height }, color, text, textColor, solid, position, yaw }
- color: '#rrggbb' cloth colour (default dark navy #1c2740). text: string, up to 40 characters after trimming (control characters and
  line breaks become spaces, runs of spaces collapse). textColor: '#rrggbb', default white. `text`/`textColor` are kept only on look:'banner'.
- The text is drawn in a heavy sans face (Arial Black / Helvetica fallback) on BOTH large faces and reads left to right from each side.
  It is fitted inside a 12 % margin (of the panel's shorter side) on ONE line or split at a space onto TWO, whichever gives the larger
  letters. Words are never broken, so one very long word on a narrow panel comes out small: give the panel the proportions of the real
  banner. No text = plain cloth. Plain lettering only: there is no logo/artwork support, by design.
- The lettered faces are the two largest faces (as for every look), so a banner is normally width x height with a small depth (0.02 to 0.05).
- It is a block in every other respect: position.z = bottom edge, any yaw, `solid:false` for cloth you may brush through, emissive/glow
  are ignored on this look. The cloth is lit by the hall (ambient and doc.lights tint it); its far side from the lamps is darker.

### 6c. `hoop` with `arch:true`: a semicircular arch standing on the floor
{ type:'hoop', arch:true, dims:{ clearW, clearH, sillH:0, levels:1, levelPitch }, color, tube, dotted, position, yaw }
- clearW = inner width between the two legs. clearH = inner height from the floor to the crown. The opening is a half disc of radius
  clearW/2 on top of a rectangle clearW wide and (clearH - clearW/2) high. clearH = clearW/2 gives a plain half circle with no straight legs;
  a clearH below clearW/2 gives a flattened half ellipse. sillH is forced to 0 (the arch stands on its base; with `raised:true` and
  position.z it stands on an upper floor like any raised gate).
- Drawn as LED tube only (no grey pipe, legs or feet). No `color` = white. `color:'cycle'` and `dotted:true` work on it (6d).
- Pass detection: NOT the stock hoop ellipse. A sequenced arch scores through the exact arch polygon (the letter gates' polygon test):
  half disc plus the rectangle down to the floor, shrunk by the stock pass margin. Checked in the sim: a pass low beside a leg scores, a pass
  through the box corner outside the curve, outside a leg, or over the crown does not.
- Solid along the tube (a capsule per segment). Always upright: `pitch` is ignored on an arch. Use entry +1/-1 and yaw as for a gate.

### 6d. LED colour `cycle`, and `dotted:true`
On every LED piece of section 3 (gate, hoop incl. arch, hexGate, doubleStack, pole, horizontalPole, startPads):
- color:'cycle' (the literal word instead of '#rrggbb'): the tube is a STATIC rainbow along its length (red, yellow, green, cyan, blue,
  magenta, back to red), one full turn of the wheel about every 1.2 m of tube, a whole number of turns per run so closed runs meet cleanly.
  It does not animate. `tube` applies as usual.
- dotted:true: the tube is drawn as separate bright dots (pixel LEDs, about 3.4 tube radii apart, each with a small halo) on a thin dark
  strip, instead of a solid line. With a '#rrggbb' colour all dots are that colour; with color:'cycle' each dot takes its place in the
  rainbow; with no colour at all the dots are white (a dotted piece is always lit, like a portal).
- Colliders, apertures, pass detection and the next-gate highlight are unchanged by either.

### 6e. `doubleStack`: two square openings, one above the other
Stock type, confirmed: dims { levels:2, sillH, clearW, clearH, levelPitch } (levelPitch = clearH + about 0.04 shares one bar between the
levels). color / 'cycle' / dotted / tube light BOTH levels (one strip on the shared bar). Each level is its own aperture: a sequence entry
with apertureIndex 0 scores only the lower opening and apertureIndex 1 only the upper one; the same element may appear twice in the
sequence, once per level. Checked in the sim: with index 0 wanted a pass through the upper hole does not score and the lower does, and the
reverse with index 1.

### 6f. Things the track author should know
- Banners are lit cloth, not self-lit: in a dim document (low doc.ambient) put a doc light near an important banner, or it reads dull.
- The builder page (src/trackbuilder/index.html) rewrites the autosave seat when it is opened and again when it is left: never open it
  while the seat holds a document you have no other copy of. The sim page does not write the seat.
- The optional race line (src/game/raceline.js) still treats an arch as a round hoop; pass detection, drawing and colliders do not.

### 6g. Fix round 1 additions (block looks and a banner flag)
- Block look `archWindow`: as `window`, with a segmental (shallow arched) head. Same fields as `window`.
- Block look `clock`: a round wall clock drawn on the two large faces, the rest of the face cut away (alpha tested). No fields.
- Block look `foliage`: a leafy silhouette in the block's `color` on the two large faces, cut away between leaves. Cross two for a plant.
- Banner field `vertical:true`: the lettering is turned a quarter turn and reads up the cloth (feather flags, rotated logo columns).
- A `bare` hall (field.room.bare) is now lit white: white lamps and key light, a neutral cel ramp (no violet shadow, no cream light),
  neutral grey air from 14 m. Stock documents and stock halls keep the stock ramp, lamps and fog.
- `dotted` LED pitch is 4.6 tube diameters (was 3.4) and the dot halo is smaller. Shelf look: the case back is the case colour darkened.
- Flythrough defaults: fov 138, fish 42 (about 134 degrees across, measured against the race DVR at 28.6, 55.95 and 63.3 s), bank 0.4,
  bank limit 35 degrees, a fifth of the dive angle in the look direction. grab() no longer needs a foreground tab, but the sim's own
  frame loop does: with the Browser pane hidden, pose() waits until the pane is shown.

## 7. Fix round 2 additions

- `tools/look.json` (optional, written by `make_json.sh`): an array of runs, each run an array of `[t, yawDeg, elevDeg]`
  with t rising. The flythrough camera takes the keyed heading and elevation inside a run and blends to the travel
  direction over 0.3 s at each end. Plan frame: yaw 0 = +x, 90 = +y. `?look=<url>` overrides the file. A missing file
  changes nothing.
- `block` with `look: 'banner'`: `mirror: true` prints the far face the wrong way round (thin cloth seen from behind).
- `block` with `solid: false`: `tilt` in degrees (-80 to 80) leans the drawn block about its depth axis. Ignored on
  solid blocks, so collision never differs from the drawing.



## 8. Fix round 4 additions

All optional; a document without them is read and drawn exactly as before.

- **Route look values** (`tools/route.json`, flythrough only, not part of the track document): a route point is
  `[x, y, z, t]` or `[x, y, z, t, yawDeg, elevDeg]`. yaw 0 = +x, 90 = +y, elev positive = lens up. Consecutive points that
  carry look values form one run; the point must have a time. Runs from the route and from `tools/look.json` are merged;
  inside a run heading and pitch follow a monotone cubic through the keys (no overshoot), and blend to the travel
  direction over 0.3 s at each end. Points without the two values: travel direction, as before.
- **Banner `fill:true`**: the single line of lettering is stretched to the panel (4% margin) and drawn fat, for block
  letters. **Banner `down:true`** (with `vertical:true`): the lettering reads downward instead of upward.
- **Shelf `muted:true`** (`look:'shelf'`): pale paper/grey book spines instead of coloured ones.
- **LED `rim:true`** (plain, non-dotted, non-cycle tubes): a dark housing drawn behind the lit tube.
- **Pole scoring, as the sim does it** (not new, written down because the build had it wrong): with
  `yawOverridden:true` the scoring square stands on the side the pole's yaw points to; otherwise on the side `passSide`
  names, which is the side the QUAD passes on. The square's inner edge is the pole, its width
  max(0.71, 2 x clearance + 0.36) m, taken from the sequence entry's `clearance`.
- Harness only: `window.__raceObj()`, `window.__fly.eye(t)`.
