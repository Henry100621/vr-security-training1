/* ================================================================
   续 Cloudflare 的 OAuth 令牌
   —— cf CLI 的自动续期偶尔会静默失败（令牌过期后 whoami 直接说"没登录"）
      这里不靠它，直接拿 refresh_token 去换一个新的 access token
   —— 换完写回 cf CLI 的配置，再把 Claude Code 的 MCP server 也指向新令牌
   —— 用法：node refresh-token.js
   ================================================================ */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const isWin = process.platform === 'win32';
const CF_CANDIDATES = [
  path.join(os.homedir(), 'AppData', 'Roaming', 'xdg.config', 'cloudflare', 'config', 'default.json'),
  path.join(os.homedir(), '.config', 'cloudflare', 'config', 'default.json')
];
const CF = CF_CANDIDATES.find(p => fs.existsSync(p));
const CLAUDE_JSON = path.join(os.homedir(), '.claude.json');

/* cf CLI 内置的 OAuth client_id —— 别改，改了就换不了令牌 */
const CLIENT_ID = 'cbca97e7-c331-4cdd-8fd8-e25a451b98bf';
const TOKEN_URL = 'https://dash.cloudflare.com/oauth2/token';

if (!CF) { console.error('找不到 cf CLI 的配置文件，先跑 cf auth login'); process.exit(1); }

const cfg = JSON.parse(fs.readFileSync(CF, 'utf8'));
if (!cfg.refresh_token) {
  console.error('配置里没有 refresh_token —— 只能重新登录：cf auth login --device');
  process.exit(1);
}

/* ---- 1. 换一个新令牌 ---- */
async function refresh() {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: cfg.refresh_token,
    client_id: CLIENT_ID
  });
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });
  const txt = await res.text();
  if (!res.ok) {
    console.error('✗ 刷新失败 (' + res.status + ')：' + txt.slice(0, 300));
    console.error('  refresh_token 也失效了 —— 重新登录：cf auth login --device');
    process.exit(1);
  }
  const d = JSON.parse(txt);
  const expiresIn = d.expires_in || 3600;
  const exp = new Date(Date.now() + expiresIn * 1000);

  cfg.oauth_token = d.access_token;
  if (d.refresh_token) cfg.refresh_token = d.refresh_token;
  cfg.expiration_time = exp.toISOString();

  fs.writeFileSync(CF + '.bak', fs.readFileSync(CF));
  fs.writeFileSync(CF, JSON.stringify(cfg, null, 2));
  return { token: d.access_token, exp };
}

/* ---- 2. 就地改 ~/.claude.json 里 cloudflare 那一条（不动其它内容） ---- */
function patchClaudeJson(token) {
  if (!fs.existsSync(CLAUDE_JSON)) return 0;
  const j = JSON.parse(fs.readFileSync(CLAUDE_JSON, 'utf8'));
  let touched = 0;
  function patch(scope) {
    const srv = scope && scope.mcpServers && scope.mcpServers.cloudflare;
    if (!srv) return;
    if (!srv.headers) srv.headers = {};
    srv.headers.Authorization = 'Bearer ' + token;
    touched++;
  }
  if (j.mcpServers) patch(j);
  if (j.projects) for (const key of Object.keys(j.projects)) patch(j.projects[key]);
  if (!touched) return 0;
  fs.copyFileSync(CLAUDE_JSON, CLAUDE_JSON + '.bak');
  fs.writeFileSync(CLAUDE_JSON, JSON.stringify(j, null, 2), 'utf8');
  return touched;
}

(async () => {
  const { token, exp } = await refresh();
  console.log('✓ 令牌已续期，有效期到 ' + exp.toLocaleString('zh-CN'));
  console.log('  cf CLI 配置：' + CF);

  const n = patchClaudeJson(token);
  console.log(n
    ? '✓ 已更新 ' + n + ' 处 Claude Code 里的 cloudflare MCP 配置'
    : '· Claude Code 里没有 cloudflare MCP 那一条（先跑 node sync-mcp-token.js 注册）');

  /* 顺便确认 cf CLI 认这个令牌 */
  const { spawnSync } = require('child_process');
  const r = spawnSync(isWin ? 'cf.cmd' : 'cf', ['auth', 'whoami'],
                      { encoding: 'utf8', shell: isWin, stdio: 'pipe' });
  console.log(r.stdout && /"authenticated":\s*true/.test(r.stdout)
    ? '✓ cf CLI 已重新登录'
    : '⚠ cf CLI 还是没认这个令牌，跑一下 cf auth whoami 看看');
})();
