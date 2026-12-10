"""Spreads de referencia desde una planilla de Google con pokepastes (p. ej. la de Hibiki para M-D).

    python scripts/spreads_ref.py --reg mdl                 planilla por defecto (M-D, 4 dic 2026)
    python scripts/spreads_ref.py --reg md --hoja <id> --gid <gid> --fecha 2026-12-20 --autor X

La planilla trae, por equipo, una fila con el nombre y otra con el enlace a pokepast.es. Los pastes pueden venir
en japonés ("レジドラゴ @ いのちのたま", "277(2)-108-70-152(32)-70-145(32)": stat final y, entre paréntesis, los stat
points). Se traducen con las tablas de PokeAPI (más EXTRA para lo que todavía no está ahí) y las stats de las megas
salen de la pokédex de Showdown. Los equipos no tienen resultado: entran como tipo "Referencia" (no cuentan para el
uso del Top 32, solo para stat points, velocidad y spreads).

Escribe data/<reg>/spreads_ref.csv y data/<reg>/site/spreads.json (mismas columnas que M-C). Lo bajado queda en
data/fuentes/ (hoja-<id>-<gid>.json, ja_en.json, pokedex.json); --refrescar lo vuelve a bajar.
"""
import argparse, collections, csv, io, json, math, os, re, sys, time, unicodedata, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reg import REG, D  # noqa: E402  (--reg mc|md|mdl)
from familias import familia  # noqa: E402

HOJA, GID = '1RDas8I6MF0BNZt0LdtC43ayob0xQJ6NFMVhruiyWwxU', '20261204'
POKEAPI = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/'
DEX = 'https://play.pokemonshowdown.com/data/pokedex.json'
UA = {'User-Agent': 'Mozilla/5.0'}
# nombres que PokeAPI todavía no tiene (piedras nuevas) y formas que en japonés van entre paréntesis
EXTRA = {
    'item': {'ライチュウナイトY': 'Raichunite Y', 'ライチュウナイトX': 'Raichunite X', 'ヒードランナイト': 'Heatranite'},
    'forma': {'フラエッテ（えいえんのはな）': 'Floette-Eternal', 'キュウコン（アローラ）': 'Ninetales-Alola',
              'バクフーン（ヒスイ）': 'Typhlosion-Hisui', 'ウインディ（ヒスイ）': 'Arcanine-Hisui', 'イエッサン（メス）': 'Indeedee-F',
              'イエッサン（オス）': 'Indeedee', 'ニャオニクス（メス）': 'Meowstic-F', 'イダイトウ（メス）': 'Basculegion-F',
              'イダイトウ（オス）': 'Basculegion', 'ガラル（ヤドキング）': 'Slowking-Galar'},
}
NATURALEZAS = {  # (sube, baja)
    'Lonely': ('atk', 'def'), 'Brave': ('atk', 'spe'), 'Adamant': ('atk', 'spa'), 'Naughty': ('atk', 'spd'),
    'Bold': ('def', 'atk'), 'Relaxed': ('def', 'spe'), 'Impish': ('def', 'spa'), 'Lax': ('def', 'spd'),
    'Timid': ('spe', 'atk'), 'Hasty': ('spe', 'def'), 'Jolly': ('spe', 'spa'), 'Naive': ('spe', 'spd'),
    'Modest': ('spa', 'atk'), 'Mild': ('spa', 'def'), 'Quiet': ('spa', 'spe'), 'Rash': ('spa', 'spd'),
    'Calm': ('spd', 'atk'), 'Gentle': ('spd', 'def'), 'Sassy': ('spd', 'spe'), 'Careful': ('spd', 'spa'),
}
ST = ['hp', 'atk', 'def', 'spa', 'spd', 'spe']
COLS = ['row_id', 'paste', 'team', 'owner', 'event', 'tipo', 'date', 'resultado', 'puesto', 'pokemon', 'item', 'ability',
        'nature', 'hp', 'atk', 'def_', 'spa', 'spd', 'spe', 'spread', 'move1', 'move2', 'move3', 'move4', 'forma',
        'hp_f', 'atk_f', 'def_f', 'spa_f', 'spd_f', 'spe_f', 'spe_base']
SITE = ['forma', 'nature', 'spread', 'hp', 'atk', 'def_', 'spa', 'spd', 'spe', 'hp_f', 'atk_f', 'def_f', 'spa_f', 'spd_f',
        'spe_f', 'spe_base', 'item', 'puesto', 'resultado', 'event', 'owner', 'paste', 'date', 'ability', 'move1', 'move2',
        'move3', 'move4', 'familia', 'tipo']
MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']


def bajar(url):
    for k in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read().decode('utf-8')
        except Exception:
            if k == 3:
                raise
            time.sleep(3 * (k + 1))


def nfkc(s):
    return unicodedata.normalize('NFKC', s).replace(' ', ' ').strip()


def cache(nombre, armar, refrescar):
    p = D('fuentes', nombre)
    if refrescar or not os.path.exists(p):
        json.dump(armar(), open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    return json.load(open(p, encoding='utf-8'))


def tablas_pokeapi():
    """japonés (kana y kanji) -> inglés, por tipo de nombre."""
    out = {}
    for k, f, idc in (('especie', 'pokemon_species_names', 'pokemon_species_id'), ('item', 'item_names', 'item_id'),
                      ('habilidad', 'ability_names', 'ability_id'), ('movimiento', 'move_names', 'move_id'),
                      ('naturaleza', 'nature_names', 'nature_id')):
        por = collections.defaultdict(dict)
        for r in csv.DictReader(bajar(POKEAPI + f + '.csv').splitlines()):
            por[r[idc]][r['local_language_id']] = r['name']
        d = {}
        for v in por.values():
            if v.get('9'):
                for lang in ('1', '11'):  # ja-Hrkt, ja
                    if v.get(lang):
                        d.setdefault(nfkc(v[lang]), v['9'])
        out[k] = d
    return out


def pokedex():
    return {k: {'name': v['name'], 'bs': [v['baseStats'][s] for s in ST]} for k, v in json.loads(bajar(DEX)).items()
            if 'baseStats' in v}


def hoja(id_, gid, refrescar):
    def armar():
        R = list(csv.reader(io.StringIO(bajar(f'https://docs.google.com/spreadsheets/d/{id_}/export?format=csv&gid={gid}'))))
        eq = []
        for i, r in enumerate(R):
            for c in r:
                if 'pokepast.es' in c:
                    nombre = R[i - 1][0].strip() if i and R[i - 1] and R[i - 1][0] and 'pokepast' not in R[i - 1][0] else r[0]
                    url = c.strip().rstrip('/')
                    eq.append({'equipo': nombre, 'paste': url, 'raw': bajar(url + '/raw')})
                    time.sleep(0.4)
        return {'hoja': id_, 'gid': gid, 'autor': R[0][0].split('\n')[0] if R and R[0] else '', 'equipos': eq}
    return cache(f'hoja-{id_}-{gid}.json', armar, refrescar)


def toid(s):
    return re.sub(r'[^a-z0-9]', '', s.lower())


def stat(b, sp, nat, s):
    if s == 'hp':
        return (2 * b + 31) // 2 + 60 + sp
    v = (2 * b + 31) // 2 + 5 + sp
    up, dn = NATURALEZAS.get(nat, (None, None))
    return math.floor(v * (1.1 if s == up else 0.9 if s == dn else 1))


def mega_de(forma, item):
    if not item or item == 'Eviolite' or not re.search(r'ite( [XYZ])?$', item):
        return ''
    b = 'Floette' if forma.startswith('Floette') else forma
    suf = item.split()[-1] if re.search(r' [XYZ]$', item) else ''
    return f'{b}-Mega' + (f'-{suf}' if suf else '')


def leer_paste(raw, T):
    """paste (japonés o inglés) -> [dict]; levanta KeyError con el nombre que falta."""
    out = []
    for bloque in re.split(r'\n\s*\n', raw.replace('\r', '').strip()):
        L = [x.strip() for x in bloque.split('\n') if x.strip()]
        if not L:
            continue
        m = re.match(r'(.+?)(?:\s*@\s*(.+))?$', L[0])
        esp, it = nfkc(m.group(1)), nfkc(m.group(2) or '')
        t = lambda k, x: EXTRA.get(k, {}).get(x) or T[k][x] if x else ''  # noqa: E731
        forma = EXTRA['forma'].get(unicodedata.normalize('NFKC', m.group(1)).strip()) or EXTRA['forma'].get(m.group(1).strip()) \
            or T['especie'].get(esp) or esp
        if not re.match(r'^[A-Za-z]', forma):
            raise KeyError(('especie', esp))
        p = {'forma': forma, 'item': t('item', it), 'ability': '', 'nature': '', 'moves': [], 'sp': [0] * 6, 'st': None}
        for x in L[1:]:
            x = nfkc(x)
            if re.match(r'^(特性|Ability):', x):
                h = x.split(':', 1)[1].strip()
                p['ability'] = T['habilidad'].get(h, h)
            elif re.match(r'^(能力補正|性格)[:：]', x) or x.endswith(' Nature'):
                n = re.sub(r' Nature$', '', x.split(':', 1)[-1]).strip()
                p['nature'] = T['naturaleza'].get(n, n)
            elif re.match(r'^\d+(\(\d+\))?(-\d+(\(\d+\))?){5}$', x):
                vals = re.findall(r'(\d+)(?:\((\d+)\))?', x)
                p['st'] = [int(a) for a, _ in vals]
                p['sp'] = [int(b or 0) for _, b in vals]
            elif x.startswith('- '):
                p['moves'].append(x[2:].strip())
            elif '/' in x:
                p['moves'] += [y.strip() for y in x.split('/') if y.strip()]
        for k, x in (('item', it),):
            if x and not p[k]:
                raise KeyError((k, x))
        p['moves'] = [T['movimiento'].get(mv, mv) for mv in p['moves']]
        jp = re.compile(r'[\u3040-\u30ff\u4e00-\u9fff]')  # kana o kanji: quedó sin traducir
        malos = [x for x in [p['forma'], p['item'], p['ability'], p['nature'], *p['moves']] if jp.search(x)]
        if malos:
            raise KeyError(('sin traducir', malos))
        for k in ('item', 'ability'):
            p[k] = p[k].replace('’', "'")
        p['moves'] = [x.replace('’', "'") for x in p['moves']]
        out.append(p)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--reg')
    ap.add_argument('--hoja', default=HOJA)
    ap.add_argument('--gid', default=GID)
    ap.add_argument('--fecha', default='2026-12-04', help='fecha de la planilla (ISO)')
    ap.add_argument('--autor', default='Hibiki (@openvgcengine)')
    ap.add_argument('--refrescar', action='store_true')
    a = ap.parse_args()

    T = cache('ja_en.json', tablas_pokeapi, a.refrescar)
    DEXT = cache('pokedex.json', pokedex, a.refrescar)
    H = hoja(a.hoja, a.gid, a.refrescar)
    y, m, d = a.fecha.split('-')
    fecha = f'{int(d)} {MESES[int(m) - 1]} {y}'

    filas, avisos = [], []
    for e in H['equipos']:
        code = e['paste'].rsplit('/', 1)[-1]
        mons = leer_paste(e['raw'], T)
        formas = [mega_de(p['forma'], p['item']) or p['forma'] for p in mons]
        fam = familia(formas)
        for k, (p, fm) in enumerate(zip(mons, formas)):
            base = DEXT.get(toid(p['forma'])) or DEXT.get(toid(p['forma'].split('-')[0]))
            dex = DEXT.get(toid(fm))
            if not base or not dex:
                avisos.append(f'{e["equipo"]}: sin stats para {fm}')
                continue
            # control: las stats del paste son las de la forma base
            calc = [stat(b, s, p['nature'], st) for b, s, st in zip(base['bs'], p['sp'], ST)]
            if p['st'] and calc != p['st']:
                avisos.append(f'{e["equipo"]}: {p["forma"]} {p["st"]} ≠ calculado {calc}')
            fin = [stat(b, s, p['nature'], st) for b, s, st in zip(dex['bs'], p['sp'], ST)]
            mv = (p['moves'] + [''] * 4)[:4]
            filas.append({
                'row_id': f'{code}#{k}', 'paste': e['paste'], 'team': e['equipo'], 'owner': '', 'event': e['equipo'],
                'tipo': 'Referencia', 'date': fecha, 'resultado': '', 'puesto': '',
                'pokemon': re.sub(r'-Mega(-[XYZ])?$', '', fm) if fm != p['forma'] else p['forma'],
                'item': p['item'], 'ability': p['ability'], 'nature': p['nature'],
                **dict(zip(['hp', 'atk', 'def_', 'spa', 'spd', 'spe'], p['sp'])), 'spread': '/'.join(map(str, p['sp'])),
                'move1': mv[0], 'move2': mv[1], 'move3': mv[2], 'move4': mv[3], 'forma': fm,
                **dict(zip(['hp_f', 'atk_f', 'def_f', 'spa_f', 'spd_f', 'spe_f'], fin)), 'spe_base': dex['bs'][5],
                'familia': fam,
            })
    # pokemon: la especie de la forma base (Floette-Eternal con piedra -> Floette, como en M-C)
    for f in filas:
        if f['forma'].startswith('Floette-Mega'):
            f['pokemon'] = 'Floette'

    with open(D('spreads_ref.csv'), 'w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, fieldnames=COLS, extrasaction='ignore')
        w.writeheader()
        w.writerows(filas)
    os.makedirs(D('site'), exist_ok=True)
    json.dump({'_c': SITE, '_r': [[str(f[c]) for c in SITE] for f in filas]},
              open(D('site', 'spreads.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(H["equipos"])} equipos · {len(filas)} sets → data/{REG}/spreads_ref.csv y site/spreads.json')
    print('familias:', dict(collections.Counter(f['familia'] for f in filas if f['row_id'].endswith('#0'))))
    for x in avisos:
        print('  aviso:', x)


if __name__ == '__main__':
    main()
