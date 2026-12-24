import threading
import unittest

from server import RoomError, RoomStore


class RoomStoreTests(unittest.TestCase):
    def setUp(self):
        self.rooms = RoomStore()
        self.host = self.rooms.create("Host", "solaris")
        self.code = self.host["room"]["code"]

    def join_guest(self):
        return self.rooms.join(self.code, "Invitado", "jeanne")

    def party_snapshot(self, guest, active_index, level, players=None, reward_queue=None):
        players = players or [
            {"id": self.host["playerId"], "name": "Host", "character": "solaris"},
            {"id": guest["playerId"], "name": "Invitado", "character": "jeanne"},
        ]
        state = {
            "version": 1,
            "players": players,
            "activeIndex": active_index,
            "world": {"level": level},
            "members": {player["id"]: {} for player in players},
        }
        if reward_queue is not None:
            state["rewardQueue"] = reward_queue
        return state

    def test_create_and_join_room(self):
        guest = self.join_guest()
        room = self.rooms.read(self.code, guest["playerId"], guest["token"])
        self.assertEqual([player["character"] for player in room["players"]], ["solaris", "jeanne"])
        self.assertNotIn("token", room["players"][0])
        self.assertEqual(self.rooms.discover()["code"], self.code)

    def test_create_cleans_up_a_room_after_all_players_are_stale(self):
        self.rooms.rooms[self.code]["players"][0]["lastSeen"] = 0

        replacement = self.rooms.create("Nuevo host", "jeanne")

        self.assertNotEqual(replacement["room"]["code"], self.code)
        self.assertEqual(list(self.rooms.rooms), [replacement["room"]["code"]])

    def test_create_keeps_a_room_when_any_player_is_still_active(self):
        guest = self.join_guest()
        self.rooms.rooms[self.code]["players"][0]["lastSeen"] = 0

        with self.assertRaisesRegex(RoomError, "Ya hay una sala abierta"):
            self.rooms.create("Nuevo host", "vanitas")

        self.assertIn(self.code, self.rooms.rooms)
        self.assertEqual(len(self.rooms.rooms[self.code]["players"]), 2)

    def test_create_cleans_up_ended_room_even_when_a_player_is_active(self):
        guest = self.join_guest()
        self.rooms.start(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(guest, 0, 1),
        )
        self.rooms.leave(self.code, guest["playerId"], guest["token"])

        replacement = self.rooms.create("Nuevo host", "vanitas")

        self.assertNotIn(self.code, self.rooms.rooms)
        self.assertEqual(list(self.rooms.rooms), [replacement["room"]["code"]])

    def test_room_code_is_case_insensitive(self):
        guest = self.rooms.join(self.code.lower(), "Invitado", "jeanne")
        self.assertEqual(guest["room"]["code"], self.code)

    def test_players_can_change_name_and_character_during_lobby(self):
        guest = self.join_guest()
        updated = self.rooms.update_profile(
            self.code,
            guest["playerId"],
            guest["token"],
            "  Invitada   Ana ",
            "vanitas",
        )
        self.assertEqual(updated["revision"], 2)
        self.assertEqual(
            (updated["players"][1]["name"], updated["players"][1]["character"]),
            ("Invitada Ana", "vanitas"),
        )
        unchanged = self.rooms.update_profile(
            self.code,
            guest["playerId"],
            guest["token"],
            "Invitada Ana",
            "vanitas",
        )
        self.assertEqual(unchanged["revision"], 2)

    def test_players_can_choose_shooter_during_lobby(self):
        guest = self.join_guest()
        updated = self.rooms.update_profile(
            self.code,
            guest["playerId"],
            guest["token"],
            "Invitado",
            "shooter",
        )
        self.assertEqual(updated["players"][1]["character"], "shooter")

    def test_profile_update_rejects_taken_character_and_invalid_name(self):
        guest = self.join_guest()
        with self.assertRaisesRegex(RoomError, "ya está elegido") as duplicate:
            self.rooms.update_profile(
                self.code,
                guest["playerId"],
                guest["token"],
                "Invitado",
                "solaris",
            )
        self.assertEqual(duplicate.exception.status, 409)
        with self.assertRaisesRegex(RoomError, "entre 1 y 24"):
            self.rooms.update_profile(
                self.code,
                guest["playerId"],
                guest["token"],
                " ",
                "vanitas",
            )
        with self.assertRaisesRegex(RoomError, "entre 1 y 24"):
            self.rooms.update_profile(
                self.code,
                guest["playerId"],
                guest["token"],
                None,
                "vanitas",
            )
        with self.assertRaisesRegex(RoomError, "personaje seleccionado no existe"):
            self.rooms.update_profile(
                self.code,
                guest["playerId"],
                guest["token"],
                "Invitado",
                [],
            )

    def test_profile_update_is_locked_after_start(self):
        guest = self.join_guest()
        self.rooms.start(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(guest, 0, 1),
        )
        with self.assertRaisesRegex(RoomError, "bloqueados"):
            self.rooms.update_profile(
                self.code,
                guest["playerId"],
                guest["token"],
                "Invitada",
                "vanitas",
            )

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

    def test_active_player_can_publish_live_state_without_advancing_turn(self):
        guest = self.join_guest()
        started = self.rooms.start(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(guest, 0, 1),
        )

        updated = self.rooms.publish_state(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(guest, 0, 2),
        )

        self.assertEqual(updated["revision"], started["revision"] + 1)
        self.assertEqual(updated["activePlayerId"], self.host["playerId"])
        self.assertEqual(updated["state"]["activeIndex"], 0)
        self.assertEqual(updated["state"]["world"]["level"], 2)
        self.assertEqual(updated["stateUpdatedBy"], self.host["playerId"])
        with self.assertRaisesRegex(RoomError, "No es el turno"):
            self.rooms.publish_state(
                self.code,
                guest["playerId"],
                guest["token"],
                self.party_snapshot(guest, 0, 3),
            )
        with self.assertRaisesRegex(RoomError, "orden de jugadores"):
            self.rooms.publish_state(
                self.code,
                self.host["playerId"],
                self.host["token"],
                self.party_snapshot(guest, 1, 3),
            )

    def test_running_player_leave_updates_roster_and_hands_off_turn(self):
        guest = self.join_guest()
        third = self.rooms.join(self.code, "Tercero", "vanitas")
        players = [
            {"id": self.host["playerId"], "name": "Host", "character": "solaris"},
            {"id": guest["playerId"], "name": "Invitado", "character": "jeanne"},
            {"id": third["playerId"], "name": "Tercero", "character": "vanitas"},
        ]
        self.rooms.start(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(guest, 0, 1, players),
        )
        self.rooms.sync(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(
                guest,
                1,
                2,
                players,
                {
                    "remainingPlayerIds": [guest["playerId"], third["playerId"], self.host["playerId"]],
                    "isBoss": False,
                    "lootDrop": None,
                },
            ),
        )

        updated = self.rooms.leave(self.code, guest["playerId"], guest["token"])["room"]
        self.assertEqual(updated["status"], "running")
        self.assertEqual(updated["activePlayerId"], third["playerId"])
        self.assertEqual([player["id"] for player in updated["state"]["players"]], [
            self.host["playerId"],
            third["playerId"],
        ])
        self.assertEqual(updated["state"]["activeIndex"], 1)
        self.assertEqual(set(updated["state"]["members"]), {
            self.host["playerId"],
            third["playerId"],
        })
        self.assertEqual(
            updated["state"]["rewardQueue"]["remainingPlayerIds"],
            [third["playerId"], self.host["playerId"]],
        )

        synced = self.rooms.sync(
            self.code,
            third["playerId"],
            third["token"],
            self.party_snapshot(
                guest,
                0,
                3,
                [players[0], players[2]],
                {
                    **updated["state"]["rewardQueue"],
                    "remainingPlayerIds": [self.host["playerId"]],
                },
            ),
        )
        self.assertEqual(synced["activePlayerId"], self.host["playerId"])

    def test_running_host_leave_transfers_room_owner_and_removes_reward_turn(self):
        guest = self.join_guest()
        third = self.rooms.join(self.code, "Tercero", "vanitas")
        players = [
            {"id": self.host["playerId"], "name": "Host", "character": "solaris"},
            {"id": guest["playerId"], "name": "Invitado", "character": "jeanne"},
            {"id": third["playerId"], "name": "Tercero", "character": "vanitas"},
        ]
        self.rooms.start(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(
                guest,
                0,
                1,
                players,
                {
                    "remainingPlayerIds": [self.host["playerId"]],
                    "isBoss": False,
                    "lootDrop": None,
                },
            ),
        )
        updated = self.rooms.leave(self.code, self.host["playerId"], self.host["token"])["room"]

        self.assertEqual(updated["hostId"], guest["playerId"])
        self.assertEqual(updated["activePlayerId"], guest["playerId"])
        self.assertEqual(updated["state"]["activeIndex"], 0)
        self.assertEqual(updated["state"]["rewardQueue"]["remainingPlayerIds"], [])
        self.assertEqual([player["id"] for player in updated["state"]["players"]], [
            guest["playerId"],
            third["playerId"],
        ])

    def test_leaving_below_minimum_players_ends_running_room(self):
        guest = self.join_guest()
        self.rooms.start(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(guest, 0, 1),
        )
        updated = self.rooms.leave(self.code, guest["playerId"], guest["token"])["room"]

        self.assertEqual(updated["status"], "ended")
        self.assertIsNone(updated["activePlayerId"])
        self.assertIn("al menos dos jugadores", updated["endedReason"])

    def test_stale_active_player_is_removed_and_the_turn_continues(self):
        guest = self.join_guest()
        third = self.rooms.join(self.code, "Tercero", "vanitas")
        players = [
            {"id": self.host["playerId"], "name": "Host", "character": "solaris"},
            {"id": guest["playerId"], "name": "Invitado", "character": "jeanne"},
            {"id": third["playerId"], "name": "Tercero", "character": "vanitas"},
        ]
        self.rooms.start(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(guest, 0, 1, players),
        )
        self.rooms.rooms[self.code]["players"][0]["lastSeen"] = 0

        updated = self.rooms.read(self.code, guest["playerId"], guest["token"])

        self.assertEqual(updated["status"], "running")
        self.assertEqual(updated["activePlayerId"], guest["playerId"])
        self.assertEqual(updated["hostId"], guest["playerId"])
        self.assertEqual([player["id"] for player in updated["state"]["players"]], [
            guest["playerId"],
            third["playerId"],
        ])

    def test_finished_party_snapshot_is_validated_and_locks_the_room(self):
        guest = self.join_guest()
        invalid_state = self.party_snapshot(guest, 0, 1)
        invalid_state["finished"] = "yes"
        with self.assertRaisesRegex(RoomError, "finalización"):
            self.rooms.start(
                self.code,
                self.host["playerId"],
                self.host["token"],
                invalid_state,
            )

        defeated_without_finish = self.party_snapshot(guest, 0, 1)
        defeated_without_finish["defeated"] = True
        with self.assertRaisesRegex(RoomError, "debe estar finalizada"):
            self.rooms.start(
                self.code,
                self.host["playerId"],
                self.host["token"],
                defeated_without_finish,
            )

        self.rooms.start(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(guest, 0, 1),
        )
        finished_state = self.party_snapshot(guest, 1, 100)
        finished_state["finished"] = True
        self.rooms.sync(
            self.code,
            self.host["playerId"],
            self.host["token"],
            finished_state,
        )
        with self.assertRaisesRegex(RoomError, "ya ha terminado"):
            self.rooms.publish_action(
                self.code,
                guest["playerId"],
                guest["token"],
                "skill",
                "Ataque",
            )
        with self.assertRaisesRegex(RoomError, "ya ha terminado"):
            self.rooms.sync(
                self.code,
                guest["playerId"],
                guest["token"],
                self.party_snapshot(guest, 0, 100),
            )

    def test_room_requires_two_players_before_starting(self):
        with self.assertRaisesRegex(RoomError, "al menos dos"):
            self.rooms.start(self.code, self.host["playerId"], self.host["token"], {"version": 1})

    def test_active_player_can_publish_action_for_the_party(self):
        guest = self.join_guest()
        state = self.party_snapshot(guest, 0, 1)
        with self.assertRaisesRegex(RoomError, "todavía no ha comenzado"):
            self.rooms.publish_action(self.code, self.host["playerId"], self.host["token"], "skill", "Tiro certero")

        started = self.rooms.start(self.code, self.host["playerId"], self.host["token"], state)
        room = self.rooms.publish_action(
            self.code,
            self.host["playerId"],
            self.host["token"],
            "skill",
            "  Tiro   certero ",
        )
        self.assertEqual(room["actionRevision"], 1)
        self.assertEqual(room["revision"], started["revision"])
        self.assertEqual(room["action"]["name"], "Tiro certero")
        self.assertEqual(room["action"]["character"], "solaris")

        with self.assertRaisesRegex(RoomError, "Solo Varek"):
            self.rooms.publish_action(
                self.code,
                self.host["playerId"],
                self.host["token"],
                "card",
                "As de Picas",
                1,
                1,
            )

        with self.assertRaisesRegex(RoomError, "No es el turno"):
            self.rooms.publish_action(
                self.code,
                guest["playerId"],
                guest["token"],
                "skill",
                "Llama arcana",
            )
        with self.assertRaisesRegex(RoomError, "tipo de acción"):
            self.rooms.publish_action(
                self.code,
                self.host["playerId"],
                self.host["token"],
                [],
                "Acción inválida",
            )

    def test_room_event_wait_returns_after_an_action_is_published(self):
        guest = self.join_guest()
        started = self.rooms.start(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(guest, 0, 1),
        )
        waiting = threading.Event()
        results = []
        original_wait_for = self.rooms.changed.wait_for

        def wait_for_update(predicate, timeout=None):
            waiting.set()
            return original_wait_for(predicate, timeout)

        self.rooms.changed.wait_for = wait_for_update
        worker = threading.Thread(target=lambda: results.append(self.rooms.wait_for_update(
            self.code,
            guest["playerId"],
            guest["token"],
            started["revision"],
            started["actionRevision"],
            timeout=1,
        )))
        worker.start()
        self.assertTrue(waiting.wait(1))
        self.rooms.publish_action(
            self.code,
            self.host["playerId"],
            self.host["token"],
            "boss",
            "custodia-tajo",
        )
        worker.join(1)

        self.assertFalse(worker.is_alive())
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["action"]["name"], "custodia-tajo")
        self.assertEqual(results[0]["actionRevision"], started["actionRevision"] + 1)

        waiting.clear()
        sync_state = {
            **started["state"],
            "activeIndex": 1,
            "world": {"level": 2},
        }
        sync_worker = threading.Thread(target=lambda: results.append(self.rooms.wait_for_update(
            self.code,
            guest["playerId"],
            guest["token"],
            results[0]["revision"],
            results[0]["actionRevision"],
            timeout=1,
        )))
        sync_worker.start()
        self.assertTrue(waiting.wait(1))
        self.rooms.sync(
            self.code,
            self.host["playerId"],
            self.host["token"],
            sync_state,
        )
        sync_worker.join(1)

        self.assertFalse(sync_worker.is_alive())
        self.assertEqual(results[1]["state"]["world"]["level"], 2)
        self.assertEqual(results[1]["activePlayerId"], guest["playerId"])

    def test_room_event_wait_returns_after_live_state_is_published(self):
        guest = self.join_guest()
        started = self.rooms.start(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(guest, 0, 1),
        )
        waiting = threading.Event()
        results = []
        original_wait_for = self.rooms.changed.wait_for

        def wait_for_update(predicate, timeout=None):
            waiting.set()
            return original_wait_for(predicate, timeout)

        self.rooms.changed.wait_for = wait_for_update
        worker = threading.Thread(target=lambda: results.append(self.rooms.wait_for_update(
            self.code,
            guest["playerId"],
            guest["token"],
            started["revision"],
            started["actionRevision"],
            timeout=1,
        )))
        worker.start()
        self.assertTrue(waiting.wait(1))
        self.rooms.publish_state(
            self.code,
            self.host["playerId"],
            self.host["token"],
            self.party_snapshot(guest, 0, 2),
        )
        worker.join(1)

        self.assertFalse(worker.is_alive())
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["state"]["world"]["level"], 2)

    def test_active_varek_player_can_publish_a_validated_card_draw(self):
        self.rooms.update_profile(self.code, self.host["playerId"], self.host["token"], "Host", "varek")
        guest = self.join_guest()
        players = [
            {"id": self.host["playerId"], "name": "Host", "character": "varek"},
            {"id": guest["playerId"], "name": "Invitado", "character": "jeanne"},
        ]
        state = self.party_snapshot(guest, 0, 1, players=players)
        self.rooms.start(self.code, self.host["playerId"], self.host["token"], state)

        room = self.rooms.publish_action(
            self.code,
            self.host["playerId"],
            self.host["token"],
            "card",
            "As de Picas",
            1,
            1,
        )
        self.assertEqual(room["action"]["kind"], "card")
        self.assertEqual(room["action"]["suit"], 1)
        self.assertEqual(room["action"]["value"], 1)

        with self.assertRaisesRegex(RoomError, "carta jugada"):
            self.rooms.publish_action(
                self.code,
                self.host["playerId"],
                self.host["token"],
                "card",
                "Carta inválida",
                True,
                14,
            )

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
