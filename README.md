# ROGUEknight

**ROGUEknight** es un juego de rol por turnos inspirado en los roguelike medievales y en el combate por habilidades. Se juega desde el navegador, conserva partidas localmente o mediante archivos `.sav` y ofrece partidas cooperativas con salas por código.

## Jugar online

[Abrir ROGUEknight online](https://rogueknight-online.onrender.com)

## Características

- Cuatro personajes jugables:
  - **Solaris**, caballero especializado en defensa y ataques físicos.
  - **Jeanne**, bruja con magia elemental, maná regenerable y evolución de habilidades.
  - **Vanitas**, bardo capaz de usar el Libro, corrupción, transformaciones y aliados reescritos.
  - **Varek**, gambler vampiro con Baraja Sangrienta, sangrado y robo de vida.
- Más de 800 habilidades y rutas de progresión distribuidas entre los personajes.
- Combates por turnos contra monstruos, jefes por decena de ronda y jefe final en la ronda 100.
- Nueve jefes fijos en las rondas 10–90, con presencia visual ampliada, HUD temático, ataques propios y fases dobles para el Sacristán, el Oráculo y el Caballero de la Vigilia Roja; el Tarrasque tiene su propio HUD final.
- Al alcanzar el nivel 85, Vanitas puede desbloquear la Forma Isomorfa mediante «Melodía de la Calamidad», tanto en solitario como en cooperativo.
- Encuentros individuales y dobles.
- Sistema de rarezas, pergaminos, inventario, estados alterados, afinidades y objetos.
- Guardado e importación de partidas en archivos `.sav`.
- Partidas cooperativas online para 2–4 jugadores con salas por código.
- Avisos animados en tiempo real de las habilidades y objetos que usa cada compañero.
- Chat del equipo dentro de la sala y durante el combate.
- Interfaz adaptable a escritorio y móvil.
- Compatible con navegadores modernos en **Windows, Linux y Android**.

## Jugar en local

No necesitas instalar JavaScript, Node.js ni compilar el proyecto. Solo necesitas un navegador moderno y Python 3 para usar un servidor local.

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

En Android puedes jugar desde Chrome, Firefox o cualquier navegador moderno. Para jugar por Internet, usa el despliegue online indicado abajo; no hace falta instalar Termux.

## Jugar con amigos usando un código

1. Abre el despliegue público del juego. Todos los jugadores, estén donde estén, deben abrir esa misma página.
2. Pulsa **Jugar con amigos · código** y después **Crear sala y compartir código**.
3. El anfitrión comparte el código de seis caracteres que aparece en la sala.
4. Cada invitado abre la página pública, elige nombre y personaje, escribe el código y pulsa **Unirse a la sala**.
5. No se puede elegir un personaje que ya haya tomado otro jugador.
6. El anfitrión inicia la partida cuando haya al menos dos jugadores.
7. El equipo puede hablar desde el chat de la sala y desde el chat lateral durante el combate.

El código identifica la sala en el servidor público: no se necesita compartir IP, estar en la misma red Wi‑Fi ni abrir puertos domésticos. Para alojar el juego online desde este repositorio, crea un servicio Blueprint en Render usando `render.yaml`; Render publicará una URL HTTPS para compartir. Los servicios gratuitos pueden tardar en despertar después de estar inactivos y las salas en curso se pierden si el servicio se reinicia.

Cada jugador controla su personaje. El anfitrión comienza el ciclo de turnos y el control pasa al siguiente jugador hasta volver al anfitrión.
Al derrotar a un jefe, todo el equipo recibe botín, una recompensa común y recuperación completa de vida y maná. Las cartas de curación, escudo y mejora de ataque de la Baraja Sangrienta de Varek también benefician a sus compañeros; la carta de daño sigue afectando solo al enemigo.

Para probar solo en tu equipo, sigue las instrucciones locales de arriba; las salas de ese servidor local no son accesibles desde Internet.

## Jugar sin multijugador

Puedes abrir `index.html` directamente en un navegador moderno para jugar en solitario. El modo cooperativo requiere un servidor de salas; para jugar con personas fuera de tu red local, usa el despliegue online.

Alternativamente, puedes usar otro servidor estático:

```bash
python3 -m http.server 8000
```

## Guardar y cargar

- Usa el menú de partida para exportar un archivo `.sav`.
- Desde la pantalla principal puedes importar ese archivo con **Importar partida**.
- El modo cooperativo necesita que todos los jugadores permanezcan conectados al anfitrión mientras dura la partida.

## Aplicación para Windows, Linux y Android

La aplicación de escritorio y Android usa Tauri 2 y empaqueta el mismo HTML,
CSS, JavaScript y sprites del juego. La versión web de GitHub Pages sigue
disponible por separado.

Para desarrollar la aplicación de escritorio, instala Node.js, Rust y los
requisitos nativos de Tauri para tu sistema. En Linux también se necesitan los
paquetes de desarrollo de GTK y WebKitGTK:

```bash
npm ci
npm run tauri:dev
```

Para generar instaladores de escritorio:

```bash
npm run tauri:build
```

Para Android, instala Android Studio, Android SDK, platform-tools, NDK y
build-tools; configura `ANDROID_HOME` y `NDK_HOME`. Inicializa el proyecto una
vez y compila el APK:

```bash
npm run tauri:android:init
npm run tauri:android:build
```

El APK se genera en `src-tauri/gen/android/app/build/outputs/apk/`. También
puedes iniciar el workflow **Build desktop and Android apps** desde la pestaña
Actions de GitHub para generar artefactos de Windows, Linux y Android; las
etiquetas de versión que empiezan por `v` también lo ejecutan.

El empaquetado no inicia un servidor de juego local: el cooperativo LAN con
dirección y puerto aún no está implementado. El modo cooperativo disponible
actualmente usa salas online por código.

## Desarrollo

Las reglas principales están separadas del motor visual para facilitar pruebas y ajustes:

- `js/game.js`: motor de combate y estado de partida.
- `js/data/skills.js`: personajes y catálogo de habilidades.
- `js/data/combat-rules.js`: reglas puras reutilizables.
- `js/data/stage-bosses.js`: jefes de zona, estadísticas, ataques, fases y diálogos.
- `js/data/save-rules.js`: restauración segura de partidas guardadas.
- `js/lan-multiplayer.js`: lobby, chat y sincronización cooperativa.
- `server.py`: servidor HTTP y protocolo de sala.
- `tests/combat-rules.test.js`: pruebas de reglas de combate.
- `tests/test_lan_server.py`: pruebas del protocolo de sala y chat.

Ejecuta las pruebas del servidor:

```bash
python3 -m unittest discover -s tests -p 'test_lan_server.py' -v
```

Después abre `http://localhost:8000/tests/combat-rules.html` para ejecutar las pruebas de combate en el navegador.
