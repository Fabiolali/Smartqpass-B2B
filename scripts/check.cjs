const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const files = fs.readdirSync(root).filter(file => /\.(js|cjs|html|css)$/.test(file));
let failures = 0;
for (const file of files.filter(file => /\.(js|cjs)$/.test(file))) {
  const result = spawnSync(process.execPath, file.endsWith('.cjs') ? ['--check', path.join(root, file)] : ['--input-type=module', '--check'], { input: file.endsWith('.js') ? fs.readFileSync(path.join(root, file), 'utf8') : undefined, encoding: 'utf8' });
  if (result.status !== 0) { console.error(file, result.stderr); failures++; }
}
for (const file of files.filter(file => /\.(html|css)$/.test(file))) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  const expression = file.endsWith('.html') ? /(?:src|href)="([^"#]+)"/g : /url\(\s*["']?([^\s"')]+)["']?\s*\)/g;
  for (const match of text.matchAll(expression)) {
    if (/^(https?:|data:|mailto:|#)/.test(match[1])) continue;
    const resource = decodeURIComponent(match[1].split(/[?#]/)[0]);
    if (!fs.existsSync(path.resolve(root, resource))) { console.error(`${file}: missing ${resource}`); failures++; }
  }
}
const qrcode = require('../assets/vendor/qrcode.js');
const code = qrcode(0, 'M'); code.addData('SMARTQPASS-DEMO-TICKET-ENTRY', 'Byte'); code.make();
if (!code.createSvgTag({cellSize:8,margin:32,scalable:true}).includes('<svg')) { failures++; console.error('QR generator failed'); }
if (failures) { console.error(`${failures} check(s) failed`); process.exit(1); }
console.log(`Passed: ${files.filter(file => /\.(js|cjs)$/.test(file)).length} JS syntax checks, local HTML/CSS resources, QR generator smoke check`);

