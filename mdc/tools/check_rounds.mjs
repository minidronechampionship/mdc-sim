// Comprueba los fantasmas de las Rondas sin abrir el simulador: monta cada manga con el mismo codigo que la vuela
// (src/game/rounds.js), mueve cada fantasma por toda su carrera y MIDE cuando cruza cada estacion, para compararlo
// con la tabla de rounds/<set>/gates.json. Tambien da la velocidad y la aceleracion maximas a lo largo de la linea,
// y mira que quien cayo este quieto en el suelo y que quien no acabo se quede donde cayo.
//   node mdc/tools/check_rounds.mjs            una linea por piloto y el resumen; sale con 1 si algo no cuadra
//   node mdc/tools/check_rounds.mjs --json     lo mismo en JSON
// Una estacion es el sitio donde la vuelta de referencia tiene su parcial; el cruce es el instante en que el fantasma
// pasa el plano perpendicular a la linea en ese sitio, hacia delante, a menos de 1 m. Limites: 0.05 s de error.
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GhostLap } from '../../src/game/ghost.js';
import { decodeGhost, ghostFromBase64 } from '../../src/share/ghostdata.js';
import { GateCourse, buildRoundPack, readRoundsGates, readRoundsIndex } from '../../src/game/rounds.js';

const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, '..', 'rounds', 'mdc26');
const rj = (f) => JSON.parse(readFileSync(join(dir, f), 'utf8'));
const rawIndex = rj('index.json');
const rawShapes = rj('shapes.json');
const index = readRoundsIndex(rawIndex, rawIndex.track);
const gates = readRoundsGates(rj('gates.json'), rawIndex.track);
const lap = (b64) => new GhostLap(decodeGhost(ghostFromBase64(b64)), { source: 'round' });
const shapes = { l1: lap(rawShapes.l1), l2: lap(rawShapes.l2), pads: rawShapes.pads };
shapes.course = new GateCourse(shapes.l1, shapes.l2);
const K = gates.scale;
const STEP = 4; /* ms */
const LIMIT = 50; /* ms */
const pose = () => ({ px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1, cut: false });

/* Las estaciones: sitio y direccion de la linea de referencia en cada parcial. */
const stations = [shapes.l1, shapes.l2].map((l) => l.splits.map((s) => {
  const a = l.sample(Math.max(0, s - 40), pose());
  const b = l.sample(Math.min(l.durationMs, s + 40), pose());
  const p = l.sample(s, pose());
  const d = [b.px - a.px, b.py - a.py, b.pz - a.pz];
  const n = Math.hypot(...d) || 1;
  return { p: [p.px, p.py, p.pz], d: d.map((v) => v / n) };
}));

const rows = [];
const bad = [];
for (const heat of index.heats) {
  const pack = buildRoundPack(index, shapes, heat, null, {}, gates, {});
  for (const g of pack) {
    if (!g.gated) {
      rows.push({ heat: heat.id, name: g.name, own: true });
      continue;
    }
    const file = gates.seats.get(`${heat.id}:${g.pilot}`);
    const f = g.flight;
    const t0 = f.t[0] - 500;
    const t1 = f.t[f.n - 1] + 3000;
    const want = [];
    file.g.forEach((row, n) => row.forEach((t, k) => { if (t != null) { want.push({ n, k, t, best: null }); } }));
    const o = pose();
    let prev = null;
    let vmax = 0;
    let amax = 0;
    let ahit = 0;
    let vPrev = null;
    let jump = 0;
    for (let t = t0; t <= t1; t += STEP) {
      f.sample(t, o);
      const a = f.along(t);
      const v = (a.v * 1000) / K;
      vmax = Math.max(vmax, Math.abs(v));
      if (vPrev != null && t > f.t[0] && t < f.t[f.n - 1]) {
        /* Llegar al suelo es un golpe: su frenazo se cuenta aparte. */
        const acc = Math.abs(v - vPrev) / (STEP / 1000);
        if (a.i >= 0 && a.i < f.n - 1 && (f.f[a.i + 1] & 1) && Math.abs(v) < Math.abs(vPrev)) {
          ahit = Math.max(ahit, acc);
        } else {
          amax = Math.max(amax, acc);
        }
      }
      vPrev = v;
      const cur = [o.px, o.py, o.pz];
      if (prev) {
        jump = Math.max(jump, Math.hypot(cur[0] - prev.p[0], cur[1] - prev.p[1], cur[2] - prev.p[2]) / K);
        for (const w of want) {
          if (Math.abs(t - w.t) > 4000) {
            continue;
          }
          const st = stations[Math.min(w.n, 1)][w.k];
          const s0 = (prev.p[0] - st.p[0]) * st.d[0] + (prev.p[1] - st.p[1]) * st.d[1] + (prev.p[2] - st.p[2]) * st.d[2];
          const s1 = (cur[0] - st.p[0]) * st.d[0] + (cur[1] - st.p[1]) * st.d[1] + (cur[2] - st.p[2]) * st.d[2];
          if (s0 < 0 && s1 >= 0) {
            const u = s0 / (s0 - s1);
            const x = prev.p.map((v0, i) => v0 + (cur[i] - v0) * u);
            if (Math.hypot(x[0] - st.p[0], x[1] - st.p[1], x[2] - st.p[2]) / K < 1.0) {
              const at = prev.t + STEP * u;
              if (w.best == null || Math.abs(at - w.t) < Math.abs(w.best - w.t)) {
                w.best = at;
              }
            }
          }
        }
      }
      prev = { t, p: cur };
    }
    const errs = want.map((w) => (w.best == null ? Infinity : Math.abs(w.best - w.t)));
    const max = errs.length ? Math.max(...errs) : 0;
    const mean = errs.length ? errs.reduce((x, y) => x + y, 0) / errs.length : 0;
    /* En el suelo: quieto y abajo a mitad de cada caida. */
    let sits = 0;
    let sitBad = 0;
    for (let i = 0; i < f.n; i += 1) {
      if (f.f[i] & 1) {
        sits += 1;
        const mid = i < f.n - 1 ? (f.t[i] + f.t[i + 1]) / 2 : f.t[i] + 5000;
        const len = i < f.n - 1 ? f.t[i + 1] - f.t[i] : Infinity;
        const a = f.sample(mid, pose());
        const b = f.sample(mid + 20, pose());
        const line = f.poseAt(f.s[i], pose());
        const still = len < 1300 || Math.hypot(a.px - b.px, a.py - b.py, a.pz - b.pz) < 1e-6;
        const low = len < 1300 || a.py < line.py - 0.3 * K;
        if (!still || !low || (len >= 1300 && !f.downAt(mid))) {
          sitBad += 1;
        }
      }
    }
    const dnf = g.end !== 'finished';
    const stays = !dnf || (g.totalMs === Infinity && (f.f[f.n - 1] & 1) === 1 && f.downAt(f.t[f.n - 1] + 60000));
    const seat = heat.seats.find((s) => s.pilot === g.pilot);
    const row = {
      heat: heat.id, name: g.name, laps: g.laps.length, end: g.end, rank: seat.rank,
      events: seat.ev ? seat.ev.reduce((x, y) => x + y, 0) : 0, sits, gates: want.length,
      maxErrMs: Number(max.toFixed(1)), meanErrMs: Number(mean.toFixed(2)),
      vmax: Number(vmax.toFixed(1)), amax: Number(amax.toFixed(0)), ahit: Number(ahit.toFixed(0)), jumpM: Number(jump.toFixed(3)),
      startMs: g.holeshotMs, finishMs: g.totalMs === Infinity ? null : g.totalMs,
    };
    rows.push(row);
    if (!(max <= LIMIT) || sitBad || !stays || jump > 0.2) {
      bad.push(`${heat.id} ${g.name}: max ${max} ms, sits wrong ${sitBad}, stays ${stays}, jump ${jump.toFixed(3)} m`
        + ` ${want.filter((w, i) => !(errs[i] <= LIMIT)).slice(0, 6).map((w) => `L${w.n + 1}#${w.k + 1}@${w.t}->${w.best == null ? 'none' : w.best.toFixed(0)}`).join(' ')}`);
    }
  }
}
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ rows, bad }));
} else {
  for (const r of rows) {
    console.log(r.own
      ? `${r.heat} ${r.name.padEnd(13)} own line from the pilot's video: not a gate flight`
      : `${r.heat} ${r.name.padEnd(13)} P${r.rank} laps ${r.laps} ${r.end.padEnd(8)} events ${String(r.events).padStart(2)} sits ${String(r.sits).padStart(2)} gates ${String(r.gates).padStart(2)}  err max ${String(r.maxErrMs).padStart(5)} ms mean ${String(r.meanErrMs).padStart(5)} ms  v max ${String(r.vmax).padStart(4)} m/s  a max ${String(r.amax).padStart(3)} m/s2 (into the floor ${String(r.ahit).padStart(3)})  step ${r.jumpM} m`);
  }
  const g = rows.filter((r) => !r.own);
  const all = g.reduce((x, r) => x + r.gates, 0);
  console.log(`${g.length} gate flights, ${all} station crossings: worst error ${Math.max(...g.map((r) => r.maxErrMs))} ms, mean ${(g.reduce((x, r) => x + r.meanErrMs * r.gates, 0) / all).toFixed(2)} ms; `
    + `top speed ${Math.max(...g.map((r) => r.vmax))} m/s, top acceleration along the line ${Math.max(...g.map((r) => r.amax))} m/s2 in flight, ${Math.max(...g.map((r) => r.ahit))} m/s2 stopping on the floor`);
  bad.forEach((b) => console.log(`BAD ${b}`));
  console.log(bad.length ? `ROUNDS FLIGHT CHECK FAILED: ${bad.length}` : 'ROUNDS FLIGHT CHECK OK');
}
process.exit(bad.length ? 1 : 0);
