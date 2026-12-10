"""Ladder in-game de Munch Stats (munchstats.com): stat points, naturalezas, objetos, habilidades y movimientos por especie.

    python scripts/munch.py --reg mdl          especies de data/mdl/sets.csv (o --reg md cuando haya circuito)
    python scripts/munch.py --reg mdl --cache  no baja nada: usa lo último guardado en data/fuentes/
    python scripts/munch.py --reg mdl --faltan solo baja las especies que no están guardadas

Munch Stats lee cada noche las pantallas de Battle Data del juego (dobles) y las publica en
/api/championsdoubles/0/<especie> (el JSON que usa su página). Junta todas las formas de una especie (con y sin mega,
Raichu X e Y): la página separa los repartos por forma con la inversión (LADRULE en web/src/lib/meta/pokemon.ts).
Solo trae porcentajes, sin cantidad de equipos, así que no se suma a los spreads de torneo.

Su robots.txt pide 10 s entre consultas: con ~130 especies son ~22 minutos. Lo bajado queda en
data/fuentes/munch-<reg>.json. Escribe data/<reg>/ladder.csv y data/<reg>/site/ladder.json (mismas columnas que la
ladder de pokemon-zone de M-C, más `fuente`).
"""
import csv, json, os, re, sys, time, urllib.parse, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reg import REG, D, R  # noqa: E402  (--reg mc|md|mdl)

API = 'https://www.munchstats.com/api/championsdoubles/0/'
UA = {'User-Agent': 'vgc-meta-dashboard'}
ESPERA = 10  # Crawl-delay de su robots.txt
NOMBRE = {'Floette-Eternal': 'Floette'}  # nuestro nombre → el de Munch Stats
COLS = ['rango', 'pokemon', 'movimientos', 'habilidades', 'objetos', 'naturalezas', 'stat_points', 'temporada', 'actualizado', 'fuente']
MESES = {m: i + 1 for i, m in enumerate(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
                                         'September', 'October', 'November', 'December'])}


def bajar(nombre):
    url = API + urllib.parse.quote(nombre)
    for k in range(3):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60))
        except Exception as e:
            if k == 2:
                print(f'  {nombre}: {e}')
                return None
            time.sleep(ESPERA * (k + 1))


def fecha(s):  # "December 09, 2026 at 15:13 UTC" → 2026-12-09
    try:
        m, d, a = s.replace(',', '').split()[:3]
        return f'{int(a):04d}-{MESES[m]:02d}-{int(d):02d}'
    except Exception:
        return ''


def lista(x, n):  # [[nombre, "12.3", …], …] → "nombre:12.3%;…"
    return ';'.join(f'{e[0]}:{float(e[1]):.1f}%' for e in (x or [])[:n] if float(e[1]) > 0)


def main():
    cache, faltan = '--cache' in sys.argv, '--faltan' in sys.argv
    archivo = os.path.join(R, 'data', 'fuentes', f'munch-{REG}.json')
    especies = sorted({r['pokemon'] for r in csv.DictReader(open(D('sets.csv'), encoding='utf-8'))})
    guardado = json.load(open(archivo, encoding='utf-8')) if os.path.exists(archivo) else {}
    if faltan:
        especies_b = [p for p in especies if p not in guardado]
    else:
        especies_b = especies
    if not cache:
        especies = especies_b
        print(f'{len(especies)} especies, {ESPERA} s entre consultas (~{len(especies) * ESPERA // 60} min)')
        for i, p in enumerate(especies):
            if i:
                time.sleep(ESPERA)
            j = bajar(NOMBRE.get(p, p))
            if not j:
                continue
            pedido = re.sub(r'[^a-z0-9-]', '', NOMBRE.get(p, p).lower())
            elegido = re.sub(r'[^a-z0-9-]', '', str(j.get('selected_pokemon', '')).lower())
            if elegido != pedido and not elegido.startswith(pedido + '-'):  # la API devuelve otro Pokémon si no lo conoce
                print(f'  {p}: no está (devolvió {j.get("selected_pokemon")})')
                guardado.pop(p, None)
                continue
            guardado[p] = {k: j.get(k) for k in ('selected_pokemon', 'pokemon_names', 'items_list', 'spreads_list',
                                                  'natures_list', 'moves_list', 'abilities_list', 'champions_updated')}
        os.makedirs(os.path.dirname(archivo), exist_ok=True)
        json.dump(guardado, open(archivo, 'w', encoding='utf-8'), ensure_ascii=False)
    rangos = {}
    for j in guardado.values():
        for n in j.get('pokemon_names') or []:
            rangos.setdefault(n[0], str(n[1]).lstrip('#'))
    filas = []
    for p in sorted({r['pokemon'] for r in csv.DictReader(open(D('sets.csv'), encoding='utf-8'))}):
        j = guardado.get(p)
        if not j or not j.get('spreads_list'):
            continue
        sp = ';'.join(f'{float(v):.1f}%,' + s.replace('/', ',') for s, v in j['spreads_list'])
        filas.append({
            'rango': rangos.get(j['selected_pokemon'], ''), 'pokemon': p,
            'movimientos': lista(j.get('moves_list'), 8), 'habilidades': lista(j.get('abilities_list'), 3),
            'objetos': lista(j.get('items_list'), 8), 'naturalezas': lista(j.get('natures_list'), 5),
            'stat_points': sp, 'temporada': '', 'actualizado': fecha(j.get('champions_updated') or ''), 'fuente': 'Munch Stats',
        })
    filas.sort(key=lambda f: int(f['rango'] or 999))
    with open(D('ladder.csv'), 'w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, COLS)
        w.writeheader()
        w.writerows(filas)
    os.makedirs(D('site'), exist_ok=True)
    json.dump(filas, open(D('site', 'ladder.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(filas)} especies: data/{REG}/ladder.csv y site/ladder.json')


if __name__ == '__main__':
    main()
