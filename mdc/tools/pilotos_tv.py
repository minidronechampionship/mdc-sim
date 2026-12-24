#!/usr/bin/env python3
"""Lo que la presentación de una ronda dice de cada piloto (src/mdc/tele.js), sacado de los datos de la web de la MDC.

  python mdc/tools/pilotos_tv.py <carpeta public/data de la web> <temporada-2026.yml> <rondas ya corridas>

Escribe mdc/rounds/mdc26/pilotos.json: el nombre de la web, la foto (solo el nombre del archivo: la foto se pide a la web y
no está en este repositorio), y el puesto, los puntos y el mejor resultado ANTES de esa carrera, para no contar el final.
Quien no está en la clasificación (invitados) sale solo con su nombre.
"""
import json
import pathlib
import sys

import yaml

datos, temporada, corridas = pathlib.Path(sys.argv[1]), sys.argv[2], int(sys.argv[3])
SET = pathlib.Path(__file__).resolve().parent.parent / 'rounds' / 'mdc26'
# El nombre de FPVScores (index.json) y el de la web, cuando no son el mismo.
IGUALES = {'accifpv': 'ACCI FPV', 'Drwhoop': 'Dr. Whoop', 'girino': 'Girino', 'guima': 'Guima', 'nukel': 'Nukel'}

fichas = yaml.safe_load((datos / 'pilotos.yml').read_text(encoding='utf-8'))
clas = yaml.safe_load((datos / temporada).read_text(encoding='utf-8'))['clasificacion']
suma = {n: sum(p[:corridas]) for n, p in clas.items()}
out = {}
for p in json.loads((SET / 'index.json').read_text(encoding='utf-8'))['pilots']:
    nombre = IGUALES.get(p['name'], p['name'])
    d = {'nombre': nombre}
    foto = (fichas.get(nombre) or {}).get('foto')
    if foto:
        d['foto'] = foto
    if suma.get(nombre):
        d['pos'] = 1 + sum(v > suma[nombre] for v in suma.values())
        d['puntos'] = suma[nombre]
        puestos = [1 + sum(q[r] > clas[nombre][r] for q in clas.values()) if clas[nombre][r] else 99 for r in range(corridas)]
        d['mejor'] = {'puesto': min(puestos), 'rondas': [r + 1 for r, v in enumerate(puestos) if v == min(puestos)]}
    out[p['id']] = d
(SET / 'pilotos.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
print(len(out), 'pilotos;', 'sin clasificar:', ', '.join(d['nombre'] for d in out.values() if 'pos' not in d))
