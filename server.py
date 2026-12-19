#!/usr/bin/env python3
import argparse
import json
import mimetypes
import os
import secrets
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse


ROOT = Path(__file__).resolve().parent
CHARACTERS = {"solaris", "jeanne", "vanitas", "varek", "shooter"}
ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
MAX_PLAYERS = 4
MAX_REQUEST_BYTES = 2_000_000
PLAYER_TIMEOUT_SECONDS = 30
MAX_CHAT_MESSAGES = 100


class RoomError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


class RoomStore:
    def __init__(self):
        self.rooms = {}
        self.lock = threading.RLock()

    @staticmethod
    def _validate_player(name, character):
        if not isinstance(name, str):
            raise RoomError("El nombre debe tener entre 1 y 24 caracteres.")
        clean_name = " ".join(name.split()).strip()
        if not clean_name or len(clean_name) > 24:
            raise RoomError("El nombre debe tener entre 1 y 24 caracteres.")
        if not isinstance(character, str) or character not in CHARACTERS:
            raise RoomError("El personaje seleccionado no existe.")
        return clean_name

    @staticmethod
    def _new_code():
        return "".join(secrets.choice(ROOM_CODE_ALPHABET) for _ in range(6))

    def _get_room(self, code):
        room = self.rooms.get(code.upper())
        if room is None:
            raise RoomError("No existe esa sala.", 404)
        return room

    @staticmethod
    def _public_room(room):
        now = time.time()
        return {
            "code": room["code"],
            "status": room["status"],
            "hostId": room["hostId"],
            "activePlayerId": room["activePlayerId"],
            "revision": room["revision"],
            "actionRevision": room["actionRevision"],
            "action": room["action"],
            "players": [
                {
                    "id": player["id"],
                    "name": player["name"],
                    "character": player["character"],
                    "online": now - player["lastSeen"] <= PLAYER_TIMEOUT_SECONDS,
                }
                for player in room["players"]
            ],
            "state": room["state"],
            "chat": room["chat"][-MAX_CHAT_MESSAGES:],
        }

    def _authenticate(self, room, player_id, token):
        for player in room["players"]:
            if secrets.compare_digest(player["id"], str(player_id)) and secrets.compare_digest(
                player["token"], str(token)
            ):
                player["lastSeen"] = time.time()
                return player
        raise RoomError("La sesión de jugador no es válida.", 403)

    @staticmethod
    def _validate_party_snapshot(room, state, expected_active_index):
        if not isinstance(state, dict) or state.get("version") != 1:
            raise RoomError("El estado cooperativo de la partida no es válido.")
        if "finished" in state and type(state["finished"]) is not bool:
            raise RoomError("El estado de finalización cooperativo no es válido.")
        expected_players = [
            {"id": player["id"], "name": player["name"], "character": player["character"]}
            for player in room["players"]
        ]
        if state.get("players") != expected_players or state.get("activeIndex") != expected_active_index:
            raise RoomError("El estado no coincide con el orden de jugadores de la sala.", 409)
        if not isinstance(state.get("world"), dict) or not isinstance(state.get("members"), dict):
            raise RoomError("Falta el estado de combate de la partida.")
        if set(state["members"]) != {player["id"] for player in room["players"]}:
            raise RoomError("Falta el estado de uno o más personajes.")

    def create(self, name, character):
        clean_name = self._validate_player(name, character)
        with self.lock:
            if self.rooms:
                raise RoomError("Ya hay una sala abierta en este anfitrión.", 409)
            code = self._new_code()
            while code in self.rooms:
                code = self._new_code()
            player = {
                "id": secrets.token_urlsafe(12),
                "token": secrets.token_urlsafe(32),
                "name": clean_name,
                "character": character,
                "lastSeen": time.time(),
            }
            room = {
                "code": code,
                "status": "lobby",
                "hostId": player["id"],
                "activePlayerId": player["id"],
                "players": [player],
                "revision": 0,
                "actionRevision": 0,
                "action": None,
                "state": None,
                "chat": [],
            }
            self.rooms[code] = room
            return {
                "playerId": player["id"],
                "token": player["token"],
                "room": self._public_room(room),
            }

    def discover(self):
        with self.lock:
            if not self.rooms:
                raise RoomError("El anfitrión todavía no ha creado una sala.", 404)
            room = next(iter(self.rooms.values()))
            if room["status"] != "lobby":
                raise RoomError("La partida ya ha comenzado.", 409)
            return {
                "code": room["code"],
                "status": room["status"],
                "players": [
                    {
                        "name": player["name"],
                        "character": player["character"],
                        "online": time.time() - player["lastSeen"] <= PLAYER_TIMEOUT_SECONDS,
                    }
                    for player in room["players"]
                ],
            }

    def join(self, code, name, character):
        clean_name = self._validate_player(name, character)
        with self.lock:
            room = self._get_room(code)
            if room["status"] != "lobby":
                raise RoomError("La partida ya ha comenzado.", 409)
            if len(room["players"]) >= MAX_PLAYERS:
                raise RoomError("La sala está completa.", 409)
            if any(player["character"] == character for player in room["players"]):
                raise RoomError("Ese personaje ya está elegido por otro jugador.", 409)
            player = {
                "id": secrets.token_urlsafe(12),
                "token": secrets.token_urlsafe(32),
                "name": clean_name,
                "character": character,
                "lastSeen": time.time(),
            }
            room["players"].append(player)
            room["revision"] += 1
            return {
                "playerId": player["id"],
                "token": player["token"],
                "room": self._public_room(room),
            }

    def read(self, code, player_id, token):
        with self.lock:
            room = self._get_room(code)
            self._authenticate(room, player_id, token)
            return self._public_room(room)

    def publish_action(self, code, player_id, token, kind, name):
        if not isinstance(kind, str) or kind not in {"skill", "item"}:
            raise RoomError("El tipo de acción no es válido.")
        if not isinstance(name, str):
            raise RoomError("El nombre de la acción no es válido.")
        clean_name = " ".join(name.split()).strip()
        if not clean_name or len(clean_name) > 80:
            raise RoomError("El nombre de la acción debe tener entre 1 y 80 caracteres.")
        with self.lock:
            room = self._get_room(code)
            player = self._authenticate(room, player_id, token)
            if room["status"] != "running":
                raise RoomError("La partida todavía no ha comenzado.", 409)
            if room["state"].get("finished"):
                raise RoomError("La partida cooperativa ya ha terminado.", 409)
            if player["id"] != room["activePlayerId"]:
                raise RoomError("No es el turno de este jugador.", 409)
            room["actionRevision"] += 1
            room["action"] = {
                "id": room["actionRevision"],
                "playerId": player["id"],
                "playerName": player["name"],
                "character": player["character"],
                "kind": kind,
                "name": clean_name,
                "timestamp": int(time.time() * 1000),
            }
            return self._public_room(room)

    def update_profile(self, code, player_id, token, name, character):
        clean_name = self._validate_player(name, character)
        with self.lock:
            room = self._get_room(code)
            player = self._authenticate(room, player_id, token)
            if room["status"] != "lobby":
                raise RoomError("Los perfiles quedan bloqueados cuando empieza la partida.", 409)
            if any(
                other["id"] != player["id"] and other["character"] == character
                for other in room["players"]
            ):
                raise RoomError("Ese personaje ya está elegido por otro jugador.", 409)
            changed = player["name"] != clean_name or player["character"] != character
            player["name"] = clean_name
            player["character"] = character
            if changed:
                room["revision"] += 1
            return self._public_room(room)

    def send_chat(self, code, player_id, token, message):
        clean_message = " ".join(str(message).split()).strip()
        if not clean_message or len(clean_message) > 500:
            raise RoomError("El mensaje debe tener entre 1 y 500 caracteres.")
        with self.lock:
            room = self._get_room(code)
            player = self._authenticate(room, player_id, token)
            room["chat"].append({
                "id": secrets.token_urlsafe(10),
                "playerId": player["id"],
                "name": player["name"],
                "character": player["character"],
                "text": clean_message,
                "timestamp": int(time.time()),
            })
            if len(room["chat"]) > MAX_CHAT_MESSAGES:
                room["chat"] = room["chat"][-MAX_CHAT_MESSAGES:]
            return self._public_room(room)

    def start(self, code, player_id, token, state):
        if len(json.dumps(state, separators=(",", ":")).encode("utf-8")) > MAX_REQUEST_BYTES:
            raise RoomError("El estado de la partida supera el tamaño permitido.", 413)
        with self.lock:
            room = self._get_room(code)
            player = self._authenticate(room, player_id, token)
            if player["id"] != room["hostId"]:
                raise RoomError("Solo el anfitrión puede iniciar la partida.", 403)
            if room["status"] != "lobby":
                raise RoomError("La partida ya ha comenzado.", 409)
            if len(room["players"]) < 2:
                raise RoomError("Necesitas al menos dos jugadores para empezar.", 409)
            self._validate_party_snapshot(room, state, 0)
            room["state"] = state
            room["status"] = "running"
            room["activePlayerId"] = room["hostId"]
            room["revision"] += 1
            return self._public_room(room)

    def sync(self, code, player_id, token, state):
        if len(json.dumps(state, separators=(",", ":")).encode("utf-8")) > MAX_REQUEST_BYTES:
            raise RoomError("El estado de la partida supera el tamaño permitido.", 413)
        with self.lock:
            room = self._get_room(code)
            player = self._authenticate(room, player_id, token)
            if room["status"] != "running":
                raise RoomError("La partida todavía no ha comenzado.", 409)
            if room["state"].get("finished"):
                raise RoomError("La partida cooperativa ya ha terminado.", 409)
            if player["id"] != room["activePlayerId"]:
                raise RoomError("No es el turno de este jugador.", 409)
            player_ids = [member["id"] for member in room["players"]]
            expected_index = (player_ids.index(player["id"]) + 1) % len(player_ids)
            self._validate_party_snapshot(room, state, expected_index)
            room["state"] = state
            room["activePlayerId"] = player_ids[expected_index]
            room["revision"] += 1
            return self._public_room(room)

    def leave(self, code, player_id, token):
        with self.lock:
            room = self._get_room(code)
            player = self._authenticate(room, player_id, token)
            if player["id"] == room["hostId"]:
                del self.rooms[room["code"]]
                return {"closed": True}
            old_ids = [member["id"] for member in room["players"]]
            old_active = room["activePlayerId"]
            removed_index = old_ids.index(player["id"])
            room["players"].remove(player)
            remaining_ids = [member["id"] for member in room["players"]]
            if old_active == player["id"]:
                room["activePlayerId"] = remaining_ids[removed_index % len(remaining_ids)]
            room["revision"] += 1
            return {"closed": False, "room": self._public_room(room)}


ROOMS = RoomStore()


class RequestHandler(BaseHTTPRequestHandler):
    server_version = "RogueKnight/1.0"

    def log_message(self, _format, *_args):
        return

    def _send_json(self, status, value):
        encoded = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(encoded)

    def _read_json(self):
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError as error:
            raise RoomError("La solicitud no tiene un tamaño válido.") from error
        if size <= 0 or size > MAX_REQUEST_BYTES:
            raise RoomError("El tamaño de la solicitud no es válido.", 413)
        try:
            data = json.loads(self.rfile.read(size))
        except (json.JSONDecodeError, UnicodeDecodeError) as error:
            raise RoomError("El cuerpo de la solicitud no es JSON válido.") from error
        if not isinstance(data, dict):
            raise RoomError("El cuerpo de la solicitud debe ser un objeto JSON.")
        return data

    def _player_credentials(self, data=None):
        data = data or {}
        player_id = self.headers.get("X-Player-Id") or data.get("playerId")
        token = self.headers.get("X-Player-Token") or data.get("token")
        if not player_id or not token:
            raise RoomError("Faltan las credenciales de jugador.", 403)
        return player_id, token

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            self._send_json(200, {"ok": True})
            return
        if parsed.path == "/api/room":
            try:
                self._send_json(200, ROOMS.discover())
            except RoomError as error:
                self._send_json(error.status, {"error": str(error)})
            return
        if parsed.path.startswith("/api/rooms/"):
            code = unquote(parsed.path.removeprefix("/api/rooms/"))
            player_id, token = self._player_credentials()
            try:
                room = ROOMS.read(code, player_id, token)
                self._send_json(200, room)
            except RoomError as error:
                self._send_json(error.status, {"error": str(error)})
            return
        self._serve_file(parsed.path)

    def do_POST(self):
        parsed = urlparse(self.path)
        try:
            data = self._read_json()
            if parsed.path == "/api/rooms":
                self._send_json(201, ROOMS.create(data.get("name"), data.get("character")))
                return
            parts = [unquote(part) for part in parsed.path.strip("/").split("/")]
            if len(parts) == 4 and parts[0:2] == ["api", "rooms"]:
                code, action = parts[2], parts[3]
                if action == "join":
                    if code == "current":
                        code = ROOMS.discover()["code"]
                    self._send_json(201, ROOMS.join(code, data.get("name"), data.get("character")))
                    return
                player_id, token = self._player_credentials(data)
                if action == "action":
                    self._send_json(200, ROOMS.publish_action(
                        code,
                        player_id,
                        token,
                        data.get("kind"),
                        data.get("name"),
                    ))
                    return
                if action == "profile":
                    self._send_json(200, ROOMS.update_profile(
                        code,
                        player_id,
                        token,
                        data.get("name"),
                        data.get("character"),
                    ))
                    return
                if action == "start":
                    self._send_json(200, ROOMS.start(code, player_id, token, data.get("state")))
                    return
                if action == "sync":
                    self._send_json(200, ROOMS.sync(code, player_id, token, data.get("state")))
                    return
                if action == "chat":
                    self._send_json(200, ROOMS.send_chat(code, player_id, token, data.get("message")))
                    return
                if action == "leave":
                    self._send_json(200, ROOMS.leave(code, player_id, token))
                    return
            self._send_json(404, {"error": "No existe esa ruta."})
        except RoomError as error:
            self._send_json(error.status, {"error": str(error)})

    def _serve_file(self, raw_path):
        relative = unquote(raw_path).lstrip("/") or "index.html"
        requested = (ROOT / relative).resolve()
        if not requested.is_relative_to(ROOT) or not requested.is_file():
            self._send_json(404, {"error": "No se encontró el archivo."})
            return
        content = requested.read_bytes()
        content_type = mimetypes.guess_type(requested.name)[0] or "application/octet-stream"
        if content_type in {"text/html", "text/css", "text/javascript", "application/javascript"}:
            content_type += "; charset=utf-8"
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(content)


def main():
    parser = argparse.ArgumentParser(description="Servidor de partidas de RogueKnight")
    parser.add_argument("--host", default="0.0.0.0", help="Dirección de escucha (predeterminado: 0.0.0.0)")
    parser.add_argument(
        "--port",
        type=int,
        default=int(os.environ.get("PORT", "8000")),
        help="Puerto HTTP (predeterminado: PORT o 8000)",
    )
    args = parser.parse_args()
    server = ThreadingHTTPServer((args.host, args.port), RequestHandler)
    print(f"RogueKnight disponible en http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor detenido.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
