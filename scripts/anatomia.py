"""Anatomía de cada familia: núcleo fijo, combinación de megas y piezas, con rendimiento frente al resto.

    python3 scripts/anatomia.py            escribe data/site/anatomia.json y data/anatomia_arquetipos.csv
    python3 scripts/anatomia.py --resumen  imprime el resumen por familia sin escribir

Equipos: campo completo de los torneos de pokedata (campo.TORNEOS, con sets de las listas abiertas),
de los VR (campo.VR) y de ESM Madrid (campo.ESM), estos con especie e ítem (sets solo del Top 32 en
sets.csv). El PBL de Tailandia no tiene campo completo y queda fuera.

Reglas:
  - pieza = forma (las megas con su nombre de mega); el núcleo agrupa por especie base (Garchomp y Garchomp-Mega-Z)
  - núcleo fijo: especie en ≥ 85% de los equipos de la familia
  - megas: combinaciones con ≥ 3 equipos (máx. 8); el resto va a "otros"
  - frecuentes: 50–85% · variables: < 50% con ≥ 3 equipos (máx. 10)
  - por opción: equipos, Top 8, partidas, ganadas, esperadas (mismo modelo que campo.py), uso por semana,
    el resto de la familia y p (diferencia de (w − e)/g frente al resto, varianza 0.375/g, como la página)
  - rol: papel que cumple en ≥ 50% de sus sets conocidos (máx. 2)
  - suele ir con: otra pieza no fija en ≥ 60% de sus equipos y con ≥ 1.3× su uso en la familia (máx. 2)
  - casi nunca con: piezas que coinciden ≤ 35% de lo esperado por azar (esperado ≥ 5; máx. 3)
  - mejor/peor contra: familia rival con ≥ 10 partidas con y sin la pieza, p < 0.05 y diferencia ≥ 20 pts (máx. 2)
  - casos excepcionales: Top 8 con una combinación de megas que en su familia suma < 1% y ≤ 5 equipos
"""
import collections, csv, datetime, json, math, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import agregar_torneo as A  # noqa: E402
import campo as C  # noqa: E402
from familias import familia, base, ORDEN  # noqa: E402

D = A.D
FIJO, FREC = 0.85, 0.5
SETUP = ['Swords Dance', 'Nasty Plot', 'Calm Mind', 'Quiver Dance', 'Dragon Dance', 'Bulk Up', 'Coil',
         'Clangorous Soul', 'Shell Smash', 'Belly Drum', 'Victory Dance', 'Shift Gear', 'Iron Defense', 'Tail Glow']
ROLES = [('Fake Out', {'Fake Out'}), ('Redirección', {'Follow Me', 'Rage Powder'}), ('Trick Room', {'Trick Room'}),
         ('Tailwind', {'Tailwind'}), ('Sueño', {'Spore', 'Sleep Powder', 'Hypnosis', 'Sing', 'Yawn', 'Dark Void', 'Lovely Kiss'}),
         ('Helping Hand', {'Helping Hand'}), ('Perish Song', {'Perish Song'}), ('Icy Wind', {'Icy Wind'})]
CLIMA_MEGA = {'Charizard-Mega-Y': 'sol', 'Tyranitar-Mega': 'arena'}
CLIMA_BASE = {'Pelipper': 'lluvia', 'Politoed': 'lluvia', 'Torkoal': 'sol', 'Ninetales': 'sol', 'Tyranitar': 'arena',
              'Hippowdon': 'arena', 'Ninetales-Alola': 'nieve', 'Abomasnow': 'nieve'}
DEP = {'sol': {'Solar Beam', 'Solar Blade', 'Weather Ball', 'Growth'}, 'lluvia': {'Thunder', 'Hurricane', 'Weather Ball', 'Electro Shot'},
       'nieve': {'Blizzard', 'Aurora Veil', 'Weather Ball'}, 'arena': {'Shore Up', 'Weather Ball'}}
TIER = lambda t: 0 if t == 'Internacional' else 1 if t == 'Regional' else 2 if t == 'VR Challenge' else 3


def semana(d):
    d = datetime.date.fromisoformat(d)
    return (d + datetime.timedelta(days=(6 - d.weekday()) % 7)).isoformat()


def ordenar(mons):
    megas = [m for m in mons if '-Mega' in m]
    return megas + [m for m in mons if '-Mega' not in m]


def top32():
    """(evento, puesto) -> fila de equipos.csv; también sets del Top 32 por (evento, puesto)."""
    eq = {(r['event'], int(r['place'])): r for r in csv.DictReader(open(D('equipos.csv'), encoding='utf-8'))}
    st = collections.defaultdict(dict)
    for r in csv.DictReader(open(D('sets.csv'), encoding='utf-8')):
        st[r['team_id']][base(r['forma'])] = {'ability': r['ability'], 'nature': r['nature'],
                                               'moves': [r[f'move{i}'] for i in range(1, 5) if r.get(f'move{i}')]}
    return eq, st


def equipos():
    """Lista de equipos con familia, piezas, sets, partidas y datos del torneo."""
    eq, sets32 = top32()
    info = {}
    for (ev, pl), r in eq.items():
        info.setdefault(ev, {'date': r['date'], 'tier': r['tier'], 'att': int(r['attendance'])})
    T = []  # equipos
    for ev, pid in C.TORNEOS.items():
        F = A.cargar_pokedata(pid)
        P = F['jugadores']
        L = A.listas_por_jugador(F, avisar=False)
        rep = collections.Counter(A.nk(p['n'], p['c']) for p in P)
        byi = {p['i']: k for k, p in enumerate(P)}
        idx0 = len(T)
        for k, p in enumerate(P):
            key = A.nk(p['n'], p['c'])
            tl = L.get(key) if rep[key] == 1 else None
            ms = A.mons_pd(tl) if tl else []
            mons = ordenar([m['mega'] or A.pokemon(m['forma']) for m in ms])
            sets = {base(m['forma']): m['set'] for m in ms}
            T.append({'ev': ev, 'place': k + 1, 'pl': p['n'], 'mons': mons, 'sets': sets,
                      'fam': (lambda f: 'Otros' if f.startswith('Otros') else f)(familia(mons, sets)) if mons else None,
                      'r': [(r[0], r[1] == 3) for r in p['r']], 'byi': byi, 'i0': idx0})
    fuentes = [(ev, A.cargar_fuente(slug, False)[1]) for ev, slug in C.VR.items()]
    fuentes += [(ev, C.cargar_esm(slug)) for ev, (slug, _) in C.ESM.items()]
    for ev, F in fuentes:
        if ev not in info:  # torneo sin Top 32 cargado
            info[ev] = {'date': C.ESM[ev][1], 'tier': 'Grassroots', 'att': len(F['circuito']['j'])}
        j, h = F['circuito']['j'], F['circuito']['h']
        idx0 = len(T)
        for k, x in enumerate(j):
            mons = ordenar([A.mega_nombre(m) if A.es_mega(m) else A.pokemon(m[1]) for m in x[5]])
            sets = sets32.get(f'{ev}#{x[3]}', {})
            f = familia(mons, sets) if mons else None
            T.append({'ev': ev, 'place': x[3], 'pl': x[0], 'mons': mons, 'sets': sets,
                      'fam': None if f is None else 'Otros' if f.startswith('Otros') else f,
                      'r': [(r[1], r[2] in ('V', 'B')) for r in h[k]], 'byi': None, 'i0': idx0})
    # partidas, récords y esperadas
    for t in T:
        t['W'] = sum(1 for _, w in t['r'] if w)
        t['N'] = len(t['r'])
    for t in T:
        t['m'] = []
        for o, w in t['r']:
            if o is None or o < 0:
                continue
            u = T[t['i0'] + (t['byi'][o] if t['byi'] is not None else o)]
            t['m'].append((u, w, C.esperada(t['W'], t['N'], u['W'], u['N'], int(w))))
        t.update(info[t['ev']])
        t['sem'] = semana(t['date'])
        r = eq.get((t['ev'], t['place']))
        t['u'] = r['paste'] if r else ''
        if r:
            t['pl'] = r['player']
    return [t for t in T if t['fam']]


def stats(ts, wk=None):
    o = {'k': len(ts), 't8': sum(1 for t in ts if t['place'] <= 8),
         'g': sum(len(t['m']) for t in ts), 'w': sum(1 for t in ts for _, w, _ in t['m'] if w),
         'e': round(sum(e for t in ts for _, _, e in t['m']), 1)}
    if wk is not None:
        c = collections.Counter(t['sem'] for t in ts)
        o['sem'] = [c[w] for w in wk]
    return o


def adj(o):
    return (o['w'] - o['e']) / o['g'] if o['g'] else 0


def p_dif(a, b):
    if not a['g'] or not b['g']:
        return 1.0
    z = abs(adj(a) - adj(b)) / math.sqrt(0.375 / a['g'] + 0.375 / b['g'])
    return round(math.erfc(z / math.sqrt(2)), 4)


def p_prop(w1, g1, w2, g2):
    p = (w1 + w2) / (g1 + g2)
    se = math.sqrt(p * (1 - p) * (1 / g1 + 1 / g2)) if 0 < p < 1 else 0
    return round(math.erfc(abs(w1 / g1 - w2 / g2) / se / math.sqrt(2)), 4) if se else 1.0


def mejor(ts):
    c = [t for t in ts if t['u']]
    if not c:
        return None
    t = min(c, key=lambda t: (TIER(t['tier']), t['place'], -t['att'], [-ord(ch) for ch in t['date']]))
    return {'t': f"{t['place']}.º {t['ev']}", 'pl': t['pl'], 'u': t['u']}


def roles(sets):
    sets = [s for s in sets if s and s.get('moves')]
    if len(sets) < 3:
        return []
    out = []
    for nom, mv in ROLES:
        n = sum(1 for s in sets if mv & set(s['moves']))
        if n / len(sets) >= 0.5:
            out.append((n, nom))
    n = sum(1 for s in sets if s.get('ability') == 'Intimidate')
    if n / len(sets) >= 0.5:
        out.append((n, 'Intimidate'))
    su = collections.Counter(m for s in sets for m in s['moves'] if m in SETUP)
    if su and su.most_common(1)[0][1] / len(sets) >= 0.5:
        out.append((su.most_common(1)[0][1], 'Setup: ' + su.most_common(1)[0][0]))
    return [x for _, x in sorted(out, key=lambda x: -x[0])[:2]]


def anatomia(T):
    wk = sorted({t['sem'] for t in T})
    fams = collections.defaultdict(list)
    for t in T:
        fams[t['fam']].append(t)
    out, filas = [], []
    for a in ORDEN:
        ts = fams.get(a, [])
        if not ts:
            continue
        K = len(ts)
        todo = stats(ts, wk)
        # núcleo fijo por especie base
        bc = collections.Counter(b for t in ts for b in {base(m) for m in t['mons']})
        fixed, fijas_b = [], set()
        for b, n in sorted(bc.items(), key=lambda z: (-z[1], z[0])):  # empates por nombre (determinista)
            if n / K < FIJO:
                break
            fc = collections.Counter(m for t in ts for m in t['mons'] if base(m) == b)
            f = fc.most_common(1)[0][0]
            alt = [x for x, c in fc.most_common() if x != f and c / K >= 0.05]
            fixed.append({'f': f, 'p': round(n / K, 3), 'alt': alt,
                          'rol': roles([t['sets'].get(b) for t in ts])})
            fijas_b.add(b)
        slots = []
        # megas
        combo = lambda t: tuple(m for m in t['mons'] if '-Mega' in m)
        fijas = [x['f'] for x in fixed if '-Mega' in x['f']]
        key = lambda t: tuple(sorted(combo(t), key=lambda m: (m not in fijas, m)))
        cc = collections.Counter(key(t) for t in ts)
        ops = []
        for fs, n in cc.most_common():
            if n < 3 or len(ops) == 8:
                continue
            con = [t for t in ts if key(t) == fs]
            resto = [t for t in ts if key(t) != fs]
            o = {'f': fs[0] if fs else '', 'fs': list(fs), 'combo': True, 'mega': True, **stats(con, wk),
                 'rest': stats(resto), 'ej': mejor(con)}
            o['p'] = p_dif(o, o['rest'])
            if not o['ej']:
                del o['ej']
            ops.append(o)
        usados = {tuple(o['fs']) for o in ops}
        otros = [t for t in ts if key(t) not in usados]
        slots.append({'tipo': 'mega', 'label': 'Combinación de megas', 'cover': None, 'mega': True, 'fijas': fijas,
                      'otros': stats(otros) if otros else None, 'ops': ops})
        # piezas no fijas (sin megas)
        pc = collections.Counter(m for t in ts for m in set(t['mons']) if '-Mega' not in m and base(m) not in fijas_b)
        uso = {m: n / K for m, n in pc.items()}
        frec, var = [], []
        for m, n in sorted(pc.items(), key=lambda z: (-z[1], z[0])):
            if n < 3:
                continue
            (frec if n / K >= FREC else var).append(m)
        var = var[:10]
        piezas = set(frec) | set(var)
        for tipo, label, lst in (('frecuente', 'Piezas frecuentes', frec), ('variable', 'Piezas variables', var)):
            if not lst:
                continue
            ops = []
            for m in lst:
                con = [t for t in ts if m in t['mons']]
                resto = [t for t in ts if m not in t['mons']]
                o = {'f': m, 'mega': False, **stats(con, wk), 'rest': stats(resto), 'ej': mejor(con)}
                o['p'] = p_dif(o, o['rest'])
                if not o['ej']:
                    del o['ej']
                rl = roles([t['sets'].get(base(m)) for t in con])
                if rl:
                    o['rol'] = rl
                # suele ir con
                co = collections.Counter(x for t in con for x in set(t['mons']) if x != m and base(x) not in fijas_b)
                o['con'] = [{'s': x, 'p': round(c / len(con), 2)} for x, c in sorted(co.items(), key=lambda z: (-z[1], z[0]))
                            if c / len(con) >= 0.6 and c / len(con) >= 1.3 * (sum(1 for t in ts if x in t['mons']) / K)][:2]
                # casi nunca con
                sus = []
                for x in sorted(piezas | {mm for t in ts for mm in t['mons'] if '-Mega' in mm}):
                    if x == m:
                        continue
                    kx = sum(1 for t in ts if x in t['mons'])
                    esp = len(con) * kx / K
                    both = sum(1 for t in con if x in t['mons'])
                    if esp >= 5 and both <= 0.35 * esp:
                        sus.append((both / esp, {'s': x, 'both': both}))
                o['sus'] = [s for _, s in sorted(sus, key=lambda z: (z[0], z[1]['s']))[:3]]
                # contra familias
                gana, pierde = [], []
                for rv in ORDEN:
                    w1 = sum(1 for t in con for u, w, _ in t['m'] if u['fam'] == rv and w)
                    g1 = sum(1 for t in con for u, w, _ in t['m'] if u['fam'] == rv)
                    w2 = sum(1 for t in resto for u, w, _ in t['m'] if u['fam'] == rv and w)
                    g2 = sum(1 for t in resto for u, w, _ in t['m'] if u['fam'] == rv)
                    if g1 < 10 or g2 < 10:
                        continue
                    p, d = p_prop(w1, g1, w2, g2), w1 / g1 - w2 / g2
                    if p < 0.05 and abs(d) >= 0.2:
                        (gana if d > 0 else pierde).append({'p': p, 'vs': rv, 'd': round(d, 3), 'g': g1,
                                                            'wr': round(w1 / g1, 3), 'gr': g2, 'wrr': round(w2 / g2, 3)})
                o['gana'] = sorted(gana, key=lambda z: z['p'])[:2]
                o['pierde'] = sorted(pierde, key=lambda z: z['p'])[:2]
                ops.append(o)
            slots.append({'tipo': tipo, 'label': label, 'cover': None, 'mega': False, 'otros': None, 'ops': ops})
        out.append({'notables': notables(ts, uso, fixed), 'a': a, 'all': todo,
                    'fixed': fixed, 'slots': slots, 'sem': todo.pop('sem'), 'wk': wk})
        for x in fixed:
            filas.append([a, 'Núcleo', x['f'], '', x['p'], ', '.join(x['rol']), '', '', '', '', '', '', '', '', ''])
        for sl in slots:
            for o in sl['ops']:
                d = adj(o) - adj(o['rest'])
                filas.append([a, {'mega': 'Mega', 'frecuente': 'Frecuente', 'variable': 'Variable'}[sl['tipo']],
                              ' + '.join(o['fs']) if o.get('combo') else o['f'], o['k'], round(o['k'] / K, 3),
                              ', '.join(o.get('rol', [])), o['g'], round(o['w'] / o['g'], 3) if o['g'] else '',
                              round(100 * d, 1), o['p'],
                              'sólida' if o['p'] < 0.01 and o['k'] >= 10 else 'probable' if o['p'] < 0.05 else 'débil',
                              ' · '.join(c['s'] for c in o.get('con', [])), ' · '.join(c['s'] for c in o.get('sus', [])),
                              ' · '.join(g['vs'] for g in o.get('gana', [])), ' · '.join(g['vs'] for g in o.get('pierde', []))])
    return out, filas


def notables(ts, uso, fixed):
    """Top 8 con una combinación de megas casi sin uso en su familia (< 1% y ≤ 5 equipos en todos los datos)."""
    estandar = {m for m, u in uso.items() if u >= FREC} | {x['f'] for x in fixed}
    mc = collections.Counter(m for t in ts for m in t['mons'] if '-Mega' in m)
    if mc:
        estandar.add(mc.most_common(1)[0][0])
    fsd = lambda u: tuple(sorted(m for m in u['mons'] if '-Mega' in m))
    cc = collections.Counter(fsd(t) for t in ts)
    out = []
    for t in sorted(ts, key=lambda t: (TIER(t['tier']), t['place'])):
        fs = fsd(t)
        if t['place'] > 8 or not t['u'] or not fs or cc[fs] > 5 or cc[fs] >= 0.01 * len(ts):
            continue
        igual = [u for u in ts if fsd(u) == fs]
        cm = [[m, CLIMA_MEGA[m]] for m in fs if m in CLIMA_MEGA]
        cb = [[m, CLIMA_BASE[m]] for m in t['mons'] if m in CLIMA_BASE]
        climas = {c for _, c in cm + cb}
        dep = []
        for b, s in t['sets'].items():
            mv = sorted({x for c in climas for x in DEP[c]} & set(s.get('moves') or []))
            if mv:
                dep.append({'p': b, 'mv': mv})
        out.append({'oth': [f"{u['place']}.º {u['ev']}" for u in igual if u is not t and u['place'] <= 32],
                    'dep': dep, 'fs': list(fs), 'm': ' / '.join(t['mons']), 't': f"{t['place']}.º {t['ev']}",
                    'pl': t['pl'], 'u': t['u'], 'place': t['place'], 'att': t['att'],
                    'n_all': len(igual), 'n_top': sum(1 for u in igual if u['place'] <= 32), 'n_glob': len(igual),
                    'anade': [m for m in t['mons'] if m not in estandar],
                    'falta': [m for m in estandar if m not in t['mons'] and base(m) not in {base(x) for x in t['mons']}],
                    'clima_mega': cm, 'clima_base': cb})
    return out


def main():
    T = equipos()
    out, filas = anatomia(T)
    if '--resumen' in sys.argv:
        for x in out:
            print(f"{x['a']:22} {x['all']['k']:5} equipos · núcleo {', '.join(f['f'] for f in x['fixed'])} · "
                  f"megas {len(x['slots'][0]['ops'])} · piezas {sum(len(s['ops']) for s in x['slots'][1:])} · notables {len(x['notables'])}")
        return
    with open(D('site', 'anatomia.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    with open(D('anatomia_arquetipos.csv'), 'w', encoding='utf-8', newline='') as f:
        w = csv.writer(f)
        w.writerow(['familia', 'grupo', 'pokemon', 'equipos', 'pct_familia', 'funcion', 'partidas', 'win_rate',
                    'vs_resto_pts', 'p_valor', 'senal', 'suele_ir_con', 'casi_nunca_con', 'mejor_contra', 'peor_contra'])
        w.writerows(filas)
    print(f'anatomia.json: {len(out)} familias, {sum(x["all"]["k"] for x in out)} equipos, '
          f'{len({t["ev"] for t in T})} torneos' + (f', semanas {out[0]["wk"][0]} – {out[0]["wk"][-1]}' if out else ''))


if __name__ == '__main__':
    main()
