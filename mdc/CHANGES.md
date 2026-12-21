# Changes to WebFPVSimulator

Base: https://github.com/Mathew-Harvey/WebFPVSimulator at commit 23803d9b86dea349e7b6297d6f71a207a0a4b635 (18 December 2026).
Modified 18 to 21 December 2026 for the Mini Drone Championship 2026 Manresa track. The diff of existing files is
fork-changes.patch; src/flythrough.js is a new file and is not in that diff.

Not changed: the physics, the Betaflight build (dist/sim.wasm, patches/, src/native, src/fc), vendor code, and the
behaviour of stock track documents (the new features act only on documents that use the new fields).

     src/boot.js                  |    6 +
     src/game/trackdoc.js         |  121 +++-
     src/main.js                  |   27 +-
     src/props/aperture.js        |   18 +
     src/render/celmat.js         |   47 ++
     src/render/scene.js          | 1420 ++++++++++++++++++++++++++++++++++++++++--
     src/trackbuilder/elements.js |   32 +
     src/trackbuilder/model.js    |  231 ++++++-
     src/trackbuilder/seat.js     |    5 +
     9 files changed, 1848 insertions(+), 59 deletions(-)

What the changes add, all in the whoop-room ("micro") track document path. The format is specified in notes/CONTRACT.md.

- Room: free ceiling height, exact field size, wall, floor and ceiling colours, a bare room without the stock
  dressing, ambient level and up to 12 coloured point lights.
- A new element, "block": an oriented box at any height, optionally solid, with the looks plain, lattice, window,
  shelf, screen and banner (lettered cloth). Elevated solid blocks act as floors the craft can land on.
- A Christmas tree element, arch hoops, per-piece LED colours including colour cycling and dotted strips, LED
  housings, stacked two-high gates scored as separate openings, raised start pads, pole scoring taken from pole yaw.
- src/flythrough.js: with ?fly=1 the camera follows a timed route (tools/route.json) and can save frames to the local
  server. It is a capture tool for comparing against video and does nothing without that parameter.
- src/main.js: small debug hooks used by the capture and checking tools.
