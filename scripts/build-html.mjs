import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

// Single source of truth: mirror canonical Phone Boss skill into .agents/skills/ on build
const canonicalSkillPath = path.join(root, 'skills', 'ade-phone-boss', 'SKILL.md');
const mirrorSkillPath = path.join(root, '.agents', 'skills', 'ade-phone-boss', 'SKILL.md');
const assertNoSymlink = (targetPath, label) => {
  try {
    if (fs.lstatSync(targetPath).isSymbolicLink()) {
      throw new Error(`Refusing to sync symlinked ${label}`);
    }
    return true;
  } catch (err) {
    if (err?.code === 'ENOENT') return false;
    throw err;
  }
};
if (assertNoSymlink(canonicalSkillPath, 'skills/ade-phone-boss/SKILL.md')) {
  const canonicalBuf = fs.readFileSync(canonicalSkillPath);
  for (const rel of ['.agents', path.join('.agents', 'skills'), path.join('.agents', 'skills', 'ade-phone-boss')]) {
    assertNoSymlink(path.join(root, rel), rel);
  }
  const mirrorExists = assertNoSymlink(mirrorSkillPath, '.agents/skills/ade-phone-boss/SKILL.md');
  const needsSync = !mirrorExists || Buffer.compare(canonicalBuf, fs.readFileSync(mirrorSkillPath)) !== 0;
  if (needsSync) {
    fs.mkdirSync(path.dirname(mirrorSkillPath), { recursive: true });
    fs.writeFileSync(mirrorSkillPath, canonicalBuf);
    console.log(`Synced ${path.relative(root, mirrorSkillPath)} from skills/ade-phone-boss/SKILL.md`);
  }
}

const css = fs.readFileSync(path.join(root, 'src', 'styles.css'), 'utf8');

const result = await esbuild.build({
  entryPoints: [path.join(root, 'src', 'app.js')],
  bundle: true,
  format: 'esm',
  charset: 'utf8',
  minify: true,
  write: false,
  target: ['es2022'],
});

const js = result.outputFiles[0].text;

const safeCss = css.replace(/<\/style/gi, '<\\/style');
const safeJs = js.replace(/<\/script/gi, '<\\/script');

const html = `<!doctype html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="theme-color" content="#09090b" />
  <title>Antigravity ADE Mission Control</title>
  <style>${safeCss}</style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script type="module">${safeJs}</script>
</body>
</html>
`;

const outPath = path.join(root, 'dist', 'app.html');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Built ${outPath} (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB)`);
