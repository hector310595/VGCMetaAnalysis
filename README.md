# VGC Meta Analysis · Pokémon Champions

Dashboard del meta competitivo de Pokémon Champions (dobles VGC): familias de equipos, matchups, sets, stat points y tendencias, armado con el Top 32 de cada torneo y el campo completo cuando hay listas abiertas.

**Verlo:** https://hector310595.github.io/VGCMetaAnalysis/

## Regulaciones

| Vista | Ruta | Qué cubre |
|---|---|---|
| M-C | `/mc/` | Regulación cerrada (13 sep – 6 dic 2026): 22 torneos, 685 equipos del Top 32. |
| M-D | `/md/` | Regulación actual (hasta el 3 mar 2027). Aparece con el primer torneo del circuito. |
| M-D · Limitless | `/mdl/` | Meta temprano de M-D: torneos online de play.limitlesstcg.com con 64 jugadores o más. Va aparte del circuito oficial. |

La portada (`/`) muestra la regulación actual del circuito. Mientras M-D no tenga torneos del circuito, muestra M-D · Limitless; con el primer VR pasa sola a M-D.

**Torneos de M-C:**
- Internacional: LAIC.
- Regionales: Baltimore, Frankfurt, Brisbane, Recife, Louisville, Nice, Puebla, Gdańsk, Stuttgart y Las Vegas.
- VR Challenges: septiembre (#1, #2), octubre (#1 a #4) y noviembre (#1, #2).
- ESM Madrid: clasificatorios 1 y 2. El 3 solo entra en la anatomía de familias.
- Top 16 del Thailand Premier Ball League.

## Secciones

- **Resumen:**
  - familias que suben y bajan;
  - mega del momento y último campeón;
  - las noticias más recientes, ordenadas por fecha y solidez.
- **Meta:** uso, megas, herramientas (Tailwind, Trick Room, climas…) y rendimiento (uso frente a win rate en el campo completo).
- **Equipos** (los mejores resultados se ordenan siempre por prioridad: internacionales, regionales y después VR):
  - **Familias:** tarjetas con el núcleo resaltado y una ficha por familia, que incluye:
    - núcleo, contra quién gana y pierde, y cuánto llega al Top 32;
    - mejores equipos y noticias;
    - cómo se arma: combinaciones de megas y piezas, con su efecto en el win rate.
  - **Matchups:**
    - mapa del meta (gana partidas frente a llega lejos);
    - cruces de cada familia con margen de error;
    - mapa de calor de quién le gana a quién.
  - **Torneos:** ficha de cada torneo con Top 8, corte final, familias del campo frente al Top 32 y todos los equipos.
- **Pokémon:**
  - ficha de cada Pokémon, filtrable por forma y por familia: set y sus cambios, roles, rendimiento de cada opción en el campo completo, compañeros y spreads copiables en formato Showdown;
  - velocidad y stat points.
- **Tendencias:**
  - noticias fechadas con dato, hipótesis y lo que falta comprobar;
  - uso por fin de semana y evolución de sets;
  - Global Challenge.

Cualquier equipo se puede tocar para ver sus sets completos. Cada sección y cada ficha tiene su propia URL (`/mc/familias/rain/`, `/mc/pokemon/garchomp/`, `/mc/torneos/las-vegas/`…). Hay un buscador global (Pokémon, familia, jugador o torneo) y un glosario.

## Cómo se arma

La página vive en `web/` (SvelteKit + TypeScript, sitio estático). `npm run build` corre antes `scripts/web_datos.py`, que pasa los datos de `data/<reg>/site/` a `web/static/`. Después arma una página por sección y por ficha.

GitHub Actions (`.github/workflows/pagina.yml`) la revisa, la arma, la prueba en escritorio y celular, y la publica en GitHub Pages en cada push a `main`.

En local:

```
cd web
npm install
npm run dev                 # http://localhost:5173
npm run build               # sitio en web/build
python scripts/probar.py    # prueba / y cada regulación (Playwright)
```

## Cómo se actualiza

Después de un torneo del circuito:

```
python scripts/post_torneo.py vr-dic26                          # VR Challenge
python scripts/post_torneo.py --pokedata 1000095 --evento Lima  # regional o internacional
python scripts/post_torneo.py --esm esm27-q1 --evento "ESM Madrid Q1" --fecha 2027-01-17
```

`post_torneo.py` hace, en orden:
1. registra el torneo y baja sus fuentes;
2. reescribe los CSV;
3. recalcula cruces y anatomía;
4. baja los sprites que falten;
5. arma la página y la prueba.

Meta temprano de Limitless:

```
python scripts/limitless.py --ver   # lista los torneos de M-D nuevos con 64+ jugadores
python scripts/limitless.py         # los carga en data/mdl/
python scripts/spreads_ref.py --reg mdl   # stat points de la planilla de referencia (pokepastes en japonés)
```

Todos los scripts de datos aceptan `--reg mc|md|mdl`; por defecto usan `md`.

## Estructura

```
web/                 la página (SvelteKit)
data/<reg>/          datos de cada regulación: CSV y site/*.json (lo que lee la página)
data/noticias.json   noticias (un objeto por línea; campo reg)
data/fuentes/        fuentes guardadas de VR, ESM, pokedata y Limitless
scripts/             pipeline: agregar_torneo, campo, anatomia, familias, sprites, limitless, spreads_ref, post_torneo, web_datos, probar
og.png               imagen al compartir el enlace
```

## Fuentes

- **circuit.victoryroad.pro** y **VR Pastes:** VR Challenges, con sus listas y rondas.
- **esm.victoryroad.pro:** ESM Madrid.
- **pokedata.ovh:** regionales e internacionales, con campo completo, listas abiertas y emparejamientos.
- **play.limitlesstcg.com:** torneos online de M-D.
- **VGCPastes, pokepast.es y X:** stat points.
- **Planilla de Hibiki (@openvgcengine):** 30 equipos de referencia de M-D con stat points (en M-D · Limitless).
- **pokemon-zone:** ladder in-game.
- **liberty-note.com:** Global Challenge II.

Las listas de torneo son Open Team List y no traen stat points.

## Datos (M-C, en `data/mc/`)

- `equipos.csv`: un equipo por fila (Top 32 de cada torneo). `player_id` identifica a la persona aunque se inscriba con otro nombre (también en `sets.csv`).
- `sets.csv`: un registro por Pokémon con objeto, habilidad, naturaleza y movimientos.
- `arquetipos.csv`: familia, variante, núcleo y flex de cada equipo.
- `familia_override.csv`: familia final de cada equipo (árbol de reglas o reasignación a mano).
- `jugadores.csv`: un registro por jugador, con el nombre que se muestra, las variantes con que se inscribió y el número de resultados.
- `jugadores_alias.csv`: uniones manuales de nombres distintos de la misma persona. Las variantes de tildes se unen solas.
- `winrates_vr.csv`: uso y win rate del campo completo por Pokémon y torneo (21 torneos).
- `partidas_vr.csv`: 4,587 partidas de los VR Challenges, con el equipo de cada jugador y el marcador en juegos.
- `matchups_familias.csv`: partidas, victorias reales y esperadas entre cada par de familias (campo completo de regionales e internacionales). Sale de `scripts/campo.py`.
- `familias_por_torneo.csv`: inscritos, Top 32, Top 8 y partidas de cada familia por regional o internacional.
- `corte_final.csv`: resultados del corte final de regionales e internacionales.
- `opciones_campo_regionales.csv`: por forma, equipos y récord de quienes llevan cada movimiento, objeto, naturaleza y habilidad.
- `anatomia_arquetipos.csv`: núcleo, combinaciones de megas y piezas de cada familia, con su win rate frente al resto de la familia. Sale de `scripts/anatomia.py`.
- `spreads_mc.csv`: 1,314 sets con stat points y stats a nivel 50 (VGCPastes).
- `spreads_ref.csv`: sets completos con stat points de equipos de referencia.
- `spreads_x.csv`: sets con stat points sacados de X.
- `spreads_gc2.csv`: sets con stat points del GC II.
- `ladder.csv`: ladder in-game (pokemon-zone, temporada 7). Por Pokémon: % de movimientos, habilidades, objetos y naturalezas, y sus 3 repartos de stat points más usados.
- `gc2.csv`: los 42 equipos publicados del Top 150 del Global Challenge II (30 oct – 2 nov 2026), con link al post, familia y si tiene sets.
- `gc2_sets.csv`: sets leídos de las capturas de esos posts.

El dashboard muestra solo los stat points de las últimas 4 semanas; los anteriores se usan en Tendencias y noticias.

`data/md/` y `data/mdl/` tienen los mismos archivos base: equipos, sets, familias, jugadores, win rates y partidas.

## Familias (árbol de reglas de M-C)

Cada equipo cae en una sola familia: se recorre esta lista y gana la primera regla que cumple.

1. Gengar Perish: Gengar con Perish Song
2. Psyspam: Indeedee con Psychic Surge + Gardevoir o Armarouge
3. Sun Rain: Charizard + Pelipper o Politoed
4. Rain: Pelipper o Politoed
5. Torkoal Sun: Torkoal
6. Sand: Tyranitar o Hippowdon + Excadrill
7. Con Charizard: Venusaur → Zard Sun · Aerodactyl → Zard Aero · Glimmora → Zard Glimmora · Whimsicott → Big 6 · si no, Otros
8. Y-Chu Balance: Mega Raichu Y
9. Delphox Balance: Delphox
10. Scovillain Froslass: Mega Scovillain
11. Glimmora HO: Mega Glimmora, o Glimmora + Salamence
12. Froslass Balance: Mega Froslass
13. Floette Balance: Floette
14. Otros

Los cruces y la conversión al Top 32 salen solo del campo completo de regionales e internacionales (pokedata), clasificado con este árbol. En M-D · Limitless salen de las rondas de los torneos de Limitless.

M-D tiene un árbol provisorio, armado con los torneos de Limitless: Dondozo Tatsugiri, Rain, Zard Whimsicott (Charizard Y + Whimsicott), Froslass Heatran, Y-Chu Balance, Floette Balance, Mega Heatran, Mega Staraptor y Mega Salamence. Se revisa con los primeros torneos del circuito.
