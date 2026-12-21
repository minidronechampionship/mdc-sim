#!/bin/sh
# Checks the generated track and its racing line against notes/gate_truth.json and notes/plan.json.
# The checks themselves are in tools/check_route.js (see its header for the full list): clearance of the flythrough
# spline from every solid (blocks, slabs, stair steps, table tops and legs, chairs, Christmas tree, poles, every gate
# frame incl. arch and both levels of the doubleStack, hall shell), gate centres, directions, audited times, pole
# sides, speed, and the sequence against the audit one to one (count, order, kind, colour, level, floor).
#   tools/check_route.sh             check the track; exit status 1 when anything fails
#   tools/check_route.sh --selftest  inject faults one at a time and show that each is reported (cannot pass vacuously)
cd "$(dirname "$0")/.."
MODE="${1:-check}"
OUT=$(MDC_MODE="$MODE" osascript -l JavaScript -e '
ObjC.import("Foundation"); ObjC.import("stdlib");
function rd(p){return ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(p,$.NSUTF8StringEncoding,null));}
var mode=ObjC.unwrap($.NSProcessInfo.processInfo.environment.objectForKey("MDC_MODE"));
var src=rd("build_track.js");
var build=function(){return (0,eval)(src+"\n;buildMdc();");};
(0,eval)(rd("tools/check_route.js"));
var truth=JSON.parse(rd("notes/gate_truth.json")),plan=JSON.parse(rd("notes/plan.json"));
var res=(mode==="--selftest")?selfTestMdc(build,truth,plan):checkMdc(build(),truth,plan);
res.lines.join("\n");
' 2>&1)
echo "$OUT"
case "$OUT" in *"ROUTE CLEAR: "*|*"SELF-TEST PASSED"*) exit 0;; *) exit 1;; esac
