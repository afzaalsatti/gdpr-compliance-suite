"""Render 1200x630 social preview images for every landing page into web/public/og/.
Needs: pip install playwright && playwright install chromium (or set CHROME=/path/to/chrome)."""
import asyncio, json, os, subprocess, html, pathlib
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / 'web' / 'public'
pages = json.loads(subprocess.check_output(['node', '-e', "process.stdout.write(JSON.stringify(require('./web/seo/pages.js')))"], cwd=ROOT))

def slug(p):
    return 'home' if p['path'] == '/' else p['path'].strip('/').replace('/', '-')

TPL = """<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:A;font-weight:800;src:url(file://%(pub)s/fonts/archivo-latin-800-normal.woff2)}
@font-face{font-family:B;font-weight:400;src:url(file://%(pub)s/fonts/atkinson-hyperlegible-latin-400-normal.woff2)}
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#fff;font-family:B;color:#141a2e;position:relative;overflow:hidden}
.band{height:96px;background:#0e4a55;display:flex;align-items:center;padding:0 64px;gap:16px;color:#fff;font:800 34px A}
.band img{width:52px;height:52px;border-radius:10px}
.main{display:grid;grid-template-columns:1fr 300px;gap:40px;padding:56px 64px 0;align-items:center}
h1{font:800 64px/1.04 A;margin:0;letter-spacing:-.01em}
p{font-size:28px;line-height:1.35;color:#545c75;margin:22px 0 0;max-width:34ch}
.stamp{width:300px;height:300px;transform:rotate(-8deg);color:#0e4a55}
.foot{display:none}
</style></head><body>
<div class="band"><img src="file://%(pub)s/logo.png">GDPR Check</div>
<div class="main"><div><h1>%(h1)s</h1><p>%(sub)s</p></div>
<svg class="stamp" viewBox="0 0 200 200"><defs><path id="r" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0"/></defs>
<g fill="currentColor" stroke="currentColor"><circle cx="100" cy="100" r="94" fill="none" stroke-width="5"/><circle cx="100" cy="100" r="60" fill="none" stroke-width="2.5"/>
<text font-family="A" font-weight="800" font-size="13.2" letter-spacing="1.4" stroke="none"><textPath href="#r" textLength="458">%(ring)s</textPath></text>
<path d="M72 102 l20 20 l38 -42" fill="none" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></g></svg></div>
<div class="foot"></div></body></html>"""

async def main():
    async with async_playwright() as p:
        kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
        b = await p.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files'], **kw)
        pg = await b.new_page(viewport={'width': 1200, 'height': 630})
        for page in pages:
            de = page['lang'] == 'de'
            sub = 'Kostenlos, Open Source, ohne Anmeldung' if de else 'Free, open source, no sign-up'
            ring = ('DSGVO CHECK · KOSTENLOS · OPEN SOURCE · ' if de else 'GDPR CHECK · FREE · OPEN SOURCE · ')
            tmp = PUB / 'og' / '_tmp.html'
            tmp.write_text(TPL % {'pub': PUB, 'h1': html.escape(page['h1']), 'sub': sub, 'ring': ring}, encoding='utf-8')
            await pg.goto(tmp.as_uri()); await pg.wait_for_timeout(150)
            await pg.screenshot(path=str(PUB / 'og' / (slug(page) + '.png')))
        tmp.unlink()
        await b.close()
    print('rendered', len(pages), 'images')

asyncio.run(main())
