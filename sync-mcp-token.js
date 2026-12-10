/* ================================================================
   把 Cloudflare MCP server 指向 Cloudflare 的凭据
   —— 优先用长期令牌（不过期），没有就退回 cf CLI 的 OAuth 令牌（约一小时过期）
   —— 用法：node sync-mcp-token.js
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
if (!CF) { console.error('先跑：cf auth login'); process.exit(1); }

/* ---- 1. 让 cf CLI 顺手把 OAuth 令牌刷新一下 ---- */
spawnSync(isWin ? 'cf.cmd' : 'cf', ['auth', 'whoami'], { encoding: 'utf8', shell: isWin });
const cfg = JSON.parse(fs.readFileSync(CF, 'utf8'));

/* ---- 2. 选令牌 ----
   MCP server 握手要 user:read / account:read 这两个 OAuth scope，
   而 API 令牌（cfut_…）不带 OAuth scope，所以只能用 cf CLI 的 OAuth 令牌。 */
let token = null, kind = '';
if (cfg.oauth_token) {
  token = cfg.oauth_token;
  kind = 'cf CLI 的 OAuth 令牌（约一小时过期，refresh-mcp-token.js 会自动续）';
  const exp = cfg.expiration_time ? new Date(cfg.expiration_time) : null;
  if (exp) {
    const mins = Math.round((exp - Date.now()) / 60000);
    if (mins < 20) {
      console.log('⚠ 这个令牌只剩 ' + mins + ' 分钟。到期后 MCP server 会掉线：');
      console.log('  · 跑一次 node refresh-mcp-token.js 续上，或者');
      console.log('  · 在 Claude Code 里敲 /mcp 走 OAuth（之后会自动续期）。');
    }
  }
}
if (!token) { console.error('没有可用令牌'); process.exit(1); }

/* ---- 3. 写进 Claude Code 的 MCP 配置 ---- */
const claude = isWin ? 'claude.cmd' : 'claude';
const header = 'Authorization: Bearer ' + token;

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
console.log('已把 cloudflare MCP server 指向 ' + kind + '。');
console.log('重启 Claude Code 后生效。');
