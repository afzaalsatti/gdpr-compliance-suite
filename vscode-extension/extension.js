// GDPR Compliance Checker — VS Code / Cursor extension (plain CommonJS, no build step)
'use strict';
const vscode = require('vscode');
const path = require('path');
const G = require('./lib/gdpr-core.js');

const SOURCE = 'GDPR';
const SEV_MAP = {
  critical: vscode.DiagnosticSeverity.Error,
  high: vscode.DiagnosticSeverity.Error,
  medium: vscode.DiagnosticSeverity.Warning,
  low: vscode.DiagnosticSeverity.Information,
  info: vscode.DiagnosticSeverity.Hint
};
const MAX_BYTES = 1024 * 1024;

let collection;
let statusItem;
const timers = new Map();

function cfg() { return vscode.workspace.getConfiguration('gdpr'); }

function isSupported(doc) {
  if (!doc || doc.uri.scheme === 'output' || doc.uri.scheme === 'git') return false;
  const ext = path.extname(doc.fileName).slice(1).toLowerCase();
  const base = path.basename(doc.fileName).toLowerCase();
  if (base.startsWith('.env')) return true;
  if (G.CODE_EXTENSIONS.includes(ext)) return true;
  return doc.isUntitled && ['javascript', 'typescript', 'html', 'python', 'java', 'php', 'javascriptreact', 'typescriptreact'].includes(doc.languageId);
}

function inIgnoredDir(fsPath) {
  if (fsPath.split(/[\\/]/).some((seg) => G.IGNORE_DIRS.includes(seg))) return true;
  const rel = vscode.workspace.asRelativePath(fsPath, false).replace(/\\/g, '/');
  return (cfg().get('exclude') || []).some((g) => { try { return G.globToRegExp(g).test(rel); } catch (e) { return false; } });
}

function toDiagnostic(f) {
  const range = new vscode.Range(f.line, f.column, f.line, f.endColumn);
  const msg = f.message + '\n→ ' + f.recommendation + (f.references && f.references.length ? '\n[' + f.references.join('; ') + ']' : '');
  const d = new vscode.Diagnostic(range, msg, SEV_MAP[f.severity]);
  d.source = SOURCE;
  d.code = { value: f.ruleId, target: vscode.Uri.parse(refUrl(f)) };
  return d;
}

function refUrl(f) {
  const ref = (f.references || []).find((r) => /GDPR Art\. \d+/.test(r));
  if (ref) { const n = ref.match(/Art\. (\d+)/)[1]; return 'https://gdpr-info.eu/art-' + n + '-gdpr/'; }
  return 'https://gdpr-info.eu/';
}

function analyzeDocument(doc) {
  if (!cfg().get('enable') || !isSupported(doc)) return;
  if (!doc.isUntitled && inIgnoredDir(doc.fileName)) { collection.delete(doc.uri); return; }
  const text = doc.getText();
  if (text.length > MAX_BYTES) return;
  const findings = G.analyzeCode(text, path.basename(doc.fileName), { minSeverity: cfg().get('minSeverity') });
  collection.set(doc.uri, findings.map(toDiagnostic));
  updateStatus();
}

function schedule(doc) {
  clearTimeout(timers.get(doc.uri.toString()));
  timers.set(doc.uri.toString(), setTimeout(() => analyzeDocument(doc), 600));
}

function updateStatus() {
  const ed = vscode.window.activeTextEditor;
  let total = 0; let file = 0;
  collection.forEach((uri, diags) => { total += diags.length; if (ed && uri.toString() === ed.document.uri.toString()) file = diags.length; });
  statusItem.text = '$(shield) GDPR ' + (file ? file + ' / ' + total : total);
  statusItem.tooltip = 'GDPR findings: ' + file + ' in this file, ' + total + ' total. Click to scan workspace.';
  statusItem.backgroundColor = file ? new vscode.ThemeColor('statusBarItem.warningBackground') : undefined;
}

/* ---------------------------- Quick fixes ---------------------------- */

const COMMENT = {
  py: '#', rb: '#', yml: '#', yaml: '#', sh: '#', properties: '#', env: '#', tf: '#',
  sql: '--', html: '<!--', htm: '<!--', xml: '<!--', vue: '//', svelte: '//', astro: '//', css: '/*', scss: '//', less: '//', sass: '//', twig: '{#', erb: '<%#', hbs: '{{!--', ejs: '<%#'
};
function ignoreComment(doc, indent) {
  const ext = path.extname(doc.fileName).slice(1).toLowerCase();
  const c = COMMENT[ext] || '//';
  const close = { '<!--': ' -->', '/*': ' */', '{#': ' #}', '<%#': ' %>', '{{!--': ' --}}' }[c] || '';
  return indent + c + ' gdpr-ignore-next-line' + close + '\n';
}

class GdprCodeActions {
  provideCodeActions(doc, range, context) {
    const ours = context.diagnostics.filter((d) => d.source === SOURCE);
    if (!ours.length) return [];
    const findings = G.analyzeCode(doc.getText(), path.basename(doc.fileName));
    const actions = [];
    for (const diag of ours) {
      const f = findings.find((x) => x.line === diag.range.start.line && x.column === diag.range.start.character && x.ruleId === (diag.code && diag.code.value));
      if (f && f.fix) {
        const a = new vscode.CodeAction(f.fix.title, vscode.CodeActionKind.QuickFix);
        a.edit = new vscode.WorkspaceEdit();
        a.edit.replace(doc.uri, new vscode.Range(f.fix.line, f.fix.start, f.fix.line, f.fix.end), f.fix.replacement);
        a.diagnostics = [diag]; a.isPreferred = true;
        actions.push(a);
      }
      const line = doc.lineAt(diag.range.start.line);
      const ign = new vscode.CodeAction('GDPR: ignore this line', vscode.CodeActionKind.QuickFix);
      ign.edit = new vscode.WorkspaceEdit();
      ign.edit.insert(doc.uri, new vscode.Position(line.lineNumber, 0), ignoreComment(doc, line.text.match(/^\s*/)[0]));
      ign.diagnostics = [diag];
      actions.push(ign);
    }
    return actions;
  }
}

/* --------------------------- Workspace scan --------------------------- */

async function workspaceFiles() {
  const include = '**/*.{' + G.CODE_EXTENSIONS.join(',') + '}';
  const exclude = '{' + G.IGNORE_DIRS.map((d) => '**/' + d + '/**').concat(cfg().get('exclude') || []).join(',') + '}';
  return vscode.workspace.findFiles(include, exclude, cfg().get('maxFiles'));
}

async function forEachFile(title, fn) {
  if (!vscode.workspace.workspaceFolders) { vscode.window.showWarningMessage('Open a folder first.'); return 0; }
  const files = await workspaceFiles();
  const decoder = new TextDecoder('utf-8');
  return vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title, cancellable: true }, async (progress, token) => {
    let done = 0;
    for (const uri of files) {
      if (token.isCancellationRequested) break;
      try {
        const stat = await vscode.workspace.fs.stat(uri);
        if (stat.size > MAX_BYTES) continue;
        const text = decoder.decode(await vscode.workspace.fs.readFile(uri));
        fn(uri, text);
      } catch (e) { /* unreadable */ }
      if (++done % 50 === 0) progress.report({ message: done + '/' + files.length, increment: (50 / files.length) * 100 });
    }
    return done;
  });
}

async function openDoc(content, language) {
  const doc = await vscode.workspace.openTextDocument({ content, language });
  await vscode.window.showTextDocument(doc, { preview: false });
}

async function scanWorkspace() {
  const all = [];
  collection.clear();
  const minSeverity = cfg().get('minSeverity');
  const n = await forEachFile('GDPR: scanning workspace…', (uri, text) => {
    const rel = vscode.workspace.asRelativePath(uri);
    const f = G.analyzeCode(text, rel, { minSeverity });
    if (f.length) { collection.set(uri, f.map(toDiagnostic)); all.push(...f); }
  });
  updateStatus();
  const counts = G.SEVERITIES.map((s) => all.filter((f) => f.severity === s).length);
  const pick = await vscode.window.showInformationMessage(
    `GDPR scan: ${n} files, ${all.length} findings (${counts[0] + counts[1]} critical/high, ${counts[2]} medium).`,
    'Open report', 'Show problems');
  if (pick === 'Open report') openDoc(G.codeReportMarkdown(all, { files: n }), 'markdown');
  if (pick === 'Show problems') vscode.commands.executeCommand('workbench.actions.view.problems');
}

async function dataInventory() {
  const fields = new Map();
  await forEachFile('GDPR: building data inventory…', (uri, text) => {
    const rel = vscode.workspace.asRelativePath(uri);
    if (/\.(css|scss|less|sass|lock|map)$/.test(rel)) return;
    G.collectDataInventory(text, rel).forEach((e) => {
      const cur = fields.get(e.field) || { field: e.field, category: e.category, term: e.term, file: rel, lines: e.lines, locations: [] };
      if (cur.locations.length < 5) cur.locations.push(rel + ':' + e.lines[0]);
      fields.set(e.field, cur);
    });
  });
  if (!fields.size) { vscode.window.showInformationMessage('No personal-data fields detected.'); return; }
  const controller = await vscode.window.showInputBox({ prompt: 'Controller (company name & address) — optional', ignoreFocusOut: true });
  await openDoc(G.ropaMarkdown([...fields.values()], { controller, system: vscode.workspace.name }), 'markdown');
}

async function detectTrackers() {
  const found = new Map();
  await forEachFile('GDPR: detecting third-party services…', (uri, text) => {
    const re = /https?:\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'`)<>]*/gi; let m;
    while ((m = re.exec(text))) { const t = G.lookupTracker(m[0]); if (t && !['cdn'].includes(t.category)) found.set(t.id, t); }
  });
  return [...found.values()];
}

async function privacyPolicy() {
  const services = await vscode.window.showQuickPick([
    { label: 'contact-form', description: 'Contact form / email' },
    { label: 'newsletter', description: 'Newsletter (double opt-in)' },
    { label: 'accounts', description: 'User accounts' },
    { label: 'payments', description: 'Payments' },
    { label: 'analytics', description: 'Analytics / marketing tools' },
    { label: 'cdn', description: 'CDN' },
    { label: 'social', description: 'Social media' }
  ], { canPickMany: true, title: 'Which processing activities apply?', ignoreFocusOut: true });
  if (!services) return;
  const company = await vscode.window.showInputBox({ prompt: 'Company name', value: '[Company name]', ignoreFocusOut: true });
  if (company === undefined) return;
  const email = await vscode.window.showInputBox({ prompt: 'Privacy contact email', value: 'privacy@example.com', ignoreFocusOut: true });
  const useScan = await vscode.window.showQuickPick(['Yes', 'No'], { title: 'Detect third-party services from the workspace and list them?' });
  const trackers = useScan === 'Yes' ? await detectTrackers() : [];
  await openDoc(G.privacyPolicyMarkdown({ company, email, services: services.map((s) => s.label), trackers }), 'markdown');
}

async function cookieBanner() {
  const lang = await vscode.window.showQuickPick(['en', 'de'], { title: 'Banner language' });
  if (!lang) return;
  const cats = await vscode.window.showQuickPick(['analytics', 'marketing', 'functional', 'media'].map((label) => ({ label, picked: label === 'analytics' || label === 'marketing' })), { canPickMany: true, title: 'Consent categories (strictly necessary is always on)' });
  if (!cats) return;
  const policyUrl = await vscode.window.showInputBox({ prompt: 'Privacy policy URL', value: lang === 'de' ? '/datenschutz' : '/privacy' });
  const b = G.cookieBanner({ lang, categories: cats.map((c) => c.label), policyUrl: policyUrl || '/privacy', imprintUrl: lang === 'de' ? '/impressum' : '' });
  const usage = '<!--\n  USAGE\n  1. Paste this before </body>.\n  2. Change tracking scripts to: <script type="text/plain" data-consent="analytics" src="..."></script>\n  3. Change embeds to: <iframe data-consent="media" data-src="https://www.youtube-nocookie.com/embed/ID"></iframe>\n  4. Add a "Cookie settings" link: <a href="#" onclick="GDPRConsent.open();return false;">Cookie settings</a>\n  5. React/Vue: GDPRConsent.onChange(c => ...), GDPRConsent.get()\n-->\n';
  await openDoc(usage + b.snippet, 'html');
}

async function impressum() {
  const company = await vscode.window.showInputBox({ prompt: 'Firmenname', ignoreFocusOut: true });
  if (company === undefined) return;
  const address = await vscode.window.showInputBox({ prompt: 'Anschrift', ignoreFocusOut: true });
  const email = await vscode.window.showInputBox({ prompt: 'E-Mail', ignoreFocusOut: true });
  await openDoc(G.impressumMarkdown({ company: company || undefined, address: address || undefined, email: email || undefined }), 'markdown');
}

async function dsar() {
  const side = await vscode.window.showQuickPick([{ label: 'subject', description: 'Request letter from a data subject' }, { label: 'controller', description: 'Response from the company' }], { title: 'Template for' });
  if (!side) return;
  const type = await vscode.window.showQuickPick(['access', 'erasure', 'rectification', 'portability', 'objection', 'restriction'], { title: 'Right' });
  if (!type) return;
  await openDoc(G.dsarTemplate({ side: side.label, type }), 'markdown');
}

/* ------------------------------ activate ------------------------------ */

function activate(context) {
  collection = vscode.languages.createDiagnosticCollection('gdpr');
  statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 50);
  statusItem.command = 'gdpr.scanWorkspace';
  statusItem.show();
  updateStatus();

  context.subscriptions.push(
    collection, statusItem,
    vscode.workspace.onDidOpenTextDocument(analyzeDocument),
    vscode.workspace.onDidSaveTextDocument(analyzeDocument),
    vscode.workspace.onDidChangeTextDocument((e) => { if (cfg().get('analyzeOnType')) schedule(e.document); }),
    vscode.workspace.onDidCloseTextDocument((doc) => { if (doc.isUntitled) collection.delete(doc.uri); }),
    vscode.window.onDidChangeActiveTextEditor(updateStatus),
    vscode.workspace.onDidChangeConfiguration((e) => { if (e.affectsConfiguration('gdpr')) { collection.clear(); vscode.workspace.textDocuments.forEach(analyzeDocument); } }),
    vscode.workspace.onDidDeleteFiles((e) => { e.files.forEach((u) => collection.delete(u)); updateStatus(); }),
    vscode.languages.registerCodeActionsProvider('*', new GdprCodeActions(), { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }),
    vscode.commands.registerCommand('gdpr.scanWorkspace', scanWorkspace),
    vscode.commands.registerCommand('gdpr.scanFile', () => { const ed = vscode.window.activeTextEditor; if (ed) { analyzeDocument(ed.document); vscode.commands.executeCommand('workbench.actions.view.problems'); } }),
    vscode.commands.registerCommand('gdpr.dataInventory', dataInventory),
    vscode.commands.registerCommand('gdpr.privacyPolicy', privacyPolicy),
    vscode.commands.registerCommand('gdpr.cookieBanner', cookieBanner),
    vscode.commands.registerCommand('gdpr.impressum', impressum),
    vscode.commands.registerCommand('gdpr.dsar', dsar),
    vscode.commands.registerCommand('gdpr.clear', () => { collection.clear(); updateStatus(); })
  );
  vscode.workspace.textDocuments.forEach(analyzeDocument);
}

function deactivate() { timers.forEach(clearTimeout); }

module.exports = { activate, deactivate };
