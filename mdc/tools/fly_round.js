// Harness: flies one heat of the Rounds replay (tools/ROUNDS.md) end to end in the running sim, without a pilot.
// Open http://127.0.0.1:8766/mdc/load.html (mdc/GUIA.md, "Probar en local"), then in the page console:
//   const r = await (await import('/mdc/tools/fly_round.js')).flyRound({ heat: 'h30r1', as: null, slow: 1.0 })
//
// It picks the heat through the Rounds screen's own actions (as: a pilot id such as 'p10' takes that pilot's place),
// waits for the sim's own GO, then carries the craft along tools/route2.json from the pad (window.__placeCraft, as
// tools/fly_ghost.js does), `slow` times slower than the reference pilot flew, so the sim's own race object scores
// the gates. Every frame it notes the round clock and where each ghost's rig is. From that it MEASURES, per ghost,
// when the rig was closest to the reference line's lap boundary points (the timing gate at the start of lap 1, the
// end of lap 1, the end of lap 2) and compares with rounds/<set>/index.json (FPVScores: holeshot + laps). It also
// notes every gap the sim read; at the timing gate (start, end of each lap) it also gives the gap and the place
// that follow from the index and the line alone (expectGapMs, expectPos).
// opts: heat, as, slow (1), seconds (stop after that much race time; default: until the results screen or every
// ghost is done), keep (leave the round armed and the results up), route (the line of ANOTHER EVENT, see below).
// The other events of the season (mdc/events.json) are flown the same way once their track is the one loaded
// (load.html?event=r3): pass the line of that track, flyRound({ heat: 'h52r1', route: '/mdc/mdc-2026-r3-alguaire/tools/route2.json' }).
// The lap boundary points are then where that line is credited the timing gate, for as many laps as the set races
// (a line of two laps in a race of three, round 2, has its second lap flown again).
// Once the craft's own results are up the sim stops the round clock, so the crossings a slower ghost still had to
// make come back in `unmeasured`: fly with a slow large enough for the craft to finish last to measure them all.
// "My times", the stats and the best lap are put back as they were, and the round pick is restored (and armed again if a round was armed).
//
// probeRound({ heat, as }) asks the same questions without waiting for the clock: it arms the heat and moves every
// gate-by-gate ghost through its whole race in the page (window.__roundPack), with the map's own floor. Per ghost:
// when it crossed each station (the place of the reference lap's split, which the sim's own gate counter gave) against
// rounds/<set>/gates.json (offMs), when it was down on the floor and how far below the line, and where it ended. It leaves the round as it was.
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
export async function probeRound(opts = {}) {
  const text = async (u) => (await fetch(u, { cache: 'no-store' })).text();
  const doc = JSON.parse(localStorage.getItem('webfpv.trackbuilder.autosave.micro.v1'));
  const gates = JSON.parse(await text(`/mdc/rounds/${doc.rounds}/gates.json`));
  const K = gates.scale;
  const was = window.__ghost().round;
  if (!(await window.__roundArm(opts.heat, opts.as || null))) {
    return { error: 'no such heat' };
  }
  const out = { heat: opts.heat, ghosts: [] };
  const o = { px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1, cut: false };
  const q = () => ({ px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1, cut: false });
  for (const g of window.__roundPack()) {
    if (!g.gated) {
      out.ghosts.push({ name: g.name, gated: false });
      continue;
    }
    const file = gates.seats[`${opts.heat}:${g.pilot}`];
    const f = g.flight;
    /* a station: where the reference lap has its split, and which way the line goes there */
    const st = f.course.laps.map((l) => l.splits.map((sp) => {
      const a = l.sample(Math.max(0, sp - 40), q());
      const b = l.sample(Math.min(l.durationMs, sp + 40), q());
      const c = l.sample(sp, q());
      const len = Math.hypot(b.px - a.px, b.py - a.py, b.pz - a.pz) || 1;
      return { x: c.px, y: c.py, z: c.pz, dx: (b.px - a.px) / len, dy: (b.py - a.py) / len, dz: (b.pz - a.pz) / len };
    }));
    const want = [];
    file.g.forEach((row, n) => row.forEach((t, k) => { if (t != null) { want.push({ n, k, t, at: null }); } }));
    let prev = null;
    const down = [];
    let wasDown = false;
    let dimMs = 0;
    for (let t = f.t[0] - 200; t <= f.t[f.n - 1] + 2000; t += 5) {
      f.sample(t, o);
      dimMs += o.cut ? 5 : 0;
      const isDown = f.downAt(t);
      if (isDown && !wasDown) {
        const line = f.poseAt(f.along(t).s, { ...o });
        down.push({ fromMs: Math.round(t), toMs: null, belowLineM: Number(((line.py - o.py) / K).toFixed(2)), y: Number((o.py / K).toFixed(2)) });
      } else if (!isDown && wasDown) {
        down[down.length - 1].toMs = Math.round(t);
      }
      wasDown = isDown;
      if (prev) {
        for (const w of want) {
          if (Math.abs(t - w.t) > 3000) {
            continue;
          }
          const c = st[Math.min(w.n, 1)][w.k];
          const s0 = (prev[0] - c.x) * c.dx + (prev[1] - c.y) * c.dy + (prev[2] - c.z) * c.dz;
          const s1 = (o.px - c.x) * c.dx + (o.py - c.y) * c.dy + (o.pz - c.z) * c.dz;
          /* through the plane across the line there, forwards, within a metre of the station */
          if (s0 < 0 && s1 >= 0 && Math.hypot(o.px - c.x, o.py - c.y, o.pz - c.z) / K < 1.2) {
            const at = t - 5 + (5 * s0) / (s0 - s1);
            if (w.at == null || Math.abs(at - w.t) < Math.abs(w.at - w.t)) {
              w.at = at;
            }
          }
        }
      }
      prev = [o.px, o.py, o.pz];
    }
    const offs = want.map((w) => (w.at == null ? Infinity : Math.abs(w.at - w.t)));
    out.ghosts.push({
      name: g.name, gated: true, end: g.end, laps: g.laps.length, startMs: g.holeshotMs,
      finishMs: g.totalMs === Infinity ? null : g.totalMs,
      stationsRead: want.length, worstOffMs: Number(Math.max(...offs).toFixed(1)),
      meanOffMs: Number((offs.reduce((a, b) => a + b, 0) / offs.length).toFixed(2)),
      down, dimSeconds: Number((dimMs / 1000).toFixed(1)), endsDown: f.downAt(f.t[f.n - 1] + 60000),
    });
  }
  window.__roundClear();
  if (was) {
    await window.__roundArm(was.heat, was.as);
  }
  return out;
}

export async function flyRound(opts = {}) {
  const slow = opts.slow || 1;
  const text = async (u) => (await fetch(u, { cache: 'no-store' })).text();
  // eslint-disable-next-line no-eval
  (0, eval)(`${await text('/mdc/tools/check_route.js')}\n;window.mdcLine = mdcLine; window.mdcScoreLaps = mdcScoreLaps;`);
  const route = JSON.parse(await text(opts.route || '/mdc/tools/route2.json'));
  const doc = JSON.parse(localStorage.getItem('webfpv.trackbuilder.autosave.micro.v1'));
  const index = JSON.parse(await text(`/mdc/rounds/${doc.rounds}/index.json`));
  if (!index.heats.some((h) => h.id === opts.heat)) {
    return { error: 'no such heat' };
  }
  const heat = index.heats.find((h) => h.id === opts.heat);
  const K = (await import('/configs/airframes.js')).MICRO_SCALE;
  const line = window.mdcLine(route);
  const W = doc.field.width;
  const D = doc.field.depth;
  /* a line with fewer laps than the race (a two lap line, a three lap race): its last lap is flown again. loop =
   * { from, to }: the line's times of the timing gate at the two ends of that lap. */
  let loop = null;
  const at = (t) => {
    const u = loop && t > loop.to ? loop.from + ((t - loop.from) % (loop.to - loop.from)) : t;
    const p = line.atS(line.sAt(u));
    return [(p[0] - W / 2) * K, p[2] * K, -(p[1] - D / 2) * K];
  };
  /* the reference line's lap boundary points: start of lap 1, then the end of every lap */
  const want = window.mdcScoreLaps(doc, route, index.raceLaps || 2).credits;
  const closed = want.filter((w) => w.close && !w.miss);
  if (opts.route && closed.length >= 2 && want.some((w) => w.miss)) {
    const last = closed[closed.length - 1];
    loop = { from: closed[closed.length - 2].t, to: last.t };
    /* the credits the line does not reach are those of its last lap, one lap time later each */
    for (const w of want.filter((x) => x.miss)) {
      const twin = want.find((x) => !x.miss && x.k === w.k && x.lap === last.lap && x.close === w.close && !x.begin);
      if (twin) {
        w.t = twin.t + (w.lap - last.lap) * (loop.to - loop.from);
        w.miss = false;
      }
    }
  }
  /* where the craft's flight ends: the end of the line, or just past the last crossing of a line flown round again */
  const endT = loop ? want[want.length - 1].t + 0.5 : route[route.length - 1][3];
  let marks;
  if (opts.route) {
    /* another event's line: where the line itself is credited the timing gate */
    marks = [want[0], ...want.filter((w) => w.close)].map((w) => at(w.t));
  } else {
    const ref = JSON.parse(await text('/mdc/ghosts/miquel.passes.json'));
    /* (the first is where the line is credited the start doorway, 0.09 s after the audited start: tools/GHOSTS.md 8) */
    marks = [at(want[0].t), at(ref.laps[0].finish), at(ref.laps[1].finish)];
  }
  const ui = window.__ui;
  const race = window.__raceObj();
  const SHIELD = /^webfpv\.(mytimes|best|stats|career|mdc\.round)/;
  const kept = {};
  Object.keys(localStorage).filter((k) => SHIELD.test(k)).forEach((k) => { kept[k] = localStorage.getItem(k); });
  const restore = () => {
    Object.keys(localStorage).filter((k) => SHIELD.test(k) && !(k in kept)).forEach((k) => localStorage.removeItem(k));
    Object.keys(kept).forEach((k) => localStorage.setItem(k, kept[k]));
  };
  /* the round that was armed before, to be armed again afterwards */
  const was = window.__ghost().round;
  const wasPick = was ? { heat: was.heat, as: was.as } : null;
  const keepBest = race.bestMs;
  const keepKey = race.key;
  const frame = () => new Promise((r) => requestAnimationFrame(r));
  const out = { heat: opts.heat, as: opts.as || null, slow, errors: [], credits: [], ghosts: [], banners: [], labels: {} };
  /* the menu's own path: Rounds, the heat, the row */
  if (window.__mode === 'flight') {
    ui.act('pause');
    await frame();
  }
  ui.act('rounds');
  ui.act(`rounds-heat:${opts.heat}`);
  out.menuRows = ui.roundsScreenItems().map((i) => `${i.label}${i.value ? ` | ${i.value}` : ''}`);
  ui.act(`rounds-go:${opts.heat}:${opts.as || 'all'}`);
  const t0 = performance.now();
  let g = null;
  /* wait for the pad shot to end and the count to begin */
  for (;;) {
    await frame();
    g = window.__ghost().round;
    if (g && g.goMs != null) {
      break;
    }
    if (performance.now() - t0 > 20000) {
      out.errors.push('the count never began');
      restore();
      return out;
    }
  }
  race.bestMs = 1; /* no lap can beat 1 ms, so no best lap is stored */
  out.pack = g.pack.map((p) => ({ name: p.name, seat: p.seat, color: p.color, end: p.end, pad: p.position.map((v) => Number(v.toFixed(3))) }));
  out.onPadsVisible = g.pack.every((p) => p.visible);
  const seats = heat.seats.filter((s) => s.pilot !== (opts.as || '') && s.end !== 'dns');
  /* what FPVScores says each ghost's crossings of the timing gate are, ms from the start signal */
  const expect = seats.map((s) => {
    const name = index.pilots.find((p) => p.id === s.pilot).name;
    const cross = [s.holeshotMs == null ? 1900 : s.holeshotMs];
    let t = cross[0];
    let n = 0;
    s.laps.forEach((l) => {
      t += l.ms;
      if (!l.skip) {
        n += 1;
        cross.push(t);
      } else {
        /* a wait in the gate: the next lap starts after it */
        cross[cross.length - 1] = t;
      }
    });
    return { name, cross, laps: n, startOfLap: s.laps.filter((l) => !l.skip).map((l, i) => cross[i + 1] - l.ms) };
  });
  const tracks = expect.map(() => []);
  const from = route[0][3];
  let prev = null;
  let lastNext = race.next;
  let lastLaps = race.laps.length;
  let started = race.lapStartMs != null;
  let seen = 0;
  let lastBanner = null;
  let lastMs = null;
  let stalled = 0;
  const lastGhostMs = Math.max(...expect.map((e) => e.cross[e.cross.length - 1]));
  const osdGhost = () => { const e = document.querySelector('.osd-ghost'); return e ? e.textContent : null; };
  for (;;) {
    await frame();
    g = window.__ghost().round;
    if (!g) {
      out.errors.push('the round was dropped');
      break;
    }
    const ms = g.raceMs;
    if (g.banner !== lastBanner) {
      lastBanner = g.banner;
      out.banners.push({ raceMs: Math.round(ms), banner: g.banner });
    }
    g.pack.forEach((p, i) => {
      tracks[i].push([ms, p.position[0], p.position[1], p.position[2], p.visible ? 1 : 0, p.down ? 1 : 0]);
      if (p.label && (out.labels[p.name] || []).slice(-1)[0] !== p.label) {
        (out.labels[p.name] = out.labels[p.name] || []).push(p.label);
      }
    });
    if (window.__mode === 'results') {
      out.resultsAtMs = out.resultsAtMs || Math.round(ms);
      if (!out.resultsText) {
        const e = document.querySelector('.results-ghost');
        out.resultsText = e ? e.textContent : null;
      }
      /* the sim stops the round clock when the craft's own results come up: a ghost still out there is not
       * measured any further (out.unmeasured names its crossings; a larger slow makes the craft finish last) */
      stalled = ms === lastMs ? stalled + 1 : 0;
      lastMs = ms;
      if (ms > lastGhostMs + 1500 || opts.stopAtResults || stalled > 30) {
        break;
      }
      continue;
    }
    if (opts.seconds && ms > opts.seconds * 1000) {
      break;
    }
    if (ms > Math.max(lastGhostMs, 125000 * slow) + 5000) {
      break;
    }
    /* the craft: on its pad until the line has left it, then along the line */
    const t = from + ms / 1000 / slow;
    if (ms >= 0 && t >= from + 0.25 && t < endT) {
      const p = at(t);
      if (prev) {
        window.__placeCraft(p[0], p[1], p[2], prev[0], prev[1], prev[2]);
      } else {
        window.__placeCraft(p[0], p[1], p[2]);
      }
      prev = p;
      if (opts.cam !== false) {
        const a = at(t + 0.4);
        window.__setCam(p[0], p[1] + 0.25, p[2], a[0], a[1] + 0.25, a[2]);
      }
    }
    const nowStarted = race.lapStartMs != null;
    if (race.next !== lastNext || race.laps.length !== lastLaps || nowStarted !== started) {
      const w = want[seen];
      const said = g.said;
      /* the gap the sim must show: my time from GO at this credit minus the first ghost's time there */
      let expectMs = null;
      let expectPos = null;
      if (w) {
        const mine = (w.t - from) * 1000 * slow;
        const lapI = w.lap - 1;
        const k = seen === 0 ? -1 : (seen - 1) % doc.sequence.length;
        /* exact where the timer measured: at the timing gate (start of lap 1, end of each lap) */
        const last = k === doc.sequence.length - 1;
        const theirs = (k < 0 || last) ? expect.map((e) => (k < 0 ? e.cross[0] : (lapI < e.laps ? e.cross[lapI + 1] : null))).filter((v) => v != null) : [];
        expectMs = theirs.length ? Math.round(mine - Math.min(...theirs)) : null;
        expectPos = theirs.length ? 1 + theirs.filter((v) => v < mine).length : null;
        out.credits.push({ n: seen, lap: w.lap, name: w.name, lineT: Number(w.t.toFixed(3)), mineExpectMs: Math.round(mine), said: said ? { n: said.n, k: said.k === Infinity ? 'finish' : said.k, mineMs: Math.round(said.mineMs), pos: said.pos, of: said.of, gapMs: said.gapMs == null ? null : Math.round(said.gapMs), to: said.to } : null, expectGapMs: expectMs, expectPos, osd: null });
        const row = out.credits[out.credits.length - 1];
        requestAnimationFrame(() => requestAnimationFrame(() => { row.osd = osdGhost(); }));
      }
      seen += 1;
      lastNext = race.next;
      lastLaps = race.laps.length;
      started = nowStarted;
    }
  }
  /* MEASURED: when each rig was closest to the lap boundary points, against FPVScores */
  expect.forEach((e, i) => {
    const tr = tracks[i];
    const rows = e.cross.map((E, j) => {
      const m = marks[Math.min(j, marks.length - 1)];
      let best = null;
      for (let a = 1; a < tr.length; a += 1) {
        const p0 = tr[a - 1];
        const p1 = tr[a];
        if (p1[0] < E - 1500 || p0[0] > E + 1500 || p1[0] <= p0[0]) {
          continue;
        }
        /* closest point of the segment p0-p1 to the mark, and its time */
        const dx = p1[1] - p0[1]; const dy = p1[2] - p0[2]; const dz = p1[3] - p0[3];
        const L = dx * dx + dy * dy + dz * dz;
        const u = L > 0 ? Math.max(0, Math.min(1, ((m[0] - p0[1]) * dx + (m[1] - p0[2]) * dy + (m[2] - p0[3]) * dz) / L)) : 0;
        const d = Math.hypot(p0[1] + dx * u - m[0], p0[2] + dy * u - m[1], p0[3] + dz * u - m[2]);
        if (!best || d < best.d) {
          best = { d, t: p0[0] + (p1[0] - p0[0]) * u };
        }
      }
      return best
        ? { crossing: j, fpvscoresMs: E, measuredMs: Math.round(best.t), offMs: Math.round(best.t - E), distM: Number((best.d / K).toFixed(3)) }
        : { crossing: j, fpvscoresMs: E, measuredMs: null };
    });
    const vis = tr.filter((p) => p[4]).length;
    const lastVisible = tr.filter((p) => p[4]).slice(-1)[0];
    /* when the sim itself had the ghost down on the floor (gate readings: a crash until the restart) */
    const down = [];
    tr.forEach((p, a) => {
      if (p[5] && !(a && tr[a - 1][5])) {
        down.push([Math.round(p[0]), null]);
      } else if (!p[5] && a && tr[a - 1][5]) {
        down[down.length - 1][1] = Math.round(p[0]);
      }
    });
    out.ghosts.push({ name: e.name, crossings: rows, framesVisible: vis, frames: tr.length, lastVisibleMs: lastVisible ? Math.round(lastVisible[0]) : null, down });
  });
  out.worstOffMs = Math.max(0, ...out.ghosts.flatMap((x) => x.crossings.filter((c) => c.measuredMs != null).map((c) => Math.abs(c.offMs))));
  out.unmeasured = out.ghosts.flatMap((x) => x.crossings.filter((c) => c.measuredMs == null).map((c) => `${x.name} #${c.crossing}`));
  out.laps = race.laps.slice();
  out.modeAtEnd = window.__mode;
  out.frames = tracks[0] ? tracks[0].length : 0;
  window.__setCam(null);
  if (!opts.keep) {
    window.__roundClear();
    race.reset();
    if (wasPick) {
      await window.__roundArm(wasPick.heat, wasPick.as);
    }
  }
  race.bestMs = keepBest;
  race.key = keepKey;
  restore();
  setTimeout(restore, 1500);
  return out;
}
