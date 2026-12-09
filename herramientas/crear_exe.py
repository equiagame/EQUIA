"""Construye EQUIA.exe (el juego para Windows) en la carpeta compilar/.

    python herramientas/crear_exe.py

Mete dentro del programa la version web del juego (codigo + paquetes de sprites) y
herramientas/equia_pc.py, que lo abre en su propia ventana. Necesita PyInstaller
(python -m pip install pyinstaller) y Pillow (para el icono).
Antes, si has cambiado sprites, ejecuta herramientas/empaquetar_sprites.py (ACTUALIZAR_WEB.bat).
"""
import os
import shutil
import subprocess
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, "compilar")
JUEGO = os.path.join(SALIDA, "juego")

ARCHIVOS = ["index.html", "manifest.webmanifest", "privacidad.html"]
CARPETAS = ["js", "iconos", os.path.join("sprites", "paquetes"), os.path.join("sprites", "legendarios")]
SUELTOS = [os.path.join("sprites", "sprites.json")]


def copiar():
    if os.path.exists(JUEGO):
        shutil.rmtree(JUEGO)
    os.makedirs(JUEGO)
    for f in ARCHIVOS + SUELTOS:
        destino = os.path.join(JUEGO, f)
        os.makedirs(os.path.dirname(destino), exist_ok=True)
        shutil.copy2(os.path.join(RAIZ, f), destino)
    for c in CARPETAS:
        shutil.copytree(os.path.join(RAIZ, c), os.path.join(JUEGO, c))
    # config del programa: modo app de PC (online con el servidor publicado, sprites en paquetes)
    cfg = os.path.join(JUEGO, "js", "config.js")
    with open(cfg, "a", encoding="utf-8") as f:
        f.write("\n// EQUIA.exe (anadido por herramientas/crear_exe.py)\nEQUIA_CONFIG.app = 'pc';\n")


def icono():
    from PIL import Image
    ico = os.path.join(SALIDA, "equia.ico")
    Image.open(os.path.join(RAIZ, "iconos", "icono-512.png")).save(ico, sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    return ico


def main():
    os.makedirs(SALIDA, exist_ok=True)
    copiar()
    ico = icono()
    subprocess.check_call([sys.executable, "-m", "PyInstaller", "--noconfirm", "--clean", "--onefile", "--windowed",
                           "--name", "EQUIA", "--icon", ico, "--add-data", JUEGO + os.pathsep + "juego",
                           "--distpath", SALIDA, "--workpath", os.path.join(SALIDA, "tmp"), "--specpath", SALIDA,
                           os.path.join(RAIZ, "herramientas", "equia_pc.py")])
    exe = os.path.join(SALIDA, "EQUIA.exe")
    print("\nListo: %s (%.1f MB)" % (exe, os.path.getsize(exe) / 1048576))


if __name__ == "__main__":
    main()
