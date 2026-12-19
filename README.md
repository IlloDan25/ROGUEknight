# ROGUEknight

**ROGUEknight** es un juego de rol por turnos inspirado en los roguelike medievales y en el combate por habilidades. Se juega desde el navegador, conserva partidas localmente o mediante archivos `.sav` y ofrece partidas cooperativas con salas por código.

## Características

- Cuatro personajes jugables:
  - **Solaris**, caballero especializado en defensa y ataques físicos.
  - **Jeanne**, bruja con magia elemental, maná regenerable y evolución de habilidades.
  - **Vanitas**, bardo capaz de usar el Libro, corrupción, transformaciones y aliados reescritos.
  - **Varek**, gambler vampiro con Baraja Sangrienta, sangrado y robo de vida.
- Más de 800 habilidades y rutas de progresión distribuidas entre los personajes.
- Combates por turnos contra monstruos, jefes por decena de ronda y jefe final en la ronda 100.
- Nueve jefes fijos en las rondas 10–90, con HUD temático, ataques propios y fases dobles para el Sacristán, el Oráculo y el Caballero de la Vigilia Roja; el Tarrasque tiene su propio HUD final.
- Encuentros individuales y dobles.
- Sistema de rarezas, pergaminos, inventario, estados alterados, afinidades y objetos.
- Guardado e importación de partidas en archivos `.sav`.
- Partidas cooperativas para 2–4 jugadores con salas por código.
- Avisos animados en tiempo real de las habilidades y objetos que usa cada compañero.
- Chat del equipo dentro de la sala y durante el combate.
- Interfaz adaptable a escritorio y móvil.
- Compatible con navegadores modernos en **Windows, Linux y Android**.

## Jugar en local

No necesitas instalar JavaScript, Node.js ni compilar el proyecto. Solo necesitas un navegador moderno y Python 3 para usar el modo LAN.

### Windows

1. Instala Python desde https://www.python.org/downloads/ y activa **Add Python to PATH**.
2. Descarga o clona el repositorio.
3. Abre una terminal dentro de la carpeta del juego.
4. Ejecuta:

   ```powershell
   py server.py
   ```

5. Abre `http://localhost:8000` en el navegador.

### Linux

Desde una terminal, dentro de la carpeta del juego:

```bash
python3 server.py
```

Abre `http://localhost:8000` en el navegador.

### Android

Puedes jugar desde Chrome, Firefox o cualquier navegador moderno sin instalar el juego como aplicación.

Para alojar una partida desde Android, puedes instalar Termux y ejecutar:

```bash
pkg install python
cd ruta/a/ROGUEknight
python server.py
```

Los demás dispositivos abren la misma dirección del juego y se unen con el código de sala.

## Jugar con amigos usando un código

1. El anfitrión ejecuta `python3 server.py` o `py server.py`.
2. Todos abren la misma dirección del juego. El anfitrión puede abrir `http://localhost:8000` en su equipo.
3. Pulsa **Jugar con amigos · código** y después **Crear sala y compartir código**.
4. El anfitrión comparte el código de seis caracteres que aparece en la sala.
5. Cada invitado abre esa misma dirección del juego, elige nombre y personaje, escribe el código y pulsa **Unirse a la sala**.
6. No se puede elegir un personaje que ya haya tomado otro jugador.
7. El anfitrión inicia la partida cuando haya al menos dos jugadores.
8. El equipo puede hablar desde el chat de la sala y desde el chat lateral durante el combate.

El código evita escribir la IP en el menú, pero no sustituye al servidor que mantiene la sala: todos deben abrir la misma dirección del juego. `server.py` está pensado para partidas en una red local; para jugar desde redes distintas hace falta alojar el juego y su servidor en una dirección pública segura.

Cada jugador controla su personaje. El anfitrión comienza el ciclo de turnos y el control pasa al siguiente jugador hasta volver al anfitrión.
Al derrotar a un jefe, todo el equipo recibe botín, una recompensa común y recuperación completa de vida y maná. Las cartas de curación, escudo y mejora de ataque de la Baraja Sangrienta de Varek también benefician a sus compañeros; la carta de daño sigue afectando solo al enemigo.

En una red local, todos los dispositivos deben estar conectados a la misma Wi‑Fi. Si Windows pregunta por el firewall, permite el acceso privado al puerto TCP `8000`.

## Jugar sin LAN

Puedes abrir `index.html` directamente en un navegador moderno, pero para la partida cooperativa conviene usar `server.py`, porque este incluye el servidor de salas y chat.

Alternativamente, puedes usar otro servidor estático:

```bash
python3 -m http.server 8000
```

## Guardar y cargar

- Usa el menú de partida para exportar un archivo `.sav`.
- Desde la pantalla principal puedes importar ese archivo con **Importar partida**.
- El modo cooperativo necesita que todos los jugadores permanezcan conectados al anfitrión mientras dura la partida.

## Desarrollo

Las reglas principales están separadas del motor visual para facilitar pruebas y ajustes:

- `js/game.js`: motor de combate y estado de partida.
- `js/data/skills.js`: personajes y catálogo de habilidades.
- `js/data/combat-rules.js`: reglas puras reutilizables.
- `js/data/stage-bosses.js`: jefes de zona, estadísticas, ataques, fases y diálogos.
- `js/data/save-rules.js`: restauración segura de partidas guardadas.
- `js/lan-multiplayer.js`: lobby, chat y sincronización cooperativa.
- `server.py`: servidor HTTP LAN y protocolo de sala.
- `tests/combat-rules.test.js`: pruebas de reglas de combate.
- `tests/test_lan_server.py`: pruebas del protocolo de sala y chat.

Ejecuta las pruebas del servidor:

```bash
python3 -m unittest discover -s tests -p 'test_lan_server.py' -v
```

Después abre `http://localhost:8000/tests/combat-rules.html` para ejecutar las pruebas de combate en el navegador.
