# VGC Meta Analysis · Pokémon Champions

Dashboard del meta competitivo de Pokémon Champions (dobles VGC). Hoy cubre la Regulación M-C completa (13 sep – 6 dic 2026; Las Vegas fue el último torneo). Lo que venga después va a M-D (hasta el 3 mar 2027).

## Estructura

```
web/                 la página (SvelteKit; ver abajo). Estilos en web/src/app.css
og.png               imagen al compartir el enlace (la página la toma de raw.githubusercontent.com)
data/noticias.json   noticias (un objeto por línea; campo reg, sin él = M-C)
data/<reg>/site/*.json  datos que lee la página de esa regulación (data/mc, data/md) (equipos, sets, spreads, matchups, anatomía, gc2, ff…)
data/<reg>/site/sprites.json  sprites e íconos de ítems en base64 (fuente; web_datos.py los escribe en web/static/img/)
data/<reg>/*.csv     datos tabulares publicados (equipos.csv, sets.csv, arquetipos.csv…; ver README)
data/fuentes/        fuentes guardadas de VR, ESM y pokedata (compartidas)
scripts/web_datos.py  pasa data/<reg>/site/ a web/static/ (lo corre npm run build)
scripts/reg.py       regulación activa de los scripts: `--reg mc|md` (por defecto md)
scripts/probar.py    prueba la página (escritorio y celular)
scripts/agregar_torneo.py, scripts/familias.py   pipeline de torneos y familias
scripts/campo.py      campo completo de pokedata: matchups.json, ff.json y sus CSV
scripts/anatomia.py   anatomía de familias (pokedata + VR + ESM)
scripts/post_torneo.py todo el flujo de un torneo nuevo en un paso (skill /post-torneo)
scripts/limitless.py  meta temprano: carga los torneos grandes de M-D de Limitless en data/mdl/ (vista aparte)
scripts/sprites.py    sprites de Pokémon e ítems de cada regulación (baja de VR los que falten)
scripts/spreads_ref.py spreads de referencia desde una planilla de Google con pokepastes (traduce del japonés; data/<reg>/spreads_ref.csv)
scripts/munch.py      ladder in-game de Munch Stats (stat points, naturalezas, objetos por especie; data/<reg>/ladder.csv). Junta las formas: la página las separa con LADRULE (web/src/lib/meta/pokemon.ts)
scripts/early.py      meta temprano del campo completo (mdl): cores que crecen y rinden, techs y combos con el compañero (data/mdl/site/early.json; lo corre limitless.py)
```

Armar y probar la página publicada (web/):

```
cd web && npm run build      # corre antes scripts/web_datos.py
python3 scripts/probar.py    # levanta vite preview y prueba / y cada /<reg>/
```

`probar.py` (Playwright, Chromium sin ventana) abre cada página en escritorio y celular (390 px), recorre todas las pestañas y subsecciones, y falla si hay `pageerror`, errores de consola, secciones vacías, falta "Actualizado al …" o hay scroll horizontal en celular. `--fotos` guarda capturas en `.prueba/`.

## Migración a SvelteKit (web/)

La página nueva vive en `web/` (SvelteKit 3 + TypeScript + Vite, adapter-static, una ruta por regulación: `/` portada, `/mc/`, `/md/`). Se publica con GitHub Actions (`.github/workflows/pagina.yml`: check, build, prueba con Playwright y deploy a Pages; en Settings → Pages la fuente tiene que ser "GitHub Actions").

- Etapa 1 (hecha): la app vieja corría dentro de SvelteKit. Cada sección de datos es un JSON aparte en `web/static/data/<reg>/` y los sprites son archivos en `web/static/img/`; los arma `scripts/web_datos.py` (lo corre `npm run build` / `npm run dev`; son generados y no se commitean).
- Etapa 2 (hecha): web/ es Svelte entero. El layout raíz (`routes/+layout.svelte`) monta `Dashboard.svelte`, que carga los datos y arma `crearMeta` una sola vez; `Pagina.svelte` es la página (cabecera, periodo, tema, pestañas, secciones, pie). Cálculos en `web/src/lib/meta/` (core.ts = núcleo puro; un archivo por pestaña), pestañas en `web/src/lib/pestanas/`, piezas en `web/src/lib/ui/` (Tarjeta plegable, Tabla ordenable, Fila, Recorte "Ver todos", Lineas, Sprite, Equipo, Fam, Spark, Dispersion, Buscador, Dialogos, Glosario). Desde los componentes se navega con `ir` (contexto.ts): pestaña, familia, Pokémon, noticia, y los diálogos de equipo, jugador, grupo de resultados y GC (estado en `dialogos.svelte.ts`). Cada pestaña se monta la primera vez que se muestra. La salida se comparó con mc.html (texto y píxeles, escritorio y celular).
- Rutas (hecho): `/<reg>/<sección>/<detalle>/`, p. ej. `/mc/familias/rain/`, `/mc/matchups/rain/`, `/mc/torneos/vr-nov-2/`, `/mc/pokemon/garchomp/`, `/mc/noticias/3/`, `/mc/velocidad/`, `/mc/tendencias/`, `/mc/tendencias-sets/`, `/mc/global-challenge/`; `/` es el Resumen de la regulación más nueva y `/mc/` el de M-C. Tramos en `lib/rutas.ts` (`TRAMO`, `slug`: minúsculas, sin tildes, guiones); navegación en `lib/navegacion.svelte.ts` (`detalle(id, lista)` lee el detalle, `ponerDetalle(id, k)` lo escribe sin sumar historial). Se prerenderizan todas (196 en M-C) desde `routes/[reg=reg]/[...ruta]/+page.server.ts`, que falla si dos nombres dan el mismo slug; el parámetro `reg` se valida en `src/params.ts` (SvelteKit 3: `defineParams`). Los enlaces viejos con hash (`#arquetipos/Rain`, `#sets/Garchomp`…) se pasan solos a la ruta nueva.
- Datos por pestaña: no se separaron. Con gzip son ~280 KB; solo ~50 KB (ff, matchups, ladder, GC) son de pestañas puntuales y el resto lo usa el arranque. Vale la pena si M-D crece mucho.
- Etapa 3 (hecha): Pages publica web/ (Source: GitHub Actions) y se borró la página vieja (src/app.js, template, build.py, mc.html, index.html, img/).

Local: `cd web && npm install && npm run dev`. Prueba: `npm run build` y `python scripts/probar.py`. En Git Bash, para probar con la ruta de Pages: `MSYS_NO_PATHCONV=1 BASE_PATH=/VGCMetaAnalysis npm run build`.

## Estado del pipeline (importante)

Los scripts que generaban los datos (unir torneos, árbol de familias, matchups, anatomía, GC II, sprites) vivían fuera del repo y se perdieron. Lo que hay en el repo es la salida: `data/*.csv`, `data/site/*.json` y la página. Hay que reconstruir el pipeline dentro de `scripts/`. Prioridad:

1. ✅ `scripts/agregar_torneo.py <slug>` (VR): baja el circuito a `data/fuentes/<slug>.json`, baja los pastes que falten del backend de vrpastes y los guarda ahí (sin red: `--no-bajar` + `--pastes archivo` con secciones `=== <código>` copiadas del navegador), reescribe las filas del evento en los CSV y regenera `data/site/`. Regionales e internacionales: `--pokedata <id> --evento <nombre corto>` (standings + listas abiertas en `data/fuentes/pokedata-<id>.json`; los sets salen de las listas). `--comparar` muestra diferencias con lo guardado sin escribir (Gdańsk se reproduce idéntico).
2. ✅ `scripts/familias.py`: árbol de familias; `python3 scripts/familias.py` revisa que `familia_override.csv` coincida.
3. ✅ `scripts/campo.py`: cruces, día 2, conversión, familias por torneo, brackets (`matchups.json`) y opciones por forma (`ff.json`). Con los 8 regionales originales reproduce `matchups.json` exacto (`--comparar --crudo`). Torneos en `data/<reg>/torneos.json`.
4. ✅ `scripts/anatomia.py`: anatomía de familias con reglas explícitas (ver docstring). No reproduce la versión vieja: esa sumaba el PBL y los VR de sep–oct tenían menos listas.

Después de agregar un torneo: `agregar_torneo.py` → `campo.py` (si es de pokedata) → `anatomia.py` → `sprites.py` (si hay Pokémon o ítems nuevos) → `limitless.py` (en M-D) → `cd web && npm run build` → `probar.py`. Todo eso lo hace `python scripts/post_torneo.py <slug>` (o `--pokedata <id> --evento X`, `--esm <slug> --evento X --fecha D`); el skill `post-torneo` agrega la verificación y la propuesta de noticias. Todos los scripts de datos aceptan `--reg mc|md` (por defecto md); los torneos de cada regulación están en `data/<reg>/torneos.json` (agregar_torneo.py los registra solo; los ESM, post_torneo.py) y el árbol en familias.py (`familia_mc`, `familia_md`).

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
11. Glimmora HO: Mega Glimmora, o Glimmora + Salamence (hyper offense con Tailwind: 78% lleva Tailwind, solo 33% Salamence)
12. Froslass Balance: Mega Froslass (Salamence Froslass y demás; no es el mismo arquetipo que Scovillain)
13. Floette Balance: Floette
14. Otros

Orden de familias en los datos: Y-Chu Balance, Rain, Sun Rain, Zard Sun (Venusaur), Big 6, Zard Aero, Torkoal Sun, Delphox Balance, Floette Balance, Gengar Perish, Sand, Scovillain Froslass, Froslass Balance, Glimmora HO, Zard Glimmora, Psyspam.

## Familias (árbol provisorio, M-D)

Armado el 9 dic 2026 con el campo de 16 torneos de Limitless (1,760 equipos); se revisa con los primeros torneos del circuito (`familia_md` en familias.py):

1. Dondozo Tatsugiri: Dondozo + Tatsugiri (cualquier forma)
2. Rain: Pelipper o Politoed
3. Zard Whimsicott: Mega Charizard Y + Whimsicott
4. Froslass Heatran: Mega Froslass (83% lleva Heatran; va antes que Raichu porque comparten 11% de los equipos)
5. Y-Chu Balance: Mega Raichu Y
6. Floette Balance: Mega Floette
7. Mega Heatran
8. Mega Staraptor (casi siempre con Raichu Y; puede terminar como variante de Y-Chu)
9. Mega Salamence (ídem)
10. Otros

Caras en `web/src/lib/meta/familias.ts` (FAMINFO). Gengar Perish quedó fuera (29 equipos, 59% de win rate): revisar si crece.

## Matchups y modelo

- Los cruces salen solo del campo completo de los regionales (pokedata), sin VR ni ESM. Hay vista "todo el campo" y "solo día 2". En `mdl` salen de los torneos de Limitless (sin día 2). El texto de la fuente en la página sale de `M.CAMPO`.
- Victorias esperadas por partida: e = clamp(0.5 + (mi − mo)/2, 0.05, 0.95), con mi = (w − win + 1)/(n − 1 + 2) calculado del récord de cada jugador sin esa partida.

## Noticias (`data/noticias.json`)

Campos: `d` fecha ISO, `dt` fecha corta, `t` título, `sh` título corto, `pri` prioridad, `test` (tipo `pre` = proporciones antes/después o grupo/resto con `ka,na,kb,nb,ev,ta,tb,l`; tipo `wr` = win rate), `s` series para los gráficos, `ew`/`lw` ventanas temprana y tardía, y los textos `dato`, `hip`, `no`. La solidez (sólido / probable / débil) se calcula sola; "Dato sólido" pide al menos 3 torneos. Las noticias nuevas van al inicio de `data/noticias.json`. Advertir cuando un grupo que testea junto lleva el mismo equipo, porque infla los conteos.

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
- **play.limitlesstcg.com** (torneos online): API pública `/api/tournaments?game=VGC`, y por torneo `/details`, `/standings` (listas con especie como forma: `arcanine-hisui`, ítem, habilidad, naturaleza, movimientos; sin stat points) y `/pairings`. Corta con 429 si se piden muchas cosas seguidas (agregar_torneo.py reintenta). Todo sale con formato "M-C" o "CUSTOM" aunque sea M-D.

## Pendientes

- M-C cerrada: 8 regionales + Stuttgart, Las Vegas, LAIC, 8 VR, ESM Q1–Q2 y PBL (Top 32); el ESM Q3 queda solo en el campo de la anatomía, a propósito.
- Ventanas de las tendencias (`VT` en web/src/lib/meta/core.ts): en M-C fijas (septiembre vs. desde el 18 oct); en las demás, todo lo anterior a la ventana reciente frente a la ventana reciente (`RECTXT`: últimas 2 semanas, o la última si hay menos de 3). Las semanas se rotulan con `fmtSem` (la última no pasa del último dato).
- Página 404 (`routes/+error.svelte`, adapter con `fallback: '404.html'`) y `sitemap.xml` (`routes/sitemap.xml/+server.ts`, URLs con `SITIO` de rutas.ts y `BASE_PATH`).
- M-D lista para el primer torneo (probado con un VR de prueba que después se borró):
  - `agregar_torneo.py <slug>` (sin `--reg`, va a M-D) crea `data/md/site/`; al armar web/ aparece `/md/` y la portada pasa a M-D sola.
  - `sprites.py` baja de VR los sprites de Pokémon e ítems nuevos (Mega Latias, Latios, Heatran, Tatsugiri…).
  - Noticias de M-D: agregar `reg:'md'` a cada una; las que no lo dicen son de M-C.
  - Spreads, ladder y GC de M-D salen vacíos hasta que haya datos (web_datos.py usa las columnas de M-C).
  - El periodo "Desde el…" y el corte de la anatomía se calculan en la mitad de las semanas de M-D (en M-C quedan fijos).
- Carga: los sprites ya van como archivos en img/ con carga diferida (la página bajó de 1.1 MB a 354 KB con gzip; al abrir baja ~100 KB de sprites). Minificar JS/CSS ahorra ~3 KB con gzip y no se hizo. Separar los datos por sección pide reescribir el arranque (sets y spreads se usan al cargar); solo vale la pena si los datos crecen mucho con M-D.
- Meta temprano de M-D (Limitless): regulación aparte `mdl` ("M-D · Limitless", ruta `/mdl/`). Es la portada solo mientras M-D no tenga torneos del circuito (`APARTE` en web_datos.py); con el primer VR la portada pasa sola a M-D. Entran los torneos de VGC desde el 2 dic 2026 con 64+ jugadores y listas abiertas que sean de M-D (por el nombre; si no lo dice, por piedras que solo existen en M-D). `python scripts/limitless.py` carga los nuevos (`--ver` solo los lista): Top 32 por torneo, win rates del campo y partidas, tier "Limitless", árbol de M-D. Los ítems se normalizan (mayúsculas; una habilidad escrita como ítem se borra). Los cruces, la conversión al Top 32, el bracket y las opciones por forma salen de las rondas de Limitless (`campo.py --reg mdl`, que limitless.py corre solo; sin vista "solo día 2"; la etapa del top cut sale del campo `match` o del tamaño de la ronda). No tiene anatomía ni GC (GC y matchups vacíos muestran un aviso). Los stat points salen de los 30 equipos de referencia de la planilla de Hibiki (`spreads_ref.py --reg mdl`, tipo "Referencia": no cuentan para el uso); con el circuito de M-D se puede correr igual con `--reg md`. Correrlo cada semana o después de un VR. La ladder in-game sale de Munch Stats (`python scripts/munch.py --reg mdl`, ~22 min por los 10 s entre consultas que pide su robots.txt; `--cache` rearma sin bajar).
- Empezar M-D.
