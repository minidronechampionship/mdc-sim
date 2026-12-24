// Harness: carries the real craft along the two-lap line through the running sim, so the track's ghost, the lap
// counter and the gap readout can be checked end to end without a pilot (see tools/GHOSTS.md, "Checking in the sim").
// Open http://127.0.0.1:8766/mdc/load.html (mdc/GUIA.md, "Probar en local"), press Fly (or not: the first placing puts the sim in flight), then in
// the page console:   const r = await (await import('/mdc/tools/fly_ghost.js')).flyGhost({ slow: 1.03 })
//
// What it does: every animation frame it puts the craft (window.__placeCraft, a fork/upstream harness hook) at the
// point of tools/route2.json's line for the time  t = from + (sim clock since start) / slow , handing the sim the
// previous point as the place it came from, so the sim's OWN race object scores the gates, starts and ends the laps,
// records, arms the ghost and reads the gaps exactly as for a flown craft. slow = 1.03 flies the line 3 % slower than
// the pilot did, so the ghost pulls ahead and can be seen; the gap the OSD must show at every gate is then known:
//   expected gap = (line time of the credit - line time of the first door crossing) x slow - (ghost's race time there).
// The camera (window.__setCam) sits on the craft and looks at the ghost, unless cam: false.
// It returns { credits: [{ lap, station, simS, gapMs, expectMs, osd, label }], laps, ghostTrack: [{ t, off }], ... }.
// Nothing is kept: the best time is shielded, "My times" and the stats are put back as they were, and the run is
// reset afterwards (keep: true leaves the results screen up).
// The line is the checker's own (tools/check_route.js mdcLine), loaded here as text.
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
export async function flyGhost(opts = {}) {
  const slow = opts.slow || 1.03;
  const cam = opts.cam !== false;
  const text = async (u) => (await fetch(u, { cache: 'no-store' })).text();
  // eslint-disable-next-line no-eval
  (0, eval)(`${await text('/mdc/tools/check_route.js')}\n;window.mdcLine = mdcLine; window.mdcScoreLaps = mdcScoreLaps;`);
  const route = JSON.parse(await text(opts.route || '/mdc/tools/route2.json'));
  const doc = JSON.parse(localStorage.getItem('webfpv.trackbuilder.autosave.micro.v1'));
  const K = (await import('/configs/airframes.js')).MICRO_SCALE;
  const line = window.mdcLine(route);
  const W = doc.field.width;
  const D = doc.field.depth;
  const at = (t) => {
    const p = line.atS(line.sAt(t));
    return [(p[0] - W / 2) * K, p[2] * K, -(p[1] - D / 2) * K];
  };
  // what the line itself scores, for the expected gaps (the checker's port of the sim's scoring)
  const want = window.mdcScoreLaps(doc, route, opts.laps || 2).credits;
  const race = window.__raceObj();
  const ghost0 = window.__ghost();
  const pilot = ghost0.track[0];
  const from = opts.from ?? route[0][3] + 0.25;
  const to = opts.to ?? route[route.length - 1][3];
  const keepBest = race.bestMs;
  const keepKey = race.key;
  /* The sim files a finished run under "My times" and may store a best lap: both are put back as they were. */
  const SHIELD = /^webfpv\.(mytimes|best|stats|career)/;
  const kept = {};
  Object.keys(localStorage).filter((k) => SHIELD.test(k)).forEach((k) => { kept[k] = localStorage.getItem(k); });
  const restore = () => {
    Object.keys(localStorage).filter((k) => SHIELD.test(k) && !(k in kept)).forEach((k) => localStorage.removeItem(k));
    Object.keys(kept).forEach((k) => localStorage.setItem(k, kept[k]));
  };
  race.reset();
  race.bestMs = 1; /* no lap can beat 1 ms, so no best lap is stored */
  const simS = () => window.__stateRef()[0];
  const osdGhost = () => { const e = document.querySelector('.osd-ghost'); return e ? e.textContent : null; };
  const lapLabel = () => { const e = document.querySelector('.osd-label'); return e ? e.textContent : null; };
  const out = { slow, kScene: K, credits: [], laps: [], ghostTrack: [], labels: [], shots: opts.shots || [], modeAtEnd: null, pilot };
  let prev = at(from);
  window.__placeCraft(prev[0], prev[1], prev[2]);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const s0 = simS();
  let lastNext = race.next;
  let lastLaps = 0;
  let doorLineT = null; /* line time of the first door credit */
  let seen = 0;
  let lastLabel = '';
  let lastGhostAt = -1;
  await new Promise((resolve) => {
    const tick = () => {
      const t = from + (simS() - s0) / slow;
      if (t >= to || window.__mode === 'results' || out.stop) {
        resolve();
        return;
      }
      const p = at(t);
      window.__placeCraft(p[0], p[1], p[2], prev[0], prev[1], prev[2]);
      prev = p;
      const g = window.__ghost();
      if (cam && g.visible) {
        /* on the craft, a little above it, looking at the ghost */
        window.__setCam(p[0], p[1] + 0.25, p[2], g.position[0], g.position[1], g.position[2]);
      } else if (cam) {
        const a = at(t + 0.4);
        window.__setCam(p[0], p[1] + 0.25, p[2], a[0], a[1] + 0.25, a[2]);
      }
      if (race.next !== lastNext || race.laps.length !== lastLaps) {
        const w = want[seen];
        if (doorLineT === null && w) {
          doorLineT = w.t;
        }
        /* the ghost's race time at this credit: laps before it plus its split (or its lap time at the line) */
        let expectMs = null;
        if (w && seen > 0 && pilot) {
          const lapI = w.lap - 1;
          const before = pilot.lapsMs.slice(0, lapI).reduce((x, y) => x + y, 0);
          const k = (seen - 1) % doc.sequence.length;
          const theirs = before + pilot.splitsMs[lapI][k];
          expectMs = (w.t - doorLineT) * 1000 * slow - theirs;
        }
        out.credits.push({ n: seen, lap: w ? w.lap : null, station: lastNext, name: w ? w.name : '', lineT: w ? Number(w.t.toFixed(3)) : null, gapMs: g.gapMs == null ? null : Math.round(g.gapMs), expectMs: expectMs == null ? null : Math.round(expectMs), osd: null, lapLabel: lapLabel(), ghostLabel: g.label });
        seen += 1;
        lastNext = race.next;
        lastLaps = race.laps.length;
        /* the OSD is written on the next frame */
        const row = out.credits[out.credits.length - 1];
        requestAnimationFrame(() => requestAnimationFrame(() => { row.osd = osdGhost(); row.lapLabel = lapLabel(); }));
      }
      if (g.label !== lastLabel) {
        lastLabel = g.label;
        out.labels.push({ lineT: Number(t.toFixed(2)), label: g.label });
      }
      /* where the ghost is against where the line says the pilot was at the ghost's race time, twice a second */
      if (g.visible && g.trackClock && simS() - lastGhostAt > 0.5) {
        lastGhostAt = simS();
        out.ghostTrack.push({ lineT: Number(t.toFixed(2)), raceS: Number((g.trackClock.raceMs / 1000).toFixed(3)), pos: g.position.map((v) => Number(v.toFixed(3))), craft: p.map((v) => Number(v.toFixed(3))) });
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    window.__flyGhostStop = () => { out.stop = true; };
  });
  out.laps = race.laps.slice();
  out.modeAtEnd = window.__mode;
  out.raceLap = race.lap;
  if (!opts.keep) {
    window.__setCam(null);
    race.reset();
  }
  race.bestMs = keepBest;
  race.key = keepKey;
  restore();
  /* the results screen writes once more a moment after the finish */
  setTimeout(restore, 1500);
  return out;
}
