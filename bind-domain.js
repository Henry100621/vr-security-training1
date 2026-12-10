/* ================================================================
   把 Worker 绑到自己的域名上
   —— 用法：node bind-domain.js 你的域名.com
   —— 第一次跑：会在 Cloudflare 里把这个域名加进来（free 套餐），
      并告诉你要去域名注册商那边改哪两个 NS
   —— NS 改好、域名激活之后，再跑一次同一条命令，就把 Worker 绑上去了
   ================================================================ */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const CF_CANDIDATES = [
  path.join(os.homedir(), 'AppData', 'Roaming', 'xdg.config', 'cloudflare', 'config', 'default.json'),
  path.join(os.homedir(), '.config', 'cloudflare', 'config', 'default.json')
];
const CF = CF_CANDIDATES.find(p => fs.existsSync(p));
const WORKER = 'vr-safety-training';

if (!CF) { console.error('先跑 cf auth login'); process.exit(1); }

/* ---- 令牌（cf CLI 会自动续期） ---- */
spawnSync('cf.cmd', ['auth', 'whoami'], { capture_output: true, shell: true });
const cfg = JSON.parse(fs.readFileSync(CF, 'utf8'));

async function api(p, method = 'GET', body = null) {
  const r = await fetch('https://api.cloudflare.com/client/v4' + p, {
    method,
    headers: {
      'Authorization': 'Bearer ' + cfg.oauth_token,
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });
  return r.json();
}

(async () => {
  const host = (process.argv[2] || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!host) {
    console.log('用法：node bind-domain.js 你的域名.com');
    console.log('（第一次跑会帮你把域名加到 Cloudflare，并给出要改的 NS）');
    process.exit(1);
  }

  const acc = (await api('/accounts'))['result'] || [];
  if (!acc.length) { console.error('拿不到账号信息'); process.exit(1); }
  const accId = acc[0].id;

  /* ---- 1. 找域名 ---- */
  let zones = (await api('/zones?name=' + encodeURIComponent(host))).result || [];

  /* ---- 2. 没有就建一个 ---- */
  if (!zones.length) {
    console.log('· Cloudflare 账号里还没有 ' + host + '，现在添加…');
    const created = await api('/zones', 'POST', {
      name: host,
      account: { id: accId },
      plan: { id: 'free' },
      type: 'full'
    });
    if (!created.success) {
      console.error('✗ 添加失败：' + JSON.stringify(created.errors));
      console.error('  （如果提示域名已被别人添加，去 https://dash.cloudflare.com 看看是不是加到别的账号了）');
      process.exit(1);
    }
    zones = [created.result];
    console.log('✓ 已添加到 Cloudflare。');
  }
  const zone = zones[0];

  /* ---- 3. 还没激活的话，告诉用户要改哪两个 NS ---- */
  if (zone.status !== 'active') {
    const ns = zone.name_servers || [];
    console.log('\n域名 ' + zone.name + ' 现在是「' + zone.status + '」。');
    console.log('\n请到你的域名注册商那边，把 NS 改成下面这两个：');
    ns.forEach(n => console.log('    ' + n));
    console.log('\n改完之后等几分钟到几个小时，Cloudflare 会自动激活。');
    console.log('激活好了，再跑一次：node bind-domain.js ' + host);
    return;
  }

  /* ---- 4. 域名已经激活 —— 把 Worker 绑上去 ---- */
  const res = await api('/accounts/' + accId + '/workers/domains', 'POST', {
    hostname: host,
    service: WORKER,
    zone_id: zone.id,
    environment: 'production'
  });

  if (res.success) {
    console.log('✓ 已绑定 https://' + host);
    console.log('  证书签发通常要几分钟，之后这个地址就能直接访问。');
  } else {
    const msg = JSON.stringify(res.errors);
    if (/already exists/i.test(msg)) {
      console.log('· 这个域名已经绑过了 —— https://' + host);
    } else {
      console.error('✗ 绑定失败：' + msg);
      process.exit(1);
    }
  }

  const list = await api('/accounts/' + accId + '/workers/domains');
  if (list.success) {
    console.log('\n这个 Worker 现在的地址：');
    list.result.forEach(d => console.log('   ' + d.hostname + (d.verified ? '  ✓' : '  （证书还没签好）')));
  }
})();
