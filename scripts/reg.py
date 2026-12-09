"""Regulación activa de los scripts: `--reg mc|md` (por defecto md, la actual).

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
assert REG in ('mc', 'md'), f'regulación desconocida: {REG}'


def D(*p):
    """Ruta dentro de data/<reg>/ (o data/fuentes/ si el primer elemento es 'fuentes')."""
    if p and p[0] == 'fuentes':
        return os.path.join(R, 'data', *p)
    return os.path.join(R, 'data', REG, *p)


os.makedirs(os.path.join(R, 'data', REG, 'site'), exist_ok=True)  # la primera vez que se carga un torneo
