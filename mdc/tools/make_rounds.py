#!/usr/bin/env python3
"""Builds the "Rounds" data of the MDC track: every heat of the real race, one ghost recipe per pilot.

  tools/make_rounds.sh            write rounds/mdc26/index.json and rounds/mdc26/shapes.json, print the report
  tools/make_rounds.sh --check    build in memory, compare with what is on disk, write nothing (exit 1 on a difference)
  --data <dir>                    where the cached sources are (default: data/ beside tools/; also MDC_ROUNDS_DATA).
                                  They are NOT in the repository: they are FPVScores' own pages, kept by whoever
                                  builds the set (tools/ROUNDS.md, "Where the sources are").
  --gates <dir>                   where the gate-by-gate readings of the live stream are (also MDC_ROUNDS_GATES):
                                  one h<H>r<R>.json per heat, private like --data. Needed: without it the builder
                                  stops, unless --no-gates asks for the older set (FPVScores lap times only, the
                                  reference line at one constant speed per lap).
  --classes "<a>,<b>,..."         the FPVScores classes that go into the set, in menu order. Default: the three
                                  race classes, "Round 1,Round 2,Final Round" (18 two-lap races). Qualifying and
                                  training ("Quali", "Trainnings") are left out on the pilot's word; naming them
                                  here brings them back as timed sessions.
  --heats <heats.json>            ANOTHER EVENT, lap times only: writes rounds/<set>/index.json and shapes.json from
                                  the cleaned official heats of an event that has no stream (see "Lap-time-only
                                  sets" in tools/ROUNDS.md). Nothing above applies and rounds/mdc26/ is not touched.
                                  --track <doc.json> names the track document; without it, the one in mdc/ whose
                                  `rounds` field is that set. --check compares with the disk as above.

Reads (no network, standard library only), under the data directory:
  fpvscores_2026/raw/round_h<H>_r<R>.json        FPVScores event HBHZG6pplU, as cached by the stream study
  fpvscores_2026/rounds.json                     the class of each heat
  stream/index.json                              the start moment of each run in the live stream
and in the repository (mdc/):
  mdc-2026-final-manresa.json                    the pads and the scored sequence
  rounds/mdc26/overrides.json                    optional: pilot-heats that have a ghost of their own (see tools/ROUNDS.md)

What a ghost is here: a RECIPE, not a recording. With --gates every pilot has the moment of each of the 35
stations of each lap, read from the live stream and put on the race clock (tools/rounds_gates.py), with the
crashes, stops, restarts and re-flown gates between them; the line itself is the reference pilot's. The sim
joins those moments when a heat is opened (src/game/rounds.js). With --no-gates only the holeshot and the lap
times are known (FPVScores) and each lap is the reference line at one constant speed. See tools/ROUNDS.md.

This file is part of the MDC edition of WebFPV (GPLv3 or later).
"""
import base64
import hashlib
import json
import math
import os
import re
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rounds_gates  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SET = 'mdc26'
OUT = os.path.join(ROOT, 'rounds', SET)


def arg(name, default):
    if name in sys.argv and sys.argv.index(name) + 1 < len(sys.argv):
        return sys.argv[sys.argv.index(name) + 1]
    return default


DATA = os.path.abspath(arg('--data', os.environ.get('MDC_ROUNDS_DATA') or os.path.join(ROOT, 'data')))
RAW = os.path.join(DATA, 'fpvscores_2026', 'raw')
GATES = arg('--gates', os.environ.get('MDC_ROUNDS_GATES') or '')
GATES = os.path.abspath(GATES) if GATES and '--no-gates' not in sys.argv else ''
EVENT_URL = 'https://fpvscores.com/events/HBHZG6pplU'
STREAM_URL = 'https://www.youtube.com/watch?v=fe-AOyuGzFY'

# A full lap of this track. The fastest lap of the whole event is 30.384 s; anything under 25 s between two
# crossings of the timing gate is not a lap (a re-trigger of the gate, a turn-back, a cut). Over 600 s is a
# placeholder typed in by the race director (FPVScores shows 9997.113 s), not a time.
MIN_LAP_MS = 25000
MAX_LAP_MS = 600000
# The pad-to-gate leg is stretched to the pilot's holeshot up to this; a longer one waits on the pad first.
RACE_CLASSES = ('Round 1', 'Round 2', 'Final Round')
# The classes that go into the set, in menu order (--classes). The default is the pilot's scope: the official
# races only, no qualifying and no training.
CLASSES = tuple(c.strip() for c in arg('--classes', ','.join(RACE_CLASSES)).split(',') if c.strip())
CLASS_ORDER = CLASSES
RACE_LAPS = 2
# The reference shapes ARE this pilot's own two laps (the track ghost, from his onboard video of B Round 2): in
# his other heats he flies his own line, retimed to that heat's gate readings.
OWN_SHAPE = ('nukel',)
# One colour per seat (DRONE 1, 2, 3 of the stream = timer nodes 0, 1, 2). The colours are ours, not the race's.
SEAT_COLORS = ['#ff7a6b', '#ffd36b', '#6bc8ff']
NAME_OK = re.compile(r'^[A-Za-z0-9 ._-]{1,24}$')
PROVENANCE = "lap times: FPVScores; line: reference pilot's line retimed (not this pilot's real line)"
PROVENANCE_GATES = ("gate times: read from the live stream, on the race clock of FPVScores; "
                    "line: reference pilot's line (not this pilot's real line)")


def rj(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def ghost_header(b64):
    raw = base64.b64decode(b64)
    if raw[:8] != b'FPVGHST1':
        raise SystemExit('shape is not an FPVGHST1 ghost')
    version, rate, count, dur, nsplit, _ = struct.unpack_from('<6I', raw, 8)
    splits = list(struct.unpack_from('<%dI' % nsplit, raw, 32))
    return {'rateHz': rate, 'count': count, 'durationMs': dur, 'splits': splits, 'bytes': len(raw),
            'sha256': hashlib.sha256(raw).hexdigest()}


def shown_ms(l):
    """One FPVScores entry in ms, as FPVScores SHOWS it. The cached entry carries the time twice: an integer
    (the timer's value cut to whole ms) and the text on the page (rounded, so often 1 ms more). The page's is
    taken, so a lap here reads as it does there; the integer when the text does not parse or disagrees."""
    cut = int(round(float(l['slap_laptime'])))
    m = re.match(r'^(\d+):(\d\d)\.(\d{3})$', str(l.get('slap_laptime_formatted') or ''))
    if m:
        ms = (int(m.group(1)) * 60 + int(m.group(2))) * 1000 + int(m.group(3))
        if 0 <= ms - cut <= 1:
            return ms
    return cut


# Things known about single entries that the numbers alone do not say. Keyed '<heat id>:<name>'; each is added to
# that seat's flags, so the menu shows it on the pilot's row. Where each comes from is in tools/ROUNDS.md.
# Every flag is written in English and said in Spanish and Catalan by src/mdc/rondas.js (AVISOS), which recognises
# each sentence: a new or reworded flag needs its line there, or it shows in English.
REMARKS = {
    'h20r1:Tuckie': 'the screen on the day showed this pilot P3 with 1 lap; FPVScores and the gate readings '
                    'from the stream have 2 laps and P2',
    'h3r1:Ixaaqui': 'doubtful entry on FPVScores: the start time equals another pilot\'s lap in this heat and the '
                    'lap is faster than the fastest lap of the day; flown as published',
}


def clean_name(s):
    s = (s or '').strip()
    s = ''.join(c if re.match(r'[A-Za-z0-9 ._-]', c) else '' for c in s)[:24].strip()
    return s


def build():
    notes = []
    doc = rj(os.path.join(ROOT, 'mdc-2026-final-manresa.json'))
    # The first pilot of ghosts/index.json, from the generated file: the track document itself may not carry the
    # ghosts ("inTrack": false).
    first = rj(os.path.join(ROOT, 'ghosts', 'index.json'))['pilots'][0]
    made = rj(os.path.join(ROOT, 'ghosts', first + '.ghost.json'))
    ref = {'name': made['name'], 'note': made['note'], 'laps': [lap['ghost'] for lap in made['laps']]}
    if len(ref['laps']) < 2:
        raise SystemExit('the track document has no two-lap reference ghost')
    l1, l2 = ghost_header(ref['laps'][0]), ghost_header(ref['laps'][1])
    n_seq = len(doc['sequence'])
    for h in (l1, l2):
        if len(h['splits']) != n_seq or h['splits'][-1] != h['durationMs']:
            raise SystemExit('a reference lap does not carry one split per scored item with the finish last')

    # The pads, in the sim's scene frame (notes/CONTRACT.md 9: x = (x - W/2) K, y = z K, z = -(y - D/2) K).
    K = 3.428853754940711
    W, D = doc['field']['width'], doc['field']['depth']
    pads_el = [e for e in doc['elements'] if e['type'] == 'startPads']
    route = rj(os.path.join(ROOT, 'tools', 'route2.json'))
    px, py = route[0][0], route[0][1]  # where the reference line leaves the pad
    # Height of a craft standing on the raised pad: the pad's top plus the whoop's underside (0.033 m), which is
    # where the sim seats the player's own craft (checked in the sim: 13.142 scene metres).
    pz = (pads_el[0]['position']['z'] if pads_el else route[0][2] - 0.2) + 0.033
    spacing = pads_el[0]['dims']['spacing'] if pads_el else 0.3
    pads = []
    for i in (-1, 0, 1):
        y = py + i * spacing
        pads.append([round((px - W / 2) * K, 4), round(pz * K, 4), round(-(y - D / 2) * K, 4)])
    shapes = {
        '_about': 'Shapes for the Rounds replay of %s (tools/make_rounds.py). l1, l2: the reference pilot\'s lap 1 '
                  '(standing start) and lap 2 (flying), the same bytes as the track document\'s first ghost. '
                  'pads: where the three seats sit before the start, scene metres.' % doc['id'],
        'track': doc['id'],
        'l1': ref['laps'][0],
        'l2': ref['laps'][1],
        'ref': {'l1Ms': l1['durationMs'], 'l2Ms': l2['durationMs'], 'splits': n_seq},
        'pads': pads,
        'padStep': round(spacing * K, 4),
    }

    stream = rj(os.path.join(DATA, 'stream', 'index.json'))['videos']['stream_2026']
    runs = {}
    for r in stream['runs']:
        if r.get('fpvscores_round'):
            runs[(r['fpvscores_heat_id'], r['fpvscores_round'])] = r
    listing = rj(os.path.join(DATA, 'fpvscores_2026', 'rounds.json'))['rounds']
    class_of = {(r['heat_id'], r['round']): r['class'] for r in listing}
    rounds_in_heat = {}
    for r in listing:
        if r['pilots']:
            rounds_in_heat[r['heat_id']] = rounds_in_heat.get(r['heat_id'], 0) + 1

    overrides = {}
    op = os.path.join(OUT, 'overrides.json')
    if os.path.exists(op):
        overrides = {k: v for k, v in rj(op).items() if not k.startswith('_')}

    pilots = {}
    heats = []
    files = {}
    gates_out = {}
    report = []
    course = rounds_gates.Course(ref['laps'][0], ref['laps'][1], K) if GATES else None
    used_remarks = set()
    stats = {'laps': 0, 'skips': 0, 'placeholders': 0, 'ghosts': 0, 'noLap': 0}
    left_out = set()
    for (hid, rnd) in sorted(class_of):
        if class_of[(hid, rnd)] not in CLASSES:
            left_out.add('h%dr%d' % (hid, rnd))
            continue
        path = os.path.join(RAW, 'round_h%d_r%d.json' % (hid, rnd))
        if not os.path.exists(path):
            continue
        raw = rj(path)
        if not raw.get('pilots'):
            continue
        cls = class_of[(hid, rnd)]
        kind = 'race' if cls in RACE_CLASSES else 'timed'
        board = raw.get('leaderboard') or {}
        gate_file = None
        if GATES:
            gp_path = os.path.join(GATES, 'h%dr%d.json' % (hid, rnd))
            if not os.path.exists(gp_path):
                raise SystemExit('no gate readings for heat h%dr%d at %s' % (hid, rnd, gp_path))
            gate_file = rj(gp_path)
        primary = (board.get('meta') or {}).get('primary') or 'race_time'
        rows = {int(x['srl_rh_pilot_id']): x for x in board.get(primary, [])}
        run = runs.get((hid, rnd))
        seats = []
        for p in raw['pilots']:
            rh = int(p['slap_pilot_id'])
            shown = p.get('spilot_callsign') or p.get('spilot_name') or ('Pilot %d' % rh)
            name = clean_name(shown) or ('Pilot %d' % rh)
            if not NAME_OK.match(name):
                raise SystemExit('name not usable: %r' % shown)
            pid = 'p%d' % rh
            if pid in pilots and pilots[pid]['name'] != name:
                notes.append('heat %d round %d: %s is also shown as %s' % (hid, rnd, pilots[pid]['name'], name))
            pilots.setdefault(pid, {'id': pid, 'name': name})
            row = rows.get(rh, {})
            entries = sorted(p['laps'], key=lambda l: l['slap_number'])
            start = [l for l in entries if l['slap_entry'] == 1]
            flags = []
            holeshot = shown_ms(start[0]) if start else None
            if holeshot is None:
                flags.append('no start entry on FPVScores: holeshot estimated')
            elif holeshot <= 0:
                flags.append('start entry of 0 s on FPVScores (typed in): holeshot estimated')
                holeshot = None
            laps = []
            for l in entries:
                if l['slap_entry'] == 1:
                    continue
                ms = shown_ms(l)
                if ms > MAX_LAP_MS:
                    stats['placeholders'] += 1
                    flags.append('FPVScores shows a placeholder of %.3f s, not a time: left out' % (ms / 1000))
                    break
                if ms < MIN_LAP_MS:
                    stats['skips'] += 1
                    laps.append({'ms': ms, 'skip': True})
                else:
                    stats['laps'] += 1
                    laps.append({'ms': ms})
            full = [l['ms'] for l in laps if not l.get('skip')]
            # Every crossing of the timing gate FPVScores has, seconds from the start signal, short ones included.
            fpv_cross = [None if holeshot is None else holeshot / 1000.0]
            for l in laps:
                fpv_cross.append(None if fpv_cross[-1] is None else fpv_cross[-1] + l['ms'] / 1000.0)
            key = 'h%dr%d:%s' % (hid, rnd, name)
            gated = bool(gate_file) and key not in overrides
            if any(l.get('skip') for l in laps):
                short = sum(1 for l in laps if l.get('skip'))
                flags.append(('%d crossing%s under %d s apart on FPVScores: %s of this track (the stream shows one pass of the gate)'
                              if gated else
                              '%d crossing%s under %d s apart on FPVScores: %s of this track, waited out at the gate')
                             % (short, '' if short == 1 else 's', MIN_LAP_MS // 1000, 'not a lap' if short == 1 else 'not laps'))
            while laps and laps[-1].get('skip'):
                laps.pop()  # nothing follows them: nothing to wait for
            if any(ms % 1000 == 0 for ms in full):
                flags.append('a lap of a whole number of seconds: probably typed in by hand')
            if kind == 'race' and len(full) > RACE_LAPS:
                flags.append('more than %d laps recorded' % RACE_LAPS)
            if kind == 'race':
                end = 'finished' if len(full) >= RACE_LAPS else ('dnf' if (start or full) else 'dns')
            else:
                end = 'timed' if full else 'nolap'
            if not full:
                stats['noLap'] += 1
            seat = {
                'pilot': pid,
                'seat': int(row['srl_node']) if 'srl_node' in row else None,
                'pos': int(row['srl_position']) if 'srl_position' in row else None,
                'holeshotMs': holeshot,
                'laps': laps,
                'end': end,
            }
            if full and (start or kind == 'race'):
                seat['totalMs'] = (holeshot or 0) + sum(l['ms'] for l in laps)
                # FPVScores' own total (it adds the timer's unrounded values), where it is the same flight: every
                # entry kept, and within 2 ms of the sum of the laps as shown.
                try:
                    board_total = float(row.get('srl_total_time_raw'))
                except (TypeError, ValueError):
                    board_total = None
                if board_total is not None and len(laps) == len(entries) - len(start) and abs(board_total - seat['totalMs']) <= 2:
                    seat['totalMs'] = int(round(board_total))
            if full:
                seat['bestMs'] = min(full)
            if flags:
                seat['flags'] = flags
            if key in REMARKS:
                flags.append(REMARKS[key])
                seat['flags'] = flags
                used_remarks.add(key)
            if key in overrides:
                src = os.path.join(ROOT, overrides[key])
                own = rj(src)
                own_ms = [l['durationMs'] for l in own['laps']]
                if len(own_ms) != len(full):
                    raise SystemExit('%s: the ghost has %d laps, FPVScores %d' % (key, len(own_ms), len(full)))
                for a, b in zip(own_ms, full):
                    if abs(a - b) > 500:
                        raise SystemExit('%s: ghost lap %d ms against FPVScores %d ms: not the same flight?' % (key, a, b))
                rel = 'own/h%dr%d.%s.json' % (hid, rnd, re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-'))
                files[rel] = json.dumps({'name': name, 'track': doc['id'], 'source': os.path.basename(overrides[key]),
                                         'laps': [{'durationMs': l['durationMs'], 'ghost': l['ghost']} for l in own['laps']]})
                seat['own'] = rel
                seat['ownMs'] = own_ms
                notes.append('%s: own line from %s (laps %s against FPVScores %s)' % (key, overrides[key], own_ms, full))
            if gated:
                gp = [g for g in gate_file['pilots'] if g['callsign'].lower() == name.lower()]
                if len(gp) != 1:
                    raise SystemExit('%s: not in the gate readings of this heat' % key)
                apply_gates(course, 'h%dr%d' % (hid, rnd), pid, name, seat, gp[0], fpv_cross, holeshot, full, gates_out, report)
            elif key in overrides:
                seat['x'] = [seat['holeshotMs'] or 0]
                for l in laps:
                    seat['x'].append(seat['x'][-1] + l['ms'])
                # Su adelanto respecto a la imagen del directo, como el de los demas (rounds_gates.py, 'shown'):
                # las horas de puerta de su propia linea, cada vuelta en el tiempo de FPVScores, menos las lecturas.
                gp = [g for g in gate_file['pilots'] if g['callsign'].lower() == name.lower()] if gate_file else []
                if len(gp) == 1:
                    diffs = []
                    for n, lap in enumerate(gp[0]['laps'][:len(own['laps'])]):
                        head = ghost_header(own['laps'][n]['ghost'])
                        if n + 1 >= len(seat['x']) or len(head['splits']) != len(lap['passes']) + 1:
                            continue
                        stretch = (seat['x'][n + 1] - seat['x'][n]) / head['durationMs']
                        for k, pss in enumerate(lap['passes']):
                            if pss['tS'] is not None:
                                diffs.append(seat['x'][n] + head['splits'][k] * stretch - pss['tS'] * 1000)
                    if diffs:
                        diffs.sort()
                        seat['ld'] = int(round((diffs[(len(diffs) - 1) // 2] + diffs[len(diffs) // 2]) / 2))
            seats.append(seat)
            stats['ghosts'] += 1 if (full or start) else 0
        # Seats: DRONE 1, 2, 3 = timer nodes 0, 1, 2. A pilot without a board row takes a free one.
        used = {s['seat'] for s in seats if s['seat'] is not None}
        for s in seats:
            if s['seat'] is None:
                s['seat'] = min(i for i in range(8) if i not in used)
                used.add(s['seat'])
        seats.sort(key=lambda s: (s['pos'] is None, s['pos'] or 0, s['seat']))
        if kind == 'race':
            # FPVScores' order must be: more laps first, then the lower total from the start signal. With the
            # gate readings a pilot who did not finish is placed by how many stations he passed.
            mine = sorted(seats, key=lambda s: (-min(RACE_LAPS, sum(1 for l in s['laps'] if not l.get('skip'))),
                                                s.get('totalMs') or 0, -s.pop('_passed', 0)))
            for i, s in enumerate(mine):
                s['rank'] = i + 1
                if s['pos'] is not None and s['pos'] != s['rank']:
                    s.setdefault('flags', []).append(
                        ('FPVScores lists this pilot P%d; the order here follows the gate readings from the stream' if gate_file else
                         'FPVScores lists this pilot P%d: it counts gate crossings that are not laps') % s['pos'])
            if [s['pilot'] for s in mine] != [s['pilot'] for s in seats]:
                seats.sort(key=lambda s: s['rank'])
                notes.append('heat %d (%s): FPVScores positions are not laps-then-time: %s' % (
                    hid, raw['info']['heat_name'], ', '.join('%s P%s' % (pilots[s['pilot']]['name'], s['pos']) for s in seats)))
        for s in seats:
            s.setdefault('rank', s['pos'])
        heat = {
            'id': 'h%dr%d' % (hid, rnd),
            'class': cls,
            'kind': kind,
            'name': raw['info']['heat_name'],
            'round': rnd,
            'rounds': rounds_in_heat.get(hid, 1),
            'board': primary,
            'seats': seats,
        }
        if run:
            heat['stream'] = {'run': run['n'], 'startS': run['start_s'], 'at': run['start_hms'],
                              'clockStopS': run.get('clock_stop_s')}
            # The stream tiles name the seats; they must agree with the timer nodes.
            tiles = [run['tiles'].get(k) for k in sorted(run['tiles'])]
            for s in seats:
                nm = pilots[s['pilot']]['name']
                at = [i for i, t in enumerate(tiles) if t and t.lower() == nm.lower()]
                if at and at[0] != s['seat']:
                    notes.append('heat %d: %s is tile %d in the stream but node %d on FPVScores' % (hid, nm, at[0] + 1, s['seat']))
        heats.append(heat)

    for key in REMARKS:
        if key not in used_remarks and key.split(':')[0] not in left_out:
            raise SystemExit('a remark names %s, which is not a pilot of a heat' % key)
    heats.sort(key=lambda h: (CLASS_ORDER.index(h['class']), int(re.match(r'h(\d+)', h['id']).group(1)), h['round']))
    classes = []
    for c in CLASS_ORDER:
        hs = [h for h in heats if h['class'] == c]
        if hs:
            classes.append({'name': c, 'kind': hs[0]['kind'], 'heats': len(hs),
                            'inStream': sum(1 for h in hs if 'stream' in h)})
    index = {
        '_about': 'Rounds replay data for track %s: the heats of the real race with each pilot\'s times at the timing gate. Written by '
                  'tools/make_rounds.py; see tools/ROUNDS.md. Times in ms. holeshotMs = start signal to the first '
                  'crossing of the timing gate; laps = the intervals between crossings after it, in order '
                  '(skip: under %d s, not a lap). pos, laps and holeshot are FPVScores\'; seat is the timer node '
                  '(0, 1, 2 = DRONE 1, 2, 3 of the stream); rank is the order shown in the sim: in a race, full laps completed '
                  'then the time from the start signal (pos where FPVScores agrees), in a timed session FPVScores\' own.' % (doc['id'], MIN_LAP_MS // 1000),
        'set': SET,
        'track': doc['id'],
        'event': 'MiniDrone Championship - Round 4, Biblioteca UPC Manresa, 12 Dec 2026',
        'raceLaps': RACE_LAPS,
        'minLapMs': MIN_LAP_MS,
        'source': {'times': EVENT_URL, 'stream': STREAM_URL},
        'provenance': PROVENANCE_GATES if GATES else PROVENANCE,
        'seatColors': SEAT_COLORS,
        'classes': classes,
        'pilots': sorted(pilots.values(), key=lambda p: p['name'].lower()),
        'heats': heats,
    }
    if GATES:
        index['gates'] = 'gates.json'
        index['_about'] += (' With gates: holeshotMs and laps are the crossings of the timing gate on the race clock (x, '
                            'ms from the start signal; xs says per crossing f = FPVScores, t = read from the stream), fpv '
                            'keeps FPVScores\' own where they differ, ld is how far (ms) this pilot\'s times here run behind '
                            'his picture in the stream (the median of time here minus the reading; add it to the stream\'s '
                            'clock to compare), ev counts what the stream reading holds (down, bump, '
                            'off, again, loss), q the gate times read tight, normal, loose and inferred.')
        files['gates.json'] = json.dumps({
            '_about': 'Gate times and motion of every pilot of the Rounds replay of %s (tools/make_rounds.py, '
                      'tools/rounds_gates.py; see tools/ROUNDS.md). Keyed <heat>:<pilot>. g: per lap, the race clock '
                      '(ms from the start signal) at each of the %d stations, null where it was not passed. c: per lap, '
                      'how each of those was read, a letter a station (t tight, n normal, l loose, i inferred, '
                      '- not passed). k: the '
                      'knots of the motion, flat triples [ms, place, flag]: place is the moment of the reference lap '
                      'at which the reference was there (lap 2 after lap 1; negative: on the way from the pad, '
                      '-1000 = on it), flag 1 = down on the floor from here, 2 = off the line (place not read), '
                      '4 = held in the air. dim: stretches without video. miss: passed beside a gate at that moment, '
                      'on that side (L, R, O over, U under, ? not read).' % (doc['id'], rounds_gates.STATIONS),
            'track': doc['id'], 'set': SET, 'stations': rounds_gates.STATIONS, 'scale': K,
            'seats': gates_out,
        }, ensure_ascii=True, separators=(',', ':'))
    files['index.json'] = json.dumps(index, ensure_ascii=True, separators=(',', ':'))
    files['shapes.json'] = json.dumps(shapes, ensure_ascii=True, separators=(',', ':'))
    notes += report
    return index, shapes, files, notes, stats, (l1, l2)


def apply_gates(course, heat_id, pid, name, seat, gp, fpv_cross, holeshot, full, gates_out, report):
    """Puts the gate readings of one pilot in one heat into the seat: crossings on the race clock, laps, end,
    remarks, and the table and motion that go to gates.json."""
    g = rounds_gates.gates_for(course, heat_id, gp, fpv_cross)
    x = g['cross']
    flags = [f for f in seat.get('flags', [])]
    # medio arriba, como el simulador
    sec = lambda ms: ('-' if ms < 0 else '') + '%d.%02d' % divmod((abs(int(round(ms))) + 5) // 10, 100)
    if g['src'][0] == 't':
        if x[0] < 0:
            flags.append('through the start gate %s s before the start signal (read from the stream); the race timer has a holeshot of %s s'
                         % (sec(-x[0]), sec(holeshot) if holeshot is not None else '?'))
        elif holeshot is not None:
            # La vuelta 1 se cuenta desde ese paso: tampoco es la de FPVScores, y se dice.
            if len(x) > 1 and full and g['src'][1] == 'f':
                flags.append('holeshot of %s s read from the stream; the race timer has %s s, so lap 1 is %s s here and %s s there'
                             % (sec(x[0]), sec(holeshot), sec(x[1] - x[0]), sec(full[0])))
            else:
                flags.append('holeshot of %s s read from the stream; the race timer has %s s' % (sec(x[0]), sec(holeshot)))
    elif holeshot is not None:
        gap = gp['holeshotS'] - g['door'] + g['lead'] - holeshot / 1000.0
        if abs(gap) > rounds_gates.AGREE_S:
            report.append('START %s %s: the start is FPVScores\' (%s s); the reading with his lead says %s s, %.2f s apart. '
                          'Not in START_FROM_TILE (rounds_gates.py), so the timer is followed'
                          % (heat_id, name, sec(holeshot), sec(holeshot + gap * 1000), abs(gap)))
    for n in range(1, len(x)):
        if g['src'][n] == 't':
            theirs = full[n - 1] if n - 1 < len(full) else None
            flags.append(('lap %d is %s s by the gate in the stream; the race timer has %s s' % (n, sec(x[n] - x[n - 1]), sec(theirs)))
                         if theirs is not None else
                         ('lap %d of %s s is read from the stream; the race timer has no such lap' % (n, sec(x[n] - x[n - 1]))))
    for lap, k in g['notpassed']:
        flags.append('lap %d: passed beside gate %d and did not fly it again (read from the stream)' % (lap, k))
    if not g['finished']:
        flags.append('did not finish: down in lap %d after %d of %d gates'
                     % (g['done'] + 1, g['passed'][g['done']] if g['done'] < len(g['passed']) else 0, rounds_gates.STATIONS))
    laps = [{'ms': b - a} for a, b in zip(x, x[1:])]
    seat['holeshotMs'] = x[0]
    seat['laps'] = laps
    seat['end'] = 'finished' if g['finished'] else 'dnf'
    seat['x'] = x
    seat['xs'] = g['src']
    seat.pop('totalMs', None)
    seat.pop('bestMs', None)
    if g['finished']:
        seat['totalMs'] = x[-1]
    if laps:
        seat['bestMs'] = min(l['ms'] for l in laps)
    theirs = {'holeshotMs': holeshot, 'laps': full}
    if theirs != {'holeshotMs': x[0], 'laps': [l['ms'] for l in laps]}:
        seat['fpv'] = theirs
    seat['ev'] = [g['counts'][k] for k in ('down', 'bump', 'off', 'again', 'loss')]
    seat['q'] = g['quality']
    seat['ld'] = int(round(g['shown'] * 1000))
    seat['line'] = 'own' if name in OWN_SHAPE else 'ref'
    seat['_passed'] = sum(g['passed'])
    if flags:
        seat['flags'] = flags
    else:
        seat.pop('flags', None)
    gates_out['%s:%s' % (heat_id, pid)] = g['file']
    report.append('GATES %s %-13s lead %.2f%s  behind the picture %.2f  crossings %s  laps %d%s  down %d bump %d off %d again %d loss %d  conf t/n/l/i %s  '
                  'pace x%.2f  spread %d (max %.3f s)' % (
                      heat_id, name, g['lead'], (' door -%.2f' % g['door']) if g['door'] else '', g['shown'],
                      ' '.join('%s%s' % (sec(v), s) for v, s in zip(x, g['src'])), g['done'], '' if g['finished'] else ' DNF',
                      *[g['counts'][k] for k in ('down', 'bump', 'off', 'again', 'loss')],
                      '/'.join(str(v) for v in g['quality']), g['pace'], g['reg'][0], g['reg'][1]))


# ---------------------------------------------------------------------------------------------------------------
# Another event, lap times only (--heats). The events without a stream: of each pilot only the holeshot and the lap
# times are known (FPVScores). The heats arrive already cleaned, in the shape of index.json, in a private file made
# from FPVScores' public pages by whoever builds the set; here they are checked against what the sim will accept
# (src/game/rounds.js, readRoundsIndex, drops silently what does not fit: this stops instead), cut down to what the
# menu shows, and given their shapes: the two reference laps of the track document and its three pads.

# What the reference line of each set is, for its provenance line. One not listed gets the plain sentence.
LAP_SET_LINES = {
    'mdc26r1': 'a drawn reference line at the pace of real laps, gate order unconfirmed',
    'mdc26r2': 'a drawn reference line at the pace of real laps',
    'mdc26r3': "a drawn reference line timed at one pilot's gate passes in his onboard video",
}
SET_OK = re.compile(r'^[a-z0-9-]{1,24}$')
HEAT_OK = re.compile(r'^[a-z0-9]{1,16}$')
ENDS = ('finished', 'dnf', 'dns')
SEAT_KEYS = ('pilot', 'seat', 'pos', 'holeshotMs', 'laps', 'end', 'totalMs', 'bestMs', 'flags', 'rank')
K_SCENE = 3.428853754940711  # document metres to scene metres (notes/CONTRACT.md, 9)
PAD_REST = 0.033             # from the pad's top to where the sim seats a whoop


def find_track(set_id):
    """The track document in mdc/ that names this rounds set."""
    found = []
    for fn in sorted(os.listdir(ROOT)):
        if fn.endswith('.json'):
            try:
                doc = rj(os.path.join(ROOT, fn))
            except ValueError:
                continue
            if isinstance(doc, dict) and doc.get('rounds') == set_id and isinstance(doc.get('elements'), list):
                found.append(fn)
    if len(found) != 1:
        raise SystemExit('%d track documents in mdc/ name the rounds set %s: give --track <doc.json>' % (len(found), set_id))
    return os.path.join(ROOT, found[0])


def build_from_heats(heats_path, track_path):
    h = rj(heats_path)
    set_id = h.get('set')
    if not isinstance(set_id, str) or not SET_OK.match(set_id):
        raise SystemExit('the heats file names no usable set')
    if set_id == SET:
        raise SystemExit('%s is the final: it is built from its own sources, not from --heats' % SET)
    doc = rj(track_path or find_track(set_id))
    if doc.get('rounds') != set_id:
        raise SystemExit('the track document %s names the rounds set %r, not %s' % (doc.get('id'), doc.get('rounds'), set_id))
    race_laps = h.get('raceLaps')
    if not isinstance(race_laps, int) or (doc.get('race') or {}).get('laps') != race_laps:
        raise SystemExit('the heats are %r lap races and the track says %r' % (race_laps, doc.get('race')))
    min_lap = h.get('minLapMs')
    if not isinstance(min_lap, int) or not 1000 <= min_lap < MAX_LAP_MS:
        raise SystemExit('the heats file gives no minimum lap')

    # Shapes: lap 1 from the stand and the flying lap, the same bytes as the track document's first ghost. A race
    # of three laps flies the flying lap twice.
    ref = (doc.get('ghosts') or [None])[0]
    if not ref or len(ref['laps']) < 2:
        raise SystemExit('the track document has no reference ghost of two laps (doc.ghosts[0])')
    l1, l2 = ghost_header(ref['laps'][0]), ghost_header(ref['laps'][1])
    n_seq = len(doc['sequence'])
    for g in (l1, l2):
        if len(g['splits']) != n_seq or g['splits'][-1] != g['durationMs']:
            raise SystemExit('a reference lap does not carry one split per scored item with the finish last')
    pads_el = [e for e in doc['elements'] if e['type'] == 'startPads']
    if len(pads_el) != 1:
        raise SystemExit('the track document has %d start pad pieces, not one' % len(pads_el))
    pad = pads_el[0]
    W, D = doc['field']['width'], doc['field']['depth']
    yaw = float(pad.get('yaw') or 0)
    spacing = pad['dims']['spacing']
    # The three stands in a row across the piece. Seat 0 (the timer's first node) is on the LEFT of a pilot looking
    # where the piece faces, as in the final, where the stream's DRONE 1 tile is that stand. Which node sat on which
    # stand at these events is not known.
    left = (-math.sin(yaw), math.cos(yaw))
    pads = []
    for i in (1, 0, -1):
        x = pad['position']['x'] + i * spacing * left[0]
        y = pad['position']['y'] + i * spacing * left[1]
        z = (pad['position'].get('z') or 0) + PAD_REST
        pads.append([round((x - W / 2) * K_SCENE, 4), round(z * K_SCENE, 4), round(-(y - D / 2) * K_SCENE, 4) + 0.0])
    line = LAP_SET_LINES.get(set_id, "the track's reference line")
    shapes = {
        '_about': 'Shapes for the Rounds replay of %s (tools/make_rounds.py --heats). l1, l2: the reference line\'s '
                  'lap 1 (standing start) and flying lap, the same bytes as the track document\'s first ghost; a race '
                  'of more than two laps flies l2 again. The line is %s: nobody\'s recorded flight. pads: where the '
                  'three seats sit before the start, scene metres.' % (doc['id'], line),
        'track': doc['id'],
        'l1': ref['laps'][0],
        'l2': ref['laps'][1],
        'ref': {'l1Ms': l1['durationMs'], 'l2Ms': l2['durationMs'], 'splits': n_seq},
        'pads': pads,
        'padStep': round(spacing * K_SCENE, 4),
    }

    # The heats, held to what the sim reads.
    bad = []
    pilots = {}
    for p in h.get('pilots') or []:
        if not isinstance(p.get('id'), str) or not isinstance(p.get('name'), str) or not NAME_OK.match(p['name']) or p['id'] in pilots:
            bad.append('pilot not usable: %r' % (p,))
            continue
        pilots[p['id']] = p['name']
    if len(set(n.lower() for n in pilots.values())) != len(pilots):
        bad.append('two pilots share a name')
    class_names = [c['name'] for c in h.get('classes') or []]
    heats = []
    seen = set()
    used = set()
    stats = {'laps': 0, 'skips': 0, 'ghosts': 0, 'noLap': 0, 'seats': 0, 'finished': 0, 'dnf': 0, 'dns': 0}
    for x in h.get('heats') or []:
        hid = x.get('id')
        if not isinstance(hid, str) or not HEAT_OK.match(hid) or hid in seen:
            bad.append('heat id not usable or repeated: %r' % (hid,))
            continue
        seen.add(hid)
        if x.get('kind') != 'race' or x.get('class') not in class_names:
            bad.append('%s: not a race of a listed class' % hid)
        seats = []
        nodes = set()
        for s in x.get('seats') or []:
            name = pilots.get(s.get('pilot'))
            who = '%s:%s' % (hid, name or s.get('pilot'))
            if name is None:
                bad.append('%s: pilot not in the list' % who)
                continue
            if s.get('seat') not in (0, 1, 2) or s['seat'] in nodes:
                bad.append('%s: seat %r is not a free one of 0, 1, 2' % (who, s.get('seat')))
            nodes.add(s.get('seat'))
            hs = s.get('holeshotMs')
            if hs is not None and not (isinstance(hs, int) and 1 <= hs <= MAX_LAP_MS):
                bad.append('%s: holeshot %r' % (who, hs))
            laps = []
            for l in s.get('laps') or []:
                ms = l.get('ms')
                if not (isinstance(ms, int) and 1 <= ms <= MAX_LAP_MS):
                    bad.append('%s: lap %r' % (who, ms))
                    continue
                skip = l.get('skip') is True
                if skip != (ms < min_lap):
                    bad.append('%s: %d ms is %s but the minimum lap is %d ms' % (who, ms, 'a skip' if skip else 'a lap', min_lap))
                laps.append({'ms': ms, 'skip': True} if skip else {'ms': ms})
            if laps and laps[-1].get('skip'):
                bad.append('%s: ends in a crossing that is not a lap (nothing to wait for)' % who)
            full = [l['ms'] for l in laps if not l.get('skip')]
            end = s.get('end')
            want = 'finished' if len(full) >= race_laps else ('dnf' if (hs is not None or full) else 'dns')
            if end not in ENDS or end != want:
                bad.append('%s: end %r with %d of %d laps (expected %s)' % (who, end, len(full), race_laps, want))
            if len(full) > race_laps:
                bad.append('%s: %d laps in a %d lap race' % (who, len(full), race_laps))
            seat = {'pilot': s['pilot'], 'seat': s.get('seat'), 'pos': s.get('pos'), 'holeshotMs': hs, 'laps': laps, 'end': end}
            if full:
                # The total is FPVScores' own where it is this flight (it adds the timer's unrounded values, so it
                # can be 1 or 2 ms off the sum of the laps as shown), as in the final's set.
                summed = (hs or 0) + sum(l['ms'] for l in laps)
                seat['totalMs'] = s.get('totalMs')
                seat['bestMs'] = min(full)
                if not isinstance(seat['totalMs'], int) or abs(seat['totalMs'] - summed) > 2 or s.get('bestMs') != seat['bestMs']:
                    bad.append('%s: total %r against %d from the laps, or the best lap is not theirs' % (who, s.get('totalMs'), summed))
            flags = [f for f in (s.get('flags') or []) if isinstance(f, str) and f]
            if len(flags) > 6 or any(len(f) > 280 for f in flags):
                bad.append('%s: more flags, or longer, than the sim reads' % who)
            if flags:
                seat['flags'] = flags
            seat['rank'] = s.get('rank')
            seats.append(seat)
            used.add(s['pilot'])
            stats['seats'] += 1
            stats[end if end in ENDS else 'dnf'] += 1
            stats['laps'] += len(full)
            stats['skips'] += len(laps) - len(full)
            stats['ghosts'] += 0 if end == 'dns' else 1
            stats['noLap'] += 0 if full else 1
        if not 1 <= len(seats) <= 3:
            bad.append('%s: %d seats (the pads and the menu take one to three)' % (hid, len(seats)))
        # The order shown: full laps, then the time from the start signal; the file's own order between seats
        # with no lap. It must be the rank the file gives.
        mine = sorted(seats, key=lambda s: (-min(race_laps, sum(1 for l in s['laps'] if not l.get('skip'))),
                                            s.get('totalMs') or 0, s['rank'] or 0))
        if [s['rank'] for s in seats] != list(range(1, len(seats) + 1)) or [s['pilot'] for s in mine] != [s['pilot'] for s in seats]:
            bad.append('%s: the seats are not in rank order (laps, then time)' % hid)
        heats.append({'id': hid, 'class': x['class'], 'kind': 'race', 'name': x.get('name') or hid,
                      'round': x.get('round') or 1, 'rounds': x.get('rounds') or 1, 'board': x.get('board') or 'race_time',
                      'seats': seats})
    if not heats or len(heats) > 96:
        bad.append('%d heats (the sim reads 1 to 96)' % len(heats))
    order = [x['class'] for x in heats]
    if any(c not in class_names for c in order) or sorted(order, key=class_names.index) != order:
        bad.append('the heats are not in the order of their classes')
    classes = [{'name': c, 'kind': 'race', 'heats': order.count(c)} for c in class_names if order.count(c)]
    event = h.get('event') or ''
    if not re.search(r'\d{1,2} [A-Z][a-z]{2} \d{4}$', event) or len(event) > 80:
        bad.append('the event name must end in its date, like "3 Oct 2026", and fit in 80 characters')
    colors = h.get('seatColors') or SEAT_COLORS
    if bad:
        raise SystemExit('the heats file does not fit:\n  ' + '\n  '.join(bad[:40]))
    index = {
        '_about': 'Rounds replay data for track %s: the official heats of the real race with each pilot\'s times at the '
                  'timing gate, and nothing else: there is no full stream of this event, so there are no gate readings '
                  'and nothing inside a lap is known. Written by tools/make_rounds.py --heats; see tools/ROUNDS.md, '
                  '"Lap-time-only sets". Times in ms. holeshotMs = start signal to the first crossing of the timing gate '
                  '(null: none usable); laps = the intervals between crossings after it, in order (skip: under %d s, '
                  'not a lap). pos, laps and holeshot are FPVScores\'; seat is the timer node (0, 1, 2); rank is the '
                  'order shown in the sim: full laps completed, then the time from the start signal.' % (doc['id'], min_lap // 1000),
        'set': set_id,
        'track': doc['id'],
        'event': event,
        'raceLaps': race_laps,
        'minLapMs': min_lap,
        'source': {'times': (h.get('source') or {}).get('times') or ''},
        'provenance': 'lap times: FPVScores; line: %s (not this pilot\'s real line)' % line,
        'seatColors': colors,
        'classes': classes,
        'pilots': sorted(({'id': k, 'name': v} for k, v in pilots.items() if k in used), key=lambda p: p['name'].lower()),
        'heats': heats,
    }
    files = {
        'index.json': json.dumps(index, ensure_ascii=True, separators=(',', ':')),
        'shapes.json': json.dumps(shapes, ensure_ascii=True, separators=(',', ':')),
    }
    return set_id, index, shapes, files, stats, (l1, l2)


def main_heats():
    check = '--check' in sys.argv
    heats_path = arg('--heats', '')
    if not heats_path or not os.path.isfile(heats_path):
        raise SystemExit('--heats <heats.json>: the cleaned heats of the event (not in the repository; tools/ROUNDS.md)')
    track = arg('--track', '')
    set_id, index, shapes, files, stats, (l1, l2) = build_from_heats(heats_path, os.path.abspath(track) if track else '')
    out = os.path.join(ROOT, 'rounds', set_id)
    names = {p['id']: p['name'] for p in index['pilots']}
    ref_ms = (l1['durationMs'], l2['durationMs'])
    lines = []
    quick = []
    cls = None
    for h in index['heats']:
        if h['class'] != cls:
            cls = h['class']
            lines.append('== %s (%d lap race) ==' % (cls, index['raceLaps']))
        lines.append('%-7s %s' % (h['id'], h['name']))
        for s in h['seats']:
            laps = ' + '.join(('(%s)' if l.get('skip') else '%s') % fmt(l['ms']) for l in s['laps']) or '-'
            lines.append('   P%d seat %d %-13s start %-7s laps %-40s %s%s' % (
                s['rank'], s['seat'] + 1, names[s['pilot']], fmt(s['holeshotMs']) if s['holeshotMs'] is not None else '?', laps,
                ('total ' + fmt(s['totalMs']) + '  ') if 'totalMs' in s else '', s['end']))
            for f in s.get('flags', []):
                lines.append('        ! ' + f)
            for i, l in enumerate([l for l in s['laps'] if not l.get('skip')]):
                k = ref_ms[min(i, 1)] / l['ms']
                if k > 1.0:
                    quick.append('%s %s lap %d: %s is the reference lap (%s) flown %.0f %% faster' % (
                        h['id'], names[s['pilot']], i + 1, fmt(l['ms']), fmt(ref_ms[min(i, 1)]), (k - 1) * 100))
    lines.append('')
    lines.append('track %s; reference shapes: lap 1 %d ms (%d samples, sha256 %s), flying lap %d ms (%d samples, sha256 %s); pads %s' % (
        index['track'], l1['durationMs'], l1['count'], l1['sha256'][:12], l2['durationMs'], l2['count'], l2['sha256'][:12], shapes['pads']))
    lines.append('%d heats (%s), %d pilots, %d seats: %d finished, %d dnf, %d dns; %d ghosts, %d full laps, %d short crossings '
                 'waited out, %d seats without a full lap' % (
                     len(index['heats']), ', '.join('%s %d' % (c['name'], c['heats']) for c in index['classes']), len(index['pilots']),
                     stats['seats'], stats['finished'], stats['dnf'], stats['dns'], stats['ghosts'], stats['laps'], stats['skips'], stats['noLap']))
    for q in quick:
        lines.append('FAST ' + q)
    bad = 0
    for rel, text in sorted(files.items()):
        path = os.path.join(out, rel)
        if check:
            old = open(path, encoding='utf-8').read() if os.path.exists(path) else None
            if old != text:
                bad += 1
                lines.append('DIFFERS from disk: rounds/%s/%s' % (set_id, rel))
        else:
            os.makedirs(out, exist_ok=True)
            if not os.path.exists(path) or open(path, encoding='utf-8').read() != text:
                with open(path, 'w', encoding='utf-8') as f:
                    f.write(text)
        lines.append('rounds/%s/%s  %d bytes' % (set_id, rel, len(text.encode('utf-8'))))
    stray = [fn for fn in (os.listdir(out) if os.path.isdir(out) else []) if fn not in files]
    if stray:
        bad += 1
        lines.append('NOT of a lap-time-only set, remove by hand: rounds/%s/%s' % (set_id, ', '.join(sorted(stray))))
    lines.append(('ROUNDS CHECK FAILED: %d problem(s)' % bad) if bad else
                 ('ROUNDS OK: %s, lap times only: %s' % (set_id, 'disk matches the heats' if check else 'written')))
    print('\n'.join(lines))
    return 1 if bad else 0


def fmt(ms):
    return '%d:%06.3f' % (ms // 60000, (ms % 60000) / 1000) if ms >= 60000 else '%.3f' % (ms / 1000)


def main():
    if '--heats' in sys.argv:
        return main_heats()
    check = '--check' in sys.argv
    if not os.path.isdir(RAW):
        raise SystemExit('the cached FPVScores pages are not at %s: give --data <dir> (tools/ROUNDS.md)' % RAW)
    if not GATES and '--no-gates' not in sys.argv:
        raise SystemExit('no gate readings: give --gates <dir> (tools/ROUNDS.md), or --no-gates to build the older set '
                         'from FPVScores lap times alone (it REPLACES the gate-by-gate set on disk)')
    if GATES and not os.path.isdir(GATES):
        raise SystemExit('the gate readings are not at %s' % GATES)
    index, shapes, files, notes, stats, (l1, l2) = build()
    names = {p['id']: p['name'] for p in index['pilots']}
    lines = []
    cls = None
    for h in index['heats']:
        if h['class'] != cls:
            cls = h['class']
            lines.append('== %s (%s) ==' % (cls, 'two-lap race' if h['kind'] == 'race' else 'timed session, every recorded lap flown'))
        st = ('stream %s' % h['stream']['at']) if 'stream' in h else 'not in the stream'
        lines.append('%-7s %-12s%s  [%s]' % (h['id'], h['name'], (' round %d' % h['round']) if h['rounds'] > 1 else '', st))
        for s in h['seats']:
            laps = ' + '.join(('(%s)' if l.get('skip') else '%s') % fmt(l['ms']) for l in s['laps']) or '-'
            lines.append('   P%s seat %d %-13s start %-7s laps %-28s %s%s%s' % (
                s['rank'] if s['rank'] is not None else '-', s['seat'] + 1, names[s['pilot']],
                fmt(s['holeshotMs']) if s['holeshotMs'] is not None else '?', laps,
                ('total ' + fmt(s['totalMs']) + '  ') if 'totalMs' in s else '', s['end'],
                ('  OWN LINE ' + s['own']) if 'own' in s else ''))
            for f in s.get('flags', []):
                lines.append('        ! ' + f)
    # Speed sanity: mean speed along the reference line (225.7 m lap 1, 220.7 m lap 2, measured from tools/route2.json).
    fast = []
    for h in index['heats']:
        for s in h['seats']:
            for i, l in enumerate([l for l in s['laps'] if not l.get('skip')]):
                v = (225.7 if i == 0 else 220.7) / (l['ms'] / 1000)
                if v > 6.5:
                    fast.append('%s %s lap %d: %s = %.1f m/s mean along the reference line' % (h['id'], names[s['pilot']], i + 1, fmt(l['ms']), v))
    lines.append('')
    lines.append('reference shapes: lap 1 %d ms (%d samples, sha256 %s), lap 2 %d ms (%d samples, sha256 %s)' % (
        l1['durationMs'], l1['count'], l1['sha256'][:12], l2['durationMs'], l2['count'], l2['sha256'][:12]))
    lines.append('%d heats (%s), %d pilots, %d pilot entries with a ghost, %d full laps, %d short crossings waited out, '
                 '%d placeholder(s) left out, %d entries without a full lap' % (
                     len(index['heats']), ', '.join('%s %d' % (c['name'], c['heats']) for c in index['classes']),
                     len(index['pilots']), stats['ghosts'], stats['laps'], stats['skips'], stats['placeholders'], stats['noLap']))
    for n in notes:
        lines.append('NOTE ' + n)
    for f in fast:
        lines.append('FAST ' + f)
    bad = 0
    for rel, text in sorted(files.items()):
        path = os.path.join(OUT, rel)
        if check:
            old = open(path, encoding='utf-8').read() if os.path.exists(path) else None
            if old != text:
                bad += 1
                lines.append('DIFFERS from disk: rounds/%s/%s' % (SET, rel))
        else:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            if not os.path.exists(path) or open(path, encoding='utf-8').read() != text:
                with open(path, 'w', encoding='utf-8') as f:
                    f.write(text)
        lines.append('rounds/%s/%s  %d bytes' % (SET, rel, len(text.encode('utf-8'))))
    if not check:
        if 'gates.json' not in files and os.path.exists(os.path.join(OUT, 'gates.json')):
            os.remove(os.path.join(OUT, 'gates.json'))
        own_dir = os.path.join(OUT, 'own')
        if os.path.isdir(own_dir):
            for fn in os.listdir(own_dir):
                if 'own/' + fn not in files:
                    os.remove(os.path.join(own_dir, fn))
    lines.append(('ROUNDS CHECK FAILED: %d file(s) differ' % bad) if bad else ('ROUNDS OK: ' + ('disk matches the sources' if check else 'written')))
    print('\n'.join(lines))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
