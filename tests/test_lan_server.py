import unittest

from server import RoomError, RoomStore


class RoomStoreTests(unittest.TestCase):
    def setUp(self):
        self.rooms = RoomStore()
        self.host = self.rooms.create("Host", "solaris")
        self.code = self.host["room"]["code"]

    def join_guest(self):
        return self.rooms.join(self.code, "Invitado", "jeanne")

    def party_snapshot(self, guest, active_index, level):
        players = [
            {"id": self.host["playerId"], "name": "Host", "character": "solaris"},
            {"id": guest["playerId"], "name": "Invitado", "character": "jeanne"},
        ]
        return {
            "version": 1,
            "players": players,
            "activeIndex": active_index,
            "world": {"level": level},
            "members": {player["id"]: {} for player in players},
        }

    def test_create_and_join_room(self):
        guest = self.join_guest()
        room = self.rooms.read(self.code, guest["playerId"], guest["token"])
        self.assertEqual([player["character"] for player in room["players"]], ["solaris", "jeanne"])
        self.assertNotIn("token", room["players"][0])
        self.assertEqual(self.rooms.discover()["code"], self.code)

    def test_only_one_room_can_be_open_on_a_host(self):
        with self.assertRaisesRegex(RoomError, "Ya hay una sala abierta"):
            self.rooms.create("Otro anfitrión", "jeanne")

    def test_room_rejects_duplicate_characters_and_more_than_four_players(self):
        with self.assertRaisesRegex(RoomError, "ya está elegido"):
            self.rooms.join(self.code, "Invitado", "solaris")
        self.join_guest()
        self.rooms.join(self.code, "Jugador 3", "vanitas")
        self.rooms.join(self.code, "Jugador 4", "varek")
        with self.assertRaisesRegex(RoomError, "completa"):
            self.rooms.join(self.code, "Jugador 5", "solaris")

    def test_only_host_can_start_and_turn_owner_can_sync(self):
        guest = self.join_guest()
        with self.assertRaisesRegex(RoomError, "Solo el anfitrión"):
            self.rooms.start(
                self.code,
                guest["playerId"],
                guest["token"],
                self.party_snapshot(guest, 0, 1),
            )
        started = self.rooms.start(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(guest, 0, 1),
        )
        self.assertEqual(started["activePlayerId"], self.host["playerId"])
        updated = self.rooms.sync(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(guest, 1, 2),
        )
        self.assertEqual(updated["activePlayerId"], guest["playerId"])
        with self.assertRaisesRegex(RoomError, "No es el turno"):
            self.rooms.sync(
                self.code,
                self.host["playerId"],
                self.host["token"],
                self.party_snapshot(guest, 0, 3),
            )

    def test_room_requires_two_players_before_starting(self):
        with self.assertRaisesRegex(RoomError, "al menos dos"):
            self.rooms.start(self.code, self.host["playerId"], self.host["token"], {"version": 1})

    def test_invalid_credentials_cannot_read_or_change_room(self):
        with self.assertRaisesRegex(RoomError, "sesión de jugador"):
            self.rooms.read(self.code, self.host["playerId"], "wrong-token")

    def test_chat_is_bounded_and_visible_to_all_players(self):
        guest = self.join_guest()
        sent = self.rooms.send_chat(self.code, guest["playerId"], guest["token"], "Hola equipo")
        self.assertEqual(sent["chat"][0]["text"], "Hola equipo")
        self.assertEqual(sent["chat"][0]["name"], "Invitado")
        room = self.rooms.read(self.code, self.host["playerId"], self.host["token"])
        self.assertEqual(room["chat"][0]["text"], "Hola equipo")

    def test_chat_rejects_empty_and_oversized_messages(self):
        guest = self.join_guest()
        with self.assertRaisesRegex(RoomError, "entre 1 y 500"):
            self.rooms.send_chat(self.code, guest["playerId"], guest["token"], " ")
        with self.assertRaisesRegex(RoomError, "entre 1 y 500"):
            self.rooms.send_chat(self.code, guest["playerId"], guest["token"], "x" * 501)

    def test_host_leave_closes_room(self):
        with self.assertRaisesRegex(RoomError, "No existe"):
            self.rooms.read(self.code, *self._close_as_host())

    def _close_as_host(self):
        self.rooms.leave(self.code, self.host["playerId"], self.host["token"])
        return self.host["playerId"], self.host["token"]


if __name__ == "__main__":
    unittest.main()
