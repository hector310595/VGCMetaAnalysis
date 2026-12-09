# VGC Meta Analysis · Regulación M-C (Pokémon Champions)

Dashboard interactivo con el meta de la Regulación M-C, construido a partir del Top 32 de 17 torneos (525 equipos), del 13 de septiembre al 1 de noviembre de 2026, y del campo completo (todas las partidas) de 6 VR Challenges, 2 clasificatorios ESM y los 8 regionales.

**Torneos:** regionales de Baltimore, Frankfurt, Brisbane, Recife, Louisville, Nice, Puebla y Gdańsk; VR Challenges de septiembre (#1, #2) y octubre (#1 a #4); ESM Madrid 2026 Clasificatorios 1 y 2; y el Top 16 del Thailand Premier Ball League.

## Secciones

- **Resumen:** familias que suben y bajan, mega del momento, último campeón y las noticias más recientes (ordenadas por fecha y solidez).
- **Meta:** uso, megas, herramientas (Tailwind, Trick Room, climas…) y rendimiento (uso frente a win rate en el campo completo).
- **Equipos** (los mejores resultados se ordenan siempre por prioridad: internacionales, regionales y después VR):
  - **Familias:** tarjetas con el núcleo resaltado (brillo dorado) y una ficha por familia: núcleo, contra quién gana y pierde, cuánto llega al Top 32, mejores equipos, noticias y cómo se arma (combinaciones de megas y piezas, con su efecto en el win rate).
  - **Matchups:** mapa del meta (gana partidas frente a llega lejos), cruces de cada familia con margen de error, resumen por familia y mapa de calor de quién le gana a quién (color según qué tan clara es la diferencia).
  - **Torneos:** ficha de cada torneo con Top 8, corte final, familias del campo completo frente al Top 32 y todos los equipos.
- **Pokémon:** ficha de cada Pokémon filtrable por forma y por familia: set (con cambios desde septiembre), roles y rendimiento de cada opción en el campo completo de los regionales, compañeros, sets completos, qué lleva cuando llega lejos y spreads copiables en formato Showdown; más velocidad y stat points.
- **Tendencias:** noticias fechadas con dato, hipótesis y lo que falta comprobar (filtrables por solidez y texto), uso por fin de semana y evolución de sets.

Cualquier equipo se puede tocar para ver sus sets completos. Hay un buscador global (Pokémon, familia, jugador o torneo) y un glosario.

## Cómo se arma

La página se genera con `python3 scripts/build.py` a partir de `src/` (plantilla, estilos y código) y `data/<reg>/site/` (datos en JSON de cada regulación). Genera `mc.html`, `md.html` (cuando haya datos) e `index.html` (la regulación más nueva). No se editan a mano. Más detalles en `CLAUDE.md`.

## Cómo verlo

Abre `index.html` en cualquier navegador; no hace falta cuenta ni instalar nada. Si GitHub Pages está activado, también se puede ver en `https://hector310595.github.io/VGCMetaAnalysis/`.

## Fuentes

victoryroad.pro, circuit.victoryroad.pro, esm.victoryroad.pro, VR Pastes y pokedata.ovh. M-C: datos hasta Las Vegas (6 de diciembre de 2026); stat points hasta el 2 de noviembre. El campo completo de los regionales (listas abiertas y emparejamientos) viene de pokedata.ovh.

Los datos crudos de M-C están en `data/mc/` (los de M-D irán en `data/md/`):

- `equipos.csv`: equipos. `player_id` identifica a la persona aunque se inscriba con otro nombre (también en `sets.csv`).
- `jugadores.csv`: un registro por jugador (`player_id`, nombre que se muestra, variantes con las que se inscribió, nº de resultados).
- `jugadores_alias.csv`: uniones manuales de nombres distintos de la misma persona (alias → nombre). Las variantes de tildes se unen solas.
- `familia_override.csv`: equipos reasignados a mano de familia (p. ej. Gengar con Substitute y sin Perish Song → Otros, hasta tener muestra propia).
- `spreads_ref.csv`: sets completos con stat points de equipos de referencia de torneo (20 oct), mismo formato que `spreads_mc.csv`.
- `ladder.csv`: ladder in-game de Pokémon Champions (pokemon-zone, temporada 7): por Pokémon, % de movimientos, habilidades, objetos, naturalezas y sus 3 repartos de stat points más usados.
- `gc2.csv`: Global Challenge II (30 oct – 2 nov 2026, Bo1 por rating): los 42 equipos publicados del Top 150 (liberty-note), con link al post, familia y si tiene sets.
- `gc2_sets.csv`: sets leídos de las capturas de esos posts (22 equipos; objeto, habilidad, naturaleza, movimientos y stat points cuando se ven).
- `spreads_gc2.csv`: los sets del GC II con stat points, mismo formato que `spreads_mc.csv`.
- Los stat points que muestra el dashboard son solo de las últimas 4 semanas; los anteriores se guardan para Tendencias y noticias.
- `arquetipos.csv`: familia, variante, núcleo y flex de cada equipo del Top 32.
- `spreads_mc.csv`: 1,314 sets con stat points y stats finales a nivel 50 (fuente: VGCPastes Repository, pokepast.es).
- `sets.csv`: un registro por Pokémon con objeto, habilidad, naturaleza y movimientos, leído de VR Pastes. Los pastes de torneo son Open Team List y no incluyen stat points.
- `winrates_vr.csv`: uso y win rate del campo completo por Pokémon y torneo (6 VR Challenges, 2 clasificatorios ESM y 8 regionales).
- `partidas_vr.csv`: 3,973 partidas de los VR Challenges de septiembre y octubre, con el equipo de cada jugador (Pokémon y mega) y el marcador en juegos.
- `matchups_equipos.csv`: récord de los tres equipos recomendados (`equipos.html`) contra rivales que llevan cada Pokémon o estilo (psyspam, lluvia, sol, arena, nieve, Prankster). Fijo, no se regenera.
- `matchups_familias.csv`: partidas, victorias reales y esperadas entre cada par de familias (campo completo de los regionales y el LAIC). Sale de `scripts/campo.py`.
- `anatomia_arquetipos.csv`: núcleo, combinaciones de megas y piezas de cada familia, con win rate frente al resto de la familia (campo de regionales, LAIC, VR y ESM). Sale de `scripts/anatomia.py`.
- `familias_por_torneo.csv`: por regional o internacional, inscritos, Top 32, Top 8 y partidas de cada familia en el campo completo.
- `corte_final.csv`: resultados del corte final de los regionales y el LAIC (por puesto final).
- `opciones_campo_regionales.csv`: por forma, equipos y récord de quienes llevan cada movimiento, objeto, naturaleza y habilidad en los regionales y el LAIC.

### Familias: árbol de reglas
Cada equipo cae en UNA sola familia: se recorre esta lista y gana la primera regla que cumple.
1. Gengar Perish: Gengar con Perish Song
2. Psyspam: Indeedee con Psychic Surge + Gardevoir o Armarouge
3. Sun Rain: Charizard + Pelipper o Politoed
4. Rain: Pelipper o Politoed (la variante la define la mega)
5. Torkoal Sun: Torkoal
6. Sand: Tyranitar o Hippowdon + Excadrill
7. Con Charizard: Venusaur → Zard Sun · Aerodactyl → Zard Aero · Glimmora → Zard Glimmora · Whimsicott → Big 6 · si no, Otros
8. Y-Chu Balance: Mega Raichu Y
9. Delphox Balance: Delphox
10. Scovillain Froslass: Mega Scovillain
11. Glimmora Salamence: Mega Glimmora, o Glimmora + Salamence
12. Froslass Balance: Mega Froslass (Salamence Froslass y demás; no es el mismo arquetipo que Scovillain)
13. Floette Balance: Floette
14. Otros

Los cruces (matchups) y la conversión al Top 32 salen solo del campo completo de los 8 regionales (pokedata), clasificado con este árbol.
