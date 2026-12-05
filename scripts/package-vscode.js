// Packages the VS Code / Cursor extension (.vsix) into dist/, using seo.config.json for links:
// - githubRepo set → repository/homepage/bugs fields (vsce rewrites README images to GitHub)
// - otherwise README images point at <siteUrl>/assets/vscode/ (copied there by build-site.js)
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const EXT = path.join(ROOT, 'vscode-extension');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'seo.config.json'), 'utf8'));
const site = String(cfg.siteUrl || '').replace(/\/+$/, '');
const pkgFile = path.join(EXT, 'package.json');
const original = fs.readFileSync(pkgFile, 'utf8');
const pkg = JSON.parse(original);
let args = '--allow-missing-repository';
if (cfg.githubRepo) {
  pkg.repository = { type: 'git', url: cfg.githubRepo.replace(/\/$/, '') + '.git' };
  pkg.bugs = { url: cfg.githubRepo.replace(/\/$/, '') + '/issues' };
  pkg.homepage = site || cfg.githubRepo;
  args = '--baseContentUrl ' + cfg.githubRepo.replace(/\/$/, '') + '/blob/main/vscode-extension/ --baseImagesUrl ' + cfg.githubRepo.replace(/\/$/, '') + '/raw/main/vscode-extension/';
} else {
  if (site) pkg.homepage = site + '/gdpr-code-scanner/';
  args += ' --baseContentUrl ' + site + '/assets/vscode/ --baseImagesUrl ' + site + '/assets/vscode/';
}
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
try {
  fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + '\n');
  execSync('npx --yes @vscode/vsce package ' + args + ' -o ' + JSON.stringify(path.join(ROOT, 'dist', pkg.name + '-' + pkg.version + '.vsix')), { cwd: EXT, stdio: 'inherit' });
} finally {
  fs.writeFileSync(pkgFile, original); // keep the source manifest free of generated links
}
if (/example\.com/.test(site) && !cfg.githubRepo) console.warn('! siteUrl is still the placeholder: README images will only work after you set siteUrl or githubRepo and repackage.');
