"""Arma index.html a partir de src/ y data/site/.

  src/template.html   esqueleto de la página (marcadores /*@CSS@*/, /*@APP@*/, /*@SPRITES@*/, @DZ@)
  src/app.css         estilos
  src/app.js          código de la app (incluye las noticias)
  data/site/*.json    datos que lee la página; sprites.json va sin comprimir, el resto se comprime con gzip

Uso: python3 scripts/build.py   (escribe index.html en la raíz del repo)
"""
import base64, gzip, json, os

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read()

orden = json.loads(rd('data/site/_orden.json'))
datos = {k: json.loads(rd(f'data/site/{k}.json')) for k in orden}
dz = base64.b64encode(gzip.compress(json.dumps(datos, ensure_ascii=False, separators=(',', ':')).encode('utf-8'), 9, mtime=0)).decode()

html = (rd('src/template.html')
        .replace('/*@CSS@*/', rd('src/app.css'), 1)
        .replace('/*@APP@*/', rd('src/app.js'), 1)
        .replace('/*@SPRITES@*/', rd('data/site/sprites.json'), 1)
        .replace('@DZ@', dz, 1))
assert '/*@' not in html.split('</head>')[0] and '@DZ@' not in html
open(os.path.join(R, 'index.html'), 'w', encoding='utf-8').write(html)
print(f'index.html: {len(html.encode()) // 1024} KB')
