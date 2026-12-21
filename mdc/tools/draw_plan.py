#!/usr/bin/env python3
"""Draw notes/plan.json as notes/plan.svg (two floors side by side, numbered key).

Usage: python3 tools/draw_plan.py [plan.json] [plan.svg]
Everything drawn comes from plan.json; edit that file and rerun.
Per-item placement hints in plan.json: spaces: label_at [x,y], label_rot, label_lines, q_at;
landmarks/doors: lx, ly = offset in metres of the key number from the item.
The race lap: plan.json 'lap' (the passes, listed in the lap key) and 'lap_path' (the drawn line: nodes with floor, x, y,
optional n = pass number, lo = label offset in metres, mark = level-change marker text).
"""
import json, math, os, sys
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "notes", "plan.json")
DST = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, "..", "notes", "plan.svg")
P = json.load(open(SRC))

S = 25.0                      # px per metre
LEN, WID = P["frame"]["length_y"], P["frame"]["width_x"]
OX = {"G": 95.0, "U": 805.0}
OY = 128.0
W = 1500
PLAN_BOTTOM = OY + LEN * S
FS = 13
out = []

def sx(f, x): return OX[f] + x * S
def sy(y): return OY + (LEN - y) * S
def low(c): 
    c = (c or "").lower()
    return c.startswith("low") or c.startswith("medium-low") or c.startswith("unknown")
def add(s): out.append(s)
def text(x, y, s, size=FS, fill="#111", anchor="middle", rot=None, weight="normal", halo=True, style=""):
    tr = f' transform="rotate({rot} {x:.1f} {y:.1f})"' if rot else ""
    h = ' stroke="#fff" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round"' if halo else ""
    add(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}"{h}{tr} {style}>{escape(s)}</text>')
def line(x0, y0, x1, y1, color="#222", width=2, dash=None, opacity=1, cap="butt"):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    add(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{color}" stroke-width="{width}"{d} opacity="{opacity}" stroke-linecap="{cap}"/>')
def rect(x, y, w, h, fill="none", stroke="none", sw=1, opacity=1, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" opacity="{opacity}"{d}/>')
def mrect(f, x0, y0, x1, y1, **k):
    rect(sx(f, min(x0, x1)), sy(max(y0, y1)), abs(x1 - x0) * S, abs(y1 - y0) * S, **k)

FILL = {"room": "#f6f1e3", "gallery": "#ffffff", "bridge": "#e3ecff", "void": "url(#hatch)", "unknown": "#d6d6d6",
        "stair": "#fde3b8", "zone": "none"}

# ---------------------------------------------------------------- header
H_KEY_TOP = PLAN_BOTTOM + 176
add('<defs>'
    '<pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
    '<rect width="9" height="9" fill="#fbfbfb"/><line x1="0" y1="0" x2="0" y2="9" stroke="#9fb7c9" stroke-width="2"/></pattern>'
    '<marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
    '<path d="M0,0 L10,5 L0,10 z" fill="#b45309"/></marker></defs>')
text(W / 2, 30, P.get("title", "Plan"), size=20, weight="bold", halo=False)
text(W / 2, 52, "34 x 22 m (pilot). Top of the page = ENTRANCE end (y = 34), bottom = PROJECTION-SCREEN end (y = 0). "
     "Left = counter side (x = 0), right = red side (x = 22). Compass not established.", size=FS, fill="#444", halo=False)

for f, title in (("G", "GROUND FLOOR  (G, z = 0)"), ("U", f"UPPER FLOOR  (U, z = {P['frame']['floors']['U']} m)")):
    cx = sx(f, WID / 2)
    text(cx, 82, title, size=17, weight="bold", halo=False)
    text(cx, OY - 28, "ENTRANCE END  (y = 34)", size=FS, fill="#555", halo=False)
    text(cx, PLAN_BOTTOM + 40, "PROJECTION-SCREEN END  (y = 0)", size=FS, fill="#555", halo=False)
    # white floor background
    mrect(f, 0, 0, WID, LEN, fill="#ffffff")

# ---------------------------------------------------------------- spaces (fills)
for s in P["spaces"]:
    f = s["floor"]
    k = s["kind"]
    if k == "zone":
        continue
    mrect(f, s["x0"], s["y0"], s["x1"], s["y1"], fill=FILL.get(k, "none"),
          stroke="#8aa0b0" if k == "void" else "none", sw=1)

# rounded gallery corners at the end walls (gallery floor fills the corner of the void)
for c in P.get("gallery_corners", {}).get("items", []):
    f = c["floor"]
    pts = [c["corner"]] + c["curve"]
    add('<polygon points="' + " ".join(f"{sx(f,x):.1f},{sy(y):.1f}" for x, y in pts) + '" fill="#ffffff" stroke="none"/>')
    add('<polyline points="' + " ".join(f"{sx(f,x):.1f},{sy(y):.1f}" for x, y in c["curve"]) + '" fill="none" stroke="#3d8f9a" stroke-width="1.4"/>')
    add('<polyline points="' + " ".join(f"{sx('G',x):.1f},{sy(y):.1f}" for x, y in c["curve"]) + '" fill="none" stroke="#7d8fa0" stroke-width="1.2" stroke-dasharray="2,3"/>')

# ---------------------------------------------------------------- grid every 5 m
for f in "GU":
    for gx in range(0, WID + 1, 5):
        line(sx(f, gx), sy(0), sx(f, gx), sy(LEN), "#c9c9c9", 0.8, dash="2,4")
        text(sx(f, gx), PLAN_BOTTOM + 18, str(gx), size=FS, fill="#666", halo=False)
    line(sx(f, WID), sy(0), sx(f, WID), sy(0) + 6, "#999", 1)
    text(sx(f, WID), PLAN_BOTTOM + 18, str(WID), size=FS, fill="#666", halo=False)
    for gy in range(0, LEN + 1, 5):
        line(sx(f, 0), sy(gy), sx(f, WID), sy(gy), "#c9c9c9", 0.8, dash="2,4")
        text(sx(f, 0) - 8, sy(gy) + 4, str(gy), size=FS, fill="#666", anchor="end", halo=False)
    text(sx(f, 0) - 8, sy(LEN) + 4, str(LEN), size=FS, fill="#666", anchor="end", halo=False)
    text(sx(f, 0) - 44, sy(LEN / 2), "y (m)", size=FS, fill="#666", rot=-90, halo=False)
    text(sx(f, WID) + 22, sy(LEN / 2), "x = 22: RED side (east)", size=FS, fill="#555", rot=90, halo=False)
    text(sx(f, 0) - 62, sy(LEN / 2) + 0, "x = 0: COUNTER side (west)", size=FS, fill="#555", rot=-90, halo=False)

# ---------------------------------------------------------------- stairs
for s in P["spaces"]:
    if s["kind"] != "stair":
        continue
    f = s["floor"]
    x0, x1, y0, y1 = s["x0"], s["x1"], s["y0"], s["y1"]
    lo = low(s.get("confidence"))
    op = 0.55 if lo else 1
    mrect(f, x0, y0, x1, y1, fill=FILL["stair"], stroke="#8a5a14", sw=1, opacity=op)
    n = int(round((x1 - x0) / 0.3))
    for i in range(1, n):
        xx = x0 + (x1 - x0) * i / n
        line(sx(f, xx), sy(y0), sx(f, xx), sy(y1), "#b98a45", 0.7, opacity=op)
    ym = (y0 + y1) / 2
    a, b = (x0 + 0.5, x1 - 0.4) if s.get("up") == "E" else (x1 - 0.5, x0 + 0.4)
    ya = ym - 0.45      # arrow drawn off the centre line so the lap line can run down the middle
    add(f'<line x1="{sx(f,a):.1f}" y1="{sy(ya):.1f}" x2="{sx(f,b):.1f}" y2="{sy(ya):.1f}" stroke="#b45309" stroke-width="2.5" marker-end="url(#arr)"/>')
    # the arrow always points UP the flight; on the upper floor the same flight is the way DOWN to the nave
    east = s.get("up") == "E"
    text(sx(f, x1 - 0.6 if east else x0 + 0.6), sy(y1) + 12, "UP", size=FS, fill="#b45309", weight="bold")
    if f == "U":     # on the upper floor the low end of the same flight is the way down to the nave
        text(sx(f, x0 + 0.55 if east else x1 - 0.55), sy(y1) + 12, "DN", size=FS, fill="#b45309", weight="bold")

# ---------------------------------------------------------------- overhead outline on ground
for o in P.get("overhead_on_ground", []):
    mrect("G", o["x0"], o["y0"], o["x1"], o["y1"], fill="none", stroke="#7d8fa0", sw=1.2, dash="2,3")

# ---------------------------------------------------------------- walls
WSTYLE = {"exterior": ("#1b1b1b", 5, None), "solid": ("#1b1b1b", 3, None), "lattice": ("#1b1b1b", 3, "7,4"),
          "parapet": ("#555", 2.2, None), "balustrade": ("#3d8f9a", 1.4, None)}
for w in P["walls"]:
    c, wd, dash = WSTYLE[w["type"]]
    f = w["floor"]
    line(sx(f, w["x0"]), sy(w["y0"]), sx(f, w["x1"]), sy(w["y1"]), c, wd, dash, cap="square" if w["type"] == "exterior" else "butt")

# ---------------------------------------------------------------- windows
for w in P["windows"]:
    f = w["floor"]
    lo = low(w.get("confidence"))
    line(sx(f, w["x0"]), sy(w["y0"]), sx(f, w["x1"]), sy(w["y1"]), "#5cc0f5" if not lo else "#b9e3fa", 7)

# ---------------------------------------------------------------- columns
for c in P["columns"]:
    for f in ("GU" if c["floor"] == "both" else c["floor"]):
        add(f'<circle cx="{sx(f,c["x"]):.1f}" cy="{sy(c["y"]):.1f}" r="4.5" fill="#1b1b1b" stroke="#fff" stroke-width="1"/>')

# ---------------------------------------------------------------- numbering
items = []   # (floor, kind, obj)
for f in "GU":
    for l in P["landmarks"]:
        if l["floor"] == f: items.append((f, "L", l))
    for d in P["doors"]:
        if d["floor"] == f: items.append((f, "D", d))
for i, (f, k, o) in enumerate(items, 1):
    o["_n"] = i

DCOL = {"plain": "#ffffff", "red": "#ff2a2a", "pink": "#ff4fc3", "blue": "#2a6bff"}
# doors: gap in the wall, coloured for LED-outlined ones
for f, k, d in items:
    if k != "D": continue
    x, y, hw = d["x"], d["y"], d.get("w", 1.0) / 2
    horiz = (y == 0 or y == LEN)
    if horiz: a = (sx(f, x - hw), sy(y), sx(f, x + hw), sy(y))
    else:     a = (sx(f, x), sy(y - hw), sx(f, x), sy(y + hw))
    line(*a, "#ffffff", 7)
    col = DCOL.get(d.get("style", "plain"), "#fff")
    if col != "#ffffff":
        line(*a, col, 4)
    else:
        line(*a, "#888", 1.2)
        # jamb ticks
        if horiz:
            line(a[0], a[1] - 5, a[0], a[1] + 5, "#1b1b1b", 2); line(a[2], a[3] - 5, a[2], a[3] + 5, "#1b1b1b", 2)
        else:
            line(a[0] - 5, a[1], a[0] + 5, a[1], "#1b1b1b", 2); line(a[2] - 5, a[3], a[2] + 5, a[3], "#1b1b1b", 2)

# ---------------------------------------------------------------- landmark shapes
def hexpts(cx, cy, r):
    return " ".join(f"{cx + r*math.cos(math.radians(a)):.1f},{cy + r*math.sin(math.radians(a)):.1f}" for a in range(0, 360, 60))
for f, k, l in items:
    if k != "L": continue
    sh = l["shape"]; t = sh["type"]
    lo = low(l.get("confidence"))
    op = 0.5 if lo else 1
    col = sh.get("color", "#333")
    X, Y = sx(f, l["x"]), sy(l["y"])
    if t == "dot":
        add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="{sh.get("r",0.18)*S:.1f}" fill="{sh.get("fill",col)}" stroke="{col}" stroke-width="2" opacity="{op}"/>')
    elif t == "line":
        if sh.get("edge"):
            line(sx(f, sh["x0"]), sy(sh["y0"]), sx(f, sh["x1"]), sy(sh["y1"]), sh["edge"], sh.get("width", 4) + 4, opacity=op)
        line(sx(f, sh["x0"]), sy(sh["y0"]), sx(f, sh["x1"]), sy(sh["y1"]), col, sh.get("width", 4), sh.get("dash"), opacity=op)
    elif t == "rect":
        rect(X - sh["w"]*S/2, Y - sh["h"]*S/2, sh["w"]*S, sh["h"]*S, fill=sh.get("fill", "none"), stroke=col, sw=1.6, opacity=op)
    elif t == "rects":
        for (a0, b0, a1, b1) in sh["items"]:
            mrect(f, a0, b0, a1, b1, fill=sh.get("fill", "none"), stroke=col, sw=1.4, opacity=op)
    elif t == "honeycomb":
        yy = sy(sh["y"])
        line(sx(f, sh["x0"]), yy, sx(f, sh["x1"]), yy, "#111", 2.5)
        for xx in (sh["x0"], sh["x1"]):
            add(f'<circle cx="{sx(f,xx):.1f}" cy="{yy:.1f}" r="3.5" fill="#111"/>')
        for cx_, high in sh["cells"]:
            # cell seen from above = a short thick bar; high cells drawn north of the bar line, low cells south, to show the zigzag
            line(sx(f, cx_ - 0.42), yy, sx(f, cx_ + 0.42), yy, col, 7 if high else 4)
            add(f'<polygon points="{hexpts(sx(f, cx_), yy + (-11 if high else 11), 7)}" fill="{"#fff" if high else col}" stroke="{col}" stroke-width="1.6"/>')
    elif t == "hex":
        add(f'<polygon points="{hexpts(X, Y, sh["r"]*S)}" fill="none" stroke="{col}" stroke-width="3" opacity="{op}"/>')
    elif t == "ring":
        add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="{sh["r"]*S:.1f}" fill="none" stroke="{col}" stroke-width="3" opacity="{op}"/>')
    elif t == "rings2":
        for px, py in sh["pts"]:
            add(f'<circle cx="{sx(f,px):.1f}" cy="{sy(py):.1f}" r="{sh["r"]*S:.1f}" fill="none" stroke="{col}" stroke-width="3" opacity="{op}"/>')
    elif t == "tree":
        r = sh["r"] * S
        pts = []
        for i in range(16):
            rr = r if i % 2 == 0 else r * 0.62
            a = math.radians(i * 22.5 - 90)
            pts.append(f"{X + rr*math.cos(a):.1f},{Y + rr*math.sin(a):.1f}")
        add(f'<polygon points="{" ".join(pts)}" fill="#2f9e44" stroke="#14632a" stroke-width="1.5"/>')
        add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="3" fill="#ffd43b"/>')
    elif t == "slalom":
        x, y0, y1, n, tw = sh["x"], sh["y0"], sh["y1"], sh["n"], sh["tw"]
        mrect(f, x - tw/2, y0 - 0.4, x + tw/2, y1 + 0.4, fill="#f1f1f1", stroke="#777", sw=1.2)
        nt = 5
        for i in range(1, nt):
            yy = y0 - 0.4 + (y1 - y0 + 0.8) * i / nt
            line(sx(f, x - tw/2), sy(yy), sx(f, x + tw/2), sy(yy), "#999", 0.8)
        for i in range(n):
            yy = y0 + (y1 - y0) * i / (n - 1)
            add(f'<circle cx="{sx(f,x):.1f}" cy="{sy(yy):.1f}" r="4.5" fill="{col}" stroke="#064" stroke-width="1"/>')
    elif t == "lamps":
        for px, py in sh["pts"]:
            add(f'<circle cx="{sx(f,px):.1f}" cy="{sy(py):.1f}" r="8" fill="none" stroke="#e8b400" stroke-width="2.5"/>')

# ---------------------------------------------------------------- space labels
for s in P["spaces"]:
    f, k = s["floor"], s["kind"]
    lines = s.get("label_lines") or [s["name"]]
    at = s.get("label_at") or [(s["x0"] + s["x1"]) / 2, (s["y0"] + s["y1"]) / 2]
    rot = s.get("label_rot")
    lo = low(s.get("confidence"))
    col = "#7a7a7a" if lo and k not in ("unknown",) else {"zone": "#34495e", "unknown": "#444", "void": "#3d5a73", "stair": "#8a4b00"}.get(k, "#222")
    X, Y = sx(f, at[0]), sy(at[1])
    n = len(lines)
    for i, t in enumerate(lines):
        off = (i - (n - 1) / 2) * (FS + 3)
        if rot:
            text(X + off, Y, t, fill=col, rot=rot, weight="bold" if k in ("zone", "bridge", "gallery", "void", "room", "unknown") else "normal")
        else:
            text(X, Y + off + 4.5, t, fill=col, weight="bold" if k in ("zone", "bridge", "gallery", "void", "room", "unknown") else "normal")
    if k == "unknown":
        q = s.get("q_at") or [(s["x0"] + s["x1"]) / 2, s["y0"] + 2.0]
        text(sx(f, q[0]), sy(q[1]) + 14, "?", size=40, fill="#8f8f8f", weight="bold", halo=False)

# lattice wall labels
for w in P["walls"]:
    if w["type"] == "lattice":
        side = -1 if w["x0"] < WID / 2 else 1
        text(sx(w["floor"], w["x0"] - side * 0.42), sy(21.9), "LATTICE WALL", fill="#1b1b1b", rot=-90, weight="bold")

# ---------------------------------------------------------------- race lap
LAPC = "#7b1fa2"
path = P.get("lap_path", [])
for f in "GU":
    run = []
    def flush():
        if len(run) > 1:
            add('<polyline points="' + " ".join(f"{sx(f,x):.1f},{sy(y):.1f}" for x, y in run) + f'" fill="none" stroke="#fff" stroke-width="5.5" stroke-linejoin="round" opacity="0.85"/>')
            add('<polyline points="' + " ".join(f"{sx(f,x):.1f},{sy(y):.1f}" for x, y in run) + f'" fill="none" stroke="{LAPC}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>')
    prev = None
    for nd in path:
        if nd["floor"] != f:
            flush(); run = []; prev = None
            continue
        run.append((nd["x"], nd["y"]))
        if prev is not None:
            dx, dy = nd["x"] - prev["x"], nd["y"] - prev["y"]
            d = math.hypot(dx, dy)
            if d > 1.6:      # direction arrowhead at the middle of long legs
                mx, my = sx(f, (nd["x"] + prev["x"]) / 2), sy((nd["y"] + prev["y"]) / 2)
                ang = math.degrees(math.atan2(-dy, dx))
                add(f'<path d="M-7,-5.5 L7,0 L-7,5.5 z" fill="{LAPC}" transform="translate({mx:.1f},{my:.1f}) rotate({ang:.1f})"/>')
        prev = nd
    flush()
seen = {}
for nd in path:
    f = nd["floor"]
    X, Y = sx(f, nd["x"]), sy(nd["y"])
    if nd.get("mark"):
        leaving = not nd["mark"].startswith("from")
        add(f'<path d="M0,-9 L9,0 L0,9 L-9,0 z" fill="{"#ffb300" if leaving else "#fff"}" stroke="{LAPC}" stroke-width="2" transform="translate({X:.1f},{Y:.1f})"/>')
        text(X, Y + 4.5, "▼" if "DOWN" in nd["mark"] or nd["mark"] == "from U" else "▲", size=13, fill=LAPC, halo=False)
    if "n" in nd:
        add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="3.6" fill="{LAPC}" stroke="#fff" stroke-width="1"/>')
        if nd.get("lo"):
            text(sx(f, nd["x"] + nd["lo"][0]), sy(nd["y"] + nd["lo"][1]) + 4.5, nd.get("lab", f'L{nd["n"]}'), size=FS, fill=LAPC, weight="bold")

# ---------------------------------------------------------------- number bubbles
def bubble(f, o, bx, by, ax, ay):
    lo = low(o.get("confidence"))
    n = str(o["_n"]) + ("?" if lo else "")
    X, Y = sx(f, bx), sy(by)
    if math.hypot(bx - ax, by - ay) > 0.55:
        line(sx(f, ax), sy(ay), X, Y, "#9a9a9a" if lo else "#444", 1)
    r = 11 if len(n) < 3 else 14
    dash = ' stroke-dasharray="3,2"' if lo else ""
    scol = "#a9a9a9" if lo else "#111"
    add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="{r}" fill="#fff" stroke="{scol}" stroke-width="1.5"{dash}/>')
    text(X, Y + 4.5, n, size=FS, fill="#8a8a8a" if lo else "#111", weight="bold", halo=False)
for f, k, o in items:
    if k == "L":
        bubble(f, o, o["x"] + o.get("lx", 0), o["y"] + o.get("ly", 0), o["x"], o["y"])
    else:
        dlx = o.get("lx", -0.9 if o["x"] < WID / 2 else 0.9)
        bubble(f, o, o["x"] + dlx, o["y"] + o.get("ly", 0), o["x"], o["y"])

# ---------------------------------------------------------------- scale bar + legend
yb = PLAN_BOTTOM + 70
x0 = OX["G"]
line(x0, yb, x0 + 10 * S, yb, "#111", 3)
for m in (0, 1, 2, 3, 4, 5, 10):
    line(x0 + m * S, yb - 6, x0 + m * S, yb + 6, "#111", 1.5)
for m in (0, 5, 10):
    text(x0 + m * S, yb + 22, f"{m} m" if m else "0", size=FS, halo=False)
text(x0 + 10 * S + 14, yb + 5, f"scale: {S:.0f} px = 1 m; grid every 5 m", size=FS, anchor="start", fill="#444", halo=False)

lx0, ly0 = OX["G"] + 470, PLAN_BOTTOM + 62
leg = [("wall", "exterior wall"), ("solid", "interior wall"), ("lattice", "lattice wall (perforated)"), ("parapet", "solid parapet"),
       ("balustrade", "glass balustrade"), ("window", "window / glazing"), ("column", "column"), ("void", "void open to below"),
       ("unknown", "UNKNOWN, not seen"), ("over", "upper-floor edge above"), ("door", "door (colour = LED outline)"), ("lowc", "low confidence: n?"),
       ("lap", "race lap, pass L1..L41"), ("chg", "lap changes floor here"), ("stair", "stair, arrow points UP (DN = low end)"), ("glass", "")]
colw = 232
for i, (k, lab) in enumerate(leg):
    cx = lx0 + (i % 4) * colw
    cy = ly0 + (i // 4) * 24
    if k == "wall": line(cx, cy, cx + 34, cy, "#1b1b1b", 5)
    elif k == "solid": line(cx, cy, cx + 34, cy, "#1b1b1b", 3)
    elif k == "lattice": line(cx, cy, cx + 34, cy, "#1b1b1b", 3, "7,4")
    elif k == "parapet": line(cx, cy, cx + 34, cy, "#555", 2.2)
    elif k == "balustrade": line(cx, cy, cx + 34, cy, "#3d8f9a", 1.4)
    elif k == "window": line(cx, cy, cx + 34, cy, "#5cc0f5", 7)
    elif k == "column": add(f'<circle cx="{cx+17}" cy="{cy}" r="4.5" fill="#1b1b1b"/>')
    elif k == "void": rect(cx, cy - 8, 34, 16, fill="url(#hatch)", stroke="#8aa0b0")
    elif k == "unknown":
        rect(cx, cy - 8, 34, 16, fill="#d6d6d6"); text(cx + 17, cy + 5, "?", size=FS, fill="#666", weight="bold", halo=False)
    elif k == "over": rect(cx, cy - 7, 34, 14, stroke="#7d8fa0", sw=1.2, dash="2,3")
    elif k == "door":
        line(cx, cy, cx + 34, cy, "#1b1b1b", 3); line(cx + 10, cy, cx + 24, cy, "#fff", 7); line(cx + 10, cy, cx + 24, cy, "#ff2a2a", 4)
    elif k == "lap":
        line(cx, cy, cx + 34, cy, LAPC, 2.4); add(f'<circle cx="{cx+17}" cy="{cy}" r="3.6" fill="{LAPC}"/>')
    elif k == "chg":
        add(f'<path d="M0,-9 L9,0 L0,9 L-9,0 z" fill="#ffb300" stroke="{LAPC}" stroke-width="2" transform="translate({cx+17},{cy})"/>')
    elif k == "stair":
        rect(cx, cy - 7, 34, 14, fill="#fde3b8", stroke="#8a5a14"); add(f'<line x1="{cx+4}" y1="{cy}" x2="{cx+30}" y2="{cy}" stroke="#b45309" stroke-width="2.5" marker-end="url(#arr)"/>')
    elif k == "glass":
        continue
    elif k == "lowc":
        add(f'<circle cx="{cx+17}" cy="{cy}" r="11" fill="#fff" stroke="#a9a9a9" stroke-width="1.5" stroke-dasharray="3,2"/>')
        text(cx + 17, cy + 4.5, "7?", size=FS, fill="#8a8a8a", weight="bold", halo=False)
    text(cx + 42, cy + 4.5, lab, size=FS, anchor="start", fill="#222", halo=False)

# ---------------------------------------------------------------- key
def wrap(s, n):
    words, lines, cur = s.split(), [], ""
    for w_ in words:
        if len(cur) + len(w_) + 1 > n and cur:
            lines.append(cur); cur = w_
        else:
            cur = (cur + " " + w_).strip()
    if cur: lines.append(cur)
    return lines
rows = []   # (kind, n, text, low)
for f, title in (("G", "GROUND FLOOR"), ("U", "UPPER FLOOR")):
    rows.append(("h", "", title, False))
    for ff, k, o in items:
        if ff != f: continue
        lab = o["label"]
        if o.get("source") == "dvr": lab += " [race DVR only]"
        if k == "D": lab = "Door: " + lab
        lo = low(o.get("confidence"))
        if lo: lab += " ?"
        ls = wrap(lab, 55)
        rows.append(("i", str(o["_n"]), ls[0], lo))
        for extra in ls[1:]:
            rows.append(("c", "", extra, lo))
NCOL = 3
per = math.ceil(len(rows) / NCOL)
KX0, KW, LH = 40, (W - 60) / NCOL, 19
text(KX0, H_KEY_TOP - 14, "KEY  (numbers on the plans; '?' = low confidence, drawn lighter; banners show the text written on them in quotes)", size=FS, anchor="start", weight="bold", halo=False)
for i, (k, n, t, lo) in enumerate(rows):
    cx = KX0 + (i // per) * KW
    cy = H_KEY_TOP + 12 + (i % per) * LH
    col = "#8a8a8a" if lo else "#111"
    if k == "h":
        text(cx, cy, t, size=FS, anchor="start", weight="bold", fill="#34495e", halo=False)
    else:
        if n: text(cx + 24, cy, n, size=FS, anchor="end", weight="bold", fill=col, halo=False)
        text(cx + 32, cy, t, size=FS, anchor="start", fill=col, halo=False)
H = H_KEY_TOP + 12 + per * LH + 20

# ---------------------------------------------------------------- lap key
lap = P.get("lap", [])
if lap:
    ky = H + 18
    text(KX0, ky, "RACE LAP  (purple line; L-numbers on the plans; times are seconds of DJIG0381.mp4, lap 1 = 23.75 to 79.3 s; "
         "G = ground, U = upper; (pole), (over) and (bridge) are not gates)", size=FS, anchor="start", weight="bold", fill=LAPC, halo=False)
    lrows = []
    for e in lap:
        tag = {"gate": "", "pole": " (pole)", "flyover": " (over)", "funnel": " (bridge)"}[e["kind"]]
        g = e["gate"].replace("FLY-OVER: ", "").replace(" (not a gate)", "").replace("(not gates)", "").strip()
        ls = wrap(f'{e["t"]:.2f} s  {e["floor"]}  {g}{tag}', 56)
        lrows.append(("i", f'L{e["n"]}', ls[0]))
        for extra in ls[1:]: lrows.append(("c", "", extra))
    lper = math.ceil(len(lrows) / NCOL)
    # keep an entry and its continuation lines in one column
    cols, cur = [[]], 0
    for i, r_ in enumerate(lrows):
        if len(cols[-1]) >= lper and r_[0] == "i" and len(cols) < NCOL: cols.append([])
        cols[-1].append(r_)
    for ci, col_ in enumerate(cols):
        for ri, (k, n, t) in enumerate(col_):
            cx = KX0 + ci * KW; cy = ky + 24 + ri * LH
            if n: text(cx + 30, cy, n, size=FS, anchor="end", weight="bold", fill=LAPC, halo=False)
            text(cx + 38, cy, t, size=FS, anchor="start", fill="#111", halo=False)
    H = ky + 24 + max(len(c) for c in cols) * LH + 16

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H:.0f}" viewBox="0 0 {W} {H:.0f}" '
       f'font-family="Helvetica, Arial, sans-serif">\n<rect width="{W}" height="{H:.0f}" fill="#ffffff"/>\n' + "\n".join(out) + "\n</svg>\n")
open(DST, "w").write(svg)
print("wrote", os.path.abspath(DST), f"{W}x{H:.0f}", len(items), "numbered items")
