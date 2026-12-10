"""Regulación activa de los scripts: `--reg mc|md|mdl` (por defecto md, la actual).

    mdl = M-D · Limitless: torneos online grandes de play.limitlesstcg.com, aparte del circuito oficial.

    data/<reg>/          CSV y data/<reg>/site/*.json de esa regulación
    data/fuentes/        fuentes guardadas (compartidas entre regulaciones)

Se importa antes que nada: quita `--reg X` de sys.argv para que no moleste a los otros argumentos.
"""
import os, sys

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ACTUAL = 'md'
REG = ACTUAL
if '--reg' in sys.argv:
    i = sys.argv.index('--reg')
    REG = sys.argv[i + 1].lower().replace('-', '')
    del sys.argv[i:i + 2]
assert REG in ('mc', 'md', 'mdl'), f'regulación desconocida: {REG}'


def D(*p):
    """Ruta dentro de data/<reg>/ (o data/fuentes/ si el primer elemento es 'fuentes')."""
    if p and p[0] == 'fuentes':
        return os.path.join(R, 'data', *p)
    return os.path.join(R, 'data', REG, *p)


os.makedirs(os.path.join(R, 'data', REG, 'site'), exist_ok=True)  # la primera vez que se carga un torneo


def leer_torneos():
    """data/<reg>/torneos.json: {'pokedata': [[nombre, id, fecha]], 'vr': [[nombre, slug, fecha]], 'esm': [...]}"""
    import json
    p = D('torneos.json')
    if not os.path.exists(p):
        return {'pokedata': [], 'vr': [], 'esm': [], 'limitless': []}
    return json.load(open(p, encoding='utf-8'))


def registrar_torneo(tipo, nombre, clave, fecha):
    """Agrega (o actualiza) el torneo en data/<reg>/torneos.json, ordenado por fecha. Devuelve True si es nuevo."""
    T = leer_torneos()
    lista = T.setdefault(tipo, [])
    nuevo = not any(x[0] == nombre for x in lista)
    lista[:] = [x for x in lista if x[0] != nombre] + [[nombre, clave, fecha]]
    lista.sort(key=lambda x: x[2])
    guardar_torneos(T)
    return nuevo


def guardar_torneos(T):
    import json
    lineas = []
    for k in ('pokedata', 'vr', 'esm', 'limitless'):
        filas = ',\n'.join('  ' + json.dumps(x, ensure_ascii=False) for x in T.get(k, []))
        lineas.append(f' "{k}": [\n{filas}\n ]' if filas else f' "{k}": []')
    with open(D('torneos.json'), 'w', encoding='utf-8') as f:
        f.write('{\n' + ',\n'.join(lineas) + '\n}\n')
