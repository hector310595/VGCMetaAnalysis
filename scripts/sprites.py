"""Arma data/<reg>/site/sprites.json con los sprites de Pokémon e ítems que usa la regulación.

    python3 scripts/sprites.py --reg md          reutiliza los ya guardados (de cualquier regulación) y baja los que falten
    python3 scripts/sprites.py --reg md --todos  guarda también los de otras regulaciones que no se usan (no hace falta)

Los nombres salen de equipos.csv (mons), sets.csv y spreads_ref.csv (forma, pokemon, item). Los que falten se bajan del almacenamiento
que usa circuit.victoryroad.pro (webp, 120 px los Pokémon y 64 px los ítems) y se guardan como data URI.
También completa data/megas.json (forma mega → habilidad, de la pokédex de Showdown): las listas traen la habilidad de antes
de megaevolucionar y la página muestra aparte la de la mega.
El nombre del archivo es el nombre en minúsculas con guiones (Charizard-Mega-Y -> charizard-mega-y.webp).
"""
import base64, csv, glob, json, os, re, sys, unicodedata, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reg import R, REG, D  # noqa: E402

BLOB = 'https://x0jxvgnyupckiktl.public.blob.vercel-storage.com/'
# nombres que en VR tienen otro archivo
ALIAS = {'Indeedee-F': 'indeedee-f', 'Floette-Eternal': 'floette-eternal', 'Floette-Mega': 'floette-mega'}


def slug(n):
    n = unicodedata.normalize('NFKD', n).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', n.lower()).strip('-')


def bajar(ruta):
    try:
        b = urllib.request.urlopen(urllib.request.Request(BLOB + ruta, headers={'User-Agent': 'Mozilla/5.0'}),
                                   timeout=30).read()
    except Exception:
        return None
    return 'data:image/webp;base64,' + base64.b64encode(b).decode() if b[:4] == b'RIFF' else None


def leer(fn):
    p = D(fn)
    return list(csv.DictReader(open(p, encoding='utf-8'))) if os.path.exists(p) else []


DEX = 'https://play.pokemonshowdown.com/data/pokedex.json'
PIEDRA = re.compile(r'ite( [XYZ])?$')


def megas(sets):
    """Agrega a data/megas.json las formas mega de estos sets que todavía no tiene."""
    ruta = os.path.join(R, 'data', 'megas.json')
    M = json.load(open(ruta, encoding='utf-8')) if os.path.exists(ruta) else {}
    formas = set()
    for s in sets:
        it = s.get('item') or ''
        if PIEDRA.search(it) and it not in ('White Herb', 'Light Clay', 'Eviolite'):
            m = re.search(r' ([XYZ])$', it)
            formas.add(s['pokemon'].replace('-Eternal', '') + '-Mega' + ('-' + m.group(1) if m else ''))
    nuevas = sorted(f for f in formas if f not in M)
    if not nuevas:
        return
    try:
        dex = json.load(urllib.request.urlopen(urllib.request.Request(DEX, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60))
    except Exception as e:
        print('  pokédex de Showdown:', e)
        return
    for f in nuevas:
        k = re.sub(r'[^a-z0-9]', '', f.lower())
        if k not in dex:  # forma por defecto con nombre propio en Showdown (Tatsugiri → tatsugiricurlymega)
            b = re.sub(r'[^a-z0-9]', '', f.split('-Mega')[0].lower())
            k = next((x for x in dex if x.startswith(b) and x.endswith(k[len(b):]) and dex[x].get('baseSpecies', '').lower() == b), k)
        a = (dex.get(k) or {}).get('abilities') or {}
        if a.get('0'):
            M[f] = a['0']
        else:
            print('  sin habilidad de mega:', f)
    json.dump(dict(sorted(M.items())), open(ruta, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(f'megas.json: {len(M)} formas')


def main():
    mons, items = set(), set()
    for e in leer('equipos.csv'):
        mons.update(m.strip() for m in e['mons'].split(' / ') if m.strip())
    for s in leer('sets.csv') + leer('spreads_ref.csv'):  # sets y spreads de referencia
        mons.update(x for x in (s['forma'], s['pokemon']) if x)
        if s['item']:
            items.add(s['item'])
    megas(leer('sets.csv'))
    # sprites ya guardados en cualquier regulación
    conocidos = {'sprites': {}, 'items_spr': {}}
    for p in sorted(glob.glob(os.path.join(R, 'data', '*', 'site', 'sprites.json'))):
        q = json.load(open(p, encoding='utf-8'))
        for k in conocidos:
            conocidos[k].update(q.get(k, {}))
    out = {'sprites': {}, 'items_spr': {}}
    if '--todos' in sys.argv:
        out = {k: dict(v) for k, v in conocidos.items()}
    faltan = []
    for k, nombres, carpeta in (('sprites', mons, 'pokemons/'), ('items_spr', items, 'items/')):
        for n in sorted(nombres):
            if n in conocidos[k]:
                out[k][n] = conocidos[k][n]
                continue
            d = bajar(carpeta + ALIAS.get(n, slug(n)) + '.webp')
            if d is None and k == 'sprites' and '-' in n:
                base = n.split('-')[0]
                if base in conocidos[k]:
                    continue  # la app usa el sprite de la especie base
            if d:
                out[k][n] = d
                print(f'  bajado: {n}')
            else:
                faltan.append(n)
    os.makedirs(D('site'), exist_ok=True)
    with open(D('site', 'sprites.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    kb = os.path.getsize(D('site', 'sprites.json')) // 1024
    print(f'sprites.json ({REG}): {len(out["sprites"])} Pokémon, {len(out["items_spr"])} ítems, {kb} KB')
    if faltan:
        print('sin sprite:', ', '.join(faltan))


if __name__ == '__main__':
    main()
