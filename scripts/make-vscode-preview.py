"""Render the VS Code / Cursor README preview from the engine's real findings on the sample file.
Run from the repo root: CHROME=/path/to/chrome python3 scripts/make-vscode-preview.py"""
import asyncio, html, json, os, pathlib, subprocess
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'vscode-extension' / 'images'
data = json.loads(subprocess.check_output(['node', '-e', """
const G = require('./core/gdpr-core.js'); global.window = {}; eval(require('fs').readFileSync('web/public/samples.js', 'utf8'));
const code = window.GDPR_SAMPLES.code;
process.stdout.write(JSON.stringify({ code, findings: G.analyzeCode(code, 'signup.jsx') }));"""], cwd=ROOT))
lines = data['code'].split('\n')
findings = data['findings']
COLORS = {'critical': '#f14c4c', 'high': '#f14c4c', 'medium': '#cca700', 'low': '#3794ff', 'info': '#9d9d9d'}

def render_line(i, text):
    spans = sorted([f for f in findings if f['line'] == i], key=lambda f: f['column'])
    out, pos = '', 0
    for f in spans:
        if f['column'] < pos: continue
        out += html.escape(text[pos:f['column']])
        out += f'<span class="sq" style="text-decoration-color:{COLORS[f["severity"]]}">{html.escape(text[f["column"]:f["endColumn"]])}</span>'
        pos = f['endColumn']
    return out + html.escape(text[pos:])

hover = next(f for f in findings if f['ruleId'] == 'google-fonts')
problems = ''.join(f'<div class="p"><i style="background:{COLORS[f["severity"]]}"></i>{html.escape(f["message"])}<span>signup.jsx [{f["line"]+1}, {f["column"]+1}]</span></div>' for f in findings[:6])
code_html = ''.join(f'<div class="l"><b>{i+1}</b><span>{render_line(i, t) or "&nbsp;"}</span></div>' for i, t in enumerate(lines))
page = f"""<!doctype html><html><head><meta charset="utf-8"><style>
body{{margin:0;width:1280px;height:800px;background:#1e1e1e;color:#d4d4d4;font:14px/1.6 Menlo,Consolas,'DejaVu Sans Mono',monospace;overflow:hidden}}
.top{{height:36px;background:#323233;display:flex;align-items:center;padding:0 14px;color:#ccc;font:13px system-ui,sans-serif;gap:8px}}
.tab{{height:36px;display:flex;align-items:center;padding:0 16px;background:#1e1e1e;border-top:2px solid #0e4a55;font:13px system-ui,sans-serif}}
.ed{{padding:14px 0;height:470px;position:relative}}.l{{display:flex;white-space:pre}}.l b{{width:56px;text-align:right;padding-right:22px;color:#6e7681;font-weight:400}}
.sq{{text-decoration:underline wavy;text-underline-offset:4px;text-decoration-thickness:1.5px}}
.hover{{position:absolute;left:210px;top:{22 + 22.4 * (hover['line'] + 1)}px;width:640px;background:#252526;border:1px solid #454545;border-radius:4px;box-shadow:0 8px 24px rgba(0,0,0,.5);font:13px/1.5 system-ui,sans-serif;padding:10px 12px;color:#ccc}}
.hover b{{color:#fff}}.hover .src{{color:#9d9d9d;margin-top:6px}}.hover .fix{{color:#3794ff;margin-top:8px}}
.panel{{position:absolute;left:0;right:0;bottom:24px;height:250px;background:#181818;border-top:1px solid #333;font:13px system-ui,sans-serif}}
.panel h4{{margin:0;padding:8px 16px;font-weight:600;color:#e7e7e7;border-bottom:1px solid #2b2b2b;font-size:12px;letter-spacing:.04em}}
.p{{padding:6px 16px;display:flex;gap:10px;align-items:center}}.p i{{width:10px;height:10px;border-radius:50%;flex:none}}.p span{{color:#8b8b8b;margin-left:auto}}
.status{{position:absolute;left:0;right:0;bottom:0;height:24px;background:#0e4a55;color:#fff;font:12px system-ui,sans-serif;display:flex;align-items:center;padding:0 12px;gap:16px}}
</style></head><body>
<div class="top">Cursor — signup.jsx</div><div class="tab">signup.jsx</div>
<div class="ed">{code_html}
<div class="hover"><b>{html.escape(hover['message'])}</b><br>→ {html.escape(hover['recommendation'])}<div class="src">GDPR({hover['ruleId']}) · {html.escape('; '.join(hover['references'][:2]))}</div><div class="fix">Quick Fix…   GDPR: ignore this line</div></div></div>
<div class="panel"><h4>PROBLEMS  {len(findings)}</h4>{problems}</div>
<div class="status">⛨ GDPR {len(findings)} / {len(findings)}</div></body></html>"""

async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    tmp = OUT / '_preview.html'; tmp.write_text(page, encoding='utf-8')
    async with async_playwright() as p:
        kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
        b = await p.chromium.launch(args=['--no-sandbox'], **kw)
        pg = await b.new_page(viewport={'width': 1280, 'height': 800})
        await pg.goto(tmp.as_uri()); await pg.wait_for_timeout(200)
        await pg.screenshot(path=str(OUT / 'preview-diagnostics.png'))
        await b.close()
    tmp.unlink()
    print('wrote', OUT / 'preview-diagnostics.png')

asyncio.run(main())
