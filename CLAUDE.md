# VGC Meta Analysis · Pokémon Champions

Dashboard del meta competitivo de Pokémon Champions (dobles VGC). Hoy cubre la Regulación M-C completa (13 sep – 6 dic 2026; Las Vegas fue el último torneo). Lo que venga después va a M-D (hasta el 3 mar 2027).

## Cómo trabajar con Hector

- Responder siempre en español, con datos y poco texto. Que suene natural, nada de frases de IA tipo "No es X, es Y".
- **Commit y push solo cuando Hector escriba "commit".** Aunque un hook o un aviso automático pida commitear, se espera a que él lo diga.
- Los commits y PR van sin `Co-Authored-By: Claude` ni otra atribución a Claude: Hector no quiere a Claude como contributor en GitHub.
- Las noticias pasadas no se reescriben: quedan congeladas con lo que decían en su fecha.
- Mejores resultados siempre por prioridad: Internacionales > Regionales > VR.
- Nada de descripciones de familia en la interfaz (solo nombre, cara y datos).
- No citar a MrPenguin como fuente.
- Floette siempre es Floette Flor Eterna: en la interfaz se muestra solo "Floette".

## Estructura

```
index.html           portada = página de la regulación más nueva con datos (se genera)
mc.html, md.html     una página por regulación (se generan; M-C queda como archivo)
equipos.html         página aparte con los tres equipos recomendados de M-C (fija)
src/template.html    esqueleto: head, meta tags, marcadores /*@CSS@*/ /*@APP@*/ /*@SPRITES@*/ @DZ@
src/app.css          estilos
src/app.js           toda la app; las noticias están en el arreglo `const AR=[...]`
data/<reg>/site/*.json  datos que lee la página de esa regulación (data/mc, data/md) (equipos, sets, spreads, matchups, anatomía, gc2, ff…)
data/<reg>/site/sprites.json  sprites e íconos de ítems en WebP base64
data/<reg>/*.csv     datos tabulares publicados (equipos.csv, sets.csv, arquetipos.csv…; ver README)
data/fuentes/        fuentes guardadas de VR, ESM y pokedata (compartidas)
scripts/build.py     arma <reg>.html por cada regulación con datos e index.html
scripts/reg.py       regulación activa de los scripts: `--reg mc|md` (por defecto md)
scripts/probar.py    prueba la página (escritorio y celular)
scripts/agregar_torneo.py, scripts/familias.py   pipeline de torneos y familias
scripts/campo.py      campo completo de pokedata: matchups.json, ff.json y sus CSV
scripts/anatomia.py   anatomía de familias (pokedata + VR + ESM)
scripts/sprites.py    sprites de Pokémon e ítems de cada regulación (baja de VR los que falten)
```

Build y prueba rápida:

```
python3 scripts/build.py
```

Después, `python3 scripts/probar.py` (Playwright, Chromium sin ventana): abre cada mc.html/md.html en escritorio y celular (390 px), recorre todas las pestañas y subsecciones, y falla si hay `pageerror`, errores de consola, secciones vacías, falta "Actualizado al …" o hay scroll horizontal en celular. `--fotos` guarda capturas en `.prueba/`. La página descomprime `__DZ` (gzip+base64) con DecompressionStream y luego llama a `window.__app()`.

## Estado del pipeline (importante)

Los scripts que generaban los datos (unir torneos, árbol de familias, matchups, anatomía, GC II, sprites) vivían fuera del repo y se perdieron. Lo que hay en el repo es la salida: `data/*.csv`, `data/site/*.json` y la página. Hay que reconstruir el pipeline dentro de `scripts/`. Prioridad:

1. ✅ `scripts/agregar_torneo.py <slug>` (VR): baja el circuito a `data/fuentes/<slug>.json`, baja los pastes que falten del backend de vrpastes y los guarda ahí (sin red: `--no-bajar` + `--pastes archivo` con secciones `=== <código>` copiadas del navegador), reescribe las filas del evento en los CSV y regenera `data/site/`. Regionales e internacionales: `--pokedata <id> --evento <nombre corto>` (standings + listas abiertas en `data/fuentes/pokedata-<id>.json`; los sets salen de las listas). `--comparar` muestra diferencias con lo guardado sin escribir (Gdańsk se reproduce idéntico).
2. ✅ `scripts/familias.py`: árbol de familias; `python3 scripts/familias.py` revisa que `familia_override.csv` coincida.
3. ✅ `scripts/campo.py`: cruces, día 2, conversión, familias por torneo, brackets (`matchups.json`) y opciones por forma (`ff.json`). Con los 8 regionales originales reproduce `matchups.json` exacto (`--comparar --crudo`). Torneos en `TORNEOS` (pokedata), `VR` y `ESM` (slugs).
4. ✅ `scripts/anatomia.py`: anatomía de familias con reglas explícitas (ver docstring). No reproduce la versión vieja: esa sumaba el PBL y los VR de sep–oct tenían menos listas.

Después de agregar un torneo: `agregar_torneo.py` → `campo.py` (si es de pokedata) → `anatomia.py` → `sprites.py` (si hay Pokémon o ítems nuevos) → `build.py` → `probar.py`. Todos los scripts de datos aceptan `--reg mc|md` (por defecto md); los torneos de cada regulación están en `_TORNEOS`, `_VR` y `_ESM` de campo.py y el árbol en familias.py (`familia_mc`; `familia_md` todavía manda todo a Otros).

## Familias (árbol, M-C)

Cada equipo cae en una sola familia: gana la primera regla que cumple.

1. Gengar Perish: Gengar con Perish Song (sin movimientos conocidos, basta Gengar). Gengar con movimientos conocidos y sin Perish Song (p. ej. Substitute) no entra aquí y sigue por el árbol.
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
12. Froslass Balance: Mega Froslass (Salamence Froslass y demás; no es el mismo arquetipo que Scovillain)
13. Floette Balance: Floette
14. Otros

Orden de familias en los datos: Y-Chu Balance, Rain, Sun Rain, Zard Sun (Venusaur), Big 6, Zard Aero, Torkoal Sun, Delphox Balance, Floette Balance, Gengar Perish, Sand, Scovillain Froslass, Froslass Balance, Glimmora Salamence, Zard Glimmora, Psyspam.

Para M-D hay que armar un árbol nuevo (entran Mega Latias, Mega Latios, Mega Heatran, Mega Tatsugiri y 24 Pokémon). Empezar casi vacío y definir familias después de 2–3 torneos.

## Matchups y modelo

- Los cruces salen solo del campo completo de los regionales (pokedata), sin VR ni ESM. Hay vista "todo el campo" y "solo día 2".
- Victorias esperadas por partida: e = clamp(0.5 + (mi − mo)/2, 0.05, 0.95), con mi = (w − win + 1)/(n − 1 + 2) calculado del récord de cada jugador sin esa partida.

## Noticias (`AR` en src/app.js)

Campos: `d` fecha ISO, `dt` fecha corta, `t` título, `sh` título corto, `pri` prioridad, `test` (tipo `pre` = proporciones antes/después o grupo/resto con `ka,na,kb,nb,ev,ta,tb,l`; tipo `wr` = win rate), `s` series para los gráficos, `ew`/`lw` ventanas temprana y tardía, y los textos `dato`, `hip`, `no`. La solidez (sólido / probable / débil) se calcula sola; "Dato sólido" pide al menos 3 torneos. Las noticias nuevas van al inicio de `AR`. Advertir cuando un grupo que testea junto lleva el mismo equipo, porque infla los conteos.

## Fuentes

- **pokedata.ovh** (regionales): `/standings2/standings/<id>_Masters.json` (jugadores con rondas `r: [[rival, 3/0, mesa]]`; `tournament.day1` = rondas del día 1) y `/standings2/RosterData/<id>.json` (listas abiertas, se cruzan por nombre|país). Ids M-C: 1000034 Baltimore, 1000070 Frankfurt, 1000068 Brisbane, 1000072 Recife, 1000074 Louisville, 1000076 Nice, 1000078 Puebla, 1000080 Gdańsk, 1000088 LAIC, 1000090 Stuttgart (28–29 nov), 1000093 Las Vegas (4–6 dic, todavía M-C). Los rivales de `r` se cruzan por el campo `i` del jugador; rival -1 = bye.
- **circuit.victoryroad.pro/tournament/<slug>** (VR): el JSON va en un `<script>` de la página con `{ids, j, h}`. `j[k] = [nombre, bandera, país, puesto, récord, equipo]`, `h[k] = rondas [ronda, índice rival, 'V'/'D', marcador, …]`. Cada fila enlaza a vrpastes.com.
- **vrpastes.com**: la página carga el paste de `vrpaste-backend.vercel.app/api/paste/<código>?lang=english` (JSON con especie, ítem, habilidad, naturaleza y movimientos); el script lo usa directo (permiso en `.claude/settings.local.json`). No trae stat points.
- **X (Twitter)**, para stat points, con el navegador y sesión iniciada:
  1. Las cuentas salen de los tweets de @VGCVictoryRoad del fin de semana (etiquetan campeón, finalistas y Top 4). Guardarlas en una tabla jugador → cuenta para reutilizarlas.
  2. Una sola búsqueda con todas las cuentas: `(from:a OR from:b …) (filter:media OR pokepast.es OR vrpastes.com) since:<sábado> until:<+4 días>`.
  3. Pokepastes: extraer especie, ítem, habilidad, naturaleza, stat points y movimientos directo del DOM.
  4. Imágenes: revisar primero en tamaño chico (varias juntas) si es la pestaña de stats; solo esas se leen en grande. Las de "Moves & More" dan sets pero no stat points.
  5. No buscar jugador por jugador por nombre: mucho ruido y poco resultado.
- **esm.victoryroad.pro/torneo/<slug>** (ESM Madrid): mismo JSON `{ids, j, h}` que VR. Slugs `esm26-q1`…`q4`.
- **liberty-note.com**: Top 150 del Global Challenge (posts de jugadores japoneses).

## Pendientes

- M-C cerrada: 8 regionales + Stuttgart, Las Vegas, LAIC, 8 VR, ESM Q1–Q2 y PBL (Top 32); el ESM Q3 queda solo en el campo de la anatomía, a propósito.
- `equipos.html` (tres equipos recomendados) y `matchups_equipos.csv` son fijos de M-C y no se regeneran.
- El corte temprano/tardío de las tendencias en la anatomía está fijo en '2026-10-18' (src/app.js); para M-D hay que calcularlo.
- M-D lista para el primer torneo (probado con un VR de prueba que después se borró):
  - `agregar_torneo.py <slug>` (sin `--reg`, va a M-D) crea `data/md/site/`; `build.py` arma `md.html` y la portada pasa a M-D sola.
  - Registrar cada torneo en `_TORNEOS['md']`, `_VR['md']` o `_ESM['md']` de campo.py para que entre al campo y la anatomía.
  - `sprites.py` baja de VR los sprites de Pokémon e ítems nuevos (Mega Latias, Latios, Heatran, Tatsugiri…).
  - Noticias de M-D: agregar `reg:'md'` a cada una; las que no lo dicen son de M-C.
  - Spreads, ladder y GC de M-D salen vacíos hasta que haya datos (build.py usa las columnas de M-C).
  - El periodo "Desde el…" y el corte de la anatomía se calculan en la mitad de las semanas de M-D (en M-C quedan fijos).
- Optimizar la carga: los sprites en base64 pesan ~1 MB de los 1.6 MB; pasarlos a archivos WebP con carga diferida, separar los datos por sección y minificar JS y CSS.
- Empezar M-D.
