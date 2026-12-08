# -*- coding: utf-8 -*-
"""
EQUIA - Ecos de Leyenda :: servidor del juego

- Sirve los archivos del juego (index.html, js/...)
- Modo online: jugadores, Torre del Eter diaria (1 intento al dia) con ranking, combates PvP por turnos
  en tres modos (clasificatoria con rangos, casual y apuestas) y duelos fantasma.
- Cuentas de Google (opcional): la partida, el rango y la torre quedan ligados a la cuenta y la partida
  se guarda tambien en la nube.

Uso:  python server.py            (puerto 8080, o el de la variable de entorno PORT)
      python server.py 9000       (otro puerto)
Variables de entorno (para publicarlo en internet):
      PORT             puerto en el que escucha (lo ponen los servicios de alojamiento)
      DATABASE_URL     base de datos PostgreSQL (por ejemplo Neon, gratis). Necesita "pip install pg8000".
                       Sin ella los datos se guardan en un archivo (carpeta EQUIA_DATA, por defecto ./data)
      EQUIA_DATA       carpeta de datos cuando no hay DATABASE_URL
      GOOGLE_CLIENT_ID ID de cliente OAuth de Google (para "Iniciar sesion con Google")
      ALLOWED_ORIGINS  webs que pueden usar este servidor si el juego esta en otra direccion
                       (por ejemplo https://tunombre.github.io). Por defecto, cualquiera (*)
"""
import json
import os
import random
import secrets
import socket
import sqlite3
import ssl
import sys
import threading
import time
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.environ.get("EQUIA_DATA") or os.path.join(ROOT, "data")
PORT = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else int(os.environ.get("PORT") or 8080)
GOOGLE_CLIENT_ID = (os.environ.get("GOOGLE_CLIENT_ID") or "").strip()
ALLOWED_ORIGINS = [o.strip().rstrip("/") for o in (os.environ.get("ALLOWED_ORIGINS") or "*").split(",") if o.strip()]
MAX_BODY = 3 * 1024 * 1024          # una partida guardada puede ocupar bastante
MAX_SAVE = 2 * 1024 * 1024

LOCK = threading.RLock()
DB = {"players": {}, "tower": {}, "transfers": {}}
GOOGLE = {}         # sub de Google -> player_id
SAVES = {}          # player_id -> partida pendiente de escribir en la base de datos
DIRTY = set()       # claves que hay que escribir
MODES = ("rank", "casual", "apuesta")
QUEUES = {m: [] for m in MODES}   # modo -> [player_id]
QDATA = {}          # player_id -> {mode, team, bet}
MATCHES = {}        # match_id -> dict
PLAYER_MATCH = {}   # player_id -> match_id
ONLINE = {}         # player_id -> last seen
NEW_BY_IP = {}      # ip -> [instantes de altas] (limite de altas por conexion)

# rangos (iguales que en js/online_modos.js)
RANKS = [("Bronce", 0), ("Plata", 300), ("Oro", 600), ("Platino", 900), ("Diamante", 1200), ("Maestro", 1500), ("Leyenda", 1800)]


def today():
    return time.strftime("%Y-%m-%d", time.localtime())


# ====================================================================== almacenamiento
class KV:
    """Almacen clave -> JSON. SQLite (archivo local) o PostgreSQL (DATABASE_URL). Mismo SQL en los dos."""

    def __init__(self):
        self.url = os.environ.get("DATABASE_URL") or ""
        self.kind = "postgres" if self.url else "sqlite"
        self.con = None
        self.dblock = threading.Lock()

    def _connect(self):
        if self.kind == "sqlite":
            os.makedirs(DATA_DIR, exist_ok=True)
            self.con = sqlite3.connect(os.path.join(DATA_DIR, "equia.db"), check_same_thread=False)
        else:
            import pg8000.native   # pip install pg8000
            u = urllib.parse.urlparse(self.url)
            q = urllib.parse.parse_qs(u.query)
            ctx = None
            if (q.get("sslmode") or ["require"])[0] != "disable":
                ctx = ssl.create_default_context()
            self.con = pg8000.native.Connection(
                user=urllib.parse.unquote(u.username or ""), password=urllib.parse.unquote(u.password or ""),
                host=u.hostname, port=u.port or 5432, database=(u.path or "/").lstrip("/") or "postgres",
                ssl_context=ctx, timeout=20)
        self._run("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)")

    def _run(self, sql, **params):
        if self.kind == "sqlite":
            cur = self.con.execute(sql, params)
            rows = cur.fetchall()
            self.con.commit()
            return rows
        return self.con.run(sql, **params) or []

    def run(self, sql, **params):
        """Ejecuta con reconexion (Neon cierra las conexiones que llevan rato paradas)."""
        with self.dblock:
            for intento in range(3):
                try:
                    if self.con is None:
                        self._connect()
                    return self._run(sql, **params)
                except Exception as e:
                    try:
                        self.con and self.con.close()
                    except Exception:
                        pass
                    self.con = None
                    if intento == 2:
                        raise
                    sys.stderr.write("[db] reintento por error: %s\n" % e)
                    time.sleep(1 + intento * 2)

    def all(self, prefix):
        return {k: json.loads(v) for k, v in self.run("SELECT k, v FROM kv WHERE k LIKE :p", p=prefix + "%")}

    def get(self, k):
        rows = self.run("SELECT v FROM kv WHERE k = :k", k=k)
        return json.loads(rows[0][0]) if rows else None

    def put(self, k, obj):
        if obj is None:
            self.run("DELETE FROM kv WHERE k = :k", k=k)
        else:
            self.run("INSERT INTO kv (k, v) VALUES (:k, :v) ON CONFLICT (k) DO UPDATE SET v = excluded.v",
                     k=k, v=json.dumps(obj, ensure_ascii=False, separators=(",", ":")))


STORE = KV()


def touch(kind, key):
    """Marca un dato para escribirlo en la base de datos (lo hace el hilo de guardado)."""
    DIRTY.add(kind + "/" + key)


def value_of(dk):
    kind, key = dk.split("/", 1)
    if kind == "p":
        return DB["players"].get(key)
    if kind == "t":
        return DB["tower"].get(key)
    if kind == "x":
        return DB["transfers"].get(key) or None
    if kind == "s":
        return SAVES.get(key)
    return None


def flush():
    with LOCK:
        keys = list(DIRTY)
        DIRTY.clear()
        orig = {k: value_of(k) for k in keys}
        vals = {k: json.loads(json.dumps(v)) for k, v in orig.items()}   # copia para escribir fuera del cerrojo
    failed = []
    for k, v in vals.items():
        if v is None and k.startswith("s/"):
            continue                                    # las partidas nunca se borran por aqui
        try:
            STORE.put(k, v)
            if k.startswith("s/"):
                with LOCK:
                    if SAVES.get(k[2:]) is orig[k]:     # ya esta en la base de datos (y no ha llegado otra mas nueva)
                        SAVES.pop(k[2:], None)
        except Exception as e:
            sys.stderr.write("[db] no se pudo guardar %s: %s\n" % (k, e))
            failed.append(k)
    if failed:
        with LOCK:
            DIRTY.update(failed)


def flush_loop():
    while True:
        time.sleep(1.5)
        try:
            flush()
        except Exception as e:
            sys.stderr.write("[db] %s\n" % e)


def load_db():
    DB["players"] = {k[2:]: v for k, v in STORE.all("p/").items()}
    DB["tower"] = {k[2:]: v for k, v in STORE.all("t/").items()}
    DB["transfers"] = {k[2:]: v for k, v in STORE.all("x/").items()}
    # primera vez con la base de datos: se importan los datos del archivo antiguo (data/online.json)
    old = os.path.join(DATA_DIR, "online.json")
    if not DB["players"] and STORE.kind == "sqlite" and os.path.exists(old):
        try:
            with open(old, "r", encoding="utf-8") as f:
                o = json.load(f)
            DB["players"] = o.get("players", {})
            DB["tower"] = o.get("tower", {})
            DB["transfers"] = o.get("transfers", {})
            for pid in DB["players"]:
                touch("p", pid)
            for d in DB["tower"]:
                touch("t", d)
            for pid in DB["transfers"]:
                touch("x", pid)
            print("  Importados %d jugadores de data/online.json" % len(DB["players"]))
        except Exception as e:
            print("  No se pudo importar online.json: %s" % e)
    for pid, p in DB["players"].items():
        fix_player(p)
        if p.get("google"):
            GOOGLE[p["google"]] = pid
    # la torre de hace mas de 30 dias ya no hace falta
    limite = time.strftime("%Y-%m-%d", time.localtime(time.time() - 30 * 86400))
    for d in [d for d in DB["tower"] if d < limite]:
        DB["tower"].pop(d)
        touch("t", d)


def fix_player(p):
    p.setdefault("pvp", {"points": 1000, "wins": 0, "losses": 0})
    p.setdefault("rank", {"rp": 0, "wins": 0, "losses": 0, "best": 0})
    p.setdefault("casual", {"wins": 0, "losses": 0})
    p.setdefault("bets", {"wins": 0, "losses": 0})
    p.setdefault("team", [])
    p.setdefault("lost", [])      # ecos perdidos en apuestas: no pueden volver a usarse
    return p


def clean_name(n):
    n = "".join(ch for ch in str(n or "Jugador") if ch.isprintable())[:12].strip()
    return n or "Jugador"


def _str(v, n):
    return isinstance(v, str) and 0 < len(v) <= n


def valid_eco(e, full=False):
    if not isinstance(e, dict) or not _str(e.get("species"), 24):
        return False
    try:
        if int(e.get("stage", 1)) not in (1, 2, 3) or not (1 <= int(e.get("level", 50)) <= 100):
            return False
    except Exception:
        return False
    mv = e.get("moves")
    if not isinstance(mv, list) or not (1 <= len(mv) <= 4) or not all(_str(m, 32) for m in mv):
        return False
    if e.get("item") is not None and not _str(e.get("item"), 32):
        return False
    return len(json.dumps(e)) <= (6000 if full else 3000)


def valid_team(team):
    """Comprobacion basica del equipo (las estadisticas salen de la especie en cada cliente)."""
    return isinstance(team, list) and 1 <= len(team) <= 6 and all(valid_eco(e) for e in team)


def valid_bet(bet, team):
    return isinstance(bet, list) and len(bet) == len(team) and all(valid_eco(e, True) for e in bet)


def uses_lost(p, team):
    lost = set(p.get("lost") or [])
    return any(isinstance(e, dict) and e.get("uid") in lost for e in team or [])


def auth(body):
    pid = body.get("id")
    tok = body.get("token")
    p = DB["players"].get(pid) if isinstance(pid, str) else None
    if not p or not isinstance(tok, str) or not secrets.compare_digest(p.get("token", ""), tok):
        return None, None
    ONLINE[pid] = time.time()
    return pid, fix_player(p)


def online_count():
    now = time.time()
    return sum(1 for t in ONLINE.values() if now - t < 30)


def rank_view(p):
    return dict(p["rank"])


def account_view(pid, p):
    return {"id": pid, "token": p["token"], "google": bool(p.get("google")), "name": p.get("name", ""),
            "rank": rank_view(p), "saveMeta": p.get("save_meta")}


def new_player(ip):
    now = time.time()
    NEW_BY_IP[ip] = [t for t in NEW_BY_IP.get(ip, []) if now - t < 3600]
    if len(NEW_BY_IP[ip]) >= 20:
        return None, None
    NEW_BY_IP[ip].append(now)
    pid = "u" + secrets.token_hex(6)
    p = fix_player({"token": secrets.token_hex(16), "name": "", "created": int(now)})
    DB["players"][pid] = p
    return pid, p


# ------------------------------------------------------------------ API: registro y torre
def api_config(body):
    return {"ok": True, "googleClientId": GOOGLE_CLIENT_ID, "db": STORE.kind}


def api_hello(body):
    with LOCK:
        pid, p = auth(body)
        if not p:
            pid, p = new_player(body.get("_ip", "?"))
            if not p:
                return {"ok": False, "error": "demasiadas altas desde esta conexion, prueba mas tarde"}
        p["name"] = clean_name(body.get("name"))
        if valid_team(body.get("team")) and not uses_lost(p, body["team"]):
            p["team"] = body["team"]
        ONLINE[pid] = time.time()
        touch("p", pid)
        played = DB["tower"].get(today(), {}).get(pid)
        return {"ok": True, "id": pid, "token": p["token"], "online": online_count(), "pvp": p["pvp"], "rank": rank_view(p),
                "date": today(), "towerPlayed": bool(played), "towerFloor": played.get("floor", 0) if played else 0,
                "transfers": DB["transfers"].get(pid, []), "google": bool(p.get("google")), "lost": p["lost"][-50:]}


def api_tower_start(body):
    with LOCK:
        pid, p = auth(body)
        if not p:
            return {"ok": False, "error": "auth"}
        d = today()
        day = DB["tower"].setdefault(d, {})
        if pid in day:
            return {"ok": False, "error": "ya", "floor": day[pid].get("floor", 0), "date": d}
        day[pid] = {"name": p["name"], "floor": 0, "done": False, "t": time.time()}
        touch("t", d)
        return {"ok": True, "date": d}


def api_tower_end(body):
    with LOCK:
        pid, p = auth(body)
        if not p:
            return {"ok": False, "error": "auth"}
        d = body.get("date") or today()
        run = DB["tower"].get(d, {}).get(pid)
        if not run or run.get("done"):
            return {"ok": False, "error": "norun"}
        try:
            fl = max(0, min(999, int(body.get("floor", 0))))
        except Exception:
            fl = 0
        run["floor"] = max(run.get("floor", 0), fl)
        run["done"] = bool(body.get("final", True))
        run["name"] = p["name"]
        p["tower_best"] = max(p.get("tower_best", 0), run["floor"])
        touch("t", d)
        touch("p", pid)
        return {"ok": True}


def api_tower_ranking(body):
    with LOCK:
        d = today()
        day = DB["tower"].get(d, {})
        lst = sorted(({"name": r["name"], "floor": r.get("floor", 0)} for r in day.values()), key=lambda r: -r["floor"])[:20]
        return {"ok": True, "date": d, "list": lst}


def api_rank_ranking(body):
    with LOCK:
        lst = sorted(({"name": p["name"], "rp": p["rank"]["rp"], "wins": p["rank"]["wins"], "losses": p["rank"]["losses"]}
                      for p in DB["players"].values() if p["rank"]["wins"] + p["rank"]["losses"] > 0),
                     key=lambda r: -r["rp"])[:20]
        return {"ok": True, "list": lst}


# ------------------------------------------------------------------ API: cuentas de Google y partida en la nube
def verify_google(credential):
    """Comprueba con Google que el inicio de sesion es real. Devuelve el identificador (sub) de la cuenta."""
    if not GOOGLE_CLIENT_ID:
        raise ValueError("el servidor no tiene GOOGLE_CLIENT_ID")
    if not isinstance(credential, str) or len(credential) > 5000:
        raise ValueError("credencial no valida")
    url = "https://oauth2.googleapis.com/tokeninfo?" + urllib.parse.urlencode({"id_token": credential})
    with urllib.request.urlopen(url, timeout=10) as r:
        info = json.loads(r.read().decode("utf-8"))
    if info.get("aud") != GOOGLE_CLIENT_ID:
        raise ValueError("credencial de otra aplicacion")
    if info.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
        raise ValueError("emisor no valido")
    if int(info.get("exp", 0)) < time.time():
        raise ValueError("credencial caducada")
    if not info.get("sub"):
        raise ValueError("sin cuenta")
    return str(info["sub"])


def api_login(body):
    try:
        sub = verify_google(body.get("credential"))
    except Exception as e:
        return {"ok": False, "error": "google: %s" % e}
    with LOCK:
        pid = GOOGLE.get(sub)
        if pid and pid in DB["players"]:
            p = fix_player(DB["players"][pid])
        else:
            # la primera vez: si este dispositivo ya jugaba online sin cuenta, ese jugador (y su rango) pasa a la cuenta
            pid, p = auth(body.get("anon") or {})
            if not p or p.get("google"):
                pid, p = new_player(body.get("_ip", "?"))
                if not p:
                    return {"ok": False, "error": "demasiadas altas desde esta conexion, prueba mas tarde"}
                p["name"] = clean_name(body.get("name"))
            p["google"] = sub
            GOOGLE[sub] = pid
        ONLINE[pid] = time.time()
        touch("p", pid)
        return dict(ok=True, **account_view(pid, p))


def need_google(body):
    pid, p = auth(body)
    if not p:
        return None, None, {"ok": False, "error": "auth"}
    if not p.get("google"):
        return None, None, {"ok": False, "error": "login"}
    return pid, p, None


def strip_lost(p, save):
    """Quita de la partida los ecos que se perdieron en apuestas (por si se restaura una copia antigua)."""
    lost = set(p.get("lost") or [])
    if not lost:
        return 0
    n = 0
    for k in ("team", "reserve"):
        lst = save.get(k)
        if isinstance(lst, list):
            keep = [e for e in lst if not (isinstance(e, dict) and e.get("uid") in lost)]
            n += len(lst) - len(keep)
            save[k] = keep
    if not save.get("team") and save.get("reserve"):
        save["team"] = [save["reserve"].pop(0)]
    return n


def api_save_meta(body):
    with LOCK:
        pid, p, err = need_google(body)
        return err or {"ok": True, "meta": p.get("save_meta")}


def api_save_get(body):
    with LOCK:
        pid, p, err = need_google(body)
        if err:
            return err
        pend = SAVES.get(pid)
    save = pend if pend is not None else STORE.get("s/" + pid)
    if save is not None:
        with LOCK:
            strip_lost(p, save)
    return {"ok": True, "save": save, "meta": p.get("save_meta")}


def api_save_put(body):
    save = body.get("save")
    if not isinstance(save, dict) or not isinstance(save.get("team"), list):
        return {"ok": False, "error": "partida no valida"}
    if len(json.dumps(save)) > MAX_SAVE:
        return {"ok": False, "error": "partida demasiado grande"}
    with LOCK:
        pid, p, err = need_google(body)
        if err:
            return err
        try:
            at = int(body.get("savedAt") or save.get("savedAt") or 0)
        except Exception:
            at = 0
        meta = p.get("save_meta") or {}
        if not body.get("force"):
            if meta.get("created") and save.get("created") and meta["created"] != save["created"]:
                return {"ok": False, "error": "otra", "meta": meta}          # es otra partida distinta: hay que elegir
            if meta.get("savedAt", 0) > at:
                return {"ok": False, "error": "older", "meta": meta}
        save.pop("online", None)            # la sesion no viaja dentro de la partida
        quitados = strip_lost(p, save)
        SAVES[pid] = save
        p["save_meta"] = {"savedAt": at, "created": save.get("created"), "name": clean_name(save.get("name")), "st": save.get("st", 0),
                          "medals": len(save.get("medals") or []), "ecos": len(save.get("team") or []) + len(save.get("reserve") or []),
                          "playTime": save.get("playTime", 0), "device": str(body.get("device") or "")[:40], "t": int(time.time())}
        touch("s", pid)
        touch("p", pid)
        return {"ok": True, "meta": p["save_meta"], "removed": quitados}


# ------------------------------------------------------------------ API: combates
def match_view(m, pid):
    side = m["sides"].index(pid)
    both = all(a is True for a in m["accept"])
    return {"status": "matched" if both else "confirm", "accepted": both, "mode": m["mode"], "matchId": m["id"], "side": side,
            "seed": m["seed"], "names": m["names"], "teams": m["teams"]}


def leave_queues(pid):
    for q in QUEUES.values():
        if pid in q:
            q.remove(pid)


def api_pvp_queue(body):
    with LOCK:
        pid, p = auth(body)
        if not p:
            return {"ok": False, "error": "auth"}
        mode = body.get("mode") if body.get("mode") in MODES else "casual"
        team = body.get("team")
        if not valid_team(team):
            return {"ok": False, "error": "team"}
        if uses_lost(p, team):
            return {"ok": False, "error": "llevas un eco que perdiste en una apuesta"}
        bet = body.get("bet") if mode == "apuesta" else None
        if mode == "apuesta" and not valid_bet(bet, team):
            return {"ok": False, "error": "apuesta no valida"}
        p["name"] = clean_name(body.get("name") or p["name"])
        cur = MATCHES.get(PLAYER_MATCH.get(pid))
        if cur and not cur["over"]:
            return dict(ok=True, **match_view(cur, pid))
        leave_queues(pid)
        QDATA[pid] = {"mode": mode, "team": team, "bet": bet}
        now = time.time()
        q = QUEUES[mode]
        q[:] = [x for x in q if now - ONLINE.get(x, 0) < 12 and x in QDATA]
        if q:
            # clasificatoria: el rival de rango mas parecido
            other = min(q, key=lambda x: abs(DB["players"][x]["rank"]["rp"] - p["rank"]["rp"])) if mode == "rank" else q[0]
            q.remove(other)
            op, od, md = DB["players"][other], QDATA.pop(other), QDATA.pop(pid)
            mid = "m" + secrets.token_hex(5)
            m = {"id": mid, "mode": mode, "sides": [other, pid], "names": [op["name"], p["name"]], "teams": [od["team"], md["team"]],
                 "bets": [od["bet"], md["bet"]], "accept": [None, None] if mode == "apuesta" else [True, True],
                 "seed": random.randint(1, 2 ** 31 - 2), "steps": {}, "seen": [now, now], "created": now, "over": False,
                 "winner": None, "reports": {}, "deltas": {}, "picked": None, "ended": None}
            MATCHES[mid] = m
            PLAYER_MATCH[other] = mid
            PLAYER_MATCH[pid] = mid
            return dict(ok=True, **match_view(m, pid))
        q.append(pid)
        return {"ok": True, "status": "waiting", "online": online_count()}


def api_pvp_status(body):
    with LOCK:
        pid, p = auth(body)
        if not p:
            return {"ok": False, "error": "auth"}
        mid = PLAYER_MATCH.get(pid)
        m = MATCHES.get(mid) if mid else None
        if m:
            if m.get("cancelled"):
                PLAYER_MATCH.pop(pid, None)
                return {"ok": True, "status": "cancelled"}
            # apuesta sin confirmar a tiempo: se anula
            if m["mode"] == "apuesta" and not all(a is True for a in m["accept"]) and time.time() - m["created"] > 75:
                m["cancelled"] = True
                m["over"] = True
                PLAYER_MATCH.pop(pid, None)
                return {"ok": True, "status": "cancelled"}
            if not m["over"]:
                m["seen"][m["sides"].index(pid)] = time.time()
                return dict(ok=True, **match_view(m, pid))
        if pid in QDATA and pid not in QUEUES[QDATA[pid]["mode"]]:
            QUEUES[QDATA[pid]["mode"]].append(pid)
        return {"ok": True, "status": "waiting", "online": online_count()}


def api_pvp_cancel(body):
    with LOCK:
        pid, p = auth(body)
        if pid:
            leave_queues(pid)
            QDATA.pop(pid, None)
        return {"ok": True}


def get_match(body):
    pid, p = auth(body)
    if not p:
        return None, None, None
    m = MATCHES.get(body.get("matchId"))
    if not m or pid not in m["sides"]:
        return None, None, None
    side = m["sides"].index(pid)
    m["seen"][side] = time.time()
    return pid, m, side


def api_pvp_accept(body):
    with LOCK:
        pid, m, side = get_match(body)
        if not m:
            return {"ok": False, "error": "match"}
        if m["accept"][side] is None:
            m["accept"][side] = bool(body.get("ok"))
        if m["accept"][side] is False:
            m["cancelled"] = True
            m["over"] = True
        return {"ok": True}


def api_pvp_act(body):
    with LOCK:
        pid, m, side = get_match(body)
        if not m:
            return {"ok": False, "error": "match"}
        step = str(int(body.get("step", 0)))
        acts = m["steps"].setdefault(step, [None, None])
        if acts[side] is None:
            acts[side] = body.get("action") or {"type": "none"}
        return {"ok": True}


def api_pvp_poll(body):
    with LOCK:
        pid, m, side = get_match(body)
        if not m:
            return {"ok": False, "error": "match"}
        other = 1 - side
        step = str(int(body.get("step", 0)))
        acts = m["steps"].get(step)
        if acts and acts[0] is not None and acts[1] is not None:
            return {"ok": True, "ready": True, "actions": acts}
        if m["over"] and m["winner"] is not None and m.get("forfeit"):
            return {"ok": True, "forfeit": True, "winner": m["winner"]}
        if time.time() - m["seen"][other] > 40 and not m["over"]:
            finalize(m, side, forfeit=True)
            return {"ok": True, "forfeit": True, "winner": side}
        return {"ok": True, "ready": False, "waitingOther": bool(acts and acts[side] is not None)}


def rank_delta(my_rp, opp_rp, win):
    if win:
        return max(10, min(35, 20 + (opp_rp - my_rp) // 20))
    return -max(5, min(25, 15 + (my_rp - opp_rp) // 25))


def finalize(m, winner, forfeit=False):
    """Cierra el combate con un ganador y aplica lo que se juega cada modo."""
    if m.get("applied"):
        return
    m["applied"] = True
    m["over"] = True
    m["winner"] = winner
    m["forfeit"] = forfeit
    m["ended"] = time.time()
    wid, lid = m["sides"][winner], m["sides"][1 - winner]
    w = DB["players"].get(wid)
    l = DB["players"].get(lid)
    if not w or not l:
        return
    if m["mode"] == "rank":
        gw = rank_delta(w["rank"]["rp"], l["rank"]["rp"], True)
        gl = rank_delta(l["rank"]["rp"], w["rank"]["rp"], False)
        w["rank"]["rp"] += gw
        w["rank"]["wins"] += 1
        w["rank"]["best"] = max(w["rank"].get("best", 0), w["rank"]["rp"])
        old = l["rank"]["rp"]
        l["rank"]["rp"] = max(0, old + gl)
        l["rank"]["losses"] += 1
        m["deltas"] = {winner: gw, 1 - winner: l["rank"]["rp"] - old}
    elif m["mode"] == "casual":
        w["casual"]["wins"] += 1
        l["casual"]["losses"] += 1
    else:
        w["bets"]["wins"] += 1
        l["bets"]["losses"] += 1
    touch("p", wid)
    touch("p", lid)


def check_timeout(m):
    """Si solo un jugador ha dicho quien gano y el otro ya no esta, vale lo que dijo."""
    if m["over"] or len(m["reports"]) != 1:
        return
    side, winner = next(iter(m["reports"].items()))
    if time.time() - m["seen"][1 - side] > 30:
        finalize(m, winner, forfeit=True)


def result_view(m, pid):
    side = m["sides"].index(pid)
    check_timeout(m)
    p = DB["players"][pid]
    return {"ok": True, "done": m["over"], "winner": m["winner"], "disputa": bool(m.get("disputa")), "mode": m["mode"],
            "rank": rank_view(p), "delta": m["deltas"].get(side), "pvp": p["pvp"]}


def api_pvp_end(body):
    with LOCK:
        pid, m, side = get_match(body)
        if not m:
            return {"ok": False, "error": "match"}
        try:
            winner = int(body.get("winner"))
        except Exception:
            return {"ok": False}
        if winner not in (0, 1):
            return {"ok": False}
        m["reports"][side] = winner
        if not m["over"]:
            if winner != side:                 # quien admite su derrota (o se rinde) cierra el combate
                finalize(m, winner, forfeit=True)
            elif len(m["reports"]) == 2:
                vals = list(m["reports"].values())
                if vals[0] == vals[1]:
                    finalize(m, vals[0])
                else:                          # los dos dicen haber ganado: no cuenta
                    m["over"] = True
                    m["disputa"] = True
        PLAYER_MATCH.pop(pid, None)
        return result_view(m, pid)


def api_pvp_result(body):
    with LOCK:
        pid, m, side = get_match(body)
        if not m:
            return {"ok": False, "error": "match"}
        return result_view(m, pid)


# ------------------------------------------------------------------ API: apuestas
def add_transfer(pid, t):
    t["id"] = "t" + secrets.token_hex(6)
    DB["transfers"].setdefault(pid, []).append(t)
    touch("x", pid)


def do_pick(m, idx):
    loser = 1 - m["winner"]
    pool = m["bets"][loser] or []
    if not (0 <= idx < len(pool)):
        return False
    eco = pool[idx]
    m["picked"] = idx
    wid, lid = m["sides"][m["winner"]], m["sides"][loser]
    add_transfer(wid, {"kind": "gana", "eco": eco, "vs": m["names"][loser]})
    add_transfer(lid, {"kind": "pierde", "uid": eco.get("uid"), "vs": m["names"][m["winner"]]})
    lp = DB["players"].get(lid)
    if lp is not None and eco.get("uid"):
        lp["lost"] = (fix_player(lp)["lost"] + [eco["uid"]])[-500:]
        touch("p", lid)
    return True


def auto_pick(m):
    """Si el ganador no elige en 90 segundos, el premio se elige al azar."""
    if m["mode"] == "apuesta" and m["over"] and m["winner"] is not None and not m.get("disputa") and m["picked"] is None \
            and m["ended"] and time.time() - m["ended"] > 90:
        do_pick(m, random.randrange(len(m["bets"][1 - m["winner"]] or [None])))


def api_bet_info(body):
    with LOCK:
        pid, m, side = get_match(body)
        if not m or m["mode"] != "apuesta":
            return {"ok": False, "error": "match"}
        check_timeout(m)
        if not m["over"] or m["winner"] is None:
            return {"ok": False, "error": "sin resultado", "disputa": bool(m.get("disputa"))}
        if m["winner"] != side:
            return {"ok": True, "pool": [], "picked": m["picked"]}
        return {"ok": True, "pool": m["bets"][1 - side], "picked": m["picked"]}


def api_bet_pick(body):
    with LOCK:
        pid, m, side = get_match(body)
        if not m or m["mode"] != "apuesta" or m["winner"] != side or m["picked"] is not None:
            return {"ok": False, "error": "no puedes elegir"}
        try:
            idx = int(body.get("index"))
        except Exception:
            return {"ok": False}
        return {"ok": do_pick(m, idx)}


def api_transfers(body):
    with LOCK:
        pid, p = auth(body)
        if not p:
            return {"ok": False, "error": "auth"}
        for m in MATCHES.values():
            if pid in m["sides"]:
                check_timeout(m)
                auto_pick(m)
        return {"ok": True, "list": DB["transfers"].get(pid, [])}


def api_transfers_ack(body):
    with LOCK:
        pid, p = auth(body)
        if not p:
            return {"ok": False, "error": "auth"}
        ids = set(body.get("ids") or [])
        DB["transfers"][pid] = [t for t in DB["transfers"].get(pid, []) if t["id"] not in ids]
        if not DB["transfers"][pid]:
            DB["transfers"].pop(pid, None)
        touch("x", pid)
        return {"ok": True}


# ------------------------------------------------------------------ API: fantasmas (IA con el equipo de otro jugador)
def api_ghost(body):
    with LOCK:
        pid, p = auth(body)
        if not p:
            return {"ok": False, "error": "auth"}
        others = [(k, v) for k, v in DB["players"].items() if k != pid and v.get("team")]
        if not others:
            return {"ok": False, "error": "none"}
        if body.get("mode") == "rank":
            others.sort(key=lambda kv: abs(fix_player(kv[1])["rank"]["rp"] - p["rank"]["rp"]))
            others = others[:5]
        k, v = random.choice(others)
        fix_player(v)
        p["ghost_rp"] = v["rank"]["rp"]
        return {"ok": True, "name": v["name"], "team": v["team"], "rp": v["rank"]["rp"], "points": v["pvp"]["points"]}


def api_ghost_result(body):
    with LOCK:
        pid, p = auth(body)
        if not p:
            return {"ok": False, "error": "auth"}
        win = bool(body.get("win"))
        delta = None
        if body.get("mode") == "rank":
            d = rank_delta(p["rank"]["rp"], p.pop("ghost_rp", p["rank"]["rp"]), win)
            d = int(d / 2) or (1 if win else -1)         # contra la IA vale la mitad
            old = p["rank"]["rp"]
            p["rank"]["rp"] = max(0, old + d)
            delta = p["rank"]["rp"] - old
            p["rank"]["best"] = max(p["rank"].get("best", 0), p["rank"]["rp"])
        elif body.get("mode") == "casual":
            p["casual"]["wins" if win else "losses"] += 1
        touch("p", pid)
        return {"ok": True, "rank": rank_view(p), "delta": delta, "pvp": p["pvp"]}


ROUTES = {
    "/api/config": api_config,
    "/api/hello": api_hello,
    "/api/login": api_login,
    "/api/save/meta": api_save_meta,
    "/api/save/get": api_save_get,
    "/api/save/put": api_save_put,
    "/api/tower/start": api_tower_start,
    "/api/tower/end": api_tower_end,
    "/api/tower/ranking": api_tower_ranking,
    "/api/rank/ranking": api_rank_ranking,
    "/api/pvp/ranking": api_rank_ranking,
    "/api/pvp/queue": api_pvp_queue,
    "/api/pvp/status": api_pvp_status,
    "/api/pvp/cancel": api_pvp_cancel,
    "/api/pvp/accept": api_pvp_accept,
    "/api/pvp/act": api_pvp_act,
    "/api/pvp/poll": api_pvp_poll,
    "/api/pvp/end": api_pvp_end,
    "/api/pvp/result": api_pvp_result,
    "/api/bet/info": api_bet_info,
    "/api/bet/pick": api_bet_pick,
    "/api/transfers": api_transfers,
    "/api/transfers/ack": api_transfers_ack,
    "/api/ghost": api_ghost,
    "/api/ghost/result": api_ghost_result,
}
QUIET = ("/api/pvp/poll", "/api/pvp/status", "/api/transfers", "/api/pvp/result", "/api/save/put")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, fmt, *args):
        first = str(args[0]) if args else ""
        if any(q in first for q in QUIET):
            return
        sys.stderr.write("[%s] %s\n" % (time.strftime("%H:%M:%S"), fmt % args))

    def cors(self):
        origin = (self.headers.get("Origin") or "").rstrip("/")
        if "*" in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", "*")
        elif origin and origin in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if self.path.startswith("/api/") or self.path.startswith("/healthz"):
            self.cors()
        super().end_headers()

    def send_json(self, obj, code=200):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def client_ip(self):
        fwd = self.headers.get("X-Forwarded-For")
        return (fwd.split(",")[0].strip() if fwd else self.client_address[0]) or "?"

    def handle_api(self, body):
        path = self.path.split("?")[0]
        fn = ROUTES.get(path)
        if not fn:
            return self.send_json({"ok": False, "error": "404"}, 404)
        body["_ip"] = self.client_ip()
        try:
            return self.send_json(fn(body))
        except Exception as e:  # nunca tumbar el servidor
            sys.stderr.write("[api] %s: %r\n" % (path, e))
            return self.send_json({"ok": False, "error": "error del servidor"}, 500)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Max-Age", "86400")
        self.end_headers()

    def do_GET(self):
        if self.path.startswith("/api/"):
            return self.handle_api({})
        low = self.path.split("?")[0].lower()
        # lo que no es del juego no se sirve (datos, codigo del servidor, documentos)
        if low.startswith("/data/") or low.endswith((".py", ".bat", ".md", ".txt", ".yaml", ".yml", ".toml", ".pdf", ".jsonl", ".db")) \
                or "/." in low or low.startswith("/dockerfile"):
            return self.send_json({"ok": False}, 403)
        if low.startswith("/healthz"):
            return self.send_json({"ok": True, "db": STORE.kind})
        if low.startswith("/favicon"):
            self.send_response(204)
            self.end_headers()
            return
        return super().do_GET()

    def do_POST(self):
        if not self.path.startswith("/api/"):
            return self.send_json({"ok": False}, 404)
        n = int(self.headers.get("Content-Length") or 0)
        if n > MAX_BODY:
            return self.send_json({"ok": False, "error": "big"}, 413)
        try:
            body = json.loads(self.rfile.read(n) or b"{}")
        except Exception:
            body = {}
        return self.handle_api(body if isinstance(body, dict) else {})


Handler.extensions_map = dict(SimpleHTTPRequestHandler.extensions_map, **{".webmanifest": "application/manifest+json", ".js": "text/javascript"})


def cleanup_loop():
    while True:
        time.sleep(30)
        with LOCK:
            now = time.time()
            for mid in list(MATCHES):
                m = MATCHES[mid]
                check_timeout(m)
                auto_pick(m)
                # se borran cuando ya no queda nada pendiente
                if now - max(m["seen"]) > 300 and (m["mode"] != "apuesta" or m["picked"] is not None or m.get("disputa") or m.get("cancelled") or not m["over"]):
                    MATCHES.pop(mid, None)
                    for s in m["sides"]:
                        if PLAYER_MATCH.get(s) == mid:
                            PLAYER_MATCH.pop(s, None)


def local_ips():
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))
        ips.add(s.getsockname()[0])
        s.close()
    except Exception:
        pass
    return sorted(ips)


def start(port=PORT):
    load_db()
    threading.Thread(target=cleanup_loop, daemon=True).start()
    threading.Thread(target=flush_loop, daemon=True).start()
    return ThreadingHTTPServer(("0.0.0.0", port), Handler)


if __name__ == "__main__":
    srv = start()
    print("=" * 56)
    print("  EQUIA - Ecos de Leyenda  |  servidor en marcha")
    print("  En este PC:      http://localhost:%d" % PORT)
    for ip in local_ips():
        print("  En tu red (amigos): http://%s:%d" % (ip, PORT))
    print("  Datos online: %s" % ("base de datos PostgreSQL" if STORE.kind == "postgres" else os.path.join(DATA_DIR, "equia.db")))
    print("  Google: %s" % ("activado" if GOOGLE_CLIENT_ID else "desactivado (sin GOOGLE_CLIENT_ID)"))
    print("  Cierra esta ventana para apagar el servidor.")
    print("=" * 56)
    sys.stdout.flush()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        flush()
