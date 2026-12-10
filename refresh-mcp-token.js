/* ================================================================
   刷新 Cloudflare MCP server 的令牌
   —— cf CLI 会自动续期（跑一次 cf auth whoami 就行）
   —— 然后把新令牌就地写回 Claude Code 的配置，不动其它内容
   —— 每 30 分钟跑一次，Claude Code 每次启动都能拿到有效令牌
   用法：node refresh-mcp-token.js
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
const CLAUDE_JSON = path.join(os.homedir(), '.claude.json');

if (!CF) { console.error('找不到 cf 凭据，先跑 cf auth login'); process.exit(1); }
if (!fs.existsSync(CLAUDE_JSON)) { console.error('找不到 ' + CLAUDE_JSON); process.exit(1); }

/* ---- 1. 让 cf CLI 续期 ---- */
spawnSync(isWin ? 'cf.cmd' : 'cf', ['auth', 'whoami'],
          { encoding: 'utf8', shell: isWin, stdio: 'pipe' });
const cfg = JSON.parse(fs.readFileSync(CF, 'utf8'));
const token = cfg.oauth_token;
if (!token) { console.error('凭据里没有 oauth_token'); process.exit(1); }

/* ---- 2. 就地改 ~/.claude.json 里 cloudflare 那一条 ---- */
const raw = fs.readFileSync(CLAUDE_JSON, 'utf8');
const j = JSON.parse(raw);

let touched = 0;
function patch(scope, name) {
  const srv = scope && scope.mcpServers && scope.mcpServers[name];
  if (!srv) return;
  if (!srv.headers) srv.headers = {};
  srv.headers.Authorization = 'Bearer ' + token;
  touched++;
}
if (j.mcpServers) patch(j, 'cloudflare');
if (j.projects) {
  for (const key of Object.keys(j.projects)) patch(j.projects[key], 'cloudflare');
}

if (!touched) {
  console.log('配置里没有 cloudflare 那一条 —— 先跑 node sync-mcp-token.js 注册一次。');
  process.exit(0);
}

/* ---- 3. 备份后写回 ---- */
const backup = CLAUDE_JSON + '.bak';
fs.copyFileSync(CLAUDE_JSON, backup);
fs.writeFileSync(CLAUDE_JSON, JSON.stringify(j, null, 2), 'utf8');

const exp = cfg.expiration_time ? new Date(cfg.expiration_time) : null;
const mins = exp ? Math.round((exp - Date.now()) / 60000) : null;
console.log('已更新 ' + touched + ' 处 cloudflare MCP 配置（备份在 ' + path.basename(backup) + '）。');
console.log('令牌有效期到：' + (cfg.expiration_time || '未知') +
            (mins !== null ? '（还有 ' + mins + ' 分钟）' : ''));
