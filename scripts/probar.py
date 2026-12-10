"""Prueba rápida de la página (web/, ya armada con `npm run build`) con Playwright (Chromium sin ventana).

    python3 scripts/probar.py              levanta vite preview y prueba la portada y cada regulación con datos
    python3 scripts/probar.py --fotos      además guarda capturas en .prueba/
    python3 scripts/probar.py --anchos=1366,1920   escritorio en esos anchos (por defecto 1280)
    python3 scripts/probar.py http://localhost:4173/ http://localhost:4173/mc/   esas URL (servidor ya levantado)

Revisa:
  - que no haya pageerror ni errores de consola
  - que diga "Actualizado al …" y que el resumen muestre equipos y torneos
  - que cada pestaña y subsección se abra con contenido y sin errores
  - en celular (390 px): que la página no tenga scroll horizontal
Sale con código 1 si algo falla.

Requiere una vez: python -m pip install playwright && python -m playwright install chromium
"""
import json, os, pathlib, re, shutil, socket, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright

R = pathlib.Path(__file__).resolve().parent.parent
URL = None
FOTOS = '--fotos' in sys.argv
OUT = R / '.prueba'
ANCHOS = next(([int(x) for x in a.split('=', 1)[1].split(',')] for a in sys.argv if a.startswith('--anchos=')), [1280])


def probar(pw, nombre, viewport, movil):
    fallas, errores = [], []
    b = pw.chromium.launch()
    ctx = b.new_context(viewport=viewport, is_mobile=movil, has_touch=movil, device_scale_factor=2 if movil else 1)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errores.append(f'pageerror: {e}'))
    pg.on('console', lambda m: m.type == 'error' and errores.append(f'console: {m.text}'))
    t0 = time.time()
    pg.goto(URL)
    try:
        pg.wait_for_function("(document.getElementById('upd')||{}).textContent?.startsWith('Actualizado al')", timeout=20000)
    except Exception:
        fallas.append('no aparece "Actualizado al …"')
    carga = time.time() - t0
    upd = pg.text_content('#upd') or ''
    lede = re.sub(r'\s+', ' ', pg.text_content('#lede') or '')
    m = re.search(r'(\d+) torneos?.*?(\d+) equipos', lede)
    if not m:
        fallas.append(f'resumen sin equipos/torneos: "{lede[:80]}"')

    def scroll_h():
        return pg.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')

    vistas = 0
    for grupo in pg.eval_on_selector_all('#tabs button', 'bs => bs.map(b => b.dataset.group)'):
        pg.click(f'#tabs button[data-group="{grupo}"]')
        pg.wait_for_timeout(150)
        subs = pg.eval_on_selector_all('#subtabs button', 'bs => bs.map((b, i) => i)') or [None]
        for i in subs:
            if i is not None:
                pg.locator('#subtabs button').nth(i).click()
                pg.wait_for_timeout(150)
            sec = pg.locator('section.pg:not([hidden])')
            sid = sec.first.get_attribute('id') if sec.count() else None
            txt = sec.first.inner_text() if sec.count() else ''
            vistas += 1
            if not sid or len(txt.strip()) < 40:
                fallas.append(f'{grupo}/{i}: sección vacía ({sid})')
            if movil and scroll_h() > 1:
                fallas.append(f'{grupo}/{sid}: scroll horizontal de {scroll_h()} px')
            if FOTOS:
                OUT.mkdir(exist_ok=True)
                vista = URL.rstrip('/').rsplit('/', 1)[-1] if URL.rstrip('/').count('/') > 2 else 'portada'
                pg.screenshot(path=str(OUT / f'{vista}-{nombre}-{sid}.png'), full_page=False)
    b.close()
    fallas += errores
    estado = 'OK' if not fallas else 'FALLA'
    print(f'[{nombre}] {estado} · {upd} · {m.group(2) if m else "?"} equipos, {m.group(1) if m else "?"} torneos · '
          f'{vistas} vistas · carga {carga:.1f} s')
    for f in fallas[:30]:
        print('   -', f)
    return not fallas


def servidor():
    """vite preview de web/build en un puerto libre; devuelve (proceso, url base)."""
    W = R / 'web'
    if not (W / 'build' / 'index.html').exists():
        sys.exit('No está armada la página: cd web && npm run build')
    with socket.socket() as so:
        so.bind(('127.0.0.1', 0))
        port = so.getsockname()[1]
    node = shutil.which('node') or sys.exit('falta node')
    pr = subprocess.Popen([node, 'node_modules/vite/bin/vite.js', 'preview', '--port', str(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'],
                          cwd=W, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    base = f'http://127.0.0.1:{port}/'
    for _ in range(100):
        try:
            urllib.request.urlopen(base, timeout=1)
            return pr, base
        except Exception:
            time.sleep(0.2)
    pr.kill()
    sys.exit('vite preview no arrancó')


if __name__ == '__main__':
    urls = [a for a in sys.argv[1:] if a.startswith('http')]
    pags = urls
    proc = None
    if not pags:
        proc, base = servidor()
        regs = json.load(open(R / 'web' / 'src' / 'lib' / 'generated' / 'regs.json', encoding='utf-8'))
        pags = [base] + [f'{base}{r["id"]}/' for r in regs['todas'] if r['datos']]
    ok = True
    try:
      with sync_playwright() as pw:
        for pag in pags:
            URL = pag
            print(pag)
            for an in ANCHOS:
                ok = probar(pw, 'escritorio' if an == 1280 else f'escritorio-{an}', {'width': an, 'height': 900 if an < 1600 else 1080}, False) and ok
            ok = probar(pw, 'celular', {'width': 390, 'height': 844}, True) and ok
    finally:
        if proc:
            proc.kill()
    sys.exit(0 if ok else 1)
