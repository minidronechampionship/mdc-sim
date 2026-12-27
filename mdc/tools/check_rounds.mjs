// Comprueba los fantasmas de las Rondas sin abrir el simulador: monta cada manga con el mismo codigo que la vuela
// (src/game/rounds.js), mueve cada fantasma por toda su carrera y MIDE cuando cruza cada estacion, para compararlo
// con la tabla de rounds/<set>/gates.json. Tambien da la velocidad y la aceleracion maximas a lo largo de la linea,
// y mira que quien cayo este quieto en el suelo y que quien no acabo se quede donde cayo.
//   node mdc/tools/check_rounds.mjs            una linea por piloto y el resumen; sale con 1 si algo no cuadra
//   node mdc/tools/check_rounds.mjs --json     lo mismo en JSON
//   node mdc/tools/check_rounds.mjs --set mdc26r1,mdc26r2,mdc26r3
//                                              los conjuntos de SOLO TIEMPOS DE VUELTA (sin gates.json), que no tienen
//                                              tabla de estaciones: se mide lo unico que se sabe de cada piloto, cuando
//                                              cruza la puerta de cronometraje (la salida y el final de cada vuelta de
//                                              FPVScores), y que cada manga se monta con todos y en el lugar de cada uno.
//                                              Sin --set no cambia nada: se mide mdc26, la final, como siempre.
// Una estacion es el sitio donde la vuelta de referencia tiene su parcial; el cruce es el instante en que el fantasma
// pasa el plano perpendicular a la linea en ese sitio, hacia delante, a menos de 1 m. Limites: 0.05 s de error.
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GhostLap } from '../../src/game/ghost.js';
import { decodeGhost, ghostFromBase64 } from '../../src/share/ghostdata.js';
import { GateCourse, HOLESHOT_GUESS_MS, buildRoundPack, readRoundsGates, readRoundsIndex, roundSegAt } from '../../src/game/rounds.js';

const here = dirname(fileURLToPath(import.meta.url));
const setArg = process.argv.indexOf('--set') > 0 ? (process.argv[process.argv.indexOf('--set') + 1] || '') : '';
if (setArg) {
  process.exit(checkLapSets(setArg.split(',').filter(Boolean)));
}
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

/*
 * Los conjuntos de solo tiempos de vuelta. De cada piloto se sabe la salida (de la senal al primer paso por la puerta
 * de cronometraje) y cada vuelta; el fantasma tiene que estar en esa puerta en esos instantes, y eso es lo que se mide:
 * se mueve cada fantasma por toda su carrera en pasos de 4 ms y se apunta cuando pasa, hacia delante y a menos de 1 m,
 * el plano que cruza la linea de referencia donde empieza la vuelta. Ademas: que el conjunto sea del circuito que lo
 * nombra y a sus vueltas, que nada de lo escrito se pierda al leerlo, que las formas cierren (la vuelta acaba donde
 * empieza la siguiente), que cada manga tenga de uno a tres asientos en plataformas distintas, y que se monte con
 * todos y en el lugar de cada piloto. Lo que NO se puede medir aqui es si entre paso y paso el fantasma esta donde
 * estuvo el piloto: no se sabe.
 */
function checkLapSets(sets) {
  const K = 3.428853754940711; /* metros del documento a metros de escena (mdc/notes/CONTRACT.md, 9) */
  const STEP = 4;
  const LIMIT = 50;
  const mdc = join(here, '..');
  const pose = () => ({ px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1, cut: false });
  const lap = (b64) => new GhostLap(decodeGhost(ghostFromBase64(b64)), { source: 'round' });
  const at = (g, t, o) => { const seg = roundSegAt(g, t); return seg.lap.sample(t - seg.t0, o); };
  const dist = (a, b) => Math.hypot(a.px - b.px, a.py - b.py, a.pz - b.pz) / K;
  const json = process.argv.includes('--json');
  const out = [];
  let failed = 0;
  for (const set of sets) {
    const bad = [];
    const rows = [];
    const rj = (f) => JSON.parse(readFileSync(join(mdc, 'rounds', set, f), 'utf8'));
    const rawIndex = rj('index.json');
    const rawShapes = rj('shapes.json');
    const index = readRoundsIndex(rawIndex, rawIndex.track);
    if (!index || index.gates || rawShapes.track !== rawIndex.track) {
      console.log(index && index.gates ? `${set}: this set has gate readings: run the check without --set` : `${set}: the sim does not read this set`);
      failed += 1;
      continue;
    }
    /* El circuito que nombra el conjunto. */
    const doc = readdirSync(mdc).filter((f) => f.endsWith('.json')).map((f) => { try { return JSON.parse(readFileSync(join(mdc, f), 'utf8')); } catch (e) { return null; } })
      .find((d) => d && d.rounds === set && Array.isArray(d.elements));
    if (!doc || doc.id !== rawIndex.track) {
      bad.push(`no track document in mdc/ names this set with the id ${rawIndex.track}`);
    } else {
      if (!doc.race || doc.race.laps !== index.raceLaps) {
        bad.push(`rounds of ${index.raceLaps} laps, track of ${doc.race && doc.race.laps}`);
      }
      const ref = doc.ghosts && doc.ghosts[0];
      if (!ref || ref.laps[0] !== rawShapes.l1 || ref.laps[1] !== rawShapes.l2) {
        bad.push('the shapes are not the two laps of the track document\'s first ghost: build the set again');
      }
      if (rawShapes.ref.splits !== doc.sequence.length) {
        bad.push(`${rawShapes.ref.splits} splits a lap, ${doc.sequence.length} stations in the track`);
      }
    }
    const lostHeats = rawIndex.heats.length - index.heats.length;
    const lostSeats = rawIndex.heats.reduce((n, h) => n + h.seats.length, 0) - index.heats.reduce((n, h) => n + h.seats.length, 0);
    const lostLaps = rawIndex.heats.reduce((n, h) => n + h.seats.reduce((m, s) => m + s.laps.length, 0), 0) - index.heats.reduce((n, h) => n + h.seats.reduce((m, s) => m + s.laps.length, 0), 0);
    if (lostHeats || lostSeats || lostLaps) {
      bad.push(`the sim drops ${lostHeats} heats, ${lostSeats} seats, ${lostLaps} laps of what is written`);
    }
    const shapes = { l1: lap(rawShapes.l1), l2: lap(rawShapes.l2), pads: rawShapes.pads };
    /* La puerta de cronometraje: donde empieza la vuelta, y hacia donde se cruza. */
    const p0 = shapes.l1.sample(0, pose());
    const ends = [shapes.l1.sample(shapes.l1.durationMs, pose()), shapes.l2.sample(0, pose()), shapes.l2.sample(shapes.l2.durationMs, pose())];
    const closure = Math.max(...ends.map((e) => dist(e, p0)));
    if (closure > 0.25) {
      bad.push(`the reference laps do not close: ${closure.toFixed(3)} m between where one ends and the next begins`);
    }
    const a = shapes.l2.sample(shapes.l2.durationMs - 40, pose());
    const b = shapes.l2.sample(40, pose());
    const d = [b.px - a.px, b.py - a.py, b.pz - a.pz];
    const dn = Math.hypot(...d) || 1;
    const gate = { p: [p0.px, p0.py, p0.pz], d: d.map((v) => v / dn) };
    /* Un fantasma acaba la carrera EN la puerta, y la vuelta de referencia no cierra al milimetro: el plano se pone
     * ese poco antes, para que llegar cuente como cruzar (a 5 m/s, 7 mm son 1.4 ms). */
    const eps = (closure + 0.002) * K;
    const side = (o) => (o.px - gate.p[0]) * gate.d[0] + (o.py - gate.p[1]) * gate.d[1] + (o.pz - gate.p[2]) * gate.d[2] + eps;
    if (!(Array.isArray(shapes.pads) && shapes.pads.length === 3 && shapes.pads.every((p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite)))) {
      bad.push('not three pads');
    }
    let crossings = 0;
    let worst = 0;
    let sum = 0;
    let ghosts = 0;
    let armings = 0;
    let vtop = 0;
    for (const heat of index.heats) {
      const seats = heat.seats;
      if (seats.length < 1 || seats.length > 3 || new Set(seats.map((s) => s.seat)).size !== seats.length || seats.some((s) => s.seat < 0 || s.seat > 2)) {
        bad.push(`${heat.id}: ${seats.length} seats on nodes ${seats.map((s) => s.seat).join()}`);
      }
      /* Con todos, y en el lugar de cada uno. */
      for (const as of [null, ...seats.map((s) => s.pilot)]) {
        const pack = buildRoundPack(index, shapes, heat, as, {}, null, {});
        armings += 1;
        const want = seats.filter((s) => s.pilot !== as && s.end !== 'dns');
        if (pack.length !== want.length || pack.some((g, i) => g.pilot !== want[i].pilot)) {
          bad.push(`${heat.id} as ${as || 'everyone'}: ${pack.length} ghosts, ${want.length} expected`);
        }
        /* Antes de la salida cada uno en su sitio, y no dos en el mismo. En el lugar de un piloto todos tienen
         * plataforma; con todos, el del asiento del medio cede la suya al jugador y puede quedar al lado. */
        const spots = pack.map((g) => at(g, 0, pose()));
        for (let i = 0; i < spots.length; i += 1) {
          for (let j = i + 1; j < spots.length; j += 1) {
            if (dist(spots[i], spots[j]) < 0.2) {
              bad.push(`${heat.id} as ${as || 'everyone'}: ${pack[i].name} and ${pack[j].name} start on the same spot`);
            }
          }
          if (as && !shapes.pads.some((p) => dist(spots[i], { px: p[0], py: p[1], pz: p[2] }) < 0.01)) {
            bad.push(`${heat.id} as ${as}: ${pack[i].name} does not start on a pad`);
          }
        }
        if (as) {
          continue;
        }
        for (const g of pack) {
          ghosts += 1;
          const s = seats.find((x) => x.pilot === g.pilot);
          let t = s.holeshotMs == null ? HOLESHOT_GUESS_MS : s.holeshotMs;
          const want2 = [{ what: 'start', t, best: null }];
          let n = 0;
          for (const l of s.laps) {
            t += l.ms;
            if (!l.skip) {
              n += 1;
              want2.push({ what: `lap ${n}`, t, best: null });
            }
          }
          if (g.lapEnd.join() !== want2.slice(1).map((w) => w.t).join() || g.holeshotMs !== want2[0].t) {
            bad.push(`${heat.id} ${g.name}: the pack's own crossings ${[g.holeshotMs, ...g.lapEnd].join()} are not the timer's ${want2.map((w) => w.t).join()}`);
          }
          const o = pose();
          let prev = null;
          let jump = 0;
          let vmax = 0;
          const t1 = t + 1500;
          for (let tt = -500; tt <= t1; tt += STEP) {
            at(g, tt, o);
            if (![o.px, o.py, o.pz, o.qx, o.qy, o.qz, o.qw].every(Number.isFinite)) {
              bad.push(`${heat.id} ${g.name}: no pose at ${tt} ms`);
              break;
            }
            const cur = { t: tt, px: o.px, py: o.py, pz: o.pz, s: side(o) };
            if (prev) {
              const step = dist(cur, prev);
              jump = Math.max(jump, step);
              if (prev.t >= want2[0].t) {
                vmax = Math.max(vmax, step / (STEP / 1000));
              }
              if (prev.s < 0 && cur.s >= 0) {
                const u = prev.s / (prev.s - cur.s);
                const x = { px: prev.px + (cur.px - prev.px) * u, py: prev.py + (cur.py - prev.py) * u, pz: prev.pz + (cur.pz - prev.pz) * u };
                if (dist(x, p0) < 1.0) {
                  const when = prev.t + STEP * u;
                  for (const w of want2) {
                    if (w.best == null || Math.abs(when - w.t) < Math.abs(w.best - w.t)) {
                      w.best = when;
                    }
                  }
                }
              }
            }
            prev = cur;
          }
          const errs = want2.map((w) => (w.best == null ? Infinity : Math.abs(w.best - w.t)));
          const max = Math.max(...errs);
          crossings += want2.length;
          worst = Math.max(worst, max);
          sum += errs.reduce((x, y) => x + y, 0);
          vtop = Math.max(vtop, vmax);
          rows.push({ set, heat: heat.id, name: g.name, rank: s.rank, laps: n, end: g.end, startMs: want2[0].t, finishMs: t, crossings: want2.length, maxErrMs: Number(max.toFixed(1)), vmax: Number(vmax.toFixed(1)), jumpM: Number(jump.toFixed(3)), guessed: s.holeshotMs == null, waits: s.laps.filter((l) => l.skip).length });
          if (!(max <= LIMIT) || jump > 0.3) {
            bad.push(`${heat.id} ${g.name}: worst ${max} ms, step ${jump.toFixed(3)} m ${want2.filter((w, i) => !(errs[i] <= LIMIT)).map((w) => `${w.what}@${w.t}->${w.best == null ? 'none' : w.best.toFixed(0)}`).join(' ')}`);
          }
        }
      }
    }
    const summary = `${set} (${rawIndex.track}): ${index.heats.length} heats of ${index.raceLaps} laps, ${rawIndex.pilots.length} pilots, ${ghosts} ghosts, ${armings} armings (everyone, and in each pilot's place); `
      + `${crossings} crossings of the timing gate measured (start and every lap end): worst error ${Number(worst.toFixed(1))} ms, mean ${(crossings ? sum / crossings : 0).toFixed(2)} ms; `
      + `top speed after the start gate ${Number(vtop.toFixed(1))} m/s; reference laps ${rawShapes.ref.l1Ms} and ${rawShapes.ref.l2Ms} ms, closing within ${closure.toFixed(3)} m`;
    out.push({ set, rows, bad, summary });
    if (!json) {
      for (const r of rows) {
        console.log(`${r.heat} ${r.name.padEnd(13)} P${r.rank} laps ${r.laps} ${r.end.padEnd(8)} start ${String(r.startMs).padStart(6)} ms${r.guessed ? ' (assumed)' : ''} finish ${String(r.finishMs).padStart(7)} ms  crossings ${r.crossings}  err max ${String(r.maxErrMs).padStart(5)} ms  v max ${String(r.vmax).padStart(4)} m/s  step ${r.jumpM} m${r.waits ? `  waits ${r.waits}` : ''}`);
      }
      console.log(summary);
      bad.forEach((x) => console.log(`BAD ${set} ${x}`));
      console.log(bad.length ? `ROUNDS LAP TIME CHECK FAILED: ${set}: ${bad.length}` : `ROUNDS LAP TIME CHECK OK: ${set}`);
    }
    failed += bad.length ? 1 : 0;
  }
  if (json) {
    console.log(JSON.stringify(out));
  }
  return failed ? 1 : 0;
}
