// Harness: feeds the flythrough line to the sim's OWN race object (sim-fork/src/game/race.js update/tryPass), frame by
// frame at 60 Hz, and reports which station was credited when. Paste into the page console of
// http://localhost:8765/tools/load.html?fly=1&still=24 or run: await (await import('/tools/fly_race.js')).flyRace()
// It needs window.__raceObj (main.js, fork hook) and window.__fly. Nothing is stored: the best time is shielded and the
// race is reset afterwards.
export async function flyRace(hz = 60, offset = [0, 0, 0]) {
  const race = window.__raceObj();
  const fly = window.__fly;
  const fr = fly.info().frame;
  /* The same spline flythrough.js builds, through its own eye(t): the position in document metres. */
  const eyeAt = (t) => fly.eye(t);
  const toScene = (p) => ({ x: (p[0] + offset[0] - fr.w / 2) * fr.k, y: (p[2] + offset[2]) * fr.k, z: -(p[1] + offset[1] - fr.d / 2) * fr.k });
  const keepBest = race.bestMs;
  const keepKey = race.key;
  race.reset();
  race.bestMs = 1;            /* no lap can beat 1 ms, so nothing is written to localStorage */
  const credited = [];
  let prev = toScene(eyeAt(fly.t0));
  let last = race.next;
  for (let n = 1; ; n += 1) {
    const t = fly.t0 + n / hz;
    if (t > fly.t1) break;
    const curr = toScene(eyeAt(t));
    race.update(prev, curr, t * 1000, t * 1000, true);
    if (race.next !== last) {
      credited.push({ station: last, t: Number(t.toFixed(3)) });
      last = race.next;
    }
    prev = curr;
  }
  const out = { stations: race.gates.length, credited: credited.length, laps: race.laps.slice(), next: race.next, list: credited };
  race.reset();
  race.bestMs = keepBest;
  race.key = keepKey;
  return out;
}
