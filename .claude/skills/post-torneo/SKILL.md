---
name: post-torneo
description: Carga un torneo nuevo de Pokémon Champions (VR Challenge, regional/internacional de pokedata o ESM Madrid) en el dashboard, lo verifica y propone noticias. Usar cuando el usuario diga "agrega el torneo …", "cargó/salió el VR de …", "post-torneo", o pase un slug de circuit.victoryroad.pro, un id de pokedata o un torneo de ESM.
---

# Post-torneo

Flujo completo para un torneo nuevo. Responder en español, con datos y poco texto.

## 1. Identificar el torneo

- **VR Challenge**: slug de `circuit.victoryroad.pro/tournament/<slug>` (p. ej. `vr-dic26`). Si no lo da, revisar los slugs de la portada del circuito.
- **Regional o internacional**: id de pokedata (`/standings2/standings/<id>_Masters.json`) y un nombre corto de ciudad (`--evento Lima`). Para encontrar el id, probar ids siguientes al último de `data/<reg>/torneos.json` y leer `tournament.title`; ignorar los de TCG.
- **ESM Madrid**: slug `esm…` de `esm.victoryroad.pro/torneo/<slug>`, nombre "ESM Madrid Qn" y fecha del domingo. Solo entra al campo de la anatomía.
- **Regulación**: por defecto M-D (`md`). Hay que preguntar si el torneo cae cerca del cambio de regulación: Las Vegas (4–6 dic 2026) todavía fue M-C aunque la fecha oficial de M-D era anterior.

## 2. Correr el flujo

```
python scripts/post_torneo.py <slug>                                   # VR
python scripts/post_torneo.py --pokedata <id> --evento "<Ciudad>"      # regional / internacional
python scripts/post_torneo.py --esm <slug> --evento "ESM Madrid Qn" --fecha AAAA-MM-DD
```

Agregar `--reg mc` si es de M-C. Correrlo en segundo plano si tarda (bajar pastes y la prueba toman minutos).

El script corre: agregar_torneo (registra en `data/<reg>/torneos.json`) → campo (pokedata) → anatomía → sprites → Limitless (en M-D, `limitless.py` carga los torneos online nuevos; `--sin-limitless` lo salta) → página (`cd web && npm run build`) → probar. Se detiene en el primer error. Si faltan pastes de vrpastes, ver la memoria "vrpastes: API y respaldo".

## 3. Verificar

- Comparar campeón y Top 8 (jugador, puesto y equipo) contra la página de la fuente. Si algo no coincide, se arregla antes de seguir.
- Revisar los avisos: listas repetidas, jugadores sin lista, Pokémon o ítems sin sprite.
- `probar.py` tiene que decir OK en escritorio y celular para cada página.
- M-D usa un árbol provisorio (`familia_md`, armado con Limitless). Revisar cuántos equipos del torneo caen en Otros y si alguna familia nueva aparece; proponer cambios al árbol si hace falta.

## 4. Proponer noticias (sin agregarlas)

Calcular con el campo (pokedata) o el Top 32 (VR) y proponer 1–3 noticias con su test:
- Campeón y su equipo (prioridad 3). Agregar el contexto: primer título de la familia, mejores puestos anteriores (Internacionales > Regionales > VR).
- Familias o megas que convierten mucho más o mucho menos de lo esperado al Top 32 (test `pre`, Fisher), o que cambian su win rate contra otras familias (test `wr`).
- Avisar cuando el grupo que testea lleva el mismo equipo (infla los conteos).
- Decir qué solidez va a salir (sólido / probable / débil): las débiles no van a la portada.

Mostrarlas en una tabla breve y **esperar aprobación**. Al agregarlas, ir al inicio de `data/noticias.json` (un objeto JSON por línea) con todos los campos (ver CLAUDE.md). En M-D, agregar `reg:'md'`. Después: `cd web && npm run build` y `python scripts/probar.py`.

## 5. Cerrar

- No commitear hasta que lo pidan (ver CLAUDE.local.md).
- Resumir: torneo, asistentes, campeón, lo que cambió en los datos y qué falta (noticias por aprobar, stat points de X).
