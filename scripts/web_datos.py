"""Prepara los datos de la página nueva (web/, SvelteKit).

  data/<reg>/site/*.json  →  web/static/data/<reg>/<sección>.json   (un archivo por sección, se piden por separado)
  data/noticias.json      →  web/static/data/<reg>/noticias.json   (las de esa regulación)
  sprites.json            →  web/static/img/<hash>.webp|png         (nombre por contenido, compartidos entre regulaciones)
                          →  web/static/data/<reg>/sprites.json     (mapa nombre → archivo)
  web/src/lib/generated/regs.json                                    (regulaciones con datos y cuál es la portada)

Las secciones que una regulación todavía no tiene (spreads, ladder, GC…) salen como tabla vacía con las columnas de M-C.

Uso: python scripts/web_datos.py   (lo corre `npm run build` y `npm run dev` antes de Vite)
"""
import base64, hashlib, json, os

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = os.path.join(R, 'web')
REGS = [('mc', 'M-C'), ('md', 'M-D'), ('mdl', 'M-D · Limitless')]
APARTE = {'mdl': 'md'}  # vista aparte → regulación del circuito que suple mientras esta no tenga torneos
ORDEN = json.load(open(os.path.join(R, 'data/mc/site/_orden.json'), encoding='utf-8'))
NOTICIAS = json.load(open(os.path.join(R, 'data/noticias.json'), encoding='utf-8'))
IMG = os.path.join(W, 'static', 'img')
os.makedirs(IMG, exist_ok=True)
usados = set()


version = {}  # data/<reg>/<k>.json -> hash del contenido (la página lo pide con ?v=, así no usa uno viejo del caché)


def escribir(p, obj):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    s = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    version[os.path.relpath(p, os.path.join(W, 'static')).replace(os.sep, '/')] = hashlib.sha1(s.encode('utf-8')).hexdigest()[:10]
    if not os.path.exists(p) or open(p, encoding='utf-8').read() != s:
        with open(p, 'w', encoding='utf-8') as f:
            f.write(s)


def cargar(reg, k):
    p = os.path.join(R, f'data/{reg}/site/{k}.json')
    if os.path.exists(p):
        return json.load(open(p, encoding='utf-8'))
    m = json.load(open(os.path.join(R, f'data/mc/site/{k}.json'), encoding='utf-8'))
    if isinstance(m, dict) and '_c' in m:
        return {'_c': m['_c'], '_r': []}
    if k == 'matchups':  # sus claves son la estructura (m, cnt, conv…): se dejan vacías
        return {c: type(v)() for c, v in m.items()}
    return type(m)()


def a_archivos(m):
    out = {}
    for k, uri in m.items():
        cab, b64 = uri.split(',', 1)
        ext = cab.split('/')[1].split(';')[0]
        b = base64.b64decode(b64)
        f = hashlib.sha1(b).hexdigest()[:12] + '.' + ext
        if not os.path.exists(os.path.join(IMG, f)):
            with open(os.path.join(IMG, f), 'wb') as fh:
                fh.write(b)
        usados.add(f)
        out[k] = 'img/' + f
    return out


con_datos = [(r, n) for r, n in REGS if os.path.exists(os.path.join(R, 'data', r, 'site', 'equipos.json'))]
assert con_datos, 'no hay datos en data/<reg>/site'
for reg, _ in con_datos:
    d = os.path.join(W, 'static', 'data', reg)
    for k in ORDEN:
        escribir(os.path.join(d, k + '.json'), cargar(reg, k))
    escribir(os.path.join(d, 'noticias.json'), [n for n in NOTICIAS if n.get('reg', 'mc') == reg])
    spr = json.load(open(os.path.join(R, f'data/{reg}/site/sprites.json'), encoding='utf-8'))
    escribir(os.path.join(d, 'sprites.json'), {k: a_archivos(v) for k, v in spr.items()})

for f in os.listdir(IMG):
    if f not in usados:
        os.remove(os.path.join(IMG, f))
# portada: la regulación más nueva del circuito con datos; si la actual (la última de REGS que no va aparte)
# todavía no tiene torneos, su vista aparte (Limitless) la suple hasta el primero
hay = {r for r, _ in con_datos}
actual = [r for r, _ in REGS if r not in APARTE][-1]
suple = next((a for a, de in APARTE.items() if de == actual and a in hay), None)
portada = actual if actual in hay else suple or [r for r, _ in con_datos if r not in APARTE][-1]
escribir(os.path.join(W, 'src', 'lib', 'generated', 'regs.json'),
         {'todas': [{'id': r, 'nombre': n, 'datos': any(r == c for c, _ in con_datos)} for r, n in REGS],
          'portada': portada, 'secciones': ORDEN + ['noticias'],
          'version': {k: v for k, v in sorted(version.items()) if k.startswith('data/')}})
print('web/static/data:', ', '.join(r for r, _ in con_datos), f'· img: {len(usados)} sprites')
