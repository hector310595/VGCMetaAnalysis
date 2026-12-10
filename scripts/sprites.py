"""Arma data/<reg>/site/sprites.json con los sprites de Pokémon e ítems que usa la regulación.

    python3 scripts/sprites.py --reg md          reutiliza los ya guardados (de cualquier regulación) y baja los que falten
    python3 scripts/sprites.py --reg md --todos  guarda también los de otras regulaciones que no se usan (no hace falta)

Los nombres salen de equipos.csv (mons), sets.csv y spreads_ref.csv (forma, pokemon, item). Los que falten se bajan del almacenamiento
que usa circuit.victoryroad.pro (webp, 120 px los Pokémon y 64 px los ítems) y se guardan como data URI.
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


def main():
    mons, items = set(), set()
    for e in leer('equipos.csv'):
        mons.update(m.strip() for m in e['mons'].split(' / ') if m.strip())
    for s in leer('sets.csv') + leer('spreads_ref.csv'):  # sets y spreads de referencia
        mons.update(x for x in (s['forma'], s['pokemon']) if x)
        if s['item']:
            items.add(s['item'])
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
