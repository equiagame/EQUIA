"""EQUIA para Windows (EQUIA.exe).

Abre el juego en su propia ventana, sin barra del navegador, usando Microsoft Edge
(viene con Windows) en modo app. El juego va dentro del programa: se puede jugar
sin internet; el modo online, la Torre y la cuenta de Google usan el servidor publicado.

- Sirve los archivos del juego en http://localhost:47615 (siempre la misma direccion:
  la partida se guarda en el navegador por direccion).
- La ventana usa su propio perfil (%LOCALAPPDATA%\\EQUIA\\navegador): la partida no se
  mezcla con la de la web ni con la de JUGAR.bat.
- El servidor se cierra solo cuando se cierra la ventana (el juego avisa cada 4 s;
  sin avisos durante minuto y medio, se da por cerrada).

Se construye con herramientas/crear_exe.py.
"""
import ctypes
import http.server
import os
import socketserver
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser

PUERTO = 47615
URL = "http://localhost:%d/" % PUERTO
MARCA = b"equia-pc"
BASE = os.path.join(getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__))), "juego")
PERFIL = os.path.join(os.environ.get("LOCALAPPDATA") or os.path.expanduser("~"), "EQUIA", "navegador")

ultimo_aviso = time.time()
hubo_aviso = False


def mensaje(texto):
    try:
        ctypes.windll.user32.MessageBoxW(None, texto, "EQUIA", 0x40)
    except Exception:
        print(texto)


class Manejador(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=BASE, **k)

    def do_GET(self):
        global ultimo_aviso, hubo_aviso
        if self.path.startswith("/__equia_vivo"):
            ultimo_aviso, hubo_aviso = time.time(), True
            self.enviar(MARCA)
            return
        super().do_GET()

    def enviar(self, cuerpo):
        self.send_response(200)
        self.send_header("Content-Type", "text/plain")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def end_headers(self):
        # el codigo siempre fresco (al actualizar EQUIA.exe no queda nada viejo en la cache)
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *a):
        pass


Manejador.extensions_map.update({".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json"})


class Servidor(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = False


def ya_abierto():
    """Hay otro EQUIA.exe sirviendo el juego en este puerto?"""
    try:
        with urllib.request.urlopen("http://127.0.0.1:%d/__equia_vivo?otro" % PUERTO, timeout=2) as r:
            return r.read() == MARCA
    except Exception:
        return False


def buscar_navegador():
    import winreg
    for nombre in ("msedge.exe", "chrome.exe"):
        for raiz in (winreg.HKEY_LOCAL_MACHINE, winreg.HKEY_CURRENT_USER):
            try:
                with winreg.OpenKey(raiz, "SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\" + nombre) as k:
                    ruta = winreg.QueryValue(k, None)
                    if ruta and os.path.exists(ruta.strip('"')):
                        return ruta.strip('"')
            except OSError:
                pass
    for ruta in (r"%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe", r"%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"):
        ruta = os.path.expandvars(ruta)
        if os.path.exists(ruta):
            return ruta
    return None


def abrir_ventana():
    nav = buscar_navegador()
    if not nav:
        webbrowser.open(URL)
        return
    os.makedirs(PERFIL, exist_ok=True)
    subprocess.Popen([nav, "--app=" + URL, "--user-data-dir=" + PERFIL, "--no-first-run", "--no-default-browser-check",
                      "--window-size=1280,760", "--autoplay-policy=no-user-gesture-required"],
                     creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))


def main():
    if not os.path.exists(os.path.join(BASE, "index.html")):
        mensaje("No se encuentran los archivos del juego dentro de EQUIA.exe.")
        return
    if ya_abierto():
        abrir_ventana()
        return
    try:
        srv = Servidor(("127.0.0.1", PUERTO), Manejador)
    except OSError:
        mensaje("EQUIA no puede abrirse: otro programa esta usando el puerto %d.\nCierra ese programa y vuelve a abrir EQUIA." % PUERTO)
        return
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    abrir_ventana()
    # se cierra cuando el juego deja de avisar (ventana cerrada); si nunca llega a abrirse, a los 3 minutos.
    # Margen amplio: con la ventana minimizada el navegador puede avisar solo una vez por minuto, y al
    # despertar el PC hacen falta unos segundos de bucle sin avisos antes de darlo por cerrado.
    inicio = time.time()
    seguidos = 0
    while True:
        time.sleep(2)
        callado = (time.time() - ultimo_aviso > 90) if hubo_aviso else (time.time() - inicio > 180)
        seguidos = seguidos + 1 if callado else 0
        if seguidos >= 8:
            break
    srv.shutdown()


if __name__ == "__main__":
    main()
