"""Campo completo de los torneos de pokedata (y de Limitless en `--reg mdl`): familias, cruces, conversión y brackets.

    python3 scripts/campo.py              escribe data/site/matchups.json, data/site/ff.json y los CSV del campo
                                          (matchups_familias, familias_por_torneo, corte_final, opciones_campo_regionales)
    python3 scripts/campo.py --comparar   compara con data/site/matchups.json sin escribir
    python3 scripts/campo.py --crudo      cruza nombre|país sin normalizar espacios (como el pipeline viejo)

Torneos: data/<reg>/torneos.json (los registra agregar_torneo.py). Las fuentes se bajan una vez a data/fuentes/pokedata-<id>.json.

Modelo (CLAUDE.md):
  - cada equipo del campo cae en una familia con el árbol de scripts/familias.py ("Otros" fuera de las familias)
  - partidas: todas las rondas con rival (sin byes), con top cut
  - esperadas por partida: e = clamp(0.5 + (mi − mo)/2, 0.05, 0.95), mi = (w − win + 1)/(n − 1 + 2),
    con w/n contados de las rondas del jugador (byes incluidos) sin esa partida
  - ev[torneo].fam[f] = [equipos, Top 32, Top 8, ganadas, partidas, esperadas] contra otras familias
  - m = cruces familia × rival del campo completo; m2 = partidas (de cualquier ronda) entre jugadores que llegaron al día 2
  - conv: equipos en Top 32/8 frente a lo esperado por uso (equipos / inscritos × 32)
  - homónimos (mismo nombre y país) quedan fuera: no se puede saber qué lista es de cada uno
  - br: solo desde octavos (ronda 0)
"""
import collections, csv, json, math, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import agregar_torneo as A  # noqa: E402
from familias import familia, base, ORDEN  # noqa: E402

D = A.D
# Torneos de la regulación activa, en orden de fecha (data/<reg>/torneos.json; agregar_torneo.py los registra):
#   TORNEOS: nombre corto -> id de pokedata · VR: nombre corto -> slug · ESM: nombre corto -> (slug, fecha del domingo)
_T = A.leer_torneos()
TORNEOS = {n: i for n, i, _ in _T['pokedata']}
VR = {n: s for n, s, _ in _T['vr']}
ESM = {n: (s, d) for n, s, d in _T['esm']}
LIM = {n: i for n, i, _ in _T.get('limitless', [])}


def cargar_esm(slug_t, refrescar=False):
    """Página del torneo de ESM guardada en data/fuentes/<slug>.json (circuito con {ids, j, h})."""
    import re
    p = D('fuentes', f'{slug_t}.json')
    if os.path.exists(p) and not refrescar:
        return json.load(open(p, encoding='utf-8'))
    h = A.bajar('https://esm.victoryroad.pro/torneo/' + slug_t)
    js = next(m.group(1) for m in re.finditer(r'<script[^>]*>(.*?)</script>', h, re.S)
              if m.group(1).lstrip().startswith('{"ids"'))
    f = {'circuito': json.loads(js), 'titulo': re.search(r'<title>(.*?)</title>', h).group(1).strip()}
    A.guardar_fuente(p, f)
    return f


RONDAS = {-1: 'Dieciseisavos', 0: 'Octavos', 1: 'Cuartos', 2: 'Semifinales', 3: 'Final'}


def fam_equipo(tl):
    ms = A.mons_pd(tl)
    megas = [m['mega'] for m in ms if m['mega']]
    mons = megas + [A.pokemon(m['forma']) for m in ms if not m['mega']]
    f = familia(mons, {base(m['forma']): m['set'] for m in ms})
    return 'Otros' if f.startswith('Otros') else f


def esperada(wa, na, wb, nb, win):
    mi = (wa - win + 1) / (na - 1 + 2)
    mo = (wb - (1 - win) + 1) / (nb - 1 + 2)
    return min(0.95, max(0.05, 0.5 + (mi - mo) / 2))


def torneo(ev, pid):
    F = A.cargar_pokedata(pid)
    T, P = F['torneo'], F['jugadores']
    L = A.listas_por_jugador(F, avisar=False)
    byi = {p['i']: k for k, p in enumerate(P)}
    rep = collections.Counter(A.nk(p['n'], p['c']) for p in P)  # homónimos: no se sabe qué lista es de quién
    fam = [fam_equipo(L[A.nk(p['n'], p['c'])]) if A.nk(p['n'], p['c']) in L and rep[A.nk(p['n'], p['c'])] == 1
           else None for p in P]
    # récord según las rondas (byes cuentan como victoria); el campo `s` a veces no cuadra con las rondas
    W = [sum(1 for r in p['r'] if r[1] == 3) for p in P]
    N = [len(p['r']) for p in P]
    d1, d12 = T['day1'], T['day1'] + T['day2']
    dia2 = {k for k, p in enumerate(P) if len(p['r']) > d1}
    partidas = []  # (k, rival, win, ronda)
    for k, p in enumerate(P):
        for j, r in enumerate(p['r']):
            if r[0] is None or r[0] < 0:
                continue
            partidas.append((k, byi[r[0]], 1 if r[1] == 3 else 0, j))
    # bracket del top cut: [ronda (3 = final), puesto ganador, puesto perdedor]
    tc_rondas = max((len(p['r']) - d12 for p in P), default=0)
    br = []
    for k, o, win, j in partidas:
        if j >= d12 and win and 3 - (tc_rondas - 1 - (j - d12)) >= 0:
            br.append([3 - (tc_rondas - 1 - (j - d12)), k + 1, o + 1])
    br.sort(key=lambda x: (x[1], x[0]))
    return {'ev': ev, 'T': T, 'P': P, 'fam': fam, 'W': W, 'N': N, 'd1': d1, 'dia2': dia2,
            'partidas': partidas, 'br': br, 'date': A.fecha_pd(T['date'])}


def torneo_lim(ev, tid):
    """Torneo de Limitless con la misma forma que torneo(): jugadores por puesto, rondas suizas + top cut.
    Sin día 2: dia2 queda vacío (no hay vista "solo día 2"). Empates y byes no son partidas."""
    F = A.cargar_limitless(tid)
    P = sorted(F['jugadores'], key=lambda p: (p.get('placing') or 10**6, -p['record']['wins'], p['record']['losses']))
    k_de = {p['player']: k for k, p in enumerate(P)}
    hab = {(m.get('ability') or '').strip() for p in P for m in (p.get('decklist') or [])} - {''}
    ms = [A.mons_lim(p.get('decklist'), hab) or None for p in P]

    def fam_de(x):
        if not x:
            return None
        megas = [m['mega'] for m in x if m['mega']]
        f = familia(megas + [A.pokemon(m['forma']) for m in x if not m['mega']], {base(m['forma']): m['set'] for m in x})
        return 'Otros' if f.startswith('Otros') else f
    fam = [fam_de(x) for x in ms]
    W, N = [0] * len(P), [0] * len(P)
    partidas, tc = [], collections.defaultdict(list)
    for r in F['rondas']:
        u1, u2, g = r.get('player1'), r.get('player2'), r.get('winner')
        if u1 not in k_de:
            continue
        a = k_de[u1]
        if not u2:  # bye
            W[a] += 1; N[a] += 1
            continue
        if u2 not in k_de or g in (None, 0, -1):
            continue
        b = k_de[u2]
        wa = 1 if g == u1 else 0
        N[a] += 1; N[b] += 1; W[a] += wa; W[b] += 1 - wa
        j = r.get('round', 0)
        partidas += [(a, b, wa, j), (b, a, 1 - wa, j)]
        if r.get('phase', 1) > 1:
            # etapa: T2 = final (3), T4 = semis (2), T8 = cuartos (1), T16 = octavos (0). Viene en `match`
            # ("T8-3") o, si no, sale de cuántos cruces tiene la ronda (byes incluidos)
            mt = re.match(r'T(\d+)', r.get('match') or '')
            etapa = 3 - (int(mt.group(1)).bit_length() - 2) if mt else ('r', j)
            tc[etapa].append((a, b) if wa else (b, a))
    por_ronda = collections.Counter(r.get('round') for r in F['rondas'] if r.get('phase', 1) > 1)
    for x in [x for x in tc if isinstance(x, tuple)]:
        tc[3 - (por_ronda[x[1]].bit_length() - 1)] += tc.pop(x)
    br = sorted([[x, w + 1, l + 1] for x, ps in tc.items() if x >= 0 for w, l in ps], key=lambda x: (x[1], x[0]))
    return {'ev': ev, 'T': F['torneo'], 'P': P, 'fam': fam, 'W': W, 'N': N, 'd1': 0, 'dia2': set(),
            'partidas': partidas, 'br': br, 'date': F['torneo']['date'][:10], 'ms': ms}


def calcular(eventos):
    arq = ['Otros'] + ORDEN
    m = collections.defaultdict(lambda: [0, 0, 0.0])
    m2 = collections.defaultdict(lambda: [0, 0, 0.0])
    cnt, t32, t8, e32, e8 = (collections.Counter() for _ in range(5))
    ev_out, br_out = {}, {}
    mn = m2n_p = 0
    m2n_j = 0
    for t in eventos:
        fam, P, W, N = t['fam'], t['P'], t['W'], t['N']
        con = [k for k, f in enumerate(fam) if f]
        c = collections.Counter(fam[k] for k in con)
        c32 = collections.Counter(fam[k] for k in con if k < 32)
        c8 = collections.Counter(fam[k] for k in con if k < 8)
        fe = collections.defaultdict(lambda: [0, 0, 0.0])
        for k, o, win, j in t['partidas']:
            a, b = fam[k], fam[o]
            if a is None or b is None:
                continue
            e = esperada(W[k], N[k], W[o], N[o], win)
            x = m[(a, b)]; x[0] += 1; x[1] += win; x[2] += e
            mn += 1
            if k in t['dia2'] and o in t['dia2']:
                y = m2[(a, b)]; y[0] += 1; y[1] += win; y[2] += e
                m2n_p += 1
            if a != b:
                z = fe[a]; z[0] += win; z[1] += 1; z[2] += e
        m2n_j += len(t['dia2'])
        for f in c:
            cnt[f] += c[f]; t32[f] += c32[f]; t8[f] += c8[f]
            e32[f] += c[f] / len(P) * 32; e8[f] += c[f] / len(P) * 8
        ev_out[t['ev']] = {'n': len(P), 'date': t['date'],
                           'fam': {f: [c[f], c32[f], c8[f], fe[f][0], fe[f][1], round(fe[f][2], 1)]
                                   for f in sorted(c, key=lambda f: (-c32[f], -c8[f], -c[f]))}}
        br_out[t['ev']] = t['br']
    fila = lambda d, a, b: [a, b, d[(a, b)][0], d[(a, b)][1], round(d[(a, b)][2], 2), 0, 0]
    return {'arq': arq, 'cnt': dict(cnt),
            'm': [fila(m, a, b) for a in arq for b in arq],
            'm2': [fila(m2, a, b) for a in arq for b in arq],
            'conv': {f: {'field': cnt[f], 't32': t32[f], 't8': t8[f], 'e32': round(e32[f], 2), 'e8': round(e8[f], 2)}
                     for f in cnt},
            'ev': ev_out, 'br': br_out, '_gsub': True, '_tree': True,
            'm2n': {'partidas': m2n_p // 2, 'jugadores': m2n_j, 'torneos': len(eventos)},
            'mn': {'partidas': mn // 2, 'torneos': len(eventos)}}


def _h(ps):
    return -sum(p * math.log(p) for p in ps if p > 0)


def opciones(eventos):
    """ff.json: por forma, equipos y récord de quienes llevan cada opción, y variantes (roles).

    - equipos del campo con lista (como en los cruces); récord = partidas contra rivales (sin byes)
    - forma = mega o nombre sin formas estéticas; solo formas con ≥ 25 equipos
    - opciones: movimiento, objeto, naturaleza y habilidad presentes en ≥ 4% y ≥ 8 equipos de la forma
    - variantes: hasta dos dimensiones (naturaleza o llevar un movimiento presente en 10–90%), por entropía,
      saltando la que casi no separa más; grupos con ≥ 8% de la forma (máx. 4), con compañeros y familias
    """
    T = collections.defaultdict(list)
    for t in eventos:
        if 'ms' in t:  # Limitless: listas ya leídas; récord contra rivales desde las partidas
            L = None
            wl = collections.Counter((k, win) for k, _, win, _ in t['partidas'])
        else:
            F = A.cargar_pokedata(TORNEOS[t['ev']])
            L = A.listas_por_jugador(F, avisar=False)
        for k, p in enumerate(t['P']):
            if t['fam'][k] is None:
                continue
            if L is None:
                ms, w, l = t['ms'][k], wl[(k, 1)], wl[(k, 0)]
            else:
                ms = A.mons_pd(L[A.nk(p['n'], p['c'])])
                w = sum(1 for r in p['r'] if r[0] is not None and r[0] >= 0 and r[1] == 3)
                l = sum(1 for r in p['r'] if r[0] is not None and r[0] >= 0 and r[1] != 3)
            nombres = [m['mega'] or A.pokemon(m['forma']) for m in ms]
            for m, nm in zip(ms, nombres):
                T[nm].append({'set': m['set'], 'item': m['item'], 'w': w, 'l': l, 'fam': t['fam'][k],
                              'part': [A.pokemon(x['forma']) for x in ms if x is not m]})
    val = lambda x, d: x['set']['nature'] if d['t'] == 'N' else ('1' if d['v'] in x['set']['moves'] else '0')
    hj = lambda xs, ds: _h([c / len(xs) for c in collections.Counter(tuple(val(x, d) for d in ds) for x in xs).values()])
    out = {}
    for f, xs in sorted(T.items(), key=lambda z: -len(z[1])):
        n = len(xs)
        if n < 25:
            continue
        W, L_ = sum(x['w'] for x in xs), sum(x['l'] for x in xs)
        c, cw, cl = collections.Counter(), collections.Counter(), collections.Counter()
        for x in xs:
            for o in [('m', v) for v in set(x['set']['moves'])] + [('i', x['item']), ('n', x['set']['nature']),
                                                                   ('a', x['set']['ability'])]:
                if o[1]:
                    c[o] += 1; cw[o] += x['w']; cl[o] += x['l']
        opts = [[t, v, k, cw[(t, v)], cl[(t, v)]] for (t, v), k in c.most_common() if k / n >= 0.04 and k >= 8]
        mv = collections.Counter(v for x in xs for v in set(x['set']['moves']))
        cands = [{'t': 'N'}] + [{'t': 'M', 'v': v} for v, k in mv.items() if 0.1 <= k / n <= 0.9]
        cands.sort(key=lambda d: -hj(xs, [d]))
        dims = []
        for d in cands:
            if len(dims) == 2:
                break
            if hj(xs, dims + [d]) - hj(xs, dims) >= 0.02:
                dims.append(d)
        groups = []
        if dims:
            G = collections.defaultdict(list)
            for x in xs:
                G[tuple(val(x, d) for d in dims)].append(x)
            for vals, g in sorted(G.items(), key=lambda z: -len(z[1]))[:4]:
                if len(g) / n < 0.08:
                    continue
                pc = collections.Counter(y for x in g for y in set(x['part']))
                fc = collections.Counter(x['fam'] for x in g if x['fam'] != 'Otros')
                groups.append({'vals': list(vals), 'n': len(g), 'W': sum(x['w'] for x in g), 'L': sum(x['l'] for x in g),
                               'part': [[y, round(100 * k / len(g))] for y, k in pc.most_common(4)],
                               'fam': [[y, round(100 * k / len(g))] for y, k in fc.most_common(2) if k / len(g) >= 0.05]})
        out[f] = {'n': n, 'W': W, 'L': L_, 'opts': opts, 'roles': {'dims': dims, 'groups': groups} if groups else None}
    return out


def csvs(nuevo, ff):
    """CSV publicados que salen del campo."""
    def w(nombre, cab, filas):
        with open(D(nombre), 'w', encoding='utf-8', newline='') as f:
            cw = csv.writer(f)
            cw.writerow(cab)
            cw.writerows(filas)
    w('matchups_familias.csv', ['familia', 'rival', 'partidas', 'ganadas', 'esperadas', 'juegos_ganados', 'juegos_perdidos'],
      [r for r in nuevo['m'] if r[0] != 'Otros' and r[1] != 'Otros'])
    w('familias_por_torneo.csv', ['torneo', 'fecha', 'inscritos', 'familia', 'equipos', 'top32', 'top8', 'ganadas', 'partidas', 'esperadas'],
      [[ev, o['date'], o['n'], f, *v] for ev, o in nuevo['ev'].items() for f, v in o['fam'].items()])
    w('corte_final.csv', ['torneo', 'ronda', 'ganador_puesto', 'perdedor_puesto'],
      [[ev, RONDAS[r], a, b] for ev, br in nuevo['br'].items() for r, a, b in br])
    tipo = {'m': 'movimiento', 'i': 'objeto', 'n': 'naturaleza', 'a': 'habilidad'}
    w('opciones_campo_regionales.csv', ['forma', 'equipos_forma', 'ganadas_forma', 'perdidas_forma', 'tipo', 'opcion', 'equipos', 'ganadas', 'perdidas'],
      [[f, o['n'], o['W'], o['L'], tipo[t], v, k, a, b] for f, o in ff.items() for t, v, k, a, b in o['opts']])


def comparar(nuevo, viejo):
    for k in viejo:
        a, b = nuevo.get(k), viejo[k]
        if k in ('m', 'm2'):
            da = {(r[0], r[1]): r[2:] for r in a}; db = {(r[0], r[1]): r[2:] for r in b}
            dif = [(x, db[x], da.get(x)) for x in db if da.get(x) != db[x]]
            print(f'{k}: {len(db)} celdas, {len(dif)} distintas')
            for x in dif[:6]: print('   ', x)
        elif k == 'ev':
            for e in b:
                if e not in a: print(f'ev {e}: falta'); continue
                dif = [(f, b[e]['fam'][f], a[e]['fam'].get(f)) for f in b[e]['fam'] if a[e]['fam'].get(f) != b[e]['fam'][f]]
                print(f'ev {e}: n {b[e]["n"]}/{a[e]["n"]}, {len(dif)} familias distintas', dif[:3])
        elif k == 'br':
            for e in b:
                print(f'br {e}:', 'igual' if a.get(e) == b[e] else f'distinto {b[e][:4]} / {(a.get(e) or [])[:4]}')
        elif k == 'conv':
            dif = [(f, b[f], a.get(f)) for f in b if a.get(f) != b[f]]
            print(f'conv: {len(dif)} distintas', dif[:3])
        else:
            print(f'{k}:', 'igual' if a == b else f'{b} / {a}')


def main():
    if '--crudo' in sys.argv:
        A.nk = lambda n, c: (n, c)
    eventos = [torneo(ev, pid) for ev, pid in TORNEOS.items()] + [torneo_lim(ev, tid) for ev, tid in LIM.items()]
    if not eventos:
        sys.exit('no hay torneos con campo completo en esta regulación')
    nuevo = calcular(eventos)
    if not nuevo['m2n']['partidas']:  # sin día 2 (Limitless): no hay vista "solo día 2"
        del nuevo['m2'], nuevo['m2n']
    p = D('site', 'matchups.json')
    if '--comparar' in sys.argv:
        comparar(nuevo, json.load(open(p, encoding='utf-8')))
        return
    ff = opciones(eventos)
    for nombre, obj in (('matchups.json', nuevo), ('ff.json', ff)):
        with open(D('site', nombre), 'w', encoding='utf-8') as f:
            json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))
    csvs(nuevo, ff)
    print(f'matchups.json: {len(eventos)} torneos, {nuevo["mn"]["partidas"]} partidas, '
          f'{nuevo.get("m2n", {}).get("partidas", 0)} entre jugadores del día 2 · ff.json: {len(ff)} formas')


if __name__ == '__main__':
    main()
