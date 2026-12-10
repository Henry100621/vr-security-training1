/* ================================================================
   刷新 Cloudflare MCP server 的令牌
   —— 真正的活儿在 refresh-token.js 里（换令牌 + 写回 cf 配置）
      这里只负责把它叫起来，计划任务每 30 分钟跑一次
   用法：node refresh-mcp-token.js
   ================================================================ */
'use strict';

const path = require('path');
const { spawnSync } = require('child_process');

const res = spawnSync(process.execPath, [path.join(__dirname, 'refresh-token.js')],
                      { encoding: 'utf8', stdio: 'inherit' });
process.exit(res.status === null ? 1 : res.status);
