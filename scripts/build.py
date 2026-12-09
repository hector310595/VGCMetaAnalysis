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
con_datos = [(r, n) for r, n in REGS if os.path.exists(os.path.join(R, 'data', r, 'site', '_orden.json'))]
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
    orden = json.loads(rd(f'data/{reg}/site/_orden.json'))
    datos = {k: json.loads(rd(f'data/{reg}/site/{k}.json')) for k in orden}
    dz = base64.b64encode(gzip.compress(json.dumps(datos, ensure_ascii=False, separators=(',', ':')).encode('utf-8'),
                                        9, mtime=0)).decode()
    html = (rd('src/template.html')
            .replace('/*@CSS@*/', rd('src/app.css'), 1)
            .replace('/*@APP@*/', rd('src/app.js'), 1)
            .replace('/*@SPRITES@*/', rd(f'data/{reg}/site/sprites.json'), 1)
            .replace('@REGSEL@', selector(reg), 1)
            .replace('@REG@', nombre)
            .replace('@DZ@', dz, 1))
    assert '/*@' not in html.split('</head>')[0] and '@DZ@' not in html and '@REG' not in html.split('<script')[0]
    with open(os.path.join(R, f'{reg}.html'), 'w', encoding='utf-8') as f:
        f.write(html)
    print(f'{reg}.html: {len(html.encode()) // 1024} KB')

shutil.copyfile(os.path.join(R, f'{portada}.html'), os.path.join(R, 'index.html'))
print(f'index.html = {portada}.html')
