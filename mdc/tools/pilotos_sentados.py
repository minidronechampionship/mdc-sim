# Pilotos sentados de la final de Manresa: cambia los de tres cajas (piernas, cuerpo, cabeza) por pilotos
# FPV hechos con cajas pequeñas: brazos hacia delante, manos en la emisora (con antenas) y gafas FPV con
# su banda, su antena y un led encendido. Solo cajas («block»), así que es el mismo formato del circuito.
#
#   python -I mdc/tools/pilotos_sentados.py mdc/mdc-2026-final-manresa.json
#
# Quita los «Seated pilot …» que haya y los vuelve a poner en las sillas de SILLAS, así que se puede
# repetir. Medidas en metros; cada pieza se da en el sistema del piloto: lado (+ = su izquierda),
# delante (desde el centro de la silla, hacia donde mira) y altura de la base desde el asiento.
#
# This file is part of the MDC edition of WebFPV (GPLv3 or later).
import json, math, sys

SEAT = 0.425                                   # el asiento de la silla: a media altura (src/props/room.js)
SILLAS = {                                     # silla, por su posición (x, y): (camiseta, pelo)
    (6.7, 18.0): ('#b9b7a8', '#3b2a20'),       # por posición y no por id: los ids cambian al añadir piezas antes
    (7.3, 18.25): ('#5f7466', '#1e1a18'),
    (6.7, 15.95): ('#3a3d42', '#6b4a2b'),
}
SKIN, JEANS, SHOES, BLACK, RADIO = '#c9a184', '#3a3f4a', '#202226', '#121316', '#1b1d22'


def piezas(shirt, hair):
    # (nombre, lado, delante, base, ancho (lado), fondo (delante), alto, color, extra)
    p = [
        ('legs', 0, 0.12, 0.0, 0.38, 0.40, 0.13, JEANS),          # muslos sobre el asiento
        ('shin', 0.10, 0.34, -SEAT, 0.12, 0.12, SEAT, JEANS),     # piernas hasta el suelo
        ('shin', -0.10, 0.34, -SEAT, 0.12, 0.12, SEAT, JEANS),
        ('shoe', 0.10, 0.40, -SEAT, 0.11, 0.24, 0.08, SHOES),
        ('shoe', -0.10, 0.40, -SEAT, 0.11, 0.24, 0.08, SHOES),
        ('body', 0, -0.07, 0.05, 0.36, 0.22, 0.50, shirt),        # torso, apoyado en el respaldo
        ('arm', 0.225, -0.05, 0.25, 0.09, 0.10, 0.28, shirt),     # brazos: del hombro al codo
        ('arm', -0.225, -0.05, 0.25, 0.09, 0.10, 0.28, shirt),
        ('forearm', 0.17, 0.10, 0.21, 0.08, 0.24, 0.08, shirt),   # antebrazos hacia delante
        ('forearm', -0.17, 0.10, 0.21, 0.08, 0.24, 0.08, shirt),
        ('hand', 0.12, 0.25, 0.20, 0.07, 0.08, 0.07, SKIN),       # manos a los lados de la emisora
        ('hand', -0.12, 0.25, 0.20, 0.07, 0.08, 0.07, SKIN),
        ('radio', 0, 0.27, 0.19, 0.20, 0.11, 0.07, RADIO),        # la emisora
        ('radio antenna', 0.07, 0.30, 0.26, 0.015, 0.015, 0.13, BLACK),
        ('radio antenna', -0.07, 0.30, 0.26, 0.015, 0.015, 0.13, BLACK),
        ('neck', 0, -0.04, 0.55, 0.10, 0.10, 0.06, SKIN),
        ('head', 0, -0.02, 0.60, 0.19, 0.21, 0.22, SKIN),
        ('hair', 0, -0.03, 0.79, 0.20, 0.22, 0.05, hair),
        ('hair', 0, -0.12, 0.64, 0.20, 0.03, 0.17, hair),         # pelo de la nuca
        ('goggles strap', 0, -0.02, 0.69, 0.205, 0.22, 0.03, BLACK),
        ('goggles', 0, 0.11, 0.66, 0.21, 0.09, 0.085, BLACK),     # las gafas FPV, delante de los ojos
        ('goggles antenna', -0.08, 0.10, 0.745, 0.012, 0.012, 0.07, BLACK),
    ]
    out = [x + ({},) for x in p]
    out.append(('goggles led', 0.07, 0.157, 0.72, 0.025, 0.006, 0.012, '#3cff96', {'emissive': '#3cff96', 'glow': 0.8}))
    return out


def main(path):
    d = json.load(open(path, encoding='utf-8'))
    els = [e for e in d['elements'] if not e['name'].startswith('Seated pilot')]
    def silla(x, y):
        hay = [e for e in els if e['type'] == 'chair' and abs(e['position']['x'] - x) < 0.01 and abs(e['position']['y'] - y) < 0.01]
        if len(hay) != 1:
            sys.exit('pilotos: silla en (%s, %s): %d encontradas' % (x, y, len(hay)))
        return hay[0]
    nid = max(int(e['id'].split('-')[1]) for e in d['elements'] if e['id'].split('-')[1].isdigit()) + 1
    for (sx, sy), (shirt, hair) in SILLAS.items():
        c = silla(sx, sy)
        fx, fy = round(math.cos(c['yaw'])), round(math.sin(c['yaw']))   # hacia donde mira (cuartos de vuelta)
        lx, ly = -fy, fx                                                  # su izquierda
        x0, y0, z0 = c['position']['x'], c['position']['y'], c['position']['z'] + SEAT
        for name, side, fwd, base, w, dp, h, col, extra in piezas(shirt, hair):
            along_x = abs(fx) == 1                                       # cajas sin girar: medidas en x / y
            e = {
                'id': f'el-{nid}', 'type': 'block', 'name': f'Seated pilot ({name})',
                'position': {'x': round(x0 + fx * fwd + lx * side, 4), 'y': round(y0 + fy * fwd + ly * side, 4),
                             'z': round(z0 + base, 4)},
                'yaw': 0, 'pitch': 0, 'yawOverridden': True,
                'dims': {'width': dp if along_x else w, 'depth': w if along_x else dp, 'height': h},
                'color': col, **extra, 'solid': False,
            }
            els.append(e)
            nid += 1
    d['elements'] = els
    json.dump(d, open(path, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    print('pilotos:', sum(1 for e in els if e['name'].startswith('Seated pilot')), 'cajas')


if __name__ == '__main__':
    main(sys.argv[1])
