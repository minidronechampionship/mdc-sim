#!/bin/sh
# Checks the generated track and its racing line against notes/gate_truth.json and notes/plan.json.
# The checks themselves are in tools/check_route.js (see its header for the full list): clearance of the flythrough
# spline from every solid (blocks, slabs, stair steps, table tops and legs, chairs, Christmas tree, poles, every gate
# frame incl. arch and both levels of the doubleStack, hall shell), gate centres, directions, audited times, pole
# sides, speed, and the sequence against the audit one to one (count, order, kind, colour, level, floor).
# Since the race is two laps (pilot note 23) it also checks the two-lap line tools/route2.json against the pilot's
# lap-2 pass times in ghosts/miquel.passes.json: lap 1 kept exactly, lap 2 checked as lap 1 is, and both laps scored in
# one flight (71 credits). See checkMdcLaps in tools/check_route.js.
#   tools/check_route.sh             check the track and both laps; exit status 1 when anything fails
#   tools/check_route.sh --lap1      the lap-1 check alone, as it was before the second lap
#   tools/check_route.sh --selftest  inject faults one at a time and show that each is reported (cannot pass vacuously)
#   tools/check_route.sh --selftest2 the same, the two-lap faults alone (about a minute instead of five)
cd "$(dirname "$0")/.."
MODE="${1:-check}"
OUT=$(MDC_MODE="$MODE" osascript -l JavaScript -e '
ObjC.import("Foundation"); ObjC.import("stdlib");
function rd(p){return ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(p,$.NSUTF8StringEncoding,null));}
var mode=ObjC.unwrap($.NSProcessInfo.processInfo.environment.objectForKey("MDC_MODE"));
var src=rd("build_track.js");
var build=function(){return (0,eval)(src+"\n;buildMdc();");};
(0,eval)(rd("tools/check_route.js"));
var truth=JSON.parse(rd("notes/gate_truth.json")),plan=JSON.parse(rd("notes/plan.json")),pilot=JSON.parse(rd("ghosts/miquel.passes.json"));
var res=(mode==="--selftest"||mode==="--selftest2")?selfTestMdc(build,truth,plan,pilot,mode==="--selftest2"):(mode==="--lap1")?checkMdc(build(),truth,plan):checkMdcLaps(build(),truth,plan,pilot);
res.lines.join("\n");
' 2>&1)
echo "$OUT"
case "$MODE" in
  --lap1) case "$OUT" in *"ROUTE CLEAR: "*) exit 0;; *) exit 1;; esac;;
  *) case "$OUT" in *"TWO LAPS CLEAR: "*|*"SELF-TEST PASSED"*) exit 0;; *) exit 1;; esac;;
esac
