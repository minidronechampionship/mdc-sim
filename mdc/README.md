> Histórico (entrega en zip del 21-12-2026). El estado actual está en `mdc/GUIA.md`.

# Mini Drone Championship 2026 final, Manresa: flyable in the browser

PREVIEW HANDOVER, 21 December 2026. For review, not for publication yet. See "Known state" below.

This is the final race track of the Mini Drone Championship 2026, held in the Biblioteca del Campus Universitari de
Manresa (UPC), rebuilt so it can be flown in a browser FPV simulator. The hall (34 x 22 m, two storeys), the 28 gate
passes and 7 poles of the lap, the Christmas tree and the sponsor banners were reconstructed from pilot DVR footage.

It runs on a modified copy ("fork") of **WebFPV / WebFPVSimulator** by Mathew Harvey, an open-source simulator
(GPL-3.0-or-later) whose flight controller is **Betaflight** compiled to WebAssembly.

- WebFPV: https://webfpv.org and https://github.com/Mathew-Harvey/WebFPVSimulator
- Betaflight: https://github.com/betaflight/betaflight

This project is not affiliated with or endorsed by WebFPV or Betaflight.

## Fly it locally

Needs Python 3 and Chrome. From this folder:

    python3 tools/serve.py

then open http://localhost:8765/tools/load.html and choose **Fly**. The HUD should read "Gate 1 of 35" and the whoop
starts on a pad on the upper floor. Keyboard, gamepad or a radio in joystick mode all work (see sim-fork/README.md).
The sim is silent in this copy: the upstream music was left out because its licence is not recorded.
Use the High graphics setting; the others were not checked with this building.

## What is in this folder

| Path | What |
|---|---|
| sim-fork/ | The modified simulator, without its music folder (upstream commit 23803d9, without git history) |
| mdc-2026-final-manresa.json | The track document the sim loads |
| build_track.js | Generator of the track document and the reference racing line |
| tools/ | Local server, loader page, generator runner, route checker |
| notes/ | Floor plan, format contract, build notes, gate audit, comparison against the DVR |
| fork-changes.patch | Every change made to existing upstream files, as one diff |
| CHANGES.md | The same changes described in words |
| HANDOVER.md | Instructions for whoever (person or coding agent) publishes this |

## Known state

- Track version trk-mdc26r5a. The pilot who raced the event has flown this version in the sim and accepted the layout.
- The lap order and the building were checked against one pilot DVR. Before the last round of corrections 40 of 41
  graded points matched; the corrected version passes the route checker, and its comparison against the DVR was
  still being graded when this copy was made.
- The sim scores all 35 items in order and closes the lap when the craft is carried along the reference line, also
  with the line shifted 0.3 m to either side, with no contact.
- Three corrected pieces are only partly right: the yellow square at the top of the up-staircase has no wall end
  beside it, the red LED strip on the floor covers only one stretch of the track, and the blue gate after the second
  bridge is still wider than the real one.
- Not in this copy: a 2-lap race, pilot ghosts, an installable offline phone build, and the removal of third-party
  assets and upstream services described in HANDOVER.md. Do not publish this copy as it is.

## Licence

The simulator and the changes to it are licensed under the GNU General Public License, version 3 or later
(sim-fork/LICENSE). Third-party material and its terms are listed in sim-fork/NOTICE. Read the section
"Before publishing: must do" in HANDOVER.md first: some upstream assets are not covered by the GPL.
