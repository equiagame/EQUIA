# EQUIA - empaqueta los sprites para la version web (GitHub Pages).
#
# El juego en tu PC carga cada imagen suelta (miles de archivos). En la web eso son miles de
# peticiones y GitHub las corta ("demasiadas peticiones"). Este script junta las imagenes en
# "paquetes" (una imagen grande por especie de eco, por NPC, por protagonista y otra para los
# biomas) y escribe sprites/paquetes/indice.json con la posicion de cada imagen dentro de su paquete.
#
# Hay que ejecutarlo ANTES de subir cambios de sprites a GitHub (ACTUALIZAR_WEB.bat lo hace).
# Los sprites originales no se tocan; el juego en local (JUGAR.bat) sigue usandolos sueltos.
import hashlib, io, json, os, re, shutil, sys
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SP = os.path.join(RAIZ, 'sprites')
OUT = os.path.join(SP, 'paquetes')
ANCHO = 2048          # ancho maximo de un paquete (px)
SEP = 1               # separacion entre imagenes (px)

# nombres de archivo que el juego pide para un NPC / protagonista (gfx.js: SpriteImg.init)
DIRS = ('sur', 'norte', 'este', 'oeste')
NOMBRES_NPC = {'mapa', 'ilustracion', 'cuerpo', *DIRS} | {'caminar_%s_%d' % (d, k) for d in DIRS for k in range(1, 5)}
NOMBRES_PROTA = {'ilustracion', *DIRS} | {'caminar_%s_%d' % (d, k) for d in DIRS for k in range(1, 5)}


def rgba(path):
    im = Image.open(path)
    im.load()
    return im.convert('RGBA')


def empaquetar(nombre, archivos, indice, hojas):
    """archivos: lista de (url del juego, ruta en disco). Coloca las imagenes por filas."""
    if not archivos:
        return
    ims = [(url, rgba(p)) for url, p in archivos]
    ancho = max(ANCHO, max(im.width for _, im in ims))
    orden = sorted(ims, key=lambda t: (-t[1].height, -t[1].width, t[0]))
    pos, x, y, alto_fila, ancho_usado = {}, 0, 0, 0, 0
    for url, im in orden:
        if x and x + im.width > ancho:
            x, y, alto_fila = 0, y + alto_fila + SEP, 0
        pos[url] = (x, y)
        x += im.width + SEP
        alto_fila = max(alto_fila, im.height)
        ancho_usado = max(ancho_usado, x - SEP)
    hoja = Image.new('RGBA', (ancho_usado, y + alto_fila), (0, 0, 0, 0))
    for url, im in orden:
        hoja.paste(im, pos[url])
    buf = io.BytesIO()
    hoja.save(buf, 'PNG', optimize=True)
    datos = buf.getvalue()
    ruta = os.path.join(OUT, nombre + '.png')
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    with open(ruta, 'wb') as f:
        f.write(datos)
    hojas[nombre] = hashlib.sha1(datos).hexdigest()[:10]
    for url, im in ims:
        indice[url] = [nombre, pos[url][0], pos[url][1], im.width, im.height]


def main():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    indice, hojas = {}, {}
    man = json.load(open(os.path.join(SP, 'sprites.json'), encoding='utf-8'))

    # 1) ecos: un paquete por especie con todos sus fotogramas
    vistos = set()
    for sid, info in man.items():
        arch = []
        for st in info.get('stages', []):
            for f in st.get('frames', []):
                p = os.path.join(SP, f)
                if f in vistos or not os.path.isfile(p):
                    continue
                vistos.add(f)
                arch.append(('sprites/' + f, p))
        empaquetar('ecos/' + sid, arch, indice, hojas)

    # 2) NPC: un paquete por personaje
    base = os.path.join(SP, 'npc')
    for nid in sorted(os.listdir(base)):
        d = os.path.join(base, nid)
        if not os.path.isdir(d):
            continue
        arch = [('sprites/npc/%s/%s' % (nid, f), os.path.join(d, f)) for f in sorted(os.listdir(d))
                if f.endswith('.png') and f[:-4] in NOMBRES_NPC]
        empaquetar('npc/' + nid, arch, indice, hojas)

    # 3) protagonistas: un paquete por chico/chica y bando
    base = os.path.join(SP, 'protagonistas')
    for v in sorted(os.listdir(base)):
        d = os.path.join(base, v)
        if not os.path.isdir(d):
            continue
        arch = [('sprites/protagonistas/%s/%s' % (v, f), os.path.join(d, f)) for f in sorted(os.listdir(d))
                if f.endswith('.png') and f[:-4] in NOMBRES_PROTA]
        empaquetar('protagonistas/' + v, arch, indice, hojas)

    # 4) biomas (arboles, casas, objetos del mapa): un solo paquete
    base = os.path.join(SP, 'biomas')
    arch = [('sprites/biomas/' + f, os.path.join(base, f)) for f in sorted(os.listdir(base)) if f.endswith('.png')]
    empaquetar('biomas', arch, indice, hojas)

    salida = {
        # carpetas indexadas por completo: lo que no este en el indice no existe (no se pide)
        'completos': ['sprites/npc/', 'sprites/protagonistas/', 'sprites/biomas/'],
        'hojas': hojas,
        'f': indice,
    }
    with open(os.path.join(OUT, 'indice.json'), 'w', encoding='utf-8') as f:
        json.dump(salida, f, separators=(',', ':'))
    total = sum(os.path.getsize(os.path.join(r, n)) for r, _, ns in os.walk(OUT) for n in ns)
    print('paquetes: %d  imagenes: %d  tamano: %.1f MB' % (len(hojas), len(indice), total / 1048576))


if __name__ == '__main__':
    main()
