#!/usr/bin/env node
// GDPR Compliance Suite CLI — for local use and CI pipelines.
'use strict';
const fs = require('fs');
const path = require('path');
const G = require('../core/gdpr-core.js');

const HELP = `
gdpr-check — GDPR compliance checks for code and websites

Usage:
  gdpr-check code [dir] [--min low] [--fail-on high] [--json] [--report out.md]
  gdpr-check url <url> [--region DE] [--fail-on high] [--json] [--report out.md]
  gdpr-check site <url> [--max 25] [--baseline file.json] [--fail-on-new] [--fail-on high] [--json] [--report out.md]
  gdpr-check inventory [dir] [--out ropa.md]

Options:
  --min <sev>       lowest severity to report (critical|high|medium|low|info), default low
  --fail-on <sev>   exit code 1 if a finding of this severity or worse exists (default: never)
  --json            print JSON instead of text
  --report <file>   also write a Markdown report
  --region <EU|DE>  apply German-specific checks (Impressum)
  --max <n>         pages to check with "site" (default 25, no upper limit)
  --baseline <file> compare with the result saved there, then save the new result
  --fail-on-new     exit code 1 if a problem appears that the baseline did not have

Suppress single lines with "gdpr-ignore" or "gdpr-ignore-next-line" comments,
and whole files/folders via a .gdprignore file (glob patterns, one per line).
`;

const COLORS = { critical: '\x1b[41m\x1b[97m', high: '\x1b[31m', medium: '\x1b[33m', low: '\x1b[36m', info: '\x1b[90m' };
const RESET = '\x1b[0m';
const tty = process.stdout.isTTY;
const color = (sev, s) => (tty ? COLORS[sev] + s + RESET : s);

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); const next = argv[i + 1]; if (next && !next.startsWith('--')) { out[k] = next; i++; } else out[k] = true; } else out._.push(a);
  }
  return out;
}

function walk(dir, files = []) {
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return files; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!G.IGNORE_DIRS.includes(e.name) && !e.name.startsWith('.')) walk(p, files); }
    else if (e.isFile()) {
      const ext = path.extname(e.name).slice(1).toLowerCase();
      if ((G.CODE_EXTENSIONS.includes(ext) || e.name.startsWith('.env')) && !/\.min\.js$|package-lock\.json$|\.map$/.test(e.name)) files.push(p);
    }
  }
  return files;
}

// .gdprignore: one pattern per line (# comments). Supports * and ** globs, matched against the relative path.
function loadIgnore(root) {
  let txt = '';
  try { txt = fs.readFileSync(path.join(root, '.gdprignore'), 'utf8'); } catch (e) { return () => false; }
  const res = txt.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map(G.globToRegExp);
  return (rel) => res.some((r) => r.test(rel.split(path.sep).join('/')));
}

function failCheck(findings, failOn) {
  if (!failOn) return 0;
  const idx = G.SEVERITIES.indexOf(failOn);
  return findings.some((f) => G.SEVERITIES.indexOf(f.severity) <= idx) ? 1 : 0;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  if (!cmd || args.help || cmd === 'help') { console.log(HELP); return; }

  if (cmd === 'code' || cmd === 'inventory') {
    const root = path.resolve(args._[1] || '.');
    if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) { console.error('Not a directory: ' + root); process.exitCode = 2; return; }
    if (args['fail-on'] && !G.SEVERITIES.includes(args['fail-on'])) { console.error('--fail-on must be one of ' + G.SEVERITIES.join(', ')); process.exitCode = 2; return; }
    const ignored = loadIgnore(root);
    const files = walk(root).filter((f) => !ignored(path.relative(root, f)));
    const findings = []; const inv = new Map();
    for (const f of files) {
      let text; try { if (fs.statSync(f).size > 1024 * 1024) continue; text = fs.readFileSync(f, 'utf8'); } catch (e) { continue; }
      const rel = path.relative(root, f) || path.basename(f);
      if (cmd === 'code') findings.push(...G.analyzeCode(text, rel, { minSeverity: args.min || 'low' }));
      else G.collectDataInventory(text, rel).forEach((e) => { const c = inv.get(e.field) || Object.assign({ locations: [] }, e); if (c.locations.length < 5) c.locations.push(rel + ':' + e.lines[0]); inv.set(e.field, c); });
    }
    if (cmd === 'inventory') {
      const md = G.ropaMarkdown([...inv.values()], { system: path.basename(root) });
      if (args.out) { fs.writeFileSync(args.out, md); console.log('Wrote ' + args.out + ' (' + inv.size + ' fields)'); } else console.log(md);
      return;
    }
    if (args.json) console.log(JSON.stringify({ files: files.length, findings }, null, 2));
    else {
      findings.sort((a, b) => G.SEVERITIES.indexOf(a.severity) - G.SEVERITIES.indexOf(b.severity));
      for (const f of findings) console.log(color(f.severity, f.severity.toUpperCase().padEnd(8)) + ' ' + f.file + ':' + (f.line + 1) + ':' + (f.column + 1) + '  ' + f.message + '  [' + f.ruleId + ']');
      const c = {}; G.SEVERITIES.forEach((s) => (c[s] = findings.filter((f) => f.severity === s).length));
      console.log('\n' + files.length + ' files · ' + findings.length + ' findings · ' + G.SEVERITIES.map((s) => c[s] + ' ' + s).join(', '));
    }
    if (args.report) fs.writeFileSync(args.report, G.codeReportMarkdown(findings, { files: files.length }));
    process.exitCode = failCheck(findings, args['fail-on']);
    return;
  }

  if (cmd === 'url') {
    const target = args._[1];
    if (!target) { console.error('Missing URL'); process.exitCode = 2; return; }
    const { scanUrl } = require('../core/fetch-page.js');
    const r = await scanUrl(target, { region: args.region || 'EU', allowPrivate: true });
    if (args.json) console.log(JSON.stringify(r, null, 2));
    else {
      console.log('\n' + r.url + '\nScore ' + r.score + '/100  Grade ' + r.grade + '\n');
      r.findings.forEach((f) => { console.log(color(f.severity, f.severity.toUpperCase().padEnd(8)) + ' ' + f.title); if (f.evidence.length) console.log('         ' + f.evidence.slice(0, 3).join(' | ')); });
      r.passed.forEach((p) => console.log((tty ? '\x1b[32m' : '') + '✓        ' + p + (tty ? RESET : '')));
      console.log('\n' + r.note);
    }
    if (args.report) fs.writeFileSync(args.report, G.pageReportMarkdown(r));
    process.exitCode = failCheck(r.findings, args['fail-on']);
    return;
  }

  if (cmd === 'site') {
    const target = args._[1];
    if (!target) { console.error('Missing URL'); process.exitCode = 2; return; }
    const { crawlSite } = require('../core/fetch-page.js');
    const max = Math.max(1, +args.max || 25);
    const r = await crawlSite(target, { max, budgetMs: Math.max(30000, max * 4000), region: args.region || 'EU', allowPrivate: true, onPage: (p, n) => { if (!args.json) process.stderr.write('\r' + n + '/' + max + ' pages checked'); } });
    if (!args.json) process.stderr.write('\n');
    let diff = null;
    if (args.baseline) {
      let prev = null; try { prev = JSON.parse(fs.readFileSync(args.baseline, 'utf8')); } catch (e) { /* first run */ }
      if (prev) diff = G.diffReports(prev, r);
      fs.mkdirSync(path.dirname(path.resolve(args.baseline)), { recursive: true });
      fs.writeFileSync(args.baseline, JSON.stringify({ url: r.url, scannedAt: r.scannedAt, score: r.score, findings: r.findings.map((f) => ({ id: f.id, severity: f.severity, title: f.title })) }, null, 2));
    }
    if (args.json) console.log(JSON.stringify(Object.assign({}, r, diff ? { diff } : {}), null, 2));
    else {
      console.log('\n' + r.title + '  ·  ' + r.pages.length + ' pages\nScore ' + r.score + '/100  Grade ' + r.grade + '\n');
      r.findings.forEach((f) => console.log(color(f.severity, f.severity.toUpperCase().padEnd(8)) + ' ' + f.title + '  (' + f.pages.length + ' page' + (f.pages.length > 1 ? 's' : '') + ')'));
      if (diff) {
        console.log('\nSince last check: ' + diff.added.length + ' new, ' + diff.fixed.length + ' fixed');
        diff.added.forEach((f) => console.log('  + ' + f.title));
        diff.fixed.forEach((f) => console.log('  - ' + f.title));
      }
      console.log('\n' + r.note);
    }
    if (args.report) fs.writeFileSync(args.report, G.pageReportMarkdown(r) + '\n\n## Pages\n\n| Page | Grade | Score |\n|---|---|---|\n' + r.pages.map((p) => '| ' + p.url + ' | ' + p.grade + ' | ' + p.score + ' |').join('\n') + (diff ? '\n\n## Since last check\n\n' + (diff.added.map((f) => '- New: ' + f.title).concat(diff.fixed.map((f) => '- Fixed: ' + f.title)).join('\n') || 'No changes.') : '') + '\n');
    let code = failCheck(r.findings, args['fail-on']);
    if (args['fail-on-new'] && diff && diff.added.length) code = 1;
    process.exitCode = code;
    return;
  }

  console.error('Unknown command: ' + cmd + '\n' + HELP);
  process.exitCode = 2;
}

main().catch((e) => { console.error('Error: ' + e.message); process.exitCode = 2; });
