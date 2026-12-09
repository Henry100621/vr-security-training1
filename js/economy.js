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
     商店界面
     ================================================================ */
  function openShop(shopId) {
    var def = VR.SHOPS[shopId];
    if (!def) return;
    shopCtx = shopId;
    shopMode = 'buy';
    uiOpen = true;
    if (shopPanel) shopPanel.hidden = false;
    if (shopTitle) shopTitle.textContent = def.name;
    renderShop();
  }

  /* 直接打开"卖东西"那一页 */
  function openSell(shopId) {
    if (shopId) openShop(shopId);
    shopMode = 'sell';
    renderShop('sell');
  }

  function closeShop() {
    uiOpen = false;
    shopCtx = null;
    if (shopPanel) shopPanel.hidden = true;
  }

  function closeStore() {
    uiOpen = false;
    if (storePanel) storePanel.hidden = true;
  }

  function closeAll() {
    closeShop();
    closeStore();
  }

  /* 列表模式：买 / 卖 / 换 */
  function renderShop(mode, pendingItem) {
    if (!shopList) return;
    var def = VR.SHOPS[shopCtx];
    if (!def) return;
    if (shopMoney) shopMoney.textContent = VR.game.money;
    if (shopSub) {
      shopSub.textContent = mode === 'sell' ? '把身上的东西卖给店家（按六折收）'
        : mode === 'replace' ? '背包满了 —— 换掉哪一件？'
        : '看看店里有什么';
    }
    shopList.innerHTML = '';

    if (mode === 'sell') {
      var slots = VR.inventory.slots();
      var any = false;
      for (var i = 0; i < slots.length; i++) {
        (function (idx) {
          var it = slots[idx];
          if (!it) return;
          any = true;
          addRow(it.icon, it.name + ' <small>' + it.desc + '</small>',
            '卖 ¥' + Math.floor(it.value * 0.6), '卖出', '', function () {
              var r = VR.inventory.sell(idx);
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
  VR.economy = {
    init: init,
    update: update,
    updateHud: updateHud,
    isNight: isNight,
    openShop: openShop,
    openSell: openSell,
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
