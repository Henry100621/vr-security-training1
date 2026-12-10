/* ================================================================
   部署到 Cloudflare Workers（静态资源）
   —— 把站点文件拷进 dist/，再调 wrangler deploy
   —— 用法：node deploy.js          部署
            node deploy.js --dev    本地预览
   —— 需要先登录：wrangler login   或   cf auth login
   ================================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');
const COPY = ['index.html', 'css', 'js', '404.html', '_headers'];

/* ---- 1. 清空 dist ---- */
if (fs.existsSync(DIST)) fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

/* ---- 2. 拷贝站点文件 ---- */
for (const item of COPY) {
  const from = path.join(ROOT, item);
  if (!fs.existsSync(from)) continue;
  fs.cpSync(from, path.join(DIST, item), { recursive: true });
}
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p); else files.push(path.relative(DIST, p));
  }
})(DIST);
console.log('已准备 dist/：' + files.length + ' 个文件');
files.forEach(f => console.log('   ' + f));

/* ---- 3. 调 wrangler ---- */
const isWin = process.platform === 'win32';
const wrangler = isWin ? 'wrangler.cmd' : 'wrangler';
const args = ['deploy'];
if (process.argv.includes('--dev')) args.push('--dev');
if (process.argv.includes('--dry-run')) args.push('--dry-run');

const res = spawnSync(wrangler, args, { cwd: ROOT, stdio: 'inherit', shell: isWin });
if (res.error) {
  console.error('\n找不到 wrangler。装一下：npm install -g wrangler');
  process.exit(1);
}
if (res.status === 0 && !process.argv.includes('--dry-run')) {
  console.log('\n线上地址： https://vr-safety-training.vr-security-training.workers.dev');
}
process.exit(res.status === null ? 1 : res.status);
