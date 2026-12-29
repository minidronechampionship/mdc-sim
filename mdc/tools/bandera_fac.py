"""Dibuja mdc/img/bandera-fac.webp: la banderola de la Federació Aèria Catalana de la final (DJI 0018, 16-18 s).

    python -I mdc/tools/bandera_fac.py RUTA/fac.png

fac.png es el logotipo oficial, el mismo de la web de la MDC; aquí solo se gira, las letras van en gris oscuro y
el dibujo rojo más pequeño que las letras, como en la tela. Los iconos están redibujados a mano de las tomas; los tres de abajo salen doblados o quemados y son aproximados.
La imagen lleva dos mitades: la cara de delante (mástil a la izquierda) y la de detrás (a la derecha), las dos legibles.
La silueta la recorta src/render/scene.js (featherPath); la funda negra del mástil sigue la misma curva.

This file is part of the MDC edition of WebFPV (GPLv3 or later).
"""
import math
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

W, H, S = 448, 2048, 3
TELA, TINTA, GRIS, MASTIL = '#fbfbf8', (58, 57, 60), '#8f8d8f', '#17181b'


def curva(n=60):
    """La del mástil, de abajo a la punta: la misma que featherPath."""
    p = [(0, 0.74), (0, 0.9), (0.42, 1), (1, 1)]
    out = [(0, 0)]
    for i in range(n + 1):
        t = i / n
        k = ((1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3)
        out.append((sum(a * q[0] for a, q in zip(k, p)), sum(a * q[1] for a, q in zip(k, p))))
    return out


def lado(v):
    """El lado libre a la altura v (0 abajo, 1 en la punta): el mismo de featherPath."""
    p = [(1, 1), (0.975, 0.72), (0.985, 0.42), (0.92, 0.022)]
    mejor = min((i / 200 for i in range(201)), key=lambda q: abs(bez(p, q)[1] - v))
    return bez(p, mejor)[0]


def bez(p, t):
    k = ((1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3)
    return sum(a * q[0] for a, q in zip(k, p)), sum(a * q[1] for a, q in zip(k, p))


def pieza(ruta, caja, k, tinta=None):
    """Un trozo del logotipo, ampliado k veces, girado y con los bordes otra vez nítidos."""
    im = Image.open(ruta).convert('RGBA').crop(caja)
    im = im.crop(im.getchannel('A').getbbox())
    im = im.resize((round(im.width * k * 4), round(im.height * k * 4)), Image.LANCZOS)
    a = im.getchannel('A').point(lambda v: max(0, min(255, round((v - 128) * 5 + 128))))
    if tinta:
        im.paste(tinta, (0, 0, im.width, im.height))
    im.putalpha(a)
    return im.resize((im.width // 4, im.height // 4), Image.LANCZOS).rotate(90, expand=True)


def pliegues():
    """Las arrugas de la tela: sombras suaves que bajan desde la curva del mástil hacia el lado libre."""
    im = Image.new('L', (W, H), 255)
    for u0, v0, u1, v1, g, s in ((.10, .86, .62, .10, 26, 16), (.30, .95, .88, .38, 20, 12), (.55, .99, .95, .62, 14, 12),
                                 (.05, .60, .40, .02, 30, 12), (.70, .40, .84, .0, 18, 18), (.45, .30, .66, .0, 16, 12)):
        capa = Image.new('L', (W, H), 0)
        ImageDraw.Draw(capa).line([(u0 * W, (1 - v0) * H), (u1 * W, (1 - v1) * H)], fill=s, width=g)
        im = ImageChops.subtract(im, capa.filter(ImageFilter.GaussianBlur(g * 0.7)))
    return im


# Cada icono, en blanco sobre su mancha gris: ('p', puntos) relleno, ('l', grueso, puntos) raya, ('o', x, y, rx, ry) óvalo.
def arco(cx, cy, rx, ry, a0, a1, n=16):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n)))
            for i in range(n + 1)]


ICONOS = [
    # ala delta
    [('p', [(-.78, .16), (-.3, -.14), (.08, -.34), (.4, -.1), (.8, .06), (.3, .06), (.05, -.08), (-.3, .06)]), ('l', .05, [(.05, -.2), (.0, .2)]),
     ('l', .09, [(-.22, .24), (.1, .16)])],
    # globo
    [('l', .06, arco(0, -.2, .5, .5, 0, 360)), ('l', .05, arco(0, -.2, .27, .5, 0, 360)), ('l', .06, [(0, -.7), (0, .3)]),
     ('l', .05, [(-.38, .1), (-.12, .46)]), ('l', .05, [(.38, .1), (.12, .46)]), ('p', [(-.14, .46), (.14, .46), (.11, .7), (-.11, .7)])],
    # avioneta acrobática
    [('p', [(-.72, .2), (-.5, .04), (.45, .0), (.6, -.28), (.74, -.26), (.72, .22), (.4, .26), (-.5, .34)]),
     ('p', [(-.5, -.52), (-.28, -.56), (.3, .12), (.02, .2)]), ('o', -.38, .42, .09, .09), ('l', .05, [(-.76, -.04), (-.7, .42)])],
    # dron
    [('l', .1, [(-.55, -.1), (-.2, -.06), (.2, -.06), (.55, -.1)]), ('p', [(-.24, -.14), (.24, -.14), (.18, .1), (-.18, .1)]),
     ('l', .06, [(-.85, -.2), (-.3, -.2)]), ('l', .06, [(.3, -.2), (.85, -.2)]), ('l', .05, [(-.16, .08), (-.26, .34)]),
     ('l', .05, [(.16, .08), (.26, .34)]), ('o', 0, .18, .1, .1)],
    # parapente
    [('p', arco(.15, .2, .72, .78, 188, 318) + arco(.2, .3, .52, .62, 318, 188)), ('l', .025, [(-.4, -.02), (.28, .55)]),
     ('l', .025, [(.5, -.24), (.28, .55)]), ('o', .28, .58, .1, .12)],
    # paracaidista en caída
    [('p', [(-.1, -.62), (.0, -.64), (.12, -.1), (.4, -.02), (.62, .02), (.6, .12), (.3, .12), (.2, .3), (-.05, .52), (-.4, .5), (-.36, .4), (-.12, .34), (-.02, .1)]),
     ('p', [(-.38, .12), (-.3, .06), (-.14, .42), (-.24, .48)]), ('o', .34, -.1, .1, .1)],
    # biplano
    [('p', [(-.7, -.26), (.62, -.38), (.62, -.26), (-.7, -.13)]), ('p', [(-.58, .16), (.56, .06), (.56, .17), (-.58, .28)]),
     ('p', [(-.34, -.04), (.2, -.12), (.74, -.2), (.76, .0), (.1, .12), (-.34, .12)]), ('l', .04, [(-.4, -.2), (-.36, .2)]),
     ('l', .04, [(.36, -.3), (.34, .1)]), ('o', -.16, .36, .09, .09)],
    # paramotor
    [('p', arco(.0, .15, .74, .72, 200, 340) + arco(.0, .28, .6, .6, 340, 200)), ('l', .025, [(-.5, -.02), (0, .5)]),
     ('l', .025, [(.5, -.02), (0, .5)]), ('l', .06, arco(.02, .52, .16, .16, 0, 360)), ('o', -.08, .5, .08, .12)],
    # ultraligero
    [('p', [(-.84, -.2), (.0, -.34), (.84, -.2), (.0, -.18)]), ('l', .05, [(0, -.22), (-.08, .24)]),
     ('p', [(-.32, .2), (.1, .1), (.24, .24), (-.06, .34)]), ('l', .05, [(.24, .02), (.24, .42)]), ('o', -.28, .4, .08, .08), ('o', .14, .42, .08, .08)],
    # velero
    [('p', [(-.84, .06), (.84, -.12), (.84, -.05), (.06, .1), (-.84, .13)]), ('p', [(-.14, -.42), (-.02, -.46), (.1, .1), (.16, .56), (.08, .56), (-.06, .16)]),
     ('p', [(-.1, .5), (.34, .46), (.34, .54), (-.1, .59)])],
    # helicóptero (aproximado)
    [('l', .05, [(-.76, -.36), (.6, -.36)]), ('l', .06, [(-.12, -.36), (-.12, -.18)]),
     ('p', arco(-.16, .06, .38, .26, 90, 350) + [(.72, -.12), (.76, .0), (.2, .16), (-.16, .32)]), ('l', .05, [(.74, -.26), (.74, .12)]),
     ('l', .05, [(-.48, .46), (.2, .46)])],
    # paracaídas (aproximado)
    [('p', arco(0, -.02, .6, .6, 180, 360) + arco(.4, -.02, .2, .1, 0, -180) + arco(0, -.02, .2, .1, 0, -180) + arco(-.4, -.02, .2, .1, 0, -180)),
     ('l', .03, [(-.58, 0), (0, .5)]), ('l', .03, [(-.2, 0), (0, .5)]), ('l', .03, [(.2, 0), (0, .5)]), ('l', .03, [(.58, 0), (0, .5)]), ('o', 0, .56, .09, .14)],
    # aeromodelo (aproximado)
    [('p', [(-.1, -.62), (.1, -.62), (.12, .5), (-.12, .5)]), ('p', [(-.76, -.3), (.76, -.3), (.76, -.06), (-.76, -.06)]),
     ('p', [(-.3, .42), (.3, .42), (.3, .58), (-.3, .58)]), ('l', .05, [(-.24, -.68), (.24, -.68)])],
]


def mancha(cx, cy, r, i):
    """El canto rodado gris de cada icono: ninguno es igual."""
    pts = []
    for g in range(0, 360, 6):
        a = math.radians(g)
        k = 1 + 0.06 * math.sin(2 * a + i * 1.7) + 0.045 * math.sin(3 * a + i * 2.9)
        pts.append((cx + r * k * math.cos(a), cy + r * k * math.sin(a)))
    return pts


def cara(texto, marca, sombra, detras):
    im = Image.new('RGB', (W * S, H * S), TELA)
    d = ImageDraw.Draw(im)
    x = (lambda u: (1 - u) * W * S) if detras else (lambda u: u * W * S)
    n = len(ICONOS)
    r = 47 * S
    for i, icono in enumerate(ICONOS):
        v = 0.945 - i * (0.945 - 0.055) / (n - 1)
        cx, cy = x(lado(v) - 0.128), (1 - v) * H * S
        d.polygon(mancha(cx, cy, r, i), fill=GRIS)
        q = lambda a, b: (cx + a * r * 0.86, cy + b * r * 0.86)
        for f in icono:
            if f[0] == 'p':
                d.polygon([q(*p) for p in f[1]], fill=TELA)
            elif f[0] == 'l':
                d.line([q(*p) for p in f[2]], fill=TELA, width=max(2, round(f[1] * r * 0.86)), joint='curve')
            else:
                a, b = q(f[1] - f[3], f[2] - f[4]), q(f[1] + f[3], f[2] + f[4])
                d.ellipse([a, b], fill=TELA)
    d.line([(x(u), (1 - v) * H * S) for u, v in curva()], fill=MASTIL, width=2 * 22 * S, joint='curve')
    im = im.resize((W, H), Image.LANCZOS)
    x0 = 60 if not detras else W - 60 - texto.width
    y0 = round(H * 0.65)
    im.paste(texto, (x0, y0 - texto.height), texto)
    im.paste(marca, (x0 - 34, y0 + 92), marca)
    return ImageChops.multiply(im, Image.merge('RGB', [sombra.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if detras else sombra] * 3))


K_TEXTO = 975 / 388                             # las letras miden 388 puntos de largo en el logotipo
texto = pieza(sys.argv[1], (190, 0, 584, 160), K_TEXTO, TINTA)
marca = pieza(sys.argv[1], (0, 0, 190, 160), K_TEXTO * 0.6)
print('texto', texto.size, 'marca', marca.size)
sombra = pliegues()
out = Image.new('RGB', (W * 2, H))
out.paste(cara(texto, marca, sombra, False), (0, 0))
out.paste(cara(texto, marca, sombra, True), (W, 0))
dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'bandera-fac.webp')
out.save(dest, quality=90, method=6)
print(os.path.normpath(dest), out.size, os.path.getsize(dest))
