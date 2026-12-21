# Bosses de ROGUEknight: instalación y barras de vida

## Integración
Se añadieron los sprites y generadores nuevos sin reemplazar `js/game.js` ni `css/styles.css`, que ya contienen cambios del juego. Las barras personalizadas se integran en `css/game-ui.css`; el juego selecciona cada imagen con `data-boss` y `data-phase` en `#final-boss-hud`.

## Barras de vida
- Imágenes: `sprites/boss-bars/<id>.png` (marco, 320x40) y `<id>-fill.png` (relleno repetible, 64x12).
- Fase 2: `<id>-2.png` y `<id>-2-fill.png` (sacristan, oraculo, vigilia-roja, tarrasque). Los demás usan una sola barra.
- El hueco del relleno va de x=40 a x=279 y de y=14 a y=25. Si editas un marco a mano, respeta esas medidas.
- Para cambiar colores o emblemas, edita el diccionario `B` de `scripts/generate_boss_bars.py` y ejecuta `python scripts/generate_boss_bars.py` (necesita Pillow). El script regenera las imágenes y reemplaza solo el bloque CSS delimitado por marcadores en `css/game-ui.css`.

## Qué probar
- Cada boss: barra, ataques y, si tiene, la transformación a fase 2.
- La barra al bajar de vida y en pantalla de móvil.
