"""Arma una página por regulación a partir de src/ y data/<reg>/site/.

  src/template.html     esqueleto (marcadores /*@CSS@*/, /*@APP@*/, /*@SPRITES@*/, @DZ@, @REG@, @REGSEL@)
  src/app.css           estilos
  src/app.js            código de la app (incluye las noticias)
  data/<reg>/site/*.json  datos que lee la página; sprites.json va sin comprimir, el resto con gzip

Salida: <reg>.html por cada regulación con datos (mc.html, md.html…) e index.html = la más nueva con datos.
M-C queda como archivo en mc.html; index.html pasa a M-D apenas data/md/site tenga datos.

Uso: python3 scripts/build.py
"""
import base64, gzip, json, os, shutil

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read()

# en orden cronológico; la última con datos es la portada
REGS = [('mc', 'M-C'), ('md', 'M-D')]
# una regulación tiene página cuando ya tiene equipos (agregar_torneo.py escribe data/<reg>/site/equipos.json)
con_datos = [(r, n) for r, n in REGS if os.path.exists(os.path.join(R, 'data', r, 'site', 'equipos.json'))]
ORDEN = json.loads(rd('data/mc/site/_orden.json'))


def cargar(reg, k):
    """JSON de la regulación; si todavía no existe (spreads, ladder, GC…), la tabla vacía con las columnas de M-C."""
    p = f'data/{reg}/site/{k}.json'
    if os.path.exists(os.path.join(R, p)):
        return json.loads(rd(p))
    m = json.loads(rd(f'data/mc/site/{k}.json'))
    if isinstance(m, dict) and '_c' in m:
        return {'_c': m['_c'], '_r': []}
    return type(m)()
assert con_datos, 'no hay datos en data/<reg>/site'
portada = con_datos[-1][0]


def selector(actual):
    out = []
    for r, n in REGS:
        if r == actual:
            out.append(f'<span aria-current="page">{n}</span>')
        elif any(r == c for c, _ in con_datos):
            out.append(f'<a href="{"index" if r == portada else r}.html">{n}</a>')
        else:
            out.append(f'<span class="off" title="Todavía sin torneos">{n}</span>')
    return '<span class="regsel" aria-label="Regulación">' + ''.join(out) + '</span>'


for reg, nombre in con_datos:
    datos = {k: cargar(reg, k) for k in ORDEN}
    dz = base64.b64encode(gzip.compress(json.dumps(datos, ensure_ascii=False, separators=(',', ':')).encode('utf-8'),
                                        9, mtime=0)).decode()
    html = (rd('src/template.html')
            .replace('/*@CSS@*/', rd('src/app.css'), 1)
            .replace('/*@APP@*/', rd('src/app.js'), 1)
            .replace('/*@SPRITES@*/', rd(f'data/{reg}/site/sprites.json'), 1)
            .replace('@REGSEL@', selector(reg), 1)
            .replace('@REGID@', reg)
            .replace('@REG@', nombre)
            .replace('@DZ@', dz, 1))
    assert '/*@' not in html.split('</head>')[0] and '@DZ@' not in html and '@REG' not in html.split('<script')[0]
    with open(os.path.join(R, f'{reg}.html'), 'w', encoding='utf-8') as f:
        f.write(html)
    print(f'{reg}.html: {len(html.encode()) // 1024} KB')

for r, _ in REGS:  # páginas viejas de regulaciones que ya no tienen datos
    if r not in dict(con_datos) and os.path.exists(os.path.join(R, f'{r}.html')):
        os.remove(os.path.join(R, f'{r}.html'))
shutil.copyfile(os.path.join(R, f'{portada}.html'), os.path.join(R, 'index.html'))
print(f'index.html = {portada}.html')
