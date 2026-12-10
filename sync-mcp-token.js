/* ================================================================
   把 Cloudflare MCP server 指向 cf CLI 的凭据
   —— 把 cf 的 OAuth 令牌写进 Claude Code 的 MCP 配置
   —— 令牌有效期大约一小时；过期后这个 MCP server 会掉线，
      要么再跑一次本脚本，要么走 OAuth（Claude Code 自己会续期）
   用法：node sync-mcp-token.js
   ================================================================ */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const isWin = process.platform === 'win32';
const CF_CANDIDATES = [
  path.join(os.homedir(), 'AppData', 'Roaming', 'xdg.config', 'cloudflare', 'config', 'default.json'),
  path.join(os.homedir(), '.config', 'cloudflare', 'config', 'default.json')
];
const CF = CF_CANDIDATES.find(p => fs.existsSync(p));

if (!CF) {
  console.error('找不到 cf 的凭据文件。先跑：cf auth login');
  process.exit(1);
}

/* ---- 1. 读出令牌 ---- */
let cfg;
try {
  cfg = JSON.parse(fs.readFileSync(CF, 'utf8'));
} catch (e) {
  console.error('读凭据失败：' + e.message);
  process.exit(1);
}
const token = cfg.oauth_token;
if (!token) {
  console.error('凭据里没有 oauth_token，先跑 cf auth login');
  process.exit(1);
}

/* ---- 2. 有没有过期 ---- */
const exp = cfg.expiration_time ? new Date(cfg.expiration_time) : null;
const mins = exp ? Math.round((exp - Date.now()) / 60000) : null;
if (mins !== null && mins <= 0) {
  console.error('令牌已过期。跑一次 cf auth login --force 重新授权（会开浏览器）。');
  process.exit(1);
}
if (mins !== null && mins < 15) {
  console.log('⚠ 令牌只剩 ' + mins + ' 分钟了。到期后 MCP server 会掉线：');
  console.log('  · 再跑一次本脚本，或');
  console.log('  · 在 Claude Code 里敲 /mcp 走 OAuth（更省事，之后会自动续期）');
}

/* ---- 3. 写进 Claude Code 的 MCP 配置 ---- */
const claude = isWin ? 'claude.cmd' : 'claude';
const header = 'Authorization: Bearer ' + token;

/* 已经注册过就先删掉，不然 add 会报错 */
spawnSync(claude, ['mcp', 'remove', 'cloudflare'],
          { encoding: 'utf8', shell: isWin, stdio: 'pipe' });

const res = spawnSync(claude, [
  'mcp', 'add', 'cloudflare',
  '--transport', 'http',
  'https://mcp.cloudflare.com/mcp',
  '--header', isWin ? '"' + header + '"' : header
], { encoding: 'utf8', shell: isWin, stdio: 'pipe' });

if (res.status !== 0) {
  console.error('注册失败：\n' + (res.stdout || '') + (res.stderr || ''));
  process.exit(1);
}
console.log('已把 cloudflare MCP server 指向当前令牌。');
console.log('令牌有效期到：' + (cfg.expiration_time || '未知') +
            (mins !== null ? '（还有 ' + mins + ' 分钟）' : ''));
console.log('重启 Claude Code 后生效。');
