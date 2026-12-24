#!/bin/sh
# Makes and checks the pilots' ghosts for the MDC track (see tools/GHOSTS.md). The work is in tools/make_ghost.js
# (run through macOS's built-in JavaScript, as build_track.js is; no Node needed).
#   tools/make_ghost.sh                 every pilot of ghosts/index.json: what make_json.sh would ship (prints, writes nothing)
#   tools/make_ghost.sh --check <id>    ghosts/<id>.passes.json through the route checker: solids, scoring, pass times, speed
#   tools/make_ghost.sh --prove         proof of the retime mode: Miquel's lap 2 from the lap-1 shape and the lap-2 times
#   tools/make_ghost.sh --write <id>    write ghosts/<id>.ghost.json alone, for a pilot who is NOT in ghosts/index.json:
#                                       a ghost for one heat of the Rounds replay (tools/ROUNDS.md), not a track ghost
# The ghosts themselves are written by tools/make_json.sh (into the track document and ghosts/<id>.ghost.json).
# Exit status 1 when anything fails. macOS only (osascript); node tools/regenerar.cjs makes the same ghosts anywhere.
# This file is part of the MDC edition of WebFPV (GPLv3 or later).
cd "$(dirname "$0")/.."
MODE="${1:-list}"
OUT=$(MDC_MODE="$MODE" MDC_ARG="${2:-}" osascript -l JavaScript -e '
ObjC.import("Foundation"); ObjC.import("stdlib");
function rd(p){var s=$.NSString.stringWithContentsOfFileEncodingError(p,$.NSUTF8StringEncoding,null);if(s.isNil())throw new Error("cannot read "+p);return ObjC.unwrap(s);}
function env(k){var v=$.NSProcessInfo.processInfo.environment.objectForKey(k);return v.isNil()?"":ObjC.unwrap(v);}
var mode=env("MDC_MODE"),arg=env("MDC_ARG"),res;
try{
var out=(0,eval)(rd("build_track.js")+"\n;buildMdc();");
(0,eval)(rd("tools/check_route.js"));(0,eval)(rd("tools/make_ghost.js"));
var rj=function(p){return JSON.parse(rd(p));},ctx={doc:out.doc,out:out};
var truth=rj("notes/gate_truth.json"),plan=rj("notes/plan.json");
if(mode==="--prove")res=mdcProveRetime(ctx,rj("ghosts/miquel.passes.json"),truth,plan);
else if(mode==="--check"){res=mdcCheckPilot(ctx,rj("ghosts/"+arg+".passes.json"),truth,plan);res.lines.push(res.bad?"GHOST NOT CLEAR: "+res.bad+" problem(s)":"GHOST CLEAR: "+arg);}
else if(mode==="--write"){
 if(!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(arg))throw new Error("--write needs a pilot id");
 var one=mdcBundle(ctx,function(p){return p==="ghosts/index.json"?{pilots:[arg]}:rj(p);}),path="ghosts/"+arg+".ghost.json";
 $(one.files[path]).writeToFileAtomicallyEncodingError(path,true,$.NSUTF8StringEncoding,null);
 res={lines:one.lines.concat(["GHOSTS MADE: wrote "+path+" ("+one.ghosts[0].laps.length+" laps); nothing else was written"]),bad:0};}
else{var b=mdcBundle(ctx,rj);res={lines:b.lines.concat(["GHOSTS MADE: "+b.ghosts.map(function(g){return g.name+" ("+g.laps.length+" laps)";}).join(", ")]),bad:0};}
}catch(e){res={lines:["GHOST FAILED: "+e.message],bad:1};}
res.lines.join("\n");
' 2>&1)
echo "$OUT"
case "$OUT" in *"GHOSTS MADE: "*|*"GHOST CLEAR: "*|*"RETIME PROOF PASSED"*) exit 0;; *) exit 1;; esac
