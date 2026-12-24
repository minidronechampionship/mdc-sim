#!/bin/bash
# Builds the Rounds replay data of the MDC track (rounds/mdc26/): every heat of the real race with each pilot's
# FPVScores times, the time each pilot passed each gate as read from the live stream, and the two reference laps
# they are flown along. The work is in tools/make_rounds.py; how the
# data flows and how to refine one pilot's ghost from a DVR is in tools/ROUNDS.md.
#   tools/make_rounds.sh --data <dir> --gates <dir>   write rounds/mdc26/ (index, gates, shapes, own/), print the report
#   tools/make_rounds.sh ... --check   compare what is on disk with what the sources give; writes nothing
#   tools/make_rounds.sh --gates <dir>           where the gate readings are (h<H>r<R>.json; not in the repository)
#   tools/make_rounds.sh --no-gates              the older set, from FPVScores lap times alone
#   tools/make_rounds.sh --data <dir>            where the cached FPVScores pages are (they are not in the repository)
#   tools/make_rounds.sh --classes "Round 1,..."  which classes go in; default: the three race classes (18 races)
#   tools/make_rounds.sh --heats <heats.json>    ANOTHER EVENT, lap times only: writes rounds/<set>/ of the set the
#                                                heats name, from the track document that names it (--track to say
#                                                which; --check as above). Does not touch rounds/mdc26/.
# Needs python3 only. No network: it reads the cached FPVScores pages under <data>/fpvscores_2026/raw/.
# Run node tools/regenerar.cjs first when the track or the reference ghost changed.
# This file is part of the MDC edition of WebFPV (GPLv3 or later).
set -euo pipefail
cd "$(dirname "$0")/.."
exec python3 tools/make_rounds.py "$@"
