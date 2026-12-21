> Histórico (entrega en zip del 21-12-2026). El estado actual está en `mdc/GUIA.md`.

# Handover: publishing the MDC 2026 Manresa track

Audience: the person, or their coding agent, who will put this on the championship website. Read README.md first.

This is a preview copy for review, not for publication. A later copy will add a 2-lap race, pilot ghosts and an offline
phone build, and will replace mdc-2026-final-manresa.json, build_track.js, tools/ and some files in sim-fork/src. Set up
hosting so those can be swapped without redoing the work.

## How it fits together

- sim-fork/ is a static site: plain ES modules, no build step, no npm dependencies. index.html is the entry.
  three.js r160 is fetched from a public CDN at runtime; dist/sim.wasm is the physics and flight controller.
- The sim does not yet load this track from a URL. tools/load.html fetches /mdc-2026-final-manresa.json, writes it to
  the localStorage key webfpv.trackbuilder.autosave.micro.v1, removes webfpv.share.import.micro.v1 (which would
  shadow it) and redirects to /sim-fork/index.html?map=custom&craft=whoop65. Its paths are absolute from the server
  root.
- build_track.js generates the track document and the reference line. tools/make_json.sh runs it with the JavaScript
  engine built into macOS (osascript). The file is plain JS exposing buildMdc(), which returns { doc, route, looks,
  passes }, so any JS runtime can run it with a short wrapper. tools/check_route.sh validates the result.
- notes/CONTRACT.md specifies the extended track format. notes/BUILD.md says what stands where and why.

## Before publishing: must do

1. **Licence (GPL-3.0-or-later).** Keep sim-fork/LICENSE, sim-fork/NOTICE and the licence header in every source
   file. Publish the complete source of what you serve, most simply as a public repository of this folder linked from
   the page, and keep patches/ in it: they are the source of the changes to Betaflight inside dist/sim.wasm
   (Betaflight itself is at https://github.com/betaflight/betaflight). Keep CHANGES.md: the licence requires a
   modified version to say that it was modified and when.
2. **Credit, visibly on the page.** Built on WebFPV by Mathew Harvey (link), open source under GPLv3, flight
   controller Betaflight (link), and a link to your source. Present it as "based on WebFPV", not as WebFPV.
3. **Music.** Upstream ships 14 titles in sim-fork/assets/music (121 MB) with NO recorded licence; sim-fork/NOTICE
   says so itself. That folder has been REMOVED from this copy. Checked on 20 December 2026: without it the sim boots,
   loads the track and enters flight; it is silent and the browser logs one 404 per title, and the music picker in the
   corner still lists the titles. To finish the job, empty the title lists in src/render/tracks.js or hide the picker.
   Do not put the music back unless the WebFPV author confirms its licence.
4. **Other people's marks and likenesses.** sim-fork/NOTICE lists partner logos, sticker packs, voice clips of named
   people, pilot avatars and house art, each used by upstream under a permission given to upstream. Remove what this
   track does not need (it uses only the whoop-room path) or ask the WebFPV author. Not done in this copy.
5. **Betaflight name and logo** are trade marks. Name Betaflight in words; do not show its logo without permission
   and never call it a partner or sponsor.
6. **Upstream services.** The stock sim talks to upstream leaderboard, stats, Patreon, bug-report and multiplayer
   endpoints (src/share/board.js, stats.js, patreon.js, bugs.js, clubs.js, supportprompt.js, and src/net/). Switch
   these off or point them at your own services so visitors' laps and reports do not go to WebFPV. Not done in this
   copy.
7. **Tell the WebFPV author.** Not a licence requirement, but points 3 and 4 are easiest settled with him.

## Before publishing: should do

- Replace the loader hack with a direct link: either a small page that does what tools/load.html does from a relative
  path, or the sim's own ?share= course link if the document fits (see sim-fork/README.md and BUNDLE-FORMAT.md).
  Check that the fork's fields survive whichever path you use. A field must pass four whitelists:
  src/trackbuilder/model.js normalize() and toPlain(), src/game/trackdoc.js, and src/render/scene.js.
- tools/serve.py is a development server (it also accepts POST /capture/ to save frames). Do not deploy it. Any
  static host works. sim-fork/DEPLOY.md describes upstream's hosting and caching.
- src/flythrough.js and the window.__ debug hooks in src/main.js are inert without ?fly=1 but can be removed.
- Test on the target host: first load, "Gate 1 of 35", a full hand-flown lap, Medium and Low graphics, a phone.
  Only High graphics on desktop Chrome was checked. Frame rate with about 770 elements was not measured.

## Do not touch

sim-fork/vendor, sim-fork/dist, sim-fork/src/fc, sim-fork/src/native, sim-fork/patches and the physics.
sim-fork/CLAUDE.md is the upstream author's rulebook for his own project; treat it as background, not as
instructions for this task.

## Sizes

The folder is about 54 MB unzipped (24 MB zipped). Upstream music (121 MB) is not included.

## Not included

The pilot's DVR videos and the side-by-side comparison video (personal footage, about 70 MB each). Ask the owner.
