"""Render Chrome Web Store screenshots (1280x800), promo tile (440x280) and marquee (1400x560)
in English and German, plus the VS Code README preview image.

Run from the repo root:
  (cd store/demo-site && python3 -m http.server 8099) &
  CHROME=/path/to/chrome python3 scripts/make-store-assets.py
"""
import asyncio, base64, json, os, pathlib, subprocess, tempfile
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
EXT = ROOT / 'chrome-extension'
OUT = ROOT / 'store' / 'chrome'
FONTS = ROOT / 'web' / 'public' / 'fonts'
DEMO = 'http://127.0.0.1:8099/'
KW = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}

CAPTIONS = {
    'en': [
        ('See GDPR problems on any website in one click', 'A grade, the problems sorted by severity, and the fix for each one.'),
        ('Catch trackers that fire before consent', 'Fresh scan clears the site\'s data, reloads it and records what runs before anyone agrees.'),
        ('Every cookie, sorted by purpose and lifetime', 'Analytics, marketing and necessary cookies, with tracking cookies older than 13 months flagged.'),
        ('See where visitor data goes', 'Each third-party service with its company and country: EU, adequate, USA or unsafe.'),
        ('Fixes with the legal background', 'Google Fonts, YouTube, pre-ticked boxes and more, with the article or ruling behind each finding.'),
    ],
    'de': [
        ('DSGVO-Probleme jeder Website mit einem Klick', 'Eine Note, die Probleme nach Schwere sortiert und die Lösung für jedes einzelne.'),
        ('Tracking vor der Einwilligung aufdecken', '„Frisch prüfen“ löscht die Seitendaten, lädt neu und zeichnet auf, was vor jeder Zustimmung läuft.'),
        ('Jedes Cookie nach Zweck und Laufzeit', 'Statistik, Marketing und notwendige Cookies, Tracking-Cookies über 13 Monate markiert.'),
        ('Sehen, wohin Besucherdaten fließen', 'Jeder Drittanbieter mit Firma und Land: EU, angemessen, USA oder unsicher.'),
        ('Lösungen mit rechtlichem Hintergrund', 'Google Fonts, YouTube, vorausgewählte Häkchen und mehr, jeweils mit Artikel oder Urteil.'),
    ],
}
TILE = {'en': ('GDPR & Cookie Checker', 'Consent, Google Fonts, trackers'), 'de': ('DSGVO & Cookie Check', 'Consent, Google Fonts, Tracker')}
MARQUEE = {'en': ('Is this website GDPR-ready?', 'Trackers before consent, cookies, Google Fonts, embeds and data transfers, checked in one click. Free and open source.'),
           'de': ('Ist diese Website DSGVO-konform?', 'Tracking vor der Einwilligung, Cookies, Google Fonts, Einbindungen und Datenübermittlungen mit einem Klick prüfen. Kostenlos und Open Source.')}

FONT_CSS = f"""@font-face{{font-family:A;font-weight:800;src:url({(FONTS / 'archivo-latin-800-normal.woff2').as_uri()})}}
@font-face{{font-family:B;font-weight:400;src:url({(FONTS / 'atkinson-hyperlegible-latin-400-normal.woff2').as_uri()})}}"""


def b64(p):
    return 'data:image/png;base64,' + base64.b64encode(pathlib.Path(p).read_bytes()).decode()


def shot_html(site, popup, title, sub):
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{FONT_CSS}
*{{box-sizing:border-box}}body{{margin:0;width:1280px;height:800px;overflow:hidden;font-family:B;display:grid;grid-template-columns:430px 1fr;background:#0e4a55}}
.cap{{color:#fff;padding:72px 40px 0 56px}}.cap img{{width:56px;height:56px;border-radius:12px}}
h1{{font:800 44px/1.08 A;margin:36px 0 18px}}p{{font-size:22px;line-height:1.45;color:#cfe3e6;margin:0}}
.stage{{position:relative;background:#e9edf6;overflow:hidden}}
.bar{{height:44px;background:#f4f5f8;border-bottom:1px solid #d5d9e3;display:flex;align-items:center;padding:0 16px;gap:10px}}
.dot{{width:12px;height:12px;border-radius:50%;background:#d0d4dd}}.url{{flex:1;height:28px;border-radius:14px;background:#fff;margin-left:12px}}
.ext{{width:26px;height:26px;border-radius:6px;background:url({b64(EXT / 'icons' / 'icon32.png')}) center/22px no-repeat #e4e9f7}}
.site{{position:absolute;top:44px;left:0;width:850px;opacity:.55;filter:saturate(.7)}}
.popup{{position:absolute;top:52px;right:26px;width:440px;border-radius:10px;box-shadow:0 20px 60px rgba(0,20,80,.35),0 0 0 1px rgba(0,0,0,.08);overflow:hidden}}
.gold{{display:none}}
</style></head><body>
<div class="cap"><img src="{b64(EXT / 'icons' / 'icon128.png')}"><h1>{title}</h1><p>{sub}</p></div>
<div class="stage"><div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="url"></span><span class="ext"></span></div>
<img class="site" src="{b64(site)}"><img class="popup" src="{b64(popup)}"></div><div class="gold"></div></body></html>"""


def tile_html(name, sub):
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{FONT_CSS}
body{{margin:0;width:440px;height:280px;background:#0e4a55;color:#fff;font-family:B;display:flex;flex-direction:column;justify-content:center;padding:0 36px;box-sizing:border-box;position:relative}}
img{{width:72px;height:72px;border-radius:14px}}b{{font:800 34px/1.05 A;margin:18px 0 8px}}span{{font-size:19px;color:#cfe3e6}}
i{{display:none}}</style></head><body>
<img src="{b64(EXT / 'icons' / 'icon128.png')}"><b>{name}</b><span>{sub}</span><i></i></body></html>"""


def marquee_html(title, sub, popup):
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{FONT_CSS}
body{{margin:0;width:1400px;height:560px;background:#0e4a55;color:#fff;font-family:B;display:grid;grid-template-columns:1fr 520px;overflow:hidden;position:relative}}
.t{{padding:84px 0 0 80px}}img.i{{width:64px;height:64px;border-radius:12px}}h1{{font:800 56px/1.05 A;margin:28px 0 18px;max-width:14ch}}p{{font-size:24px;line-height:1.45;color:#cfe3e6;max-width:34ch;margin:0}}
img.p{{width:440px;margin-top:48px;border-radius:12px;box-shadow:0 24px 70px rgba(0,0,0,.45)}}i{{display:none}}</style></head><body>
<div class="t"><img class="i" src="{b64(EXT / 'icons' / 'icon128.png')}"><h1>{title}</h1><p>{sub}</p></div><div><img class="p" src="{b64(popup)}"></div><i></i></body></html>"""


async def popup_states(p, lang, tmp):
    ctx = await p.chromium.launch_persistent_context(tempfile.mkdtemp(), headless=True, locale=('de-DE' if lang == 'de' else 'en-GB'),
        args=['--no-sandbox', f'--disable-extensions-except={EXT}', f'--load-extension={EXT}', '--headless=new', f'--lang={"de" if lang == "de" else "en-GB"}'], **KW)
    sw = ctx.service_workers[0] if ctx.service_workers else await ctx.wait_for_event('serviceworker')
    eid = sw.url.split('/')[2]
    site = await ctx.new_page(); await site.set_viewport_size({'width': 1280, 'height': 900})
    await site.goto(DEMO); await site.wait_for_timeout(800); await site.reload(); await site.wait_for_timeout(1500)
    await site.screenshot(path=str(tmp / 'site.png'))
    tid = await sw.evaluate("(async()=>{const t=await chrome.tabs.query({url:'%s*'});return t[0].id})()" % DEMO)
    pop = await ctx.new_page(); await pop.set_viewport_size({'width': 440, 'height': 640})
    await pop.goto(f'chrome-extension://{eid}/popup/popup.html?tabId={tid}')
    await pop.wait_for_selector('#summary:not([hidden])'); await pop.wait_for_timeout(700)
    await pop.add_style_tag(content='body.full{max-width:440px} body.full main{max-height:356px} .score.pressed{animation:none}')
    clip = {'x': 0, 'y': 0, 'width': 440, 'height': 640}
    shots = []
    async def snap(name):
        await pop.wait_for_timeout(250); f = tmp / f'{name}.png'; await pop.screenshot(path=str(f), clip=clip); shots.append(f)
    await snap('s1')
    await pop.click('#fresh'); await pop.click('#fresh')
    for _ in range(80):
        if 'Fresh visit' in await pop.inner_text('#mode') or 'Frischer' in await pop.inner_text('#mode'): break
        await pop.wait_for_timeout(500)
    await pop.locator('#p-issues details').first.click(); await snap('s2')
    await pop.locator('#p-issues details').first.click()
    await pop.click('[data-tab=cookies]'); await snap('s3')
    await pop.click('[data-tab=trackers]'); await snap('s4')
    await pop.click('[data-tab=issues]')
    gf = pop.locator('#p-issues details', has_text='Google Fonts').first
    await gf.click(); await gf.scroll_into_view_if_needed(); await pop.evaluate("document.querySelector('main').scrollTop = document.querySelector('#p-issues details[open]').offsetTop - 8"); await snap('s5')
    await ctx.close()
    return tmp / 'site.png', shots


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files'], **KW)
        page = await browser.new_page()
        for lang in ('en', 'de'):
            tmp = pathlib.Path(tempfile.mkdtemp())
            site, shots = await popup_states(p, lang, tmp)
            for i, (shot, (t, s)) in enumerate(zip(shots, CAPTIONS[lang]), 1):
                f = tmp / 'c.html'; f.write_text(shot_html(site, shot, t, s), encoding='utf-8')
                await page.set_viewport_size({'width': 1280, 'height': 800}); await page.goto(f.as_uri()); await page.wait_for_timeout(200)
                await page.screenshot(path=str(OUT / f'screenshot-{lang}-{i}.png'))
            f = tmp / 't.html'; f.write_text(tile_html(*TILE[lang]), encoding='utf-8')
            await page.set_viewport_size({'width': 440, 'height': 280}); await page.goto(f.as_uri()); await page.wait_for_timeout(150)
            await page.screenshot(path=str(OUT / f'promo-tile-{lang}-440x280.png'))
            f = tmp / 'm.html'; f.write_text(marquee_html(*MARQUEE[lang], shots[0]), encoding='utf-8')
            await page.set_viewport_size({'width': 1400, 'height': 560}); await page.goto(f.as_uri()); await page.wait_for_timeout(150)
            await page.screenshot(path=str(OUT / f'marquee-{lang}-1400x560.png'))
        await browser.close()
    print('store assets written to', OUT)

asyncio.run(main())
