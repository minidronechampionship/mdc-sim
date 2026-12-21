#!/usr/bin/env python3
"""Write notes/PLAN.md from notes/plan.json so the two cannot disagree.  Usage: python3 tools/plan_md.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
P = json.load(open(os.path.join(HERE, "..", "notes", "plan.json")))
o = []
A = o.append
def row(*c): A("| " + " | ".join(str(x).replace("|", "/") for x in c) + " |")
def head(*c): row(*c); row(*["---"] * len(c))
B1, B2 = P["frame"]["bridges_y"]["bridge1"], P["frame"]["bridges_y"]["bridge2"]

A("# BCUM library, Manresa: venue plan (revised after two challenges, with the race lap)\n")
A("Machine-readable version: `notes/plan.json`. Drawing: `notes/plan.svg` (redraw with `python3 tools/draw_plan.py`). This file is written from plan.json by `python3 tools/plan_md.py`: edit the JSON, not this file. Open questions for the pilot: `notes/PLAN_QUESTIONS.md`.")
A("Timestamps are seconds of the cinematic video `DJIG0389.mov` unless marked 'race' (= `DJIG0381.mp4`). Nothing here is measured on site: only 34 x 22 m is given (pilot); every other metre is an estimate from video.\n")
A("## Frame\n\n" + P["frame"]["text"] + "\n")
A("## The building in plain words\n\n" + P["overall"] + "\n")
A("Walking it from the entrance (y = 34) to the screen wall (y = 0), ground floor: vestibule and lobby with sofas (open to the roof above you) > the mini DRONE CHAMPIONSHIP board under bridge 2 > Christmas tree with a hexagon each side (open to the roof) > white LED arch, turned 45 degrees, between the two stair doors (west door on your right, east door on your left, each with a wooden plinth and a catalogue desk) > under bridge 1, with the service counter on your right and the red-lit wall on your left > honeycomb rack (left of centre as you walk, i.e. toward the red side) > timing screen on your right > the slalom tables along your left under the gallery, crew tables on your right > feather flag, clock door. Above you all the way: galleries left and right, void in the middle, closed only by the two bridges.\n")
A("Bay table (7 bays of 4.86 m, counted from the screen wall; lattice doors are under the middle panel of their bay):\n")
head("bay", "y from-to", "upper west lattice", "nave", "upper east lattice")
row(1, "0 - 4.86", "blue ring-room door (2.4), box gate (3.7)", "south void to the wall, GEMFAN corner", "white door (2.4)")
row(2, "4.86 - 9.71", "pink-LED door (7.3), VCI banner", "south void, rope; slalom below", "red-LED door (7.3), Team BlackSheep banner")
row(3, "9.71 - 14.57", "pink-LED door with hexagon inside (12.1), Team BlackSheep banner", "south void, rope; slalom start and timing screen below", "red-LED door (12.1), VCI banner")
row(4, "14.57 - 19.43", "START door (17.0)", f"honeycomb below (15.0); BRIDGE 1 ({B1[0]} - {B1[1]}), TV each face", "plain door (17.0)")
row(5, "19.43 - 24.29", "west stair below / open stair head (21.2 - 22.6)", "middle void; arch below", "east stair below / stair head (21.2 - 22.6)")
row(6, "24.29 - 29.14", "plain door (26.8)", f"tree and hexagons below; BRIDGE 2 ({B2[0]} - {B2[1]}); board below it", "plain door (26.8) behind the LED-rope frame")
row(7, "29.14 - 34", "plain door (31.6), wall lamp", "entrance void to the wall, tall window", "plain door with blue sign (31.6), green ring, wall lamp")
A("")
A("## Dimensions\n"); head("what", "metres", "how", "confidence")
for d in P["dimensions"]: row(d["what"], d["metres"], d["how"], d["confidence"])
A("")
for f, t in (("G", "Ground floor (G, z = 0)"), ("U", f"Upper floor (U, z = {P['frame']['floors']['U']} m)")):
    A(f"## {t}\n"); head("id", "space", "x", "y", "what it is", "evidence (s)", "confidence")
    for s in P["spaces"]:
        if s["floor"] == f:
            row(s["id"], s["name"] + (" **UNKNOWN**" if s["kind"] == "unknown" else ""), f'{s["x0"]}-{s["x1"]}', f'{s["y0"]}-{s["y1"]}', s["description"], s["evidence"], s["confidence"])
    A("")
    if f == "U":
        A("Gallery ends: " + P["gallery_corners"]["note"] + f' Evidence {P["gallery_corners"]["evidence"]}; confidence {P["gallery_corners"]["confidence"]}.\n')
        A("Clerestory: " + P["clerestory"]["note"] + "\n")
    A(f"Doors on this floor:\n"); head("id", "x", "y", "style", "what", "evidence", "confidence")
    for d in P["doors"]:
        if d["floor"] == f: row(d["id"], d["x"], d["y"], d["style"], d["what"], d["evidence"], d["confidence"])
    A("")
A("## Connections\n"); head("from", "to", "how", "evidence", "confidence")
for c in P["connections"]: row(c["frm"], c["to"], c["how"], c["evidence"], c["confidence"])
A("")
A("## Set pieces and landmarks\n\nNumbers are the key numbers on plan.svg. z = height of the item's centre above the ground floor.\n")
n = 0
nums = {}
for f in "GU":
    for l in P["landmarks"]:
        if l["floor"] == f: n += 1; nums[l["id"]] = n
    for d in P["doors"]:
        if d["floor"] == f: n += 1
for f, t in (("G", "Ground floor"), ("U", "Upper floor")):
    A(f"### {t}\n"); head("n", "item", "x", "y", "z", "what / where", "evidence", "confidence")
    for l in P["landmarks"]:
        if l["floor"] == f:
            row(nums[l["id"]], l["label"], l["x"], l["y"], l.get("z", ""), l["what"] + ((" " + l["pilot_flag"]) if l.get("pilot_flag") else ""), l["evidence"], l["confidence"])
    A("")
A("Honeycomb cells (rack at y 15.0, seen from the south looking north, west to east):\n"); head("cell", "x", "z centre", "what")
hc = [l for l in P["landmarks"] if l["id"] == "honey"][0]
for c in hc["cells"]: row(c["cell"], c["x"], c["z"], c["what"])
A("")
sl = [l for l in P["landmarks"] if l["id"] == "slalom"][0]
A("Slalom poles (north to south, the order flown): " + ", ".join(f"({x}, {y})" for x, y in sl["poles"]) + f'; tube about {sl["pole_height"]} m standing on a {sl["table_height"]} m table.\n')
A("### Banners (pilot statement 7)\n"); head("n", "text", "floor", "x", "y", "z", "where / facing", "confidence")
for l in P["landmarks"]:
    if l.get("text"): row(nums[l["id"]], l["text"], l["floor"], l["x"], l["y"], l.get("z", ""), l["label"], l["confidence"])
A("")
A("## The race lap on the plan\n\n" + P["lap_note"] + "\n")
head("n", "t (s)", "kind", "floor", "x", "y", "z", "what", "heading", "confidence", "evidence")
for e in P["lap"]: row(e["n"], f'{e["t"]:.2f}', e["kind"], e["floor"], e["x"], e["y"], e["z"], e["gate"], e["heading"], e["confidence"], e["evidence"])
A("")
A("Level changes: L8 to L9 dive through the entrance void and under bridge 2; L20 to L21 climb through the south-west corner of the south void over the GEMFAN banner; L34 to L35 down the west stair; L38 to L39 up the east stair.\n")
A("## Revision log: the two challenges\n\n" + P["revision"]["note"] + "\n\nAccepted:\n")
for a in P["revision"]["accepted"]: A("- " + a)
A("\nRejected or changed:\n")
for a in P["revision"]["rejected"]: A("- " + a)
A("\n## Decisions (where sources disagreed)\n"); head("topic", "options", "decision", "evidence")
for d in P["decisions"]: row(d["topic"], d["options"] if isinstance(d["options"], str) else "; ".join(map(str, d["options"])), d["decision"], d["evidence"])
A("\n## Unknowns and guesses\n")
for u in P["unknowns"]: A("- " + u)
A("\n## Sources\n")
for k, v in P["sources"].items(): A(f"- {k}: {v}")
dst = os.path.join(HERE, "..", "notes", "PLAN.md")
open(dst, "w").write("\n".join(o) + "\n")
print("wrote", os.path.abspath(dst), len(o), "lines")
