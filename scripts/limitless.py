"""Meta temprano: carga los torneos grandes de M-D de play.limitlesstcg.com en la regulación aparte `mdl`.

    python3 scripts/limitless.py            busca y carga los que falten, y actualiza los sprites
    python3 scripts/limitless.py --ver      solo lista lo que cargaría

Entra un torneo si: es de Pokémon VGC, desde el inicio de M-D (2 dic 2026), con 64 jugadores o más y listas
abiertas, y es de M-D. Limitless todavía etiqueta todo como "M-C", así que M-D se decide por el nombre
("M-D" entra, "M-C" no) y, si el nombre no dice nada, por las listas (alguna piedra que solo existe en M-D).
Cada torneo entra con agregar_torneo.py --limitless <id> --reg mdl (Top 32, win rates y partidas); después campo.py --reg mdl y early.py --reg mdl
recalcula los cruces entre familias, la conversión al Top 32, el bracket y las opciones por forma (matchups.json, ff.json).
"""
import os, re, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv += ['--reg', 'mdl']
from reg import R, leer_torneos  # noqa: E402

API = 'https://play.limitlesstcg.com/api/tournaments'
INICIO = '2026-12-02'          # primer torneo de M-D en Limitless
MIN_JUG = 64
SOLO_MD = ('Latiasite', 'Latiosite', 'Heatranite', 'Tatsugirinite')


from agregar_torneo import bajar_lim as bajar  # noqa: E402  (reintenta si Limitless responde 429)


def candidatos():
    out, pag = [], 1
    while True:
        lote = bajar(f'{API}?game=VGC&limit=100&page={pag}')
        if not isinstance(lote, list) or not lote:
            break
        out += [t for t in lote if t['date'][:10] >= INICIO and t['players'] >= MIN_JUG]
        if min(t['date'][:10] for t in lote) < INICIO:
            break
        pag += 1
    return sorted(out, key=lambda t: t['date'])


def es_md(t):
    n = t['name']
    if re.search(r'M[\s-]?D\b', n, re.I):
        return True
    if re.search(r'M[\s-]?[ABC]\b', n, re.I):
        return False
    st = bajar(f'{API}/{t["id"]}/standings')
    return any((m.get('item') or '') in SOLO_MD for p in st for m in (p.get('decklist') or []))


def main():
    ya = {x[1] for x in leer_torneos().get('limitless', [])}
    nuevos = []
    for t in candidatos():
        if t['id'] in ya:
            continue
        if not bajar(f'{API}/{t["id"]}/details').get('decklists'):
            print(f'  sin listas: {t["name"]}')
            continue
        if not es_md(t):
            print(f'  no es M-D: {t["name"]}')
            continue
        nuevos.append(t)
    print(f'{len(nuevos)} torneos nuevos de M-D con {MIN_JUG}+ jugadores (ya cargados: {len(ya)})')
    for t in nuevos:
        print(f'  {t["date"][:10]}  {t["players"]:>4}  {t["id"]}  {t["name"]}')
    if '--ver' in sys.argv or not nuevos:
        return
    env = {**os.environ, 'PYTHONIOENCODING': 'utf-8'}
    S = lambda n: os.path.join(R, 'scripts', n)
    for t in nuevos:
        print(f'\n=== {t["name"]} ===', flush=True)
        r = subprocess.run([sys.executable, S('agregar_torneo.py'), '--limitless', t['id'], '--reg', 'mdl'], cwd=R, env=env)
        if r.returncode:
            sys.exit(f'Falló {t["id"]}')
    subprocess.run([sys.executable, S('campo.py'), '--reg', 'mdl'], cwd=R, env=env, check=True)  # cruces y opciones
    subprocess.run([sys.executable, S('early.py'), '--reg', 'mdl'], cwd=R, env=env, check=True)  # meta temprano
    subprocess.run([sys.executable, S('sprites.py'), '--reg', 'mdl'], cwd=R, env=env, check=True)
    print('\nListo. Falta: cd web && npm run build y python scripts/probar.py')


if __name__ == '__main__':
    main()
