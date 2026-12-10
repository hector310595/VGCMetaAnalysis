"""Agrega (o actualiza) un VR Challenge desde circuit.victoryroad.pro (o un torneo de pokedata o Limitless).

    python3 scripts/agregar_torneo.py vr-nov26-2
    python3 scripts/agregar_torneo.py vr-nov26-2 --pastes carpeta/   # suma pastes en texto (<código>.txt)
    python3 scripts/agregar_torneo.py vr-nov26-2 --sin-sets          # sigue aunque falten pastes
    python3 scripts/agregar_torneo.py --limitless <id> --reg mdl     # torneo de play.limitlesstcg.com (ver limitless.py)

Qué hace:
  1. Baja la página del torneo y guarda el JSON embebido ({ids, j, h}) en data/fuentes/<slug>.json.
     Si ya existe, usa esa copia (--refrescar para volver a bajarla).
  2. Lee los sets del Top N desde los pastes guardados en ese mismo archivo (clave "pastes").
     Los que falten los baja del backend de vrpastes (vrpaste-backend.vercel.app, el mismo que usa la página).
     Alternativa sin red (--no-bajar): copiar el texto de la página o el export de Showdown y sumarlo con
     --pastes (carpeta de <código>.txt o un archivo con secciones "=== <código>"). Los ítems salen del circuito.
  3. Reescribe las filas del evento (se puede correr varias veces) en:
       data/<reg>/equipos.csv, sets.csv, arquetipos.csv, familia_override.csv,
       winrates_vr.csv (campo completo), partidas_vr.csv (campo completo), jugadores.csv
     y regenera data/<reg>/site/{equipos,sets,winrates,arquetipos_eq,jugadores}.json.
  4. Imprime el campeón y el Top 8 para compararlos con la web de VR.

Convenciones (las mismas de los datos ya publicados):
  - evento corto "VR Nov #2", fecha = día siguiente al de inicio (domingo), tier "VR Challenge".
  - win rate por Pokémon: partidas (no juegos) de todo el campo, con top cut y sin byes; 40 más usados.
  - familia: árbol de scripts/familias.py. Variante (arquetipo/núcleo/flex): la de los 3 equipos ya
    clasificados más parecidos (al menos 5 Pokémon en común); si no hay, "Otros (menos de 5 equipos)".
"""
import argparse, collections, csv, datetime, json, os, re, sys, unicodedata, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reg import R, REG, D, leer_torneos, registrar_torneo  # noqa: E402  (--reg mc|md, por defecto md)
from familias import familia, sets_por_equipo, base  # noqa: E402

URL = 'https://circuit.victoryroad.pro/tournament/'
OTROS_ARQ = 'Otros (menos de 5 equipos)'
MESES = {m: i for i, m in enumerate(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
                                     'September', 'October', 'November', 'December'], 1)}
NATURES = {'Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty', 'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax', 'Timid',
           'Hasty', 'Serious', 'Jolly', 'Naive', 'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash', 'Calm', 'Gentle',
           'Sassy', 'Careful', 'Quirky'}
# Formas solo estéticas: en sets.csv "pokemon" va sin la forma y "forma" la conserva.
ESTETICAS = {'Sinistcha', 'Vivillon', 'Pyroar', 'Alcremie', 'Maushold', 'Gastrodon', 'Furfrou', 'Florges', 'Polteageist'}


# ---------- utilidades ----------
def leer(p):
    with open(p, encoding='utf-8', newline='') as f:
        r = csv.DictReader(f)
        return r.fieldnames, list(r)


def escribir(p, cols, rows):
    with open(p, 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, cols)
        w.writeheader()
        w.writerows(rows)


def json_tabla(p, cols, rows):
    with open(p, 'w', encoding='utf-8') as f:
        json.dump({'_c': cols, '_r': [[r[c] for c in cols] for r in rows]}, f, ensure_ascii=False, separators=(',', ':'))


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def titulo(stem):
    """'charizard-mega-y' -> 'Charizard-Mega-Y'"""
    return '-'.join(p[:1].upper() + p[1:] for p in stem.split('-'))


def clave(nombre):
    """Clave para cruzar especie del circuito con la del paste: la especie sin forma
    ('Arcanine-Hisui' y 'Arcanine' + 'Hisuian Form' cruzan igual; no hay dos formas de una especie en un equipo)."""
    return slug(nombre.split(' @ ')[0].split(' (')[0].strip()).split('-')[0]


# ---------- fuentes ----------
def bajar(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (VGCMetaAnalysis)'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode('utf-8')


def cargar_fuente(slug_t, refrescar):
    p = D('fuentes', f'{slug_t}.json')
    f = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
    if refrescar or 'circuito' not in f:
        h = bajar(URL + slug_t)
        js = next(m.group(1) for m in re.finditer(r'<script[^>]*>(.*?)</script>', h, re.S)
                  if m.group(1).lstrip().startswith('{"ids"'))
        f['circuito'] = json.loads(js)
        f['titulo'] = re.search(r'<title>(.*?)\s*·', h).group(1).strip()
        m = re.search(r'(\d{1,2}) ([A-Z][a-z]+) · [\d:]+ UTC', h)
        f['inicio'] = f'{m.group(1)} {m.group(2)}'
        f.setdefault('pastes', {})
    return p, f


def guardar_fuente(p, f):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as fh:
        json.dump(f, fh, ensure_ascii=False, separators=(',', ':'))


API_PASTE = 'https://vrpaste-backend.vercel.app/api/paste/{}?lang=english'


def bajar_paste(cod):
    """JSON del backend de vrpastes (el mismo que usa la página) -> {'teams': [...]} reducido."""
    d = json.loads(bajar(API_PASTE.format(cod)))
    return {'teams': [{k: t.get(k) for k in ('species', 'item', 'ability', 'nature', 'moves')} for t in d.get('teams', [])]}


def leer_paste(txt):
    """Paste guardado -> [{especie, ability, nature, moves}]. Acepta el JSON del backend de vrpastes,
    el texto de la página (vista Compact) o un export de Showdown."""
    if isinstance(txt, dict):
        return [{'especie': t['species'] or '', 'ability': t.get('ability') or '', 'nature': t.get('nature') or '',
                 'moves': [m for m in (t.get('moves') or []) if m]} for t in txt.get('teams', [])]
    # Un bloque empieza al inicio, tras una línea en blanco o tras la naturaleza (vista de vrpastes, sin blancos).
    # Entre la especie y "Ability:" puede venir la forma ("Eternal Flower"): se ignora.
    # Acepta líneas separadas por '|' (texto de la página copiado en una sola línea).
    lines = [l.strip() for l in re.split(r'[\n|]', txt.replace('\r', ''))]
    out, cur, nuevo = [], None, True
    for l in lines:
        if not l:
            nuevo = True
            continue
        if l.startswith('- '):
            if cur is not None:
                cur['moves'].append(l[2:].strip())
            continue
        if re.match(r'^(\w+)( Nature|\s*\(.*\))?$', l) and l.split()[0].split('(')[0] in NATURES:
            if cur is not None:
                cur['nature'] = l.split()[0].split('(')[0]
            nuevo = True
            continue
        if re.match(r'^[A-Za-z ]+:', l):
            if l.startswith('Ability:') and cur is not None:
                cur['ability'] = l.split(':', 1)[1].strip()
            continue
        if nuevo:
            esp = re.sub(r'\s*\((M|F)\)', '', l.split(' @ ')[0]).strip()
            m = re.search(r'\(([^()]+)\)\s*$', esp)  # "Apodo (Especie)"
            cur = {'especie': m.group(1) if m else esp, 'ability': '', 'nature': '', 'moves': []}
            out.append(cur)
            nuevo = False
        elif cur is not None and cur['ability'] and len(cur['moves']) < 4:
            cur['moves'].append(l)  # vista "Compact" de vrpastes: movimientos sin guion
    return out


# ---------- armado ----------
def corto(titulo_t):
    """'VR November Challenge #2' -> 'VR Nov #2'"""
    m = re.match(r'VR (\w+) Challenge (#\d+)', titulo_t)
    return f'VR {m.group(1)[:3]} {m.group(2)}' if m else titulo_t


def fecha(inicio, anio_ref):
    d, mes = inicio.split()
    return (datetime.date(anio_ref, MESES[mes], int(d)) + datetime.timedelta(days=1)).isoformat()


def es_mega(m):
    return '-mega' in m[0]


def mega_nombre(m):
    return titulo(m[0].rsplit('.', 1)[0])


def pokemon(nombre):
    b = nombre.split('-')[0]
    return b if b in ESTETICAS else nombre


def equipo_txt(p):
    return ' / '.join(m[1] + (' @ ' + m[3] if es_mega(m) else '') for m in p[5])


# ---------- pokedata (regionales e internacionales) ----------
PD = 'https://pokedata.ovh/standings2/'
FORMAS = {'Hisuian Form': 'Hisui', 'Alolan Form': 'Alola', 'Galarian Form': 'Galar', 'Female': 'F', 'Male': '',
          'Eternal Flower': 'Eternal', 'Dusk Form': 'Dusk', 'Midday Form': '', 'Midnight Form': 'Midnight',
          'Family of Four': 'Four', 'Family of Three': '', 'Masterpiece Form': 'Masterpiece', 'Unremarkable Form': '',
          'Heat Rotom': 'Heat', 'Wash Rotom': 'Wash', 'Mow Rotom': 'Mow', 'Frost Rotom': 'Frost', 'Fan Rotom': 'Fan',
          'White Plumage': 'White', 'Blue Plumage': 'Blue', 'Yellow Plumage': 'Yellow', 'Green Plumage': '',
          'Low Key Form': 'Low-Key', 'Amped Form': '', 'Paldean Form - Blaze Breed': 'Paldea-Blaze',
          'Paldean Form - Aqua Breed': 'Paldea-Aqua', 'Paldean Form - Combat Breed': 'Paldea-Combat',
          'Curly Form': '', 'Droopy Form': 'Droopy', 'Stretchy Form': 'Stretchy',
          'Average Size': '', 'Small Size': 'Small', 'Large Size': 'Large', 'Super Size': 'Super'}


CAMPOS_PD = ('n', 'c', 's', 'p', 'd', 'i', 'r', 'top_cut_seed', 'top_cut_elim_round', 'bracket_size')


def pd_forma(esp):
    """'Floette [Eternal Flower]' -> 'Floette-Eternal', 'Basculegion [Male]' -> 'Basculegion'"""
    m = re.match(r'(.+?)\s*\[(.+)\]$', esp)
    if not m:
        return esp.strip()
    b, f = m.group(1).strip(), m.group(2).strip()
    if f not in FORMAS:
        print(f'  aviso: forma desconocida "{esp}"')
        return f'{b}-{f.split()[0]}'
    return f'{b}-{FORMAS[f]}' if FORMAS[f] else b


def mega_de(forma, item):
    """Nombre de la mega según la piedra ('' si no es piedra)."""
    if not item or item == 'Eviolite' or not re.search(r'ite( [XYZ])?$', item):
        return ''
    b = 'Floette' if forma.startswith('Floette') else forma
    suf = item.split()[-1] if re.search(r' [XYZ]$', item) else ''
    return f'{b}-Mega' + (f'-{suf}' if suf else '')


def fecha_pd(txt):
    """'November 20-22, 2026' / 'October 31-November 1, 2026' -> último día ISO"""
    mes = re.findall('|'.join(MESES), txt)[-1]
    dia, anio = re.search(r'(\d+),\s*(\d{4})', txt).groups()
    return datetime.date(int(anio), MESES[mes], int(dia)).isoformat()


def cargar_pokedata(pid, refrescar=False):
    """Standings + listas abiertas de pokedata, guardados en data/fuentes/pokedata-<id>.json."""
    pf = D('fuentes', f'pokedata-{pid}.json')
    if os.path.exists(pf) and not refrescar:
        return json.load(open(pf, encoding='utf-8'))
    st = json.loads(bajar(f'{PD}standings/{pid}_Masters.json'))
    ro = json.loads(bajar(f'{PD}RosterData/{pid}.json'))
    F = {'torneo': {k: st['tournament'].get(k) for k in ('title', 'date', 'day1', 'day2', 'top', 'max top')},
         'jugadores': [{k: p.get(k) for k in CAMPOS_PD} for p in st['standings']['players']],
         'listas': [{k: x.get(k) for k in ('n', 'c', 'tl')} for x in ro if x.get('d') == 'M']}
    guardar_fuente(pf, F)
    return F


def listas_por_jugador(F, avisar=True):
    """{(nombre, país): tl}; el standings a veces trae dobles espacios en el nombre."""
    listas = {}
    for x in F['listas']:
        k = nk(x['n'], x['c'])
        if k in listas and avisar:
            print(f'  aviso: lista repetida para {k}')
        listas[k] = x['tl']
    return listas


nk = lambda n, c: (' '.join(n.split()), c)


def mons_pd(tl):
    """Lista abierta de pokedata -> [{forma, item, mega, set}]"""
    out = []
    for m in tl:
        forma, item = pd_forma(m[5]), m[6] or ''
        out.append({'forma': forma, 'item': item, 'mega': mega_de(forma, item),
                    'set': {'ability': m[4] or '', 'nature': (m[2] or '').replace('ï', 'i'),
                            'moves': [x for x in (m[7] or []) if x]}})
    return out


def desde_pokedata(a):
    F = cargar_pokedata(a.pokedata, a.refrescar)
    T, P = F['torneo'], F['jugadores']
    listas = listas_por_jugador(F)
    nombre = T['title'].replace('2027 ', '').strip()
    meta = {'evento': a.evento, 'nombre': nombre, 'dia': fecha_pd(T['date']), 'att': len(P),
            'tier': a.tier or ('Internacional' if 'International' in T['title'] else 'Regional')}

    mons_de = mons_pd

    top, campo, sin_lista = [], [], 0
    for k, p in enumerate(P):
        tl = listas.get(nk(p['n'], p['c']))
        if tl is None:
            sin_lista += 1
        else:
            names = {pokemon(m['forma']) for m in mons_de(tl)}
            res = [r[1] for r in p['r'] if r[0] is not None and r[0] >= 0]
            campo.append((names, res.count(3), res.count(0)))
        if k < a.top:
            top.append({'place': k + 1, 'name': p['n'], 'paste': f'https://www.pokedata.ovh/standings2/{a.pokedata}',
                        'mons': mons_de(tl) if tl else [], 'con_sets': bool(tl)})
    if sin_lista:
        print(f'  {sin_lista} jugadores sin lista abierta')
    return meta, top, campo, None


# ---------- Limitless (play.limitlesstcg.com) ----------
LIM = 'https://play.limitlesstcg.com/api/tournaments/'


def bajar_lim(url):
    """Limitless corta con 429 si se piden muchas cosas seguidas: reintenta esperando."""
    import time, urllib.error
    for espera in (5, 15, 30, 60, 0):
        try:
            return json.loads(bajar(url))
        except urllib.error.HTTPError as e:
            if e.code != 429 or not espera:
                raise
            time.sleep(espera)


def cargar_limitless(tid, refrescar=False):
    """Detalles, standings (con listas) y rondas, guardados en data/fuentes/limitless-<id>.json."""
    pf = D('fuentes', f'limitless-{tid}.json')
    if os.path.exists(pf) and not refrescar:
        return json.load(open(pf, encoding='utf-8'))
    F = {'torneo': bajar_lim(LIM + tid + '/details'),
         'jugadores': bajar_lim(LIM + tid + '/standings'),
         'rondas': bajar_lim(LIM + tid + '/pairings')}
    for p in F['jugadores']:
        p.pop('deck', None)
    guardar_fuente(pf, F)
    return F


def corto_lim(nombre):
    """'🏆 METAVGC ARENA #6 | REG M-D | $10 🏆' -> 'MetaVGC Arena #6'; 'REG. M-D|👑CROWN FIGHT Bo3 TOUR #93👑' -> 'Crown Fight Bo3 Tour #93'.
    Si sale feo, se pasa --evento."""
    def limpio(x):
        x = re.sub(r'\[[^\]]*\]|\([^)]*\)', ' ', x)
        x = re.sub(r"[^\w#&'. -]", ' ', x)
        x = re.sub(r'\b(Reg(ulation)?\.?\s*)?M-?[A-Z]\b|\bVGC\b|\bPok[eé]mon\b|^\s*The\b', ' ', x, flags=re.I)
        x = ' '.join(x.split()).strip(' -.')
        m = re.match(r'(.*?#\s*\d+)', x)
        return m.group(1) if m else x
    partes = [limpio(x) for x in re.split(r'[|!$€❗]', re.sub(r'\[[^\]]*\]|\([^)]*\)', ' ', nombre))]
    s = next((x for x in partes if sum(c.isalpha() for c in x) >= 3), nombre)
    if '#' not in s and (n := re.search(r'#\s*\d+|\bEp\.? ?\d+', nombre)) and n.group(0) not in s:
        s += ' ' + n.group(0)
    return ' '.join(w if any(c.islower() for c in w) or w.startswith('#') else w.capitalize()
                    for w in s.split()).replace('Metavgc', 'MetaVGC')


def mons_lim(dl, habilidades=frozenset(), canon=None):
    """Lista de Limitless -> [{forma, item, mega, set}]; el id ya viene como forma ('arcanine-hisui').
    canon: escritura más común de cada habilidad, naturaleza y movimiento ('U-Turn' -> 'U-turn')."""
    c = (lambda x: (canon or {}).get(' '.join(x.split()).lower(), ' '.join(x.split())))
    out = []
    for m in dl or []:
        forma, item = titulo(m['id']), ' '.join(w[:1].upper() + w[1:] for w in (m.get('item') or '').split())
        if item in habilidades:
            item = ''  # habilidad escrita como ítem
        out.append({'forma': forma, 'item': item, 'mega': mega_de(forma, item),
                    'set': {'ability': c(m.get('ability') or ''), 'nature': c(m.get('nature') or ''),
                            'moves': [c(x) for x in (m.get('attacks') or []) if x and x.strip()]}})
    return out


def desde_limitless(a):
    F = cargar_limitless(a.limitless, a.refrescar)
    T, P = F['torneo'], F['jugadores']
    # puesto: el de Limitless; los que abandonaron sin puesto van al final por récord
    P = sorted(P, key=lambda p: (p.get('placing') or 10**6, -(p['record']['wins']), p['record']['losses']))
    puesto = {p['player']: (p.get('placing') or k + 1) for k, p in enumerate(P)}
    ev = a.evento or corto_lim(T['name'])
    if any(x[0] == ev and x[1] != a.limitless for x in leer_torneos().get('limitless', [])):
        ev = f"{ev} ({T['date'][8:10]}/{T['date'][5:7]})"  # otro torneo con el mismo nombre corto
    meta = {'evento': ev, 'nombre': T['name'].strip(), 'tier': a.tier or 'Limitless',
            'dia': T['date'][:10], 'att': len(P)}
    hab = set()  # habilidades vistas en todos los torneos de Limitless guardados
    vistas = collections.Counter()  # escrituras de habilidades, naturalezas y movimientos
    for fn in [f for f in os.listdir(D('fuentes')) if f.startswith('limitless-')]:
        G = F if fn == f'limitless-{a.limitless}.json' else json.load(open(D('fuentes', fn), encoding='utf-8'))
        for m in (m for p in G['jugadores'] for m in (p.get('decklist') or [])):
            hab.add(' '.join((m.get('ability') or '').split()))
            vistas.update(' '.join(x.split()) for x in [m.get('ability') or '', m.get('nature') or '', *(m.get('attacks') or [])] if x and x.strip())
    hab.discard('')
    canon = {}
    for x, n in vistas.most_common():
        canon.setdefault(x.lower(), x)
    hab |= {canon[h.lower()] for h in hab}
    mons = {p['player']: mons_lim(p.get('decklist'), hab, canon) for p in P}
    top = [{'place': puesto[p['player']], 'name': p['name'], 'con_sets': bool(mons[p['player']]),
            'paste': f'https://play.limitlesstcg.com/tournament/{a.limitless}/player/{p["player"]}/teamlist',
            'mons': mons[p['player']]} for p in P[:a.top]]
    campo = [({pokemon(m['forma']) for m in mons[p['player']]}, p['record']['wins'], p['record']['losses'])
             for p in P if mons[p['player']]]
    eqt = lambda u: ' / '.join(m['forma'] + (' @ ' + m['item'] if m['mega'] else '') for m in mons[u])
    pt = []
    for r in F['rondas']:
        u1, u2 = r.get('player1'), r.get('player2')
        if not u1 or not u2 or r.get('winner') in (None, -1, 0) or not mons.get(u1) or not mons.get(u2):
            continue
        a_, b_ = (u1, u2) if puesto[u1] <= puesto[u2] else (u2, u1)
        g = [x.get('winner') for x in (r.get('games') or {}).values()]
        pt.append({'evento': meta['nombre'], 'puesto_a': str(puesto[a_]), 'equipo_a': eqt(a_),
                   'puesto_b': str(puesto[b_]), 'equipo_b': eqt(b_),
                   'juegos_a': str(g.count(a_) or int(r['winner'] == a_)), 'juegos_b': str(g.count(b_) or int(r['winner'] == b_)),
                   'top_cut': 'sí' if r.get('phase', 1) > 1 else 'no'})
    pt.sort(key=lambda r: (int(r['puesto_a']), int(r['puesto_b'])))
    sin = sum(not mons[p['player']] for p in P)
    if sin:
        print(f'  {sin} jugadores sin lista')
    return meta, top, campo, pt


# ---------- VR ----------
def desde_vr(a):
    pf, F = cargar_fuente(a.slug, a.refrescar)
    if a.pastes and os.path.isdir(a.pastes):
        for fn in os.listdir(a.pastes):
            if fn.endswith('.txt'):
                F['pastes'][fn[:-4]] = open(os.path.join(a.pastes, fn), encoding='utf-8').read()
    elif a.pastes:  # un solo archivo con secciones "=== <código>"
        for blk in re.split(r'^=== ', open(a.pastes, encoding='utf-8').read(), flags=re.M)[1:]:
            cod, _, txt = blk.partition('\n')
            F['pastes'][cod.strip()] = txt.strip()
    guardar_fuente(pf, F)

    J, H = F['circuito']['j'], F['circuito']['h']
    meta = {'evento': a.evento or corto(F['titulo']), 'nombre': F['titulo'], 'tier': a.tier or 'VR Challenge',
            'dia': fecha(F['inicio'], a.anio), 'att': len(J)}
    topJ = sorted((p for p in J if p[3] and p[3] <= a.top), key=lambda p: p[3])
    faltan = [p[6] for p in topJ if p[6] and p[6] not in F['pastes']]
    if faltan and not a.no_bajar:
        print(f'Bajando {len(faltan)} pastes de vrpastes…')
        for c in faltan:
            try:
                F['pastes'][c] = bajar_paste(c)
            except Exception as e:
                print(f'  {c}: {e}')
        guardar_fuente(pf, F)
        faltan = [c for c in faltan if c not in F['pastes']]
    if faltan:
        print(f'Faltan {len(faltan)} pastes:')
        for c in faltan:
            print('  https://www.vrpastes.com/' + c)
        if not a.sin_sets:
            print('Corre con --pastes <archivo> (texto copiado del navegador) o usa --sin-sets.')
            sys.exit(2)

    top = []
    for p in topJ:
        ps = {clave(x['especie']): x for x in leer_paste(F['pastes'].get(p[6], ''))}
        top.append({'place': p[3], 'name': p[0], 'paste': f'https://vrpastes.com/{p[6]}' if p[6] else '',
                    'con_sets': bool(F['pastes'].get(p[6])),
                    'mons': [{'forma': m[1], 'item': m[3] or '', 'mega': mega_nombre(m) if es_mega(m) else '',
                              'set': ps.get(clave(m[1]))} for m in p[5]]})
    campo = []
    for p, h in zip(J, H):
        campo.append(({m[1] for m in p[5]}, sum(r[2] == 'V' for r in h), sum(r[2] == 'D' for r in h)))

    # partidas del campo: una fila por cruce, desde el mejor ubicado
    pt, vistos = [], set()
    for i, h in enumerate(H):
        for r in h:
            j = r[1]
            if r[2] not in 'VD' or j is None or j < 0 or (min(i, j), max(i, j), str(r[0])) in vistos:
                continue
            vistos.add((min(i, j), max(i, j), str(r[0])))
            a_, b_ = (i, j) if J[i][3] <= J[j][3] else (j, i)
            g = [int(x) for x in re.findall(r'\d+', r[3])] or [0, 0]
            if a_ != i:
                g = g[::-1]
            pt.append({'evento': F['titulo'], 'puesto_a': str(J[a_][3]), 'equipo_a': equipo_txt(J[a_]),
                       'puesto_b': str(J[b_][3]), 'equipo_b': equipo_txt(J[b_]),
                       'juegos_a': str(g[0]), 'juegos_b': str(g[1]),
                       'top_cut': 'no' if isinstance(r[0], int) else 'sí'})
    pt.sort(key=lambda r: (int(r['puesto_a']), int(r['puesto_b'])))
    return meta, top, campo, pt


# ---------- salida común ----------
def filas(meta, top, campo, alias):
    ev, dia = meta['evento'], meta['dia']
    eq, st = [], []
    for p in top:
        tid = f'{ev}#{p["place"]}'
        pid = slug(alias.get(p['name'], p['name']))
        megas = [m['mega'] for m in p['mons'] if m['mega']]
        mons = megas + [pokemon(m['forma']) for m in p['mons'] if not m['mega']]
        eq.append({'team_id': tid, 'event': ev, 'tier': meta['tier'], 'date': dia, 'attendance': str(meta['att']),
                   'place': str(p['place']), 'player': p['name'], 'player_id': pid,
                   'mega1': megas[0] if megas else '', 'mega2': megas[1] if len(megas) > 1 else '',
                   'mons': ' / '.join(mons), 'paste': p['paste']})
        for i, m in enumerate(p['mons'], 1):
            s = m['set'] or {}
            if p['con_sets'] and not m['set']:
                print(f'  aviso: {tid} sin set para {m["forma"]}')
            mv = (s.get('moves') or []) + [''] * 4
            st.append({'row_id': f'{tid}#{i}', 'team_id': tid, 'event': ev, 'tier': meta['tier'], 'date': dia,
                       'place': str(p['place']), 'player': p['name'], 'player_id': pid, 'pokemon': pokemon(m['forma']),
                       'forma': m['forma'], 'item': m['item'], 'ability': s.get('ability', ''),
                       'nature': s.get('nature', ''), 'move1': mv[0], 'move2': mv[1], 'move3': mv[2], 'move4': mv[3]})
    # win rates del campo: partidas (no juegos), con top cut y sin byes; 40 más usados
    cnt, W, L = collections.Counter(), collections.Counter(), collections.Counter()
    for names, w, l in campo:
        for n in names:
            cnt[n] += 1; W[n] += w; L[n] += l
    nt = len(campo)
    wr = [{'row_id': f'{ev}#{n}', 'event': ev, 'date': dia, 'teams': str(nt), 'pokemon': n,
           'usage': str(round(c / nt, 3)), 'wins': str(W[n]), 'losses': str(L[n]),
           'winrate': str(round(W[n] / (W[n] + L[n]), 4)) if W[n] + L[n] else '0'}
          for n, c in cnt.most_common(40)]
    return eq, st, wr


def comparar(eq, st, wr, ev):
    """Compara con las filas ya guardadas del evento, sin escribir nada."""
    for fn, nuevas, key in (('equipos.csv', eq, 'team_id'), ('sets.csv', st, 'row_id'),
                            ('winrates_vr.csv', wr, 'row_id')):
        _, rows = leer(D(fn))
        viejas = {r[key]: r for r in rows if r['event'] == ev}
        nv = {r[key]: r for r in nuevas}
        solo_v, solo_n = set(viejas) - set(nv), set(nv) - set(viejas)
        dif = [(k, c, viejas[k][c], nv[k][c]) for k in set(nv) & set(viejas) for c in nv[k] if viejas[k].get(c) != nv[k][c]]
        print(f'{fn}: {len(viejas)} guardadas, {len(nv)} nuevas · solo guardadas {len(solo_v)} · solo nuevas {len(solo_n)} · '
              f'celdas distintas {len(dif)}')
        for x in sorted(solo_v)[:5]: print('   solo guardada:', x)
        for x in sorted(solo_n)[:5]: print('   solo nueva:', x)
        for x in sorted(dif)[:12]: print('   ', x)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('slug', nargs='?', help='slug del VR en circuit.victoryroad.pro')
    ap.add_argument('--pokedata', help='id de pokedata (regional o internacional), p. ej. 1000088')
    ap.add_argument('--evento', help='nombre corto del evento (obligatorio con --pokedata), p. ej. LAIC')
    ap.add_argument('--limitless', help='id de un torneo de play.limitlesstcg.com (va a --reg mdl)')
    ap.add_argument('--tier', help='Internacional / Regional / VR Challenge (se deduce si se omite)')
    ap.add_argument('--top', type=int, default=32)
    ap.add_argument('--pastes', help='VR sin red: carpeta con <código>.txt o archivo con secciones "=== <código>"')
    ap.add_argument('--sin-sets', action='store_true')
    ap.add_argument('--refrescar', action='store_true', help='volver a bajar la fuente')
    ap.add_argument('--no-bajar', action='store_true', help='no bajar pastes faltantes del backend de vrpastes')
    ap.add_argument('--comparar', action='store_true', help='solo comparar con lo guardado, sin escribir')
    ap.add_argument('--anio', type=int, default=2026)
    a = ap.parse_args()
    if (bool(a.slug) + bool(a.pokedata) + bool(a.limitless)) != 1:
        ap.error('usa un slug de VR, --pokedata <id> o --limitless <id>')
    if a.limitless and REG != 'mdl':
        ap.error('los torneos de Limitless van aparte: agrega --reg mdl')
    if a.pokedata and not a.evento:
        ap.error('--pokedata necesita --evento')

    meta, top, campo, pt = desde_pokedata(a) if a.pokedata else desde_limitless(a) if a.limitless else desde_vr(a)
    evento, nombre = meta['evento'], meta['nombre']
    print(f'{nombre} → "{evento}" ({meta["tier"]}), {meta["dia"]}, {meta["att"]} jugadores, Top {len(top)}')
    _, AL = leer(D('jugadores_alias.csv'))
    eq, st, wr = filas(meta, top, campo, {r['alias']: r['nombre'] for r in AL})
    if a.comparar:
        comparar(eq, st, wr, evento)
        return

    # ---- escribir CSV (reemplaza las filas del evento) ----
    def reemplazar(fn, nuevas, col, val):
        cols, rows = leer(D(fn))
        rows = [r for r in rows if r[col] != val] + nuevas
        escribir(D(fn), cols, rows)
        return rows

    tipo, clave_t = ('pokedata', int(a.pokedata)) if a.pokedata else ('limitless', a.limitless) if a.limitless else ('vr', a.slug)
    if registrar_torneo(tipo, evento, clave_t, meta['dia']):
        print(f'registrado en data/{REG}/torneos.json')
    E = reemplazar('equipos.csv', eq, 'event', evento)
    S = reemplazar('sets.csv', st, 'event', evento)
    WR = reemplazar('winrates_vr.csv', wr, 'event', evento)
    if pt is not None:
        reemplazar('partidas_vr.csv', pt, 'evento', nombre)

    # familias
    SP = sets_por_equipo(S)
    fam = {e['team_id']: familia(e['mons'].split(' / '), SP.get(e['team_id'])) for e in eq}
    fcols, FO = leer(D('familia_override.csv'))
    FO = [r for r in FO if not r['team_id'].startswith(evento + '#')]
    FO += [{'team_id': t, 'familia': f, 'motivo': 'Árbol de familias'} for t, f in fam.items()]
    escribir(D('familia_override.csv'), fcols, FO)

    # variantes por vecinos más parecidos
    acols, AR = leer(D('arquetipos.csv'))
    AR = [r for r in AR if not r['team_id'].startswith(evento + '#')]
    ref = {r['team_id']: r for r in AR}
    mons_de = {e['team_id']: set(e['mons'].split(' / ')) for e in E}
    for e in eq:
        ms = mons_de[e['team_id']]
        sims = sorted(((len(ms & mons_de[t]), t) for t in ref if t in mons_de), reverse=True)[:3]
        top3 = [t for s, t in sims if s >= 5]
        if top3:
            v = collections.Counter(ref[t]['arquetipo'] for t in top3).most_common(1)[0][0]
            r0 = next(ref[t] for t in top3 if ref[t]['arquetipo'] == v)
            AR.append({'team_id': e['team_id'], 'familia': 'Otros', 'arquetipo': v, 'nucleo': r0['nucleo'], 'flex': r0['flex']})
        else:
            AR.append({'team_id': e['team_id'], 'familia': 'Otros', 'arquetipo': OTROS_ARQ, 'nucleo': '—', 'flex': '—'})
    escribir(D('arquetipos.csv'), acols, AR)

    # jugadores
    jcols, JG = leer(D('jugadores.csv'))
    nom = {r['player_id']: r['nombre'] for r in JG}
    var = collections.defaultdict(set)
    for e in E:
        var[e['player_id']].add(e['player'])
    n = collections.Counter(e['player_id'] for e in E)
    JG = [{'player_id': i, 'nombre': nom.get(i) or sorted(var[i])[0], 'variantes': ' | '.join(sorted(var[i])),
           'resultados': str(n[i])} for i in n]
    JG.sort(key=lambda r: (-int(r['resultados']), r['player_id']))
    escribir(D('jugadores.csv'), jcols, JG)

    # ---- JSON del sitio ----
    json_tabla(D('site', 'equipos.json'), list(E[0].keys()), E)
    json_tabla(D('site', 'winrates.json'), list(WR[0].keys()), WR)
    json_tabla(D('site', 'sets.json'), ['team_id', 'event', 'date', 'place', 'player', 'pokemon', 'forma', 'item',
                                        'ability', 'nature', 'move1', 'move2', 'move3', 'move4'], S)
    fo = {r['team_id']: r['familia'] for r in FO}
    json_tabla(D('site', 'arquetipos_eq.json'), ['team_id', 'arquetipo', 'nucleo', 'flex', 'variante'],
               [{'team_id': r['team_id'], 'arquetipo': fo[r['team_id']], 'nucleo': r['nucleo'], 'flex': r['flex'],
                 'variante': r['arquetipo']} for r in AR])
    with open(D('site', 'jugadores.json'), 'w', encoding='utf-8') as f:
        json.dump({r['player_id']: r['nombre'] for r in JG if '|' in r['variantes']}, f, ensure_ascii=False, separators=(',', ':'))

    # ---- resumen para verificar ----
    print(f'\nequipos {len(eq)} · sets {sum(1 for s in st if s["move1"])}/{len(st)} con movimientos · '
          f'win rates {len(wr)}' + (f' · partidas {len(pt)}' if pt is not None else ''))
    print('\nTop 8:')
    for e in eq[:8]:
        print(f"  {e['place']:>2}. {e['player']:<26} {fam[e['team_id']]:<30} {e['mons']}")
    print('\nFamilias en el Top 32:', dict(collections.Counter(fam.values()).most_common()))


if __name__ == '__main__':
    main()
