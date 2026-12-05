// Copies core/gdpr-core.js into every package (they ship standalone, no bundler needed).
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const src = path.join(root, 'core', 'gdpr-core.js');
const targets = ['chrome-extension/lib', 'vscode-extension/lib', 'web/public'];
for (const t of targets) {
  const dir = path.join(root, t);
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(src, path.join(dir, 'gdpr-core.js'));
  console.log('synced → ' + t + '/gdpr-core.js');
}
