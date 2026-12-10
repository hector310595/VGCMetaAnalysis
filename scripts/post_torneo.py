"""Todo lo que va después de un torneo, en un paso.

    python3 scripts/post_torneo.py vr-dic26                          VR Challenge (circuit.victoryroad.pro)
    python3 scripts/post_torneo.py --pokedata 1000095 --evento Lima  regional o internacional (pokedata)
    python3 scripts/post_torneo.py --esm esm27-q1 --evento "ESM Madrid Q1" --fecha 2027-01-17
                                                                     ESM: solo entra al campo de la anatomía
    --reg mc|md   regulación (por defecto md) · --sin-prueba   no corre probar.py
    --sin-limitless   no busca torneos nuevos de Limitless (en M-D se buscan siempre)
    Cualquier otra opción (--pastes, --no-bajar, --sin-sets, --refrescar, --tier…) pasa a agregar_torneo.py.

Pasos: agregar_torneo.py (registra el torneo en data/<reg>/torneos.json) → campo.py (si es de pokedata)
→ anatomia.py → sprites.py → limitless.py (solo M-D) → armar la página (web/: npm run build, que corre web_datos.py) → probar.py.
Se detiene en el primer paso que falle.
"""
import os, shutil, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reg import R, REG, registrar_torneo  # noqa: E402  (quita --reg de sys.argv)

S = lambda n: os.path.join(R, 'scripts', n)


def opcion(nombre):
    if nombre in sys.argv:
        i = sys.argv.index(nombre)
        v = sys.argv[i + 1]
        del sys.argv[i:i + 2]
        return v
    return None


def correr(titulo, args, cmd=None, cwd=None):
    print(f'\n=== {titulo} ===', flush=True)
    r = subprocess.run(cmd or [sys.executable, *args], cwd=cwd or R, env={**os.environ, 'PYTHONIOENCODING': 'utf-8'})
    if r.returncode:
        sys.exit(f'\nFalló: {titulo} (código {r.returncode})')


def main():
    reg = ['--reg', REG]
    sin_prueba = '--sin-prueba' in sys.argv
    if sin_prueba:
        sys.argv.remove('--sin-prueba')
    sin_lim = '--sin-limitless' in sys.argv
    if sin_lim:
        sys.argv.remove('--sin-limitless')
    esm = opcion('--esm')
    args = sys.argv[1:]
    if esm:
        evento, fecha = opcion('--evento'), opcion('--fecha')
        if not (evento and fecha):
            sys.exit('--esm necesita --evento y --fecha (domingo, AAAA-MM-DD)')
        print('registrado' if registrar_torneo('esm', evento, esm, fecha) else 'ya estaba', f'en data/{REG}/torneos.json')
    else:
        if not args:
            sys.exit(__doc__)
        correr('agregar_torneo', [S('agregar_torneo.py'), *args, *reg])
        if '--pokedata' in args:
            correr('campo (matchups y opciones)', [S('campo.py'), *reg])
    correr('anatomía', [S('anatomia.py'), *reg])
    correr('sprites', [S('sprites.py'), *reg, *(['--todos'] if REG == 'mc' else [])])
    if REG == 'md' and not sin_lim:
        correr('Limitless (meta temprano)', [S('limitless.py')])
    npm = shutil.which('npm') or sys.exit('falta npm (Node.js)')
    correr('página (web/)', [], cmd=[npm, 'run', 'build'], cwd=os.path.join(R, 'web'))
    if not sin_prueba:
        correr('prueba (escritorio y celular)', [S('probar.py')])
    print(f'\nListo ({REG}). Falta: revisar el Top 8 contra la fuente, proponer noticias y esperar "commit".')


if __name__ == '__main__':
    main()
