"""Árbol de familias por regulación (M-C completo; M-D provisorio, armado con Limitless): cada equipo cae en una sola familia (gana la primera regla que cumple).

Uso como módulo:
    from familias import familia
    familia(['Charizard-Mega-Y', 'Venusaur', ...], sets)   # sets: {especie_base: {'ability':..,'moves':[..]}} (opcional)

Uso directo:
    python3 scripts/familias.py            revisa que familia_override.csv coincida con el árbol
    python3 scripts/familias.py --aplicar  reescribe familia_override.csv y la columna arquetipo de arquetipos_eq.json
"""
import csv, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reg import R, REG, D  # noqa: E402
OTROS = 'Otros (fuera de las familias)'
ORDEN_MC = ['Y-Chu Balance', 'Rain', 'Sun Rain', 'Zard Sun (Venusaur)', 'Big 6', 'Zard Aero', 'Torkoal Sun',
         'Delphox Balance', 'Floette Balance', 'Gengar Perish', 'Sand', 'Scovillain Froslass', 'Froslass Balance',
         'Glimmora HO', 'Zard Glimmora', 'Psyspam']


def base(m):
    """'Charizard-Mega-Y' -> 'Charizard', 'Floette-Eternal' -> 'Floette', 'Indeedee-F' -> 'Indeedee'."""
    b = m.split('-Mega')[0]
    for suf in ('-Eternal', '-F', '-Masterpiece'):
        if b.endswith(suf):
            b = b[:-len(suf)]
    return b


def familia_mc(mons, sets=None):
    """mons: nombres como en equipos.csv (las megas con '-Mega'). sets: {base: {'ability', 'moves'}}."""
    sets = sets or {}
    megas = {m for m in mons if '-Mega' in m}
    b = {base(m) for m in mons}
    has = lambda *xs: any(x in b for x in xs)
    mega = lambda m: any(x.startswith(m + '-Mega') for x in megas)

    def moves(p):
        s = sets.get(p)
        return None if not s else set(s.get('moves') or [])

    # 1. Gengar Perish (Gengar sin Perish Song, p. ej. con Substitute, sigue por el árbol)
    if 'Gengar' in b:
        mv = moves('Gengar')
        if not mv or 'Perish Song' in mv:
            return 'Gengar Perish'
    # 2. Psyspam
    if 'Indeedee' in b and has('Gardevoir', 'Armarouge'):
        ab = [sets.get(p, {}).get('ability') for p in ('Indeedee',)]
        if not ab[0] or ab[0] == 'Psychic Surge':
            return 'Psyspam'
    # 3–6. Clima
    if 'Charizard' in b and has('Pelipper', 'Politoed'):
        return 'Sun Rain'
    if has('Pelipper', 'Politoed'):
        return 'Rain'
    if 'Torkoal' in b:
        return 'Torkoal Sun'
    if has('Tyranitar', 'Hippowdon') and 'Excadrill' in b:
        return 'Sand'
    # 7. Con Charizard
    if 'Charizard' in b:
        if 'Venusaur' in b: return 'Zard Sun (Venusaur)'
        if 'Aerodactyl' in b: return 'Zard Aero'
        if 'Glimmora' in b: return 'Zard Glimmora'
        if 'Whimsicott' in b: return 'Big 6'
        return OTROS
    # 8–13
    if mega('Raichu') and 'Raichu-Mega-Y' in megas:
        return 'Y-Chu Balance'
    if 'Delphox' in b:
        return 'Delphox Balance'
    if mega('Scovillain'):
        return 'Scovillain Froslass'
    if mega('Glimmora') or ('Glimmora' in b and 'Salamence' in b):
        return 'Glimmora HO'
    if mega('Froslass'):
        return 'Froslass Balance'
    if 'Floette' in b:
        return 'Floette Balance'
    return OTROS


ORDEN_MD = ['Froslass Heatran', 'Y-Chu Balance', 'Zard Whimsicott', 'Floette Balance', 'Mega Heatran', 'Rain',
            'Dondozo Tatsugiri', 'Mega Staraptor', 'Mega Salamence']


def familia_md(mons, sets=None):
    """Árbol provisorio de M-D (9 dic 2026), armado con el campo de 16 torneos de Limitless (1,760 equipos).
    Se revisa con los primeros torneos del circuito. Las megas se miran antes que los Pokémon sueltos."""
    megas = {m for m in mons if '-Mega' in m}
    b = {base(m) for m in mons}
    # 1. Dondozo + Tatsugiri (Commander)
    if 'Dondozo' in b and any(x.startswith('Tatsugiri') for x in b):  # cualquier forma
        return 'Dondozo Tatsugiri'
    # 2. Lluvia
    if b & {'Pelipper', 'Politoed'}:
        return 'Rain'
    # 3. Charizard Y con Whimsicott
    if 'Charizard-Mega-Y' in megas and 'Whimsicott' in b:
        return 'Zard Whimsicott'
    # 4–9. Por mega (Froslass antes que Raichu: comparten 11% de los equipos)
    for mega, fam in (('Froslass-Mega', 'Froslass Heatran'), ('Raichu-Mega-Y', 'Y-Chu Balance'),
                      ('Floette-Mega', 'Floette Balance'), ('Heatran-Mega', 'Mega Heatran'),
                      ('Staraptor-Mega', 'Mega Staraptor'), ('Salamence-Mega', 'Mega Salamence')):
        if mega in megas:
            return fam
    return OTROS


# árbol y orden de la regulación activa (--reg)
familia = familia_mc if REG == 'mc' else familia_md  # mdl (Limitless) usa el árbol de M-D
ORDEN = ORDEN_MC if REG == 'mc' else ORDEN_MD


def sets_por_equipo(rows):
    """rows de sets.csv -> {team_id: {base: {'ability','moves'}}}"""
    out = {}
    for r in rows:
        mv = [r[f'move{i}'] for i in range(1, 5) if r.get(f'move{i}')]
        out.setdefault(r['team_id'], {})[base(r['forma'] or r['pokemon'])] = {'ability': r['ability'], 'moves': mv}
    return out


def _leer(p):
    with open(D(p), encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f))


if __name__ == '__main__':
    E = _leer('equipos.csv')
    S = sets_por_equipo(_leer('sets.csv'))
    F = {r['team_id']: r['familia'] for r in _leer('familia_override.csv')}
    calc = {e['team_id']: familia(e['mons'].split(' / '), S.get(e['team_id'])) for e in E}
    dif = [(t, F.get(t), calc[t]) for t in calc if F.get(t) != calc[t]]
    print(f'{len(calc)} equipos, {len(dif)} distintos del árbol')
    for t, a, b in dif[:40]:
        print(f'  {t}: guardado={a} árbol={b}')
    if '--aplicar' in sys.argv:
        with open(D('familia_override.csv'), 'w', encoding='utf-8', newline='') as f:
            w = csv.writer(f)
            w.writerow(['team_id', 'familia', 'motivo'])
            for e in E:
                w.writerow([e['team_id'], calc[e['team_id']], 'Árbol de familias'])
        p = D('site', 'arquetipos_eq.json')
        q = json.load(open(p, encoding='utf-8'))
        i = q['_c'].index('arquetipo')
        for r in q['_r']:
            r[i] = calc.get(r[0], r[i])
        json.dump(q, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print('familia_override.csv y arquetipos_eq.json actualizados')
