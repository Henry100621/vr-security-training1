/* ================================================================
   经济 · 昼夜 · 饥饿 —— 街区的日常循环
   —— 左上角显示钱和时间
   —— 玩家上方显示饥饿度
   —— 商店里可以买东西、卖东西、问路、问能不能打工
   —— 晚上会来小偷，门没锁就会偷走最贵的东西
   ================================================================ */
(function (VR) {
  'use strict';

  var moneyEl, dayEl, phaseEl, clockFillEl, hungerEl, hungerPips;
  var shopPanel, shopTitle, shopSub, shopMoney, shopList, shopClose;
  var storePanel, storeList, storeClose;
  var workPanel, workTitle, workFill, workNote;

  var uiOpen = false;          /* 商店/箱子界面开着 */
  /* 所有弹出来的界面统一登记 —— 开着的时候数字键/E 不该抢输入 */
  var openPanels = {};
  VR.ui = {
    isOpen: function () { return Object.keys(openPanels).length > 0; },
    setOpen: function (name, v) { if (v) openPanels[name] = 1; else delete openPanels[name]; }
  };
  var swingCd = 0;             /* 挥工具的冷却 */
  var sellRate = 0.6;          /* 当前卖出价比例 */
  var shopMode = null;         /* 当前是买还是卖 */
  var shopCtx = null;          /* 当前店铺 id */
  var work = null;             /* 干活任务 */
  var thiefTimer = 0;
  var thief = null;

  /* ================================================================
     初始化
     ================================================================ */
  function init() {
    moneyEl    = document.getElementById('hudMoney');
    dayEl      = document.getElementById('hudDay');
    phaseEl    = document.getElementById('hudPhase');
    clockFillEl= document.getElementById('hudClockFill');
    hungerEl   = document.getElementById('hungerBar');
    hungerPips = document.getElementById('hungerPips');
    shopPanel  = document.getElementById('shopPanel');
    shopTitle  = document.getElementById('shopTitle');
    shopSub    = document.getElementById('shopSub');
    shopMoney  = document.getElementById('shopMoney');
    shopList   = document.getElementById('shopList');
    shopClose  = document.getElementById('shopClose');
    storePanel = document.getElementById('storePanel');
    storeList  = document.getElementById('storeList');
    storeClose = document.getElementById('storeClose');
    workPanel  = document.getElementById('workPanel');
    workTitle  = document.getElementById('workTitle');
    workFill   = document.getElementById('workFill');
    workNote   = document.getElementById('workNote');

    if (hungerPips) {
      hungerPips.innerHTML = '';
      for (var i = 0; i < 10; i++) hungerPips.appendChild(document.createElement('i'));
    }
    if (shopClose) shopClose.addEventListener('click', closeShop);
    if (storeClose) storeClose.addEventListener('click', closeStore);

    document.addEventListener('keydown', function (e) {
      if (e.code !== 'Escape') return;
      if (VR.dialogue && VR.dialogue.isOpen && VR.dialogue.isOpen()) return;
      if (uiOpen) { e.preventDefault(); closeAll(); }
    });

    VR.inventory.onChange(updateHud);
    updateHud();
  }

  /* ================================================================
     HUD
     ================================================================ */
  function updateHud() {
    var g = VR.game;
    if (moneyEl) {
      moneyEl.textContent = g.money;
      moneyEl.parentNode.classList.remove('flash');
      void moneyEl.parentNode.offsetWidth;
      moneyEl.parentNode.classList.add('flash');
    }
    if (dayEl) dayEl.textContent = '第 ' + g.day + ' 天';
    var night = isNight();
    if (phaseEl) {
      phaseEl.textContent = night ? '晚上' : '白天';
      phaseEl.className = 'hud-phase' + (night ? ' night' : '');
    }
    if (clockFillEl) {
      var total = VR.CYCLE.dayLen + VR.CYCLE.nightLen;
      var pct = (g.clock / total) * 100;
      clockFillEl.style.width = pct.toFixed(1) + '%';
      clockFillEl.className = night ? 'night' : '';
    }
    if (hungerPips) {
      var pips = hungerPips.children;
      for (var i = 0; i < pips.length; i++) {
        var on = i < g.hunger;
        pips[i].className = on ? (g.hunger <= 3 ? 'on low' : 'on') : '';
      }
    }
    if (hungerEl) hungerEl.classList.toggle('hungry', g.hunger <= 2);
    if (VR.engine.setHunger) VR.engine.setHunger(g.hunger);
    if (shopMoney && uiOpen) shopMoney.textContent = g.money;
  }

  /* ================================================================
     时钟 · 昼夜 · 饥饿
     ================================================================ */
  function isNight() {
    return VR.game.clock >= VR.CYCLE.dayLen;
  }

  function update(dt) {
    var g = VR.game;
    var total = VR.CYCLE.dayLen + VR.CYCLE.nightLen;
    var wasNight = isNight();

    g.clock += dt;
    if (g.clock >= total) { g.clock -= total; g.day++; VR.onNewDay && VR.onNewDay(); }

    var night = isNight();
    /* 黑暗程度要平滑过渡：黄昏渐渐暗下去，黎明渐渐亮起来 */
    var dark;
    if (!night) {
      /* 白天内部也有一点点变化：早上偏亮，傍晚开始变暗 */
      var t = g.clock / VR.CYCLE.dayLen;
      dark = t < 0.75 ? 0 : (t - 0.75) / 0.25 * 0.55;
    } else {
      var t2 = (g.clock - VR.CYCLE.dayLen) / VR.CYCLE.nightLen;
      /* 入夜渐渐黑，临近天亮又慢慢亮回来 */
      dark = t2 < 0.12 ? 0.55 + t2 / 0.12 * 0.45
           : (t2 > 0.88 ? 1 - (t2 - 0.88) / 0.12 * 0.55 : 1);
    }
    g.darkness = dark;
    VR.engine.setDaylight(dark);

    if (night !== wasNight) {
      if (night) VR.engine.showBanner('天黑了', '把门锁好 —— 晚上会有人来');
      else VR.engine.showBanner('天亮了', '新的一天开始了');
    }

    /* 饥饿度 */
    if (!g.sleeping) {
      g.hungerTimer = (g.hungerTimer || 0) + dt;
      while (g.hungerTimer >= VR.CYCLE.hungerDrain) {
        g.hungerTimer -= VR.CYCLE.hungerDrain;
        g.hunger = Math.max(0, g.hunger - 1);
        if (g.hunger === 0) {
          VR.engine.endGame('饿得撑不住了', '你饿过头了，判断力也不行了。' +
            '记住：一天至少要吃两顿饭 —— 街区里到处都有餐馆和水果店。');
          return;
        }
        if (g.hunger === 3) VR.engine.showBanner('有点饿了', '该找地方吃顿饭了');
      }
    }

    if (swingCd > 0) swingCd -= dt;
    updateHud();
    updateWork(dt);
    updateThief(dt);
  }

  /* ================================================================
     吃
     ================================================================ */
  function eat(it) {
    if (!it || !it.food) return;
    var g = VR.game;
    g.hunger = Math.min(10, g.hunger + it.food);
    /* 吃掉：把身上那一件去掉 */
    var slots = VR.inventory.slots();
    for (var j = 0; j < slots.length; j++) {
      if (slots[j] === it || (slots[j] && slots[j].id === it.id)) { slots[j] = null; break; }
    }
    VR.inventory.closeSlot();
    updateHud();
    VR.engine.showBanner('吃了' + it.name, '饥饿度 +' + it.food + '（现在 ' + g.hunger + '/10）');
  }

  /* ================================================================
     挥工具
     —— 按"使用"就挥一下；打到人就是伤害，打到东西就是破坏
     ================================================================ */
  function swingTool(it) {
    if (!it || !it.tool) return;
    if (swingCd > 0) {
      VR.engine.showBanner('刚挥过一下', '歇口气再挥');
      return;
    }
    swingCd = 0.7;
    VR.engine.showSwing(it.icon);
    var r = VR.engine.swingHit(it.tool.power);
    if (r.kind === 'npc') {
      if (r.result === 'down') {
        VR.engine.showBanner('他倒下了', '下手别太重。这下他是跑不掉了');
      } else {
        VR.engine.showBanner('打到了', '他踉跄了一步（' + it.tool.name + '）');
      }
    } else if (r.kind === 'break') {
      /* 砸坏东西的提示由引擎弹出 */
    } else {
      VR.engine.showBanner('挥了一下', '前面没碰到东西');
    }
  }

  /* ================================================================
     银行：存款有利息
     ================================================================ */
  function bankDeposit(amount) {
    var g = VR.game;
    if (amount <= 0) return { ok: false, why: '要存多少？' };
    if (g.money < amount) return { ok: false, why: '身上没那么多钱' };
    g.money -= amount;
    g.bank = (g.bank || 0) + amount;
    updateHud();
    return { ok: true, balance: g.bank };
  }
  function bankWithdraw(amount) {
    var g = VR.game;
    if (amount <= 0) return { ok: false, why: '要取多少？' };
    if ((g.bank || 0) < amount) return { ok: false, why: '账上没那么多' };
    g.bank -= amount;
    g.money += amount;
    updateHud();
    return { ok: true, balance: g.bank };
  }
  /* 每天结算一次利息 */
  function bankInterest() {
    var g = VR.game;
    if (!g.bank) return 0;
    var gain = Math.floor(g.bank * VR.CYCLE.bankRate);
    g.bank += gain;
    if (gain > 0) {
      VR.engine.showBanner('存款有利息了', '账上多了 ' + gain + ' 块（每天 ' +
        Math.round(VR.CYCLE.bankRate * 100) + '%）');
    }
    return gain;
  }

  /* ================================================================
     上班：打卡上班 → 卖东西给 NPC → 打卡下班
     ================================================================ */
  /* 老板给你一批要卖的货 */
  function makeStock(shopId) {
    var def = VR.SHOPS[shopId];
    var pool = (def.items || []).slice();
    if (!pool.length) pool = ['water', 'baozi', 'book', 'lamp'];
    /* 先打乱，再挑几种不重样的 —— 老板不会让你卖同一样东西五件 */
    var bag = pool.slice();
    for (var k = bag.length - 1; k > 0; k--) {
      var r = Math.floor(Math.random() * (k + 1));
      var tmp = bag[k]; bag[k] = bag[r]; bag[r] = tmp;
    }
    var stock = [];
    var kinds = Math.min(bag.length, 3 + Math.floor(Math.random() * 2));   /* 3~4 种 */
    for (var i = 0; i < kinds; i++) {
      var it = VR.ITEMS[bag[i]];
      if (!it) continue;
      var qty = 1 + Math.floor(Math.random() * 2);
      stock.push({ id: bag[i], qty: qty, name: it.name, icon: it.icon, value: it.value });
    }
    return stock;
  }

  function clockIn(shopId) {
    var def = VR.SHOPS[shopId];
    var hours = def.shift || 8;
    VR.game.job = {
      shopId: shopId, wage: def.wages[0], hours: hours,
      start: VR.game.clock, sales: 0, on: true,
      stock: makeStock(shopId), total: 0
    };
    var t = 0;
    for (var i = 0; i < VR.game.job.stock.length; i++) t += VR.game.job.stock[i].qty;
    VR.game.job.total = t;
    return VR.game.job;
  }

  /* 街上还剩多少货没卖 */
  function jobStockLeft() {
    var j = VR.game.job;
    if (!j) return 0;
    var n = 0;
    for (var i = 0; i < j.stock.length; i++) n += j.stock[i].qty;
    return n;
  }

  /* 问这个人买不买 —— 有些人买，有些人就是不要 */
  function trySellTo(npc, idx) {
    var j = VR.game.job;
    if (!j || !j.stock.length) {
      return { ok: false, why: '今天没有要卖的货了' };
    }
    var it = j.stock[idx];
    if (!it) return { ok: false, why: '这件已经卖掉了' };
    if (npc && npc.buys === false) {
      var line = npc.refuse || '这个我用不上。';
      VR.engine.showBanner('他不买', line);
      VR.engine.showTip('noBuy');
      return { ok: false, refused: true, why: line };
    }
    /* 便宜货也得有点赚头 —— 至少 1 块 */
    var price = Math.max(1, Math.round(it.value * VR.CYCLE.workRate)) * it.qty;
    it.qty -= 1;
    if (it.qty <= 0) j.stock.splice(idx, 1);
    j.sales += price;
    VR.game.money += price;
    VR.inventory.closeSlot();
    updateHud();
    return { ok: true, price: price, item: it, left: jobStockLeft() };
  }

  /* 问某个路人买不买 */
  function openSellTo(npc) {
    if (!onShift()) {
      VR.engine.showBanner('现在没在上班', '先去店里问问能不能打工');
      VR.engine.showTip('noJob');
      return;
    }
    var j = VR.game.job;
    if (!j.stock.length) {
      VR.engine.showBanner('货卖完了', '今天的活干完了 —— 回去打卡下班吧');
      return;
    }
    uiOpen = true;
    VR.ui.setOpen('shop', true);
    shopCtx = 'npc';
    sellRate = VR.CYCLE.workRate;
    if (shopPanel) shopPanel.hidden = false;
    if (shopTitle) shopTitle.textContent = '问他买不买';
    if (shopSub) shopSub.textContent = '今天要卖的货还剩 ' + jobStockLeft() +
      ' 件 —— 卖不完要扣钱';
    if (shopMoney) shopMoney.textContent = VR.game.money;
    shopList.innerHTML = '';
    for (var i = 0; i < j.stock.length; i++) {
      (function (idx) {
        var it = j.stock[idx];
        var pr = Math.max(1, Math.round(it.value * VR.CYCLE.workRate)) * it.qty;
        var row = document.createElement('div');
        row.className = 'panel-row';
        row.innerHTML = '<span class="ico">' + it.icon + '</span>' +
          '<span class="nm">' + it.name + ' ×' + it.qty +
          ' <small>提成 ' + pr + ' 块</small></span><span class="pr">' + pr + '</span>';
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = '卖给他';
        b.addEventListener('click', function () {
          var r = trySellTo(npc, idx);
          if (r.ok) {
            VR.engine.showBanner('卖出' + r.item.name, '提成 ' + r.price + ' 块直接进账');
            if (r.left <= 0) {
              VR.engine.showBanner('货全卖完了！', '回去打卡下班吧');
              closeShop();
            } else {
              openSellTo(npc);
            }
          }
        });
        row.appendChild(b);
        shopList.appendChild(row);
      })(i);
    }
    var back = document.createElement('button');
    back.type = 'button'; back.className = 'panel-close'; back.textContent = '不卖了';
    back.addEventListener('click', closeShop);
    shopList.appendChild(back);
  }

  function clockOut() {
    var j = VR.game.job;
    if (!j) return null;
    var worked = (VR.game.clock - j.start) / VR.CYCLE.hourSec;   /* 游戏小时 */
    var ratio = Math.max(0, Math.min(1, worked / j.hours));
    var g = VR.game;
    /* 货没卖完 —— 照价赔 */
    var owed = 0, leftCount = 0;
    for (var i = 0; i < j.stock.length; i++) {
      owed += j.stock[i].value * j.stock[i].qty;
      leftCount += j.stock[i].qty;
    }
    g.job = null;
    if (ratio >= 1) {
      g.money += j.wage;
      if (owed > 0) { g.money -= owed; if (g.money < 0) g.money = 0; }
      updateHud();
      return { full: true, wage: j.wage, ratio: ratio, sales: j.sales,
               owed: owed, leftCount: leftCount };
    }
    /* 时间不够 —— 工钱按比例倒扣 */
    var cut = Math.round(j.wage * (1 - ratio));
    g.money -= cut;
    if (owed > 0) { g.money -= owed; if (g.money < 0) g.money = 0; }
    if (g.money < 0) g.money = 0;
    updateHud();
    return { full: false, wage: j.wage, cut: cut, ratio: ratio, sales: j.sales,
             owed: owed, leftCount: leftCount };
  }

  function onShift() {
    return !!(VR.game.job && VR.game.job.on);
  }

  /* 上班时把东西卖给街上的 NPC —— 自己拿 10% */
  function sellToNpc(slotIndex) {
    var j = VR.game.job;
    if (!j) return { ok: false };
    var slots = VR.inventory.slots();
    var it = slots[slotIndex];
    if (!it) return { ok: false };
    var price = Math.floor(it.value * VR.CYCLE.workRate);
    if (price <= 0) return { ok: false, why: '这东西他看不上' };
    slots[slotIndex] = null;
    j.sales += price;
    VR.game.money += price;
    VR.inventory.closeSlot();
    updateHud();
    return { ok: true, price: price, item: it };
  }

  /* ================================================================
     商店界面
     ================================================================ */
  function openShop(shopId) {
    var def = VR.SHOPS[shopId];
    if (!def) return;
    shopCtx = shopId;
    shopMode = 'buy';
    uiOpen = true;
    VR.ui.setOpen('shop', true);
    if (shopPanel) shopPanel.hidden = false;
    if (shopTitle) shopTitle.textContent = def.name;
    renderShop();
  }

  /* 直接打开"卖东西"那一页 */
  function openSell(shopId) {
    if (shopId) openShop(shopId);
    shopMode = 'sell';
    sellRate = 0.6;
    renderShop('sell');
  }

  /* 上班时卖给街上的 NPC：自己拿 10% */
  function openSellToNpc() {
    if (!onShift()) return;
    uiOpen = true;
    VR.ui.setOpen('shop', true);
    shopCtx = 'npc';
    sellRate = VR.CYCLE.workRate;
    if (shopPanel) shopPanel.hidden = false;
    if (shopTitle) shopTitle.textContent = '把东西卖给客人';
    if (shopSub) shopSub.textContent = '客人只肯给零头，但卖出去就是你的提成';
    if (shopMoney) shopMoney.textContent = VR.game.money;
    shopList.innerHTML = '';
    var slots = VR.inventory.slots();
    var any = false;
    for (var i = 0; i < slots.length; i++) {
      (function (idx) {
        var it = slots[idx];
        if (!it) return;
        any = true;
        var pr = Math.floor(it.value * VR.CYCLE.workRate);
        var row = document.createElement('div');
        row.className = 'panel-row';
        row.innerHTML = '<span class="ico">' + it.icon + '</span>' +
          '<span class="nm">' + it.name + ' <small>卖 ' + pr + ' 块</small></span>' +
          '<span class="pr">' + pr + '</span>';
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = '卖给他';
        b.addEventListener('click', function () {
          var r = sellToNpc(idx);
          if (r.ok) {
            VR.engine.showBanner('卖掉了' + r.item.name, '提成 ' + r.price + ' 块直接进账');
            openSellToNpc();
          } else if (r.why) VR.engine.showBanner('卖不掉', r.why);
        });
        row.appendChild(b);
        shopList.appendChild(row);
      })(i);
    }
    if (!any) shopList.innerHTML = '<p class="panel-empty">你身上没有可以卖的东西。</p>';
    var back = document.createElement('button');
    back.type = 'button'; back.className = 'panel-close'; back.textContent = '不卖了';
    back.addEventListener('click', closeShop);
    shopList.appendChild(back);
  }

  function closeShop() {
    uiOpen = false;
    VR.ui.setOpen('shop', false);
    shopCtx = null;
    if (shopPanel) shopPanel.hidden = true;
  }

  function closeStore() {
    uiOpen = false;
    VR.ui.setOpen('store', false);
    if (storePanel) storePanel.hidden = true;
  }

  function closeAll() {
    closeShop();
    closeStore();
  }

  /* 列表模式：买 / 卖 / 换 */
  function renderShop(mode, pendingItem) {
    if (!shopList) return;
    var def = VR.SHOPS[shopCtx] || { name: '买家' };
    if (!def) return;
    if (shopMoney) shopMoney.textContent = VR.game.money;
    if (shopSub) {
      shopSub.textContent = mode === 'sell' ? '把身上的东西卖给店家（按六折收）'
        : mode === 'replace' ? '背包满了 —— 换掉哪一件？'
        : '看看店里有什么';
    }
    shopList.innerHTML = '';

    if (mode === 'sell') {
      var rate = sellRate;
      var slots = VR.inventory.slots();
      var any = false;
      for (var i = 0; i < slots.length; i++) {
        (function (idx) {
          var it = slots[idx];
          if (!it) return;
          any = true;
          addRow(it.icon, it.name + ' <small>' + it.desc + '</small>',
            '卖 ¥' + Math.floor(it.value * rate), '卖出', '', function () {
              var r = (rate === 0.6)
                ? VR.inventory.sell(idx)
                : (function () {
                    var sl = VR.inventory.slots();
                    var one = sl[idx];
                    if (!one) return { ok: false };
                    var pr = Math.floor(one.value * rate);
                    sl[idx] = null;
                    VR.game.money += pr;
                    VR.inventory.closeSlot();
                    return { ok: true, price: pr, item: one };
                  })();
              if (r.ok) {
                VR.engine.showBanner('卖掉了' + r.item.name, '进账 ¥' + r.price);
                renderShop('sell');
                updateHud();
              }
            });
        })(i);
      }
      if (!any) {
        shopList.innerHTML = '<p class="panel-empty">你身上没有可以卖的东西。</p>';
      }
      var back = document.createElement('button');
      back.type = 'button'; back.className = 'panel-close'; back.textContent = '← 回到买';
      back.addEventListener('click', function () { renderShop('buy'); });
      shopList.appendChild(back);
      return;
    }

    if (mode === 'replace') {
      var slots2 = VR.inventory.slots();
      for (var j = 0; j < slots2.length; j++) {
        (function (idx) {
          var it = slots2[idx];
          if (!it) return;
          addRow(it.icon, it.name + ' <small>换掉这一件（' + it.value + '）</small>',
            '¥' + pendingItem.price, '换掉', 'replace', function () {
              var r = VR.inventory.buyReplace(pendingItem.id, pendingItem.price, idx);
              if (r.ok) {
                VR.engine.showBanner('买下了' + r.item.name, '花了 ¥' + pendingItem.price);
                renderShop('buy');
                updateHud();
              }
            });
        })(j);
      }
      var drop = document.createElement('button');
      drop.type = 'button'; drop.className = 'panel-close';
      drop.textContent = '不买了（丢弃这一件）';
      drop.addEventListener('click', function () { renderShop('buy'); });
      shopList.appendChild(drop);
      return;
    }

    /* 买 */
    var items = def.items || [];
    if (!items.length) {
      shopList.innerHTML = '<p class="panel-empty">这家店不卖东西。</p>';
    }
    for (var k = 0; k < items.length; k++) {
      (function (id) {
        var it = VR.ITEMS[id];
        if (!it) return;
        addRow(it.icon, it.name + ' <small>' + it.desc + '</small>',
          '¥' + it.value, '买下', '', function () {
            var r = VR.inventory.buy(id, it.value);
            if (r.ok) {
              VR.engine.showBanner('买下了' + r.item.name, '花了 ¥' + it.value);
              renderShop('buy');
              updateHud();
            } else if (r.reason === 'full') {
              renderShop('replace', { id: id, price: it.value });
            } else if (r.reason === 'noMoney') {
              VR.engine.showBanner('钱不够', '差 ¥' + (it.value - VR.game.money) + ' —— 去打工赚点吧');
            }
          });
      })(items[k]);
    }

    var sellBtn = document.createElement('button');
    sellBtn.type = 'button'; sellBtn.className = 'panel-close';
    sellBtn.textContent = '卖东西给店家 →';
    sellBtn.addEventListener('click', function () { renderShop('sell'); });
    shopList.appendChild(sellBtn);
  }

  function addRow(icon, nameHtml, price, btnLabel, cls, onClick) {
    var row = document.createElement('div');
    row.className = 'panel-row' + (cls ? ' ' + cls : '');
    var i = document.createElement('span'); i.className = 'ico'; i.textContent = icon;
    var n = document.createElement('span'); n.className = 'nm'; n.innerHTML = nameHtml;
    var p = document.createElement('span'); p.className = 'pr'; p.textContent = price;
    var b = document.createElement('button'); b.type = 'button'; b.textContent = btnLabel;
    b.addEventListener('click', onClick);
    row.appendChild(i); row.appendChild(n); row.appendChild(p); row.appendChild(b);
    shopList.appendChild(row);
  }

  /* ================================================================
     箱子（家里的储物）
     ================================================================ */
  function openStore() {
    uiOpen = true;
    VR.ui.setOpen('store', true);
    if (storePanel) storePanel.hidden = false;
    renderStore();
  }

  function renderStore() {
    if (!storeList) return;
    storeList.innerHTML = '';
    var store = VR.inventory.store();
    var any = false;
    for (var i = 0; i < store.length; i++) {
      (function (idx) {
        var it = store[idx];
        if (!it) return;
        any = true;
        var row = document.createElement('div');
        row.className = 'panel-row';
        row.innerHTML = '<span class="ico">' + it.icon + '</span>' +
                        '<span class="nm">' + it.name + ' <small>价值 ¥' + it.value + '</small></span>' +
                        '<span class="pr">¥' + it.value + '</span>';
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = '取出';
        b.addEventListener('click', function () {
          var got = VR.inventory.takeFromStore(idx);
          if (got) { renderStore(); updateHud(); }
          else VR.engine.showBanner('身上满了', '先腾出一个格子');
        });
        row.appendChild(b);
        storeList.appendChild(row);
      })(i);
    }
    if (!any) storeList.innerHTML = '<p class="panel-empty">箱子是空的。</p>';
  }

  /* ================================================================
     干活
     ================================================================ */
  function startWork(jobName, wage, seconds) {
    if (work) return;
    work = { title: '正在' + jobName + '…', wage: wage, left: seconds || 12, total: seconds || 12 };
    if (workPanel) workPanel.hidden = false;
    if (workTitle) workTitle.textContent = work.title;
    if (workNote) workNote.textContent = '干完给你 ¥' + wage;
    VR.engine.setLocked(true);
  }

  function updateWork(dt) {
    if (!work) return;
    work.left -= dt;
    var pct = (1 - work.left / work.total) * 100;
    if (workFill) workFill.style.width = Math.max(0, pct).toFixed(1) + '%';
    if (work.left <= 0) {
      var w = work;
      work = null;
      if (workPanel) workPanel.hidden = true;
      VR.engine.setLocked(false);
      VR.game.money += w.wage;
      updateHud();
      VR.engine.showBanner('干完活啦', '工钱 ¥' + w.wage + ' —— 存进钱包了');
    }
  }

  /* ================================================================
     睡觉 —— 直接跳过晚上
     ================================================================ */
  function sleep(where) {
    var g = VR.game;
    var total = VR.CYCLE.dayLen + VR.CYCLE.nightLen;
    g.clock = 0;                    /* 跳到第二天早上 */
    g.day++;
    g.darkness = 0;
    g.hunger = Math.min(10, g.hunger - 1);   /* 睡一觉起来会更饿 */
    g.sleeping = false;
    VR.engine.setDaylight(0);
    updateHud();
    VR.engine.showBanner('睡了一觉', '天亮了（' + where + '）');
    VR.onNewDay && VR.onNewDay();
  }

  /* ================================================================
     小偷 —— 晚上，门没锁就丢最贵的东西
     ================================================================ */
  function updateThief(dt) {
    var g = VR.game;
    if (!isNight() || !g.interior) {
      thiefTimer = 0;
      if (thief) removeThief();
      return;
    }

    if (thief) {
      /* 小偷已经进屋了 —— 走到跟前就动手；
         万一被家具挡住，时间到了他也照样翻你的东西 */
      var p = VR.engine.player.pos;
      var d = Math.hypot(thief.group.position.x - p.x, thief.group.position.z - p.z);
      thief.age += dt;
      if (!thief.done && (d < 1.8 || thief.age > 10)) {
        thief.done = true;
        steal();
      }
      return;
    }

    thiefTimer += dt;
    if (thiefTimer > 12) {
      thiefTimer = 0;
      /* 门锁着 —— 他根本进不来 */
      if (g.doorLocked) {
        VR.engine.showBanner('门外好像有人', '门锁着 —— 他进不来。你做对了');
        return;
      }
      spawnThief();
    }
  }

  function spawnThief() {
    var g = VR.game;
    var spot = g.interiorDoor || { x: 0, z: 4 };
    var t = VR.engine.makeApproach({
      x: spot.x, z: spot.z + 0.6, yaw: Math.PI,
      shirt: VR.engine.M.dark, pants: VR.engine.M.dark, hair: VR.engine.M.hair3,
      speed: 1.5, stopAt: 1.3, maxFollow: 60
    });
    thief = { rec: t, group: t.n.group, done: false, age: 0 };
    VR.engine.showBanner('屋里好像有动静', '……是不是该把门锁上？');
  }

  function removeThief() {
    if (!thief) return;
    var i = VR.engine.npcs.indexOf(thief.rec);
    if (i >= 0) VR.engine.npcs.splice(i, 1);
    if (thief.group.parent) thief.group.parent.remove(thief.group);
    thief = null;
  }

  function steal() {
    var mv = VR.inventory.mostValuable();
    if (!mv.item) {
      removeThief();
      VR.engine.showBanner('小偷空手而归', '你身上没什么值钱的东西');
      return;
    }
    if (!mv.item) {
      VR.engine.showBanner('小偷空手而归', '你身上没什么值钱的东西');
      removeThief();
      return;
    }
    var slots = VR.inventory.slots();
    slots[mv.slot] = null;
    VR.inventory.closeSlot();
    updateHud();
    VR.engine.showBanner('被偷了！', '最贵的' + mv.item.name + '（¥' + mv.item.value + '）不见了');
    removeThief();
  }

  /* ================================================================
     对外接口
     ================================================================ */
  /* 仓库栏的"吃掉"直接调 VR.eat */
  VR.eat = eat;

  VR.economy = {
    init: init,
    update: update,
    updateHud: updateHud,
    isNight: isNight,
    openShop: openShop,
    openSell: openSell,
    openSellToNpc: openSellToNpc,
    openSellTo: openSellTo,
    trySellTo: trySellTo,
    jobStockLeft: jobStockLeft,
    swingTool: swingTool,
    bankDeposit: bankDeposit,
    bankWithdraw: bankWithdraw,
    bankInterest: bankInterest,
    clockIn: clockIn,
    clockOut: clockOut,
    onShift: onShift,
    closeShop: closeShop,
    closeStore: closeStore,
    closeAll: closeAll,
    openStore: openStore,
    renderStore: renderStore,
    startWork: startWork,
    sleep: sleep,
    eat: eat,
    isOpen: function () { return uiOpen; },
    steal: steal
  };

})(window.VR = window.VR || {});
