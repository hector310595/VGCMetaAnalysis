"""Meta temprano: cores que crecen, cores que mejor rinden, techs y combos con el compañero, del campo completo.

    python scripts/early.py --reg mdl        escribe data/mdl/site/early.json (lo corre limitless.py)
    python scripts/early.py --reg mdl --ver  muestra las primeras filas de cada tarjeta sin escribir

Usa todos los equipos con lista y sus partidas (campo.py: torneo_lim). Para cada grupo de equipos se cuenta:
  - equipos, jugadores distintos (un jugador con el mismo equipo en varios torneos cuenta una vez), Top 8, desde cuándo
  - win rate y "sobre lo esperado": (ganadas − esperadas) / partidas, con e = clamp(0.5 + (mi − mo)/2, 0.05, 0.95)
    (el mismo modelo de los cruces: descuenta el nivel de cada jugador con su récord sin esa partida)
  - p: probabilidad de que la diferencia sea azar (z = residuo / √Σe(1−e), dos colas); "clara" si p < 0.05

Tarjetas:
  - suben: parejas y tríos (15+ equipos, 8+ jugadores, juntos 1.2× más de lo que tocaría por azar) cuya parte del campo
    cambia entre la primera y la segunda mitad de las fechas; p de la prueba de dos proporciones.
  - rinden: parejas y tríos con 30+ equipos y 15+ jugadores, por puntos sobre lo esperado.
  - techs: opción (movimiento, objeto o habilidad) que lleva menos del 15% de una forma (30+ equipos), en 5+ jugadores,
    comparada con el resto de esa forma.
  - combos: ataque de un Pokémon que puede golpear al compañero (según su alcance en Showdown: `allAdjacent` golpea a
    todos los de al lado; `normal`/`any` se puede apuntar al compañero; `allAdjacentFoes` nunca lo toca) y cuyo tipo o
    categoría activa lo que lleva el compañero (absorbe, se potencia, es inmune o Weakness Policy por súper eficaz),
    o un ataque que depende del terreno o clima que pone el compañero. Si el compañero lleva megapiedra cuenta la
    habilidad de la mega (data/megas.json). Solo combos de 3+ jugadores donde el ataque va al menos el doble de veces con ese compañero que sin él (y
    sin él lo lleva menos de la mitad). La inmunidad (tipo, Levitate, Air Balloon) solo cuenta en ataques en área.

Movimientos y tipos salen de Showdown (data/fuentes/showdown.json; --refrescar lo vuelve a bajar).
"""
import collections, itertools, json, math, os, re, sys, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import campo  # noqa: E402  (también lee --reg)
from reg import REG, D, R  # noqa: E402

SD = 'https://play.pokemonshowdown.com/data/'
TIPOS = ['Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug',
         'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy']
# tabla de tipos: ataque -> {defensa: multiplicador} (solo lo que no es ×1)
_T = {
    'Normal': {'Rock': .5, 'Ghost': 0, 'Steel': .5},
    'Fire': {'Fire': .5, 'Water': .5, 'Grass': 2, 'Ice': 2, 'Bug': 2, 'Rock': .5, 'Dragon': .5, 'Steel': 2},
    'Water': {'Fire': 2, 'Water': .5, 'Grass': .5, 'Ground': 2, 'Rock': 2, 'Dragon': .5},
    'Electric': {'Water': 2, 'Electric': .5, 'Grass': .5, 'Ground': 0, 'Flying': 2, 'Dragon': .5},
    'Grass': {'Fire': .5, 'Water': 2, 'Grass': .5, 'Poison': .5, 'Ground': 2, 'Flying': .5, 'Bug': .5, 'Rock': 2, 'Dragon': .5, 'Steel': .5},
    'Ice': {'Fire': .5, 'Water': .5, 'Grass': 2, 'Ice': .5, 'Ground': 2, 'Flying': 2, 'Dragon': 2, 'Steel': .5},
    'Fighting': {'Normal': 2, 'Ice': 2, 'Poison': .5, 'Flying': .5, 'Psychic': .5, 'Bug': .5, 'Rock': 2, 'Ghost': 0, 'Dark': 2, 'Steel': 2, 'Fairy': .5},
    'Poison': {'Grass': 2, 'Poison': .5, 'Ground': .5, 'Rock': .5, 'Ghost': .5, 'Steel': 0, 'Fairy': 2},
    'Ground': {'Fire': 2, 'Electric': 2, 'Grass': .5, 'Poison': 2, 'Flying': 0, 'Bug': .5, 'Rock': 2, 'Steel': 2},
    'Flying': {'Electric': .5, 'Grass': 2, 'Fighting': 2, 'Bug': 2, 'Rock': .5, 'Steel': .5},
    'Psychic': {'Fighting': 2, 'Poison': 2, 'Psychic': .5, 'Dark': 0, 'Steel': .5},
    'Bug': {'Fire': .5, 'Grass': 2, 'Fighting': .5, 'Poison': .5, 'Flying': .5, 'Psychic': 2, 'Ghost': .5, 'Dark': 2, 'Steel': .5, 'Fairy': .5},
    'Rock': {'Fire': 2, 'Ice': 2, 'Fighting': .5, 'Ground': .5, 'Flying': 2, 'Bug': 2, 'Steel': .5},
    'Ghost': {'Normal': 0, 'Psychic': 2, 'Ghost': 2, 'Dark': .5},
    'Dragon': {'Dragon': 2, 'Steel': .5, 'Fairy': 0},
    'Dark': {'Fighting': .5, 'Psychic': 2, 'Ghost': 2, 'Dark': .5, 'Fairy': .5},
    'Steel': {'Fire': .5, 'Water': .5, 'Electric': .5, 'Ice': 2, 'Rock': 2, 'Steel': .5, 'Fairy': 2},
    'Fairy': {'Fire': .5, 'Fighting': 2, 'Poison': .5, 'Dragon': 2, 'Dark': 2, 'Steel': .5},
}
# habilidad del compañero que se activa con un tipo: (tipo, efecto)
ABSORBE = {'Water Absorb': 'Water', 'Storm Drain': 'Water', 'Dry Skin': 'Water', 'Volt Absorb': 'Electric',
           'Lightning Rod': 'Electric', 'Motor Drive': 'Electric', 'Flash Fire': 'Fire', 'Well-Baked Body': 'Fire',
           'Sap Sipper': 'Grass', 'Earth Eater': 'Ground'}  # Levitate no gana nada: solo cuenta como inmunidad en área
POTENCIA = {'Justified': {'Dark'}, 'Steam Engine': {'Fire', 'Water'}, 'Thermal Exchange': {'Fire'},
            'Rattled': {'Bug', 'Ghost', 'Dark'}}
# ataque que depende del terreno o clima: habilidades del compañero que lo ponen
CAMPO = {'Rising Voltage': ('Electric Surge', 'Hadron Engine'), 'Expanding Force': ('Psychic Surge',),
         'Grassy Glide': ('Grassy Surge',), 'Misty Explosion': ('Misty Surge',),
         'Terrain Pulse': ('Electric Surge', 'Hadron Engine', 'Psychic Surge', 'Grassy Surge', 'Misty Surge'),
         'Solar Beam': ('Drought', 'Orichalcum Pulse'), 'Solar Blade': ('Drought', 'Orichalcum Pulse'),
         'Weather Ball': ('Drought', 'Drizzle', 'Sand Stream', 'Snow Warning'), 'Hurricane': ('Drizzle',),
         'Thunder': ('Drizzle',), 'Electro Shot': ('Drizzle',), 'Blizzard': ('Snow Warning',)}
GOLPEA_ALIADO = {'allAdjacent', 'normal', 'any', 'adjacentAllyOrSelf', 'adjacentAlly'}


def sid(s):
    return re.sub(r'[^a-z0-9]', '', (s or '').lower())


def showdown(refrescar=False):
    ruta = D('fuentes', 'showdown.json')
    if os.path.exists(ruta) and not refrescar:
        return json.load(open(ruta, encoding='utf-8'))
    bajar = lambda f: json.load(urllib.request.urlopen(urllib.request.Request(SD + f, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60))
    mv, dex = bajar('moves.json'), bajar('pokedex.json')
    out = {'moves': {k: [v['name'], v['type'], v['category'], v.get('target', ''), v.get('basePower', 0)] for k, v in mv.items() if 'type' in v},
           'tipos': {k: v['types'] for k, v in dex.items() if 'types' in v}}
    json.dump(out, open(ruta, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    return out


def efect(ataque, tipos):
    m = 1.0
    for t in tipos:
        m *= _T.get(ataque, {}).get(t, 1)
    return m


def prueba(ws, es, vs, gs):
    """Sobre lo esperado (puntos por partida) y p de dos colas."""
    if not gs:
        return 0.0, 1.0
    z = (ws - es) / math.sqrt(vs) if vs > 0 else 0
    return (ws - es) / gs, math.erfc(abs(z) / math.sqrt(2))


def p_dif(a, b):
    """p de la diferencia de 'sobre lo esperado' entre dos grupos [w, e, v, g]."""
    if not a[3] or not b[3]:
        return 1.0
    d = (a[0] - a[1]) / a[3] - (b[0] - b[1]) / b[3]
    se = math.sqrt(a[2] / a[3] ** 2 + b[2] / b[3] ** 2)
    return math.erfc(abs(d / se) / math.sqrt(2)) if se > 0 else 1.0


def p_prop(x1, n1, x2, n2):
    p = (x1 + x2) / (n1 + n2)
    se = math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2)) if 0 < p < 1 else 0
    return math.erfc(abs(x2 / n2 - x1 / n1) / se / math.sqrt(2)) if se else 1.0


def equipos():
    """Un registro por equipo del campo con lista completa: formas, sets, jugador, fecha, puesto y sus partidas."""
    megas = json.load(open(os.path.join(R, 'data', 'megas.json'), encoding='utf-8'))
    out = []
    for ev, tid in campo.LIM.items():
        t = campo.torneo_lim(ev, tid)
        P, W, N = t['P'], t['W'], t['N']
        res = collections.defaultdict(lambda: [0, 0.0, 0.0, 0])  # w, e, var, g
        for k, o, win, _ in t['partidas']:
            e = campo.esperada(W[k], N[k], W[o], N[o], win)
            x = res[k]; x[0] += win; x[1] += e; x[2] += e * (1 - e); x[3] += 1
        for k, ms in enumerate(t['ms']):
            if not ms or len(ms) < 6:
                continue
            mons = []
            for m in ms:
                f = m['mega'] or m['forma']
                mons.append({'f': f, 'item': m['item'], 'hab': megas.get(m['mega']) or m['set']['ability'],
                             'pre': m['set']['ability'], 'moves': m['set']['moves']})
            out.append({'ev': ev, 'fecha': t['date'], 'jug': P[k]['player'], 'top8': k < 8, 'mons': mons, 'r': list(res[k])})
    return out


def grupo(E, idx):
    """Estadística de un grupo de equipos (índices de E)."""
    w = sum(E[i]['r'][0] for i in idx); e = sum(E[i]['r'][1] for i in idx)
    v = sum(E[i]['r'][2] for i in idx); g = sum(E[i]['r'][3] for i in idx)
    pts, p = prueba(w, e, v, g)
    jug = {E[i]['jug'] for i in idx}
    return {'n': len(idx), 'jug': len(jug), 'g': g, 'wr': round(w / g, 3) if g else None, 'pts': round(100 * pts, 1),
            'p': round(p, 4), 'top8': sum(1 for i in idx if E[i]['top8']), 'desde': min(E[i]['fecha'] for i in idx),
            'R': [w, e, v, g]}


def limpiar(x):
    x = dict(x)
    x.pop('R', None)
    return x


def main():
    ver = '--ver' in sys.argv
    SDN = showdown('--refrescar' in sys.argv)
    MV = {k: v for k, v in SDN['moves'].items()}
    E = equipos()
    n = len(E)
    fechas = sorted({x['fecha'] for x in E})
    mitad = fechas[len(fechas) // 2]
    ia = [i for i, x in enumerate(E) if x['fecha'] < mitad]
    ib = [i for i, x in enumerate(E) if x['fecha'] >= mitad]
    formas = [sorted({m['f'] for m in x['mons']}) for x in E]
    c1 = collections.Counter(f for fs in formas for f in fs)

    # ---------- cores (parejas y tríos) ----------
    con = collections.defaultdict(list)
    for i, fs in enumerate(formas):
        for k in (2, 3):
            for c in itertools.combinations(fs, k):
                con[c].append(i)
    suben, rinden = [], []
    for c, idx in con.items():
        if len(idx) < 15:
            continue
        lift = len(idx) / n / math.prod(c1[f] / n for f in c)
        G = grupo(E, idx)
        if G['jug'] < 8 or lift < 1.2:
            continue
        sa = set(ia); xa = sum(1 for i in idx if i in sa); xb = len(idx) - xa
        fila = {'mons': list(c), **G, 'lift': round(lift, 2), 'antes': round(xa / len(ia), 4), 'ahora': round(xb / len(ib), 4),
                'p_cambio': round(p_prop(xa, len(ia), xb, len(ib)), 4)}
        suben.append(fila)
        if len(idx) >= 30 and G['jug'] >= 15:
            rinden.append(fila)
    suben.sort(key=lambda r: -(r['ahora'] - r['antes']))
    rinden.sort(key=lambda r: -r['pts'])

    # ---------- techs ----------
    porf = collections.defaultdict(list)  # forma -> [(i, mon)]
    for i, x in enumerate(E):
        for m in x['mons']:
            porf[m['f']].append((i, m))
    techs = []
    for f, L in porf.items():
        if len(L) < 30:
            continue
        ops = collections.defaultdict(list)
        for i, m in L:
            vist = set()
            hab = [] if '-Mega' in f else [('Habilidad', m['pre'])]  # en las megas la lista trae la de antes de megaevolucionar
            for cat, v in [('Objeto', m['item'])] + hab + [('Movimiento', (MV.get(sid(x)) or [x])[0]) for x in m['moves']]:
                if v and (cat, v) not in vist:
                    vist.add((cat, v)); ops[(cat, v)].append(i)
        todos = [i for i, _ in L]
        for (cat, v), idx in ops.items():
            if len(idx) / len(L) >= 0.15:
                continue
            G = grupo(E, idx)
            if G['jug'] < 5:
                continue
            resto = grupo(E, [i for i in todos if i not in set(idx)])
            techs.append({'forma': f, 'cat': cat, 'opcion': v, **G, 'uso': round(len(idx) / len(L), 4), 'nforma': len(L),
                          'pts_resto': resto['pts'], 'dif': round(G['pts'] - resto['pts'], 1), 'p_dif': round(p_dif(G['R'], resto['R']), 4)})
    techs.sort(key=lambda r: -r['dif'])

    # ---------- combos con el compañero ----------
    combos = collections.defaultdict(list)  # (atacante, ataque, compañero, mecanismo) -> equipos
    tiene_mov = collections.defaultdict(set)  # (forma, ataque) -> equipos
    tiene_comp = collections.defaultdict(set)  # (forma, compañero, mecanismo) -> equipos (con ese compañero así)
    for i, x in enumerate(E):
        for a in x['mons']:
            movs = {(MV.get(sid(mv)) or [mv])[0]: MV.get(sid(mv)) for mv in a['moves']}
            for nombre, d in movs.items():
                tiene_mov[(a['f'], nombre)].add(i)
            for b in x['mons']:
                if b is a:
                    continue
                tb = SDN['tipos'].get(sid(b['f'])) or SDN['tipos'].get(sid(b['f'].split('-Mega')[0])) or []
                for nombre, d in movs.items():
                    if not d:
                        continue
                    _, tipo, cat, alc, bp = d
                    area = alc == 'allAdjacent'
                    mec = []
                    if nombre in CAMPO and b['hab'] in CAMPO[nombre] and a['hab'] not in CAMPO[nombre]:
                        mec.append('terreno o clima de ' + b['hab'])
                    elif alc in GOLPEA_ALIADO and cat != 'Status':
                        # golpe al compañero a propósito: en área con cualquier poder; a un objetivo, solo ataques débiles
                        suave = area or bp <= 60
                        if ABSORBE.get(b['hab']) == tipo:
                            mec.append(b['hab'])
                        if suave and tipo in POTENCIA.get(b['hab'], ()):
                            mec.append(b['hab'])
                        if suave and b['item'] == 'Weakness Policy' and efect(tipo, tb) > 1:
                            mec.append('Weakness Policy')
                        if suave and b['hab'] == 'Weak Armor' and cat == 'Physical':
                            mec.append('Weak Armor')
                        if suave and b['hab'] == 'Stamina':
                            mec.append('Stamina')
                        if area and (efect(tipo, tb) == 0 or (tipo == 'Ground' and (b['item'] == 'Air Balloon' or b['hab'] == 'Levitate'))):
                            mec.append('inmune (' + ('tipo ' + '/'.join(tb) if efect(tipo, tb) == 0 else
                                                     'Levitate' if b['hab'] == 'Levitate' else 'Air Balloon') + ')')
                    mec = ' + '.join(mec)
                    if mec:
                        combos[(a['f'], nombre, b['f'], mec)].append(i)
                        tiene_comp[(a['f'], b['f'], mec)].add(i)
    comb = []
    for (fa, mv, fb, mec), idx in combos.items():
        idx = sorted(set(idx))
        G = grupo(E, idx)
        if G['jug'] < 3:
            continue
        conb = tiene_comp[(fa, fb, mec)]
        conm = tiene_mov[(fa, mv)]
        na = len(porf[fa])
        p_con = len(idx) / len(conb)
        p_sin = (len(conm) - len(idx)) / max(1, na - len(conb))
        if p_con < 2 * p_sin or p_sin >= 0.5:
            continue  # el ataque no va claramente más con ese compañero: no es un combo
        comb.append({'atacante': fa, 'ataque': mv, 'tipo': MV[sid(mv)][1], 'alcance': MV[sid(mv)][3], 'comp': fb, 'mec': mec,
                     **G, 'con': round(p_con, 3), 'sin': round(p_sin, 3)})
    comb.sort(key=lambda r: (-r['jug'], -r['pts']))

    out = {'equipos': n, 'jugadores': len({x['jug'] for x in E}), 'torneos': len(campo.LIM), 'desde': fechas[0], 'hasta': fechas[-1],
           'mitad': mitad, 'na': len(ia), 'nb': len(ib),
           'suben': [limpiar(r) for r in suben[:40]], 'rinden': [limpiar(r) for r in rinden[:40]],
           'techs': [limpiar(r) for r in techs if r['dif'] > 0][:60], 'combos': [limpiar(r) for r in comb[:60]]}
    if ver:
        for k in ('suben', 'rinden', 'techs', 'combos'):
            print('\n==', k)
            for r in out[k][:12]:
                print({x: r[x] for x in r if x not in ('desde',)})
        return
    json.dump(out, open(D('site', 'early.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f"early.json: {n} equipos · {len(out['suben'])} cores que cambian · {len(out['rinden'])} que rinden · "
          f"{len(out['techs'])} techs · {len(out['combos'])} combos")


if __name__ == '__main__':
    main()
