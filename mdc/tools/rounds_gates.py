#!/usr/bin/env python3
"""Las lecturas puerta a puerta del directo, convertidas en lo que vuela el simulador (lo usa make_rounds.py).

De cada piloto de cada manga hay un fichero de lecturas (privado, fuera del repositorio: tools/ROUNDS.md,
"Where the sources are"): el instante en que pasa cada una de las 34 filas puntuadas y la puerta de
cronometraje, mas sus caidas, paradas, despegues, puertas repetidas y salidas de la linea. Aqui se hace:

  1. EL RELOJ. Las lecturas van en el reloj de la pantalla del directo, que se adelanta al cronometraje. Se
     pasan al reloj de la carrera (cero = senal de salida, el de FPVScores) sumando el adelanto del piloto en
     sus pasos lanzados por la puerta; cada paso por la puerta de cronometraje se ancla a FPVScores si los dos
     coinciden en AGREE_S o menos, y a la lectura si no (reloj_de_carrera).
  2. LA TABLA. Por vuelta, el instante (ms) de cada una de las 35 estaciones, o null si no se paso.
  3. EL MOVIMIENTO. Una lista de nudos (instante, sitio en la linea) por los que pasa el fantasma: las
     estaciones a su hora, el suelo donde cayo hasta que despega, la vuelta atras para repetir una puerta.
     El simulador los une con una curva monotona a trozos (src/game/rounds.js).

Nada de lo que escribe lleva texto del lector: solo numeros y codigos.

This file is part of the MDC edition of WebFPV (GPLv3 or later).
"""
import base64
import math
import re
import statistics
import struct

# Las 34 filas puntuadas de notes/gate_truth.json, en orden de paso: son las estaciones 0 a 33 de la secuencia
# del circuito. La estacion 34 es la fila 1, la puerta de cronometraje, que cierra la vuelta.
ROWS = [2, 3, 4, 5, 7, 8] + list(range(12, 21)) + list(range(22, 41))
STATIONS = len(ROWS) + 1
HONEYCOMB = (6, 7, 8, 9)  # las estaciones de las filas 12 a 15
# Puertas blancas lisas: con la regla antigua de lectura salen 0.08 s tarde (stream_gates.md, 3 y 6). Solo la
# manga de calibracion se leyo con esa regla y lo dice; las demas se leyeron ya con la regla corregida.
DOORWAYS = (1, 5, 24, 35, 40)
DOOR_LATE_S = 0.08
OLD_RULE_HEATS = ('h20r1',)
# Un paso por la puerta de cronometraje se ancla a FPVScores si la lectura (mas el adelanto) coincide en esto.
AGREE_S = 0.3
# Un adelanto de la pantalla fuera de este margen no es un adelanto: el cronometraje apunto otra cosa.
LEAD_MAX_S = 1.5
# El paso de SALIDA es el de FPVScores siempre que lo tenga, salvo en estos pilotos, que son los que el piloto
# dio por malos en el cronometraje (salida apuntada tarde, o salida antes de la senal). Una diferencia de
# decimas entre la lectura y el cronometraje en la salida no basta para llevarle la contraria al cronometraje.
START_FROM_TILE = ('h13r1:accifpv', 'h18r1:Drwhoop', 'h22r1:7s3nr3', 'h26r1:accifpv')
# Velocidad media maxima de un tramo entre dos estaciones seguidas, medida sobre la linea de referencia. Dos
# lecturas mas juntas que eso se separan lo justo, dentro de su margen de lectura (regulariza).
V_CAP = 11.0
# Lo que se retrocede por la linea para repetir una puerta, y la velocidad a la que se hace como mucho.
# Un tramo corto (menos de SHORT_M) no va mas de V_NEAR veces mas deprisa que el mas rapido de sus dos vecinos
# (por debajo de V_SLOW no se mira): en un tramo corto medio paso de lectura es un tiron que nadie dio.
V_NEAR = 1.6
V_SLOW = 7.0
SHORT_M = 3.0
BACK_M = 2.0
BACK_V = 8.0
BACK_A = 30.0
PAD_M = 2.5  # largo nominal del tramo plataforma-puerta; el simulador pone el suyo
INF = float('inf')

# De que lado paso el piloto cuando no entro por una puerta, donde la nota del lector lo dice sin duda. Clave:
# manga:piloto:instante del suceso en el fichero. L, R: a la izquierda o a la derecha de la pieza; O: por
# encima; U: por debajo. Sin entrada aqui el fantasma pasa por la linea, atenuado.
SIDES = {
    'h13r1:accifpv:64.1': 'R',
    'h13r1:Laia:165.5': 'L',
    'h16r1:Bladebreaker:15.75': 'L',
    'h19r1:FERRAN:63.3': 'L',
    'h19r1:FERRAN:156.1': 'L',
    'h21r1:guima:2.05': 'R',
    'h24r1:Jaume:100.7': 'O',
    'h25r1:Laia:11.9': 'U',
    'h28r1:Markytus:66.6': 'R',
    'h30r1:Drwhoop:25.85': 'L',
}

FLOOR, DIM, AIR = 1, 2, 4


def decode_shape(b64, scale):
    """Una vuelta de referencia (FPVGHST1): su duracion, sus parciales y la longitud recorrida muestra a muestra."""
    raw = base64.b64decode(b64)
    _, rate, count, dur, nsplit, _ = struct.unpack_from('<6I', raw, 8)
    splits = list(struct.unpack_from('<%dI' % nsplit, raw, 32))
    at = 32 + 4 * nsplit
    pos = [struct.unpack_from('<3f', raw, at + i * 20) for i in range(count)]
    arc = [0.0]
    for i in range(1, count):
        arc.append(arc[-1] + math.dist(pos[i], pos[i - 1]) / scale)
    return {'rate': rate, 'count': count, 'dur': dur, 'splits': splits, 'arc': arc}


class Course:
    """La linea de las dos vueltas como una sola coordenada en metros: 0 en la puerta de cronometraje al salir,
    negativa en el tramo desde la plataforma. El codigo que se guarda de un sitio es el instante (ms) de la
    vuelta de referencia en que la referencia estaba alli, con la vuelta 2 a continuacion de la 1."""

    def __init__(self, l1_b64, l2_b64, scale):
        self.laps = [decode_shape(l1_b64, scale), decode_shape(l2_b64, scale)]
        self.base = [0.0, self._arc(0, self.laps[0]['dur'])]
        self.end = self.base[1] + self._arc(1, self.laps[1]['dur'])
        self.station = [[self.base[n] + self._arc(n, s) for s in self.laps[n]['splits']] for n in (0, 1)]
        for n in (0, 1):
            if len(self.laps[n]['splits']) != STATIONS:
                raise SystemExit('a reference lap does not have %d splits' % STATIONS)

    def _arc(self, n, ms):
        lap = self.laps[n]
        s = max(0.0, min(lap['count'] - 1.0, ms * lap['rate'] / 1000.0))
        i = min(int(s), lap['count'] - 2)
        return lap['arc'][i] + (lap['arc'][i + 1] - lap['arc'][i]) * (s - i)

    def start(self, n):
        return self.base[n]

    def code(self, m):
        """Metros de la linea -> el codigo que se guarda."""
        if m < 0:
            return max(-1000.0, m / PAD_M * 1000.0)
        n = 0 if m < self.base[1] else 1
        lap = self.laps[n]
        a = min(m - self.base[n], lap['arc'][-1])
        lo, hi = 0, lap['count'] - 1
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if lap['arc'][mid] <= a:
                lo = mid
            else:
                hi = mid
        span = lap['arc'][hi] - lap['arc'][lo]
        ms = (lo + ((a - lap['arc'][lo]) / span if span > 0 else 0.0)) * 1000.0 / lap['rate']
        ms = min(ms, lap['dur'])
        return ms + (self.laps[0]['dur'] if n else 0)

    def ref_s(self, m):
        """El instante (s) de la referencia en ese sitio, con la vuelta 2 detras de la 1."""
        return self.code(m) / 1000.0


def lin(x, xs, ys):
    """Interpolacion lineal a trozos, constante fuera."""
    if x <= xs[0]:
        return ys[0]
    for i in range(1, len(xs)):
        if x <= xs[i]:
            u = (x - xs[i - 1]) / (xs[i] - xs[i - 1]) if xs[i] > xs[i - 1] else 0
            return ys[i - 1] + (ys[i] - ys[i - 1]) * u
    return ys[-1]


def reloj_de_carrera(heat_id, gp, fpv_cross):
    """El reloj. Devuelve (pasos por la puerta en el reloj de carrera, de donde sale cada uno 'f' o 't', la
    funcion que pasa una lectura al reloj de carrera, el adelanto usado, la correccion de puertas aplicada)."""
    door = DOOR_LATE_S if heat_id in OLD_RULE_HEATS else 0.0
    tile = [gp['holeshotS'] - door]
    for lap in gp['laps']:
        if lap.get('finishS') is None:
            break
        tile.append(lap['finishS'] - door)
    leads = []
    for j, t in enumerate(tile):
        f = fpv_cross[j] if j < len(fpv_cross) else None
        leads.append(None if f is None else f - t)
    ok = [v for v in leads[1:] if v is not None and 0 <= v <= LEAD_MAX_S]
    if ok and max(ok) - min(ok) > AGREE_S:
        ok = [min(ok)]  # los dos no pueden ser el adelanto: el mayor es el cronometraje, que llego tarde
    if ok:
        lead = sum(ok) / len(ok)
    elif leads[0] is not None and 0 <= leads[0] <= LEAD_MAX_S:
        lead = leads[0]  # no hay paso lanzado: el de la salida
    else:
        lead = None
    if lead is None:
        raise SystemExit('%s %s: no tile lead can be taken from any crossing' % (heat_id, gp['callsign']))
    race, src = [], []
    for j, t in enumerate(tile):
        f = fpv_cross[j] if j < len(fpv_cross) else None
        agree = f is not None and abs(t + lead - f) <= AGREE_S
        if j == 0 and f is not None:
            agree = '%s:%s' % (heat_id, gp['callsign']) not in START_FROM_TILE
        if agree:
            race.append(f)
            src.append('f')
        else:
            race.append(t + lead)
            src.append('t')
    off = [r - t for r, t in zip(race, tile)]

    def to_race(ts, row=None):
        if row in DOORWAYS:
            ts -= door
        return ts + lin(ts, tile, off)

    return race, src, to_race, lead, door


def regulariza(course, cross, table):
    """Dos lecturas seguidas mas juntas de lo que la linea deja a V_CAP (o a V_NEAR veces sus vecinas) se separan lo justo, a partes iguales
    (el paso por la puerta de cronometraje no se mueve). Devuelve cuantas se tocaron y el mayor cambio (s)."""
    before = [row[:] for row in table]
    for _ in range(200):
        moved = False
        for n, row in enumerate(table):
            ts = [cross[n]] + row
            ms = [course.start(n)] + course.station[n]
            for k in range(STATIONS):
                a, b = ts[k], ts[k + 1]
                if a is None or b is None:
                    continue
                cap = V_CAP
                # ...ni mucho mas deprisa que los dos tramos de al lado: seria un tiron que nadie dio, es el
                # medio paso de la lectura en un tramo corto.
                near = []
                for j in (k - 1, k + 1):
                    if 0 <= j < STATIONS and ts[j] is not None and ts[j + 1] is not None and ts[j + 1] > ts[j]:
                        near.append((ms[j + 1] - ms[j]) / (ts[j + 1] - ts[j]))
                if near and ms[k + 1] - ms[k] < SHORT_M:
                    cap = min(cap, max(V_NEAR * max(near), V_SLOW))
                need = (ms[k + 1] - ms[k]) / cap - (b - a)
                if need <= 0.0005:
                    continue
                fixed_a = k == 0
                fixed_b = k + 1 == STATIONS
                if fixed_a and fixed_b:
                    continue
                if fixed_a:
                    ts[k + 1] = b + need
                elif fixed_b:
                    ts[k] = a - need
                else:
                    ts[k] = a - need / 2
                    ts[k + 1] = b + need / 2
                moved = True
            table[n] = ts[1:]
        if not moved:
            break
    shifts = [abs(x - y) for r0, r1 in zip(before, table) for x, y in zip(r0, r1) if x is not None and abs(x - y) > 0.0005]
    return len(shifts), (max(shifts) if shifts else 0.0)


def gates_for(course, heat_id, gp, fpv_cross):
    """Todo lo de un piloto en una manga. fpv_cross: los pasos por la puerta segun FPVScores (s desde la senal),
    o None donde no hay."""
    who = '%s %s' % (heat_id, gp['callsign'])
    cross, src, to_race, lead, door = reloj_de_carrera(heat_id, gp, fpv_cross)
    done = len(cross) - 1  # vueltas cerradas
    finished = not gp.get('dnf') and done >= len(gp['laps'])
    # 2. La tabla.
    table, conf = [], []
    extras = []  # (t, estacion (n, k), clase, lado)
    for n, lap in enumerate(gp['laps'][:2]):
        if [p['row'] for p in lap['passes']] != ROWS:
            raise SystemExit('%s lap %d: the rows are not the 34 scored rows in order' % (who, n + 1))
        row, cf = [], []
        for k, p in enumerate(lap['passes']):
            t = None if p['tS'] is None else to_race(p['tS'], p['row'])
            row.append(t)
            cf.append('-' if t is None else {'tight': 't', 'normal': 'n', 'loose': 'l', 'inferred': 'i'}.get(p.get('conf'), 'n'))
            for key, kind in (('firstPassS', 'first'), ('againS', 'again'), ('firstAttemptS', 'attempt'), ('missedAtS', 'miss')):
                if p.get(key) is not None:
                    extras.append((to_race(p[key], p['row']), (n, k), kind, '?'))
        end = cross[n + 1] if n + 1 < len(cross) else None
        row.append(end)
        cf.append('-' if end is None else ('t' if src[n + 1] == 'f' else 'n'))
        # Una fila sin leer porque se perdio el video, con las dos vecinas leidas: se coloca entre ellas en la
        # proporcion de la referencia, marcada como inferida.
        for k, p in enumerate(lap['passes']):
            if row[k] is None and 'video' in (p.get('why') or '').lower() and 0 < k and row[k - 1] is not None and row[k + 1] is not None:
                sp = course.laps[n]['splits']
                u = (sp[k] - sp[k - 1]) / (sp[k + 1] - sp[k - 1])
                row[k] = row[k - 1] + (row[k + 1] - row[k - 1]) * u
                cf[k] = 'i'
        table.append(row)
        conf.append(cf)
    for n, row in enumerate(table):
        prev = cross[n]
        for k, t in enumerate(row):
            if t is not None:
                if t <= prev:
                    raise SystemExit('%s lap %d station %d: times do not rise' % (who, n + 1, k))
                prev = t
    nreg, maxreg = regulariza(course, cross, table)

    # Los sucesos, en el reloj de carrera.
    evs = []
    for e in gp.get('events', []):
        evs.append({'t': to_race(e['tS']), 'ts': e['tS'], 'kind': e['kind'], 'dur': e.get('durS'),
                    'note': '%s %s' % (e.get('where') or '', e.get('note') or '')})
    evs.sort(key=lambda e: e['t'])
    race_end = cross[-1] if finished else INF

    def station_at(t):
        """La estacion que toca despues del instante t: la siguiente a la ultima pasada antes de t."""
        last = (0, -1)
        for n, row in enumerate(table):
            for k, v in enumerate(row):
                if v is not None and v < t:
                    last = (n, k)
        n, k = last
        return (n, k + 1) if k + 1 < STATIONS else ((n + 1, 0) if n + 1 < len(table) else None)

    # Salida de la plataforma.
    leave = None
    for e in evs:
        if e['kind'] == 'restart' and e['ts'] <= gp['holeshotS'] and 'pad' in e['note']:
            leave = e['t']
    if leave is None:
        leave = 0.0 if cross[0] <= 4.0 else cross[0] - 1.8
    leave = min(leave, cross[0] - 0.4)

    # Paradas: en el suelo (FLOOR), en el aire (AIR) o fuera de la linea sin saber donde (DIM).
    holds, dims = [], []
    counts = {'down': 0, 'bump': 0, 'off': 0, 'again': 0, 'loss': 0}
    floor_until = -INF
    for i, e in enumerate(evs):
        if e['t'] <= cross[0] or e['t'] >= race_end:
            continue
        side = SIDES.get('%s:%s:%s' % (heat_id, gp['callsign'], ('%.2f' % e['ts']).rstrip('0').rstrip('.')))
        if e['kind'] == 'skipped_gate' or side:
            st = station_at(e['t'])
            if st:
                extras.append((e['t'], st, 'miss', side or '?'))
            continue
        if e['kind'] == 'crash':
            restart = None
            for f in evs[i + 1:]:
                if f['kind'] == 'crash':
                    break
                if f['kind'] == 'restart':
                    restart = f['t']
                    break
            if restart is None and re.search(r'did not land|no landing', e['note'], re.I):
                holds.append([e['t'], e['t'] + (e['dur'] or 0.5), AIR])
                counts['bump'] += 1
            else:
                if restart is None:
                    restart = e['t'] + e['dur'] if e['dur'] else INF
                holds.append([e['t'], restart, FLOOR])
                floor_until = max(floor_until, restart)
                counts['down'] += 1
        elif e['kind'] == 'stop':
            if e['t'] < floor_until:
                continue  # es la caida de antes
            end = e['t'] + e['dur'] if e['dur'] else INF
            air = re.search(r'hover|not on the ground|no landing|no disarm|creep', e['note'], re.I)
            holds.append([e['t'], end, AIR if air else FLOOR])
            if not air:
                floor_until = max(floor_until, end)
                counts['down'] += 1
        elif e['kind'] == 'off_course':
            holds.append([e['t'], e['t'] + (e['dur'] or 1.0), DIM])
            counts['off'] += 1
        elif e['kind'] == 'video_loss' and e['dur']:
            dims.append([e['t'], e['t'] + e['dur']])
            counts['loss'] += 1
    if not finished and not any(h[1] == INF for h in holds):
        # No acabo y ningun suceso dice donde quedo: en el suelo desde un segundo despues de su ultima lectura.
        last = max([cross[-1]] + [t for row in table for t in row if t is not None])
        holds.append([max([last + 1.0] + [h[1] + 0.2 for h in holds]), INF, FLOOR])
        counts['down'] += 1

    # Pasos de mas por el panal: cada instante en que una celda lleno la imagen y no es uno de los cuatro puntuados.
    allx = gp.get('honeycombCrossingsAllS') or {}
    for n in range(len(table)):
        for ts in allx.get('lap%d' % (n + 1), []):
            t = to_race(ts)
            scored = [(table[n][k], k) for k in HONEYCOMB if table[n][k] is not None]
            if any(abs(t - v) < 0.2 for v, _ in scored) or t >= race_end:
                continue
            before = [k for v, k in scored if v <= t]
            extras.append((t, (n, before[-1] if before else HONEYCOMB[0]), 'extra', '?'))

    # Los puntos de paso obligado, por orden de tiempo.
    way = [[cross[0], course.start(0), 'x', None]]
    for n, row in enumerate(table):
        for k, t in enumerate(row):
            if t is not None:
                way.append([t, course.station[n][k], 'x', (n, k)])
    misses = []
    for t, (n, k), kind, side in sorted(extras):
        if kind == 'miss' and any(abs(t - m[0]) < 1.0 for m in misses):
            # el mismo fallo dicho dos veces (en la fila y en los sucesos): vale el lado de quien lo sepa
            for m in misses:
                if abs(t - m[0]) < 1.0 and m[1] == '?':
                    m[1] = side
            continue
        if any(abs(t - w[0]) < 0.12 for w in way):
            continue
        m = course.station[n][k]
        if kind == 'attempt':
            m -= 0.4
        way.append([t, m, kind, (n, k)])
        if kind == 'miss':
            misses.append([t, side])
        if kind != 'attempt':
            counts['again'] += 1
    way.sort(key=lambda w: w[0])
    # Un paso repetido de mas que no cabe en el orden (queda por delante de una estacion que aun no toca) se deja.
    clean = []
    for w in way:
        if w[2] != 'x' and clean and w[1] > max(v[1] for v in clean) + 0.01:
            nxt = [v for v in way if v[2] == 'x' and v[0] > w[0]]
            if nxt and w[1] > nxt[0][1] + 0.01:
                continue
        clean.append(w)
    way = clean
    # Un paso de mas (una puerta fallada, un primer paso) leido tan cerca de sus vecinos que la linea no cabe a
    # V_CAP se mueve lo justo entre los dos; si no cabe, se deja fuera.
    clean = [way[0]]
    for i in range(1, len(way)):
        w = way[i]
        if w[2] != 'x':
            p = clean[-1]
            q = next((v for v in way[i + 1:] if v[2] == 'x'), None)
            lo = p[0] + max(0.0, w[1] - p[1]) / V_CAP + 0.05
            hi = (q[0] - max(0.0, q[1] - w[1]) / V_CAP - 0.05) if q else INF
            if lo > hi:
                continue
            t = min(max(w[0], lo), hi)
            for m in misses:
                if m[0] == w[0]:
                    m[0] = t
            w[0] = t
        clean.append(w)
    way = clean

    # El ritmo del piloto: la mediana de su tiempo entre estaciones seguidas contra el de la referencia, en los
    # tramos sin sucesos.
    busy = [(h[0], h[1]) for h in holds] + [(w[0] - 0.01, w[0] + 0.01) for w in way if w[2] != 'x']
    ratios = []
    for a, b in zip(way, way[1:]):
        if a[2] == 'x' and b[2] == 'x' and b[1] > a[1] and not any(lo < b[0] and hi > a[0] for lo, hi in busy):
            ref = course.ref_s(b[1]) - course.ref_s(a[1])
            if ref > 0.2:
                ratios.append((b[0] - a[0]) / ref)
    pace = statistics.median(ratios) if ratios else 1.0

    # 3. Los nudos.
    knots = [[leave, -PAD_M, 0], [way[0][0], way[0][1], 0]]
    holds.sort()
    hi = 0

    def leg(a, b, mine):
        """De un punto de paso al siguiente, con las paradas que caen entre los dos."""
        ta, ma = a[0], a[1]
        tb, mb = b[0], b[1]
        back = mb <= ma + 0.01
        if back:
            fly = (tb - ta) - sum(min(h[1], tb) - h[0] for h in mine)
            # corto si hay poco tiempo: ida y vuelta desde parado sin tirones (BACK_A)
            d = min(BACK_M, max(0.1, BACK_A * fly * fly / 24), max(0.1, (BACK_V * max(fly, 0.1) - (ma - mb)) / 2))
            # pasa de largo un poco antes de dar la vuelta: por la puerta se pasa volando, no parando en ella
            pts = [ma, ma + d / 2, mb - d, mb]
        else:
            pts = [ma, mb]
        cum = [0.0]
        for p0, p1 in zip(pts, pts[1:]):
            cum.append(cum[-1] + abs(p1 - p0))
        path = cum[-1]
        # Las paradas, recortadas al tramo. Una parada medida (suelo, aire) manda; una salida de la linea se
        # acorta si no deja tiempo para volar el tramo.
        exp = (course.ref_s(mb) - course.ref_s(ma)) * pace if not back else None
        out = []
        t = ta + 0.05
        for h in mine:
            # una caida es un golpe y para en seco; una parada en el aire o una salida de la linea dejan sitio
            # para frenar y para volver a arrancar
            soft = 0.0 if h[2] == FLOOR else 0.35
            h0 = max(h[0], t + soft)
            h1 = min(h[1], tb - 0.15 - soft)
            if h1 - h0 < 0.1:
                continue
            out.append([h0, h1, h[2]])
            t = h1 + 0.05
        if exp is not None:
            fly = (tb - ta) - sum(h[1] - h[0] for h in out)
            lack = min(0.75 * exp, 0.75 * (tb - ta)) - fly
            for h in reversed(out):
                if lack <= 0:
                    break
                if h[2] == DIM:
                    cut = min(lack, h[1] - h[0])
                    h[1] -= cut
                    lack -= cut
            out = [h for h in out if h[1] - h[0] >= 0.25 or h[2] != DIM]
        fly = (tb - ta) - sum(h[1] - h[0] for h in out)
        tau = min(fly, exp) if exp else fly
        tau = max(tau, 0.05)
        vmax = max(1.5 * path / tau, 4.0)
        # Donde esta en cada parada: a su ritmo desde el punto anterior, sin pasarse del siguiente.
        room = 0.3 if path > 0.6 else path / 2
        s, flown, last = [], 0.0, ta
        for h in out:
            flown += h[0] - last
            last = h[1]
            s.append(min(path * flown / tau, path - room))
        # Hacia atras: que lo que queda se pueda volar, y que no retroceda.
        nxt_t, nxt_s = tb, path
        for i in range(len(out) - 1, -1, -1):
            s[i] = min(max(s[i], nxt_s - vmax * max(nxt_t - out[i][1], 0.0)), nxt_s)
            nxt_t, nxt_s = out[i][0], s[i]
        for i in range(1, len(s)):
            s[i] = max(s[i], s[i - 1])

        def at(v):
            for j in range(1, len(pts)):
                if v <= cum[j] or j == len(pts) - 1:
                    span = cum[j] - cum[j - 1]
                    return pts[j - 1] + (pts[j] - pts[j - 1]) * ((v - cum[j - 1]) / span if span > 0 else 0)

        anchors = [(ta, 0.0)]
        for h, v in zip(out, s):
            anchors += [(h[0], v), (h[1], v)]
        anchors.append((tb, path))
        added = []
        for h, v in zip(out, s):
            added.append([h[0], at(v), h[2]])
            added.append([h[1], at(v), 0])
        for j in range(1, len(pts) - 1):
            v = cum[j]
            for (t0, s0), (t1, s1) in zip(anchors, anchors[1:]):
                if s0 < v - 0.02 and s1 > v + 0.02 and t1 - t0 > 0.1:
                    tt = t0 + (t1 - t0) * (v - s0) / (s1 - s0)
                    tt = min(max(tt, t0 + 0.05), t1 - 0.05)
                    added.append([tt, pts[j], 0])
                    break
        added.sort(key=lambda kn: kn[0])
        return added

    for a, b in zip(way, way[1:]):
        mine = []
        while hi < len(holds) and holds[hi][0] < b[0] - 0.15:
            if holds[hi][0] >= a[0] - 0.05 or holds[hi][1] > a[0] + 0.3:
                mine.append(holds[hi])
            hi += 1
        knots += leg(a, b, mine)
        knots.append([b[0], b[1], 0])
    # La cola de quien no acabo: sigue a su ritmo hasta la caida de la que no se levanta.
    tail = holds[hi:]
    if not finished:
        last = way[-1]
        st = station_at(last[0] + 0.001)
        limit = (course.station[st[0]][st[1]] if st else course.end) - 0.3
        t, m = last[0], last[1]
        c0 = course.ref_s(m)
        flown = 0.0
        for h in tail:
            h0 = max(h[0], t + 0.05)
            flown += h0 - t
            # el sitio: el de la referencia tras ese tiempo de vuelo a su ritmo
            want = c0 + flown / pace
            lo, hi2 = m, max(m, limit)
            for _ in range(40):
                mid = (lo + hi2) / 2
                if course.ref_s(mid) < want:
                    lo = mid
                else:
                    hi2 = mid
            m = max(m, min(lo, limit))
            knots.append([h0, m, h[2]])
            if h[1] == INF:
                break
            knots.append([h[1], m, 0])
            t = h[1]
        if knots[-1][2] != FLOOR:
            knots[-1][2] = FLOOR
    # Instantes estrictamente crecientes.
    fixed = [knots[0]]
    for kn in knots[1:]:
        if kn[0] <= fixed[-1][0] + 0.02:
            if abs(kn[1] - fixed[-1][1]) < 0.05:
                fixed[-1][2] = fixed[-1][2] or kn[2]
                continue
            kn[0] = fixed[-1][0] + 0.03
        fixed.append(kn)
    knots = fixed

    ms = lambda v: int(round(v * 1000))
    flat = []
    for t, m, f in knots:
        flat += [ms(t), int(round(course.code(m))), f]
    quality = [sum(c.count(x) for c in conf) for x in ('t', 'n', 'l', 'i')]
    passed = [sum(1 for t in row if t is not None) for row in table]
    # Lo que la hora publicada se retrasa respecto a la imagen del directo: la mediana, sobre las estaciones
    # leidas, de la hora en el reloj de carrera menos la lectura tal como esta en el fichero. Es lo que hay que
    # sumar al reloj de la pantalla para que este fantasma pase cada puerta cuando la pasa su imagen.
    shown = []
    for n, lap in enumerate(gp['laps'][:2]):
        for k, p in enumerate(lap['passes']):
            if p['tS'] is not None and table[n][k] is not None and conf[n][k] != 'i':
                shown.append(table[n][k] - p['tS'])
    notpassed = []
    for n, row in enumerate(table):
        if n < done:
            notpassed += [(n + 1, k + 1) for k, t in enumerate(row) if t is None]
    return {
        'cross': [ms(v) for v in cross],
        'src': ''.join(src),
        'lead': lead,
        'shown': statistics.median(shown) if shown else lead,
        'door': door,
        'finished': finished,
        'done': done,
        'passed': passed,
        'notpassed': notpassed,
        'pace': pace,
        'reg': (nreg, maxreg),
        'counts': counts,
        'quality': quality,
        'file': {
            'g': [[None if t is None else ms(t) for t in row] for row in table],
            'c': [''.join(cf) for cf in conf],
            'k': flat,
            **({'dim': [[ms(a), ms(b)] for a, b in dims]} if dims else {}),
            **({'miss': [[ms(t), s] for t, s in misses]} if misses else {}),
        },
    }
