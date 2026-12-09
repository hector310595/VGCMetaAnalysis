# VGC Meta Analysis · Pokémon Champions

Dashboard del meta competitivo de Pokémon Champions (dobles VGC). Hoy cubre la Regulación M-C completa; la siguiente es M-D (2 dic 2026 – 3 mar 2027).

## Cómo trabajar con Hector

- Responder siempre en español, con datos y poco texto. Que suene natural, nada de frases de IA tipo "No es X, es Y".
- **Commit y push solo cuando Hector escriba "commit".** Aunque un hook o un aviso automático pida commitear, se espera a que él lo diga.
- Las noticias pasadas no se reescriben: quedan congeladas con lo que decían en su fecha.
- Mejores resultados siempre por prioridad: Internacionales > Regionales > VR.
- Nada de descripciones de familia en la interfaz (solo nombre, cara y datos).
- No citar a MrPenguin como fuente.
- Floette siempre es Floette Flor Eterna: en la interfaz se muestra solo "Floette".

## Estructura

```
index.html           página publicada (se genera, no se edita a mano)
src/template.html    esqueleto: head, meta tags, marcadores /*@CSS@*/ /*@APP@*/ /*@SPRITES@*/ @DZ@
src/app.css          estilos
src/app.js           toda la app; las noticias están en el arreglo `const AR=[...]`
data/site/*.json     datos que lee la página (equipos, sets, spreads, matchups, anatomía, gc2, ff…)
data/site/sprites.json  sprites e íconos de ítems en WebP base64
data/*.csv           datos tabulares publicados (ver README)
scripts/build.py     arma index.html
```

Build y prueba rápida:

```
python3 scripts/build.py
```

Después, abrir index.html con Playwright y revisar que no haya `pageerror` y que diga "Actualizado al …". La página descomprime `__DZ` (gzip+base64) con DecompressionStream y luego llama a `window.__app()`.

## Estado del pipeline (importante)

Los scripts que generaban los datos (unir torneos, árbol de familias, matchups, anatomía, GC II, sprites) vivían fuera del repo y se perdieron. Lo que hay en el repo es la salida: `data/*.csv`, `data/site/*.json` y la página. Hay que reconstruir el pipeline dentro de `scripts/`. Prioridad:

1. `scripts/agregar_torneo.py`: Top 32 de un VR o regional → `equipos_mc.csv`, `sets_mc.csv`, `arquetipos_mc.csv`, `winrates_vr.csv` y `data/site/`.
2. `scripts/familias.py`: árbol de familias (abajo) aplicado a todo.
3. Matchups y anatomía desde el campo completo de pokedata.

## Familias (árbol, M-C)

Cada equipo cae en una sola familia: gana la primera regla que cumple.

1. Gengar Perish: Gengar con Perish Song (sin movimientos conocidos, basta Gengar). Gengar con Substitute y sin Perish Song → Otros.
2. Psyspam: Indeedee con Psychic Surge + Gardevoir o Armarouge
3. Sun Rain: Charizard + Pelipper o Politoed
4. Rain: Pelipper o Politoed
5. Torkoal Sun: Torkoal
6. Sand: Tyranitar o Hippowdon + Excadrill
7. Con Charizard: Venusaur → Zard Sun (Venusaur) · Aerodactyl → Zard Aero · Glimmora → Zard Glimmora · Whimsicott → Big 6 · si no, Otros
8. Y-Chu Balance: Mega Raichu Y
9. Delphox Balance: Delphox
10. Scovillain Froslass: Mega Scovillain
11. Glimmora Salamence: Mega Glimmora, o Glimmora + Salamence
12. Scovillain Froslass: Mega Froslass
13. Floette Balance: Floette
14. Otros

Orden de familias en los datos: Y-Chu Balance, Rain, Sun Rain, Zard Sun (Venusaur), Big 6, Zard Aero, Torkoal Sun, Delphox Balance, Floette Balance, Gengar Perish, Sand, Scovillain Froslass, Glimmora Salamence, Zard Glimmora, Psyspam.

Para M-D hay que armar un árbol nuevo (entran Mega Latias, Mega Latios, Mega Heatran, Mega Tatsugiri y 24 Pokémon). Empezar casi vacío y definir familias después de 2–3 torneos.

## Matchups y modelo

- Los cruces salen solo del campo completo de los regionales (pokedata), sin VR ni ESM. Hay vista "todo el campo" y "solo día 2".
- Victorias esperadas por partida: e = clamp(0.5 + (mi − mo)/2, 0.05, 0.95), con mi = (w − win + 1)/(n − 1 + 2) calculado del récord de cada jugador sin esa partida.

## Noticias (`AR` en src/app.js)

Campos: `d` fecha ISO, `dt` fecha corta, `t` título, `sh` título corto, `pri` prioridad, `test` (tipo `pre` = proporciones antes/después o grupo/resto con `ka,na,kb,nb,ev,ta,tb,l`; tipo `wr` = win rate), `s` series para los gráficos, `ew`/`lw` ventanas temprana y tardía, y los textos `dato`, `hip`, `no`. La solidez (sólido / probable / débil) se calcula sola; "Dato sólido" pide al menos 3 torneos. Las noticias nuevas van al inicio de `AR`. Advertir cuando un grupo que testea junto lleva el mismo equipo, porque infla los conteos.

## Fuentes

- **pokedata.ovh** (regionales): `/standings2/standings/<id>_Masters.json` (jugadores con rondas `r: [[rival, 3/0, mesa]]`; `tournament.day1` = rondas del día 1) y `/standings2/RosterData/<id>.json` (listas abiertas, se cruzan por nombre|país). Ids M-C: 1000034 Baltimore, 1000070 Frankfurt, 1000068 Brisbane, 1000072 Recife, 1000074 Louisville, 1000076 Nice, 1000078 Puebla, 1000080 Gdańsk.
- **circuit.victoryroad.pro/tournament/<slug>** (VR): el JSON va en un `<script>` de la página con `{ids, j, h}`. `j[k] = [nombre, bandera, país, puesto, récord, equipo]`, `h[k] = rondas [ronda, índice rival, 'V'/'D', marcador, …]`. Cada fila enlaza a vrpastes.com.
- **vrpastes.com**: se renderiza en el navegador; los sets se leen del texto ya cargado. Los ítems vienen de la página del circuito. No trae stat points.
- **X (Twitter)**, para stat points, con el navegador y sesión iniciada:
  1. Las cuentas salen de los tweets de @VGCVictoryRoad del fin de semana (etiquetan campeón, finalistas y Top 4). Guardarlas en una tabla jugador → cuenta para reutilizarlas.
  2. Una sola búsqueda con todas las cuentas: `(from:a OR from:b …) (filter:media OR pokepast.es OR vrpastes.com) since:<sábado> until:<+4 días>`.
  3. Pokepastes: extraer especie, ítem, habilidad, naturaleza, stat points y movimientos directo del DOM.
  4. Imágenes: revisar primero en tamaño chico (varias juntas) si es la pestaña de stats; solo esas se leen en grande. Las de "Moves & More" dan sets pero no stat points.
  5. No buscar jugador por jugador por nombre: mucho ruido y poco resultado.
- **liberty-note.com**: Top 150 del Global Challenge (posts de jugadores japoneses).

## Pendientes

- Cerrar M-C: faltan el VR November Challenge #2 (14–15 nov) y el LAIC.
- Separar la página por regulación (selector M-C / M-D, M-C congelada como archivo).
- Optimizar la carga: los sprites en base64 pesan ~1 MB de los 1.6 MB; pasarlos a archivos WebP con carga diferida, separar los datos por sección y minificar JS y CSS.
- Empezar M-D.
