/* ================================================================
   玩家仓库栏 + 手机
   —— 10 个格子，物品可以在格子之间自由移动
   —— 数字键 1~9 / 0 打开对应格子
   —— 手机里有报警电话，打出去警察会来
   —— 买来的东西进这 10 格；家里还有箱子可以存更多
   ================================================================ */
(function (VR) {
  'use strict';

  var SLOTS = 10;
  var slots = [];        // 身上的 10 格：null 或物品
  var store = [];        // 家里的箱子：最多 20 格
  var storeCap = 0;
  var hand = null;       // 拿在手上的物品
  var selected = -1;     // 当前打开的格子
  /* 装扮：头饰 / 衣服 / 裤子 / 鞋 / 首饰 / 包 */
  var WEAR_SLOTS = [
    { key: 'head',   name: '头饰' },
    { key: 'top',    name: '衣服' },
    { key: 'bottom', name: '裤子' },
    { key: 'shoes',  name: '鞋' },
    { key: 'jewel',  name: '首饰' },
    { key: 'bag',    name: '包' }
  ];
  var outfit = { head: null, top: null, bottom: null, shoes: null, jewel: null, bag: null };
  var outfitSel = 'head';
  var outfitPanel, outfitSlotsEl, outfitListEl, outfitClose;
  var barEl, popEl, popTitle, popBody, phoneEl, phoneCall;
  var onChange = null;   /* 外部（商店界面）用：格子变了就刷新 */

  function item(id) {
    var d = VR.ITEMS[id];
    if (!d) return null;
    return { id: id, name: d.name, icon: d.icon, value: d.value, desc: d.desc,
             food: d.food, tool: d.tool, flashlight: d.flashlight, wear: d.wear };
  }

  /* ---------- 初始化 ---------- */
  function init() {
    grabDom();
    slots = [];
    for (var i = 0; i < SLOTS; i++) slots.push(null);
    slots[0] = item('phone');        /* 手机在第 1 格 */
    store = [];
    storeCap = 0;
    hand = null;
    selected = -1;
    renderBar();
    document.addEventListener('keydown', onKey);
    if (phoneCall) phoneCall.addEventListener('click', callPolice);
    document.addEventListener('click', function (e) {
      if (popEl && !popEl.hidden && !popEl.contains(e.target) &&
          !(barEl && barEl.contains(e.target))) closeSlot();
    });
    /* Esc：先关手机，再关格子提示 */
    document.addEventListener('keydown', function (e) {
      if (e.code !== 'Escape') return;
      if (VR.dialogue && VR.dialogue.isOpen && VR.dialogue.isOpen()) return;
      if (phoneEl && !phoneEl.hidden) { e.preventDefault(); closePhone(); return; }
      if (popEl && !popEl.hidden) { e.preventDefault(); closeSlot(); }
    });
  }

  function grabDom() {
    barEl     = document.getElementById('invBar');
    popEl     = document.getElementById('slotPop');
    popTitle  = document.getElementById('slotTitle');
    popBody   = document.getElementById('slotBody');
    phoneEl   = document.getElementById('phonePanel');
    phoneCall = document.getElementById('phoneCall');
    outfitPanel  = document.getElementById('outfitPanel');
    outfitSlotsEl= document.getElementById('outfitSlots');
    outfitListEl = document.getElementById('outfitList');
    outfitClose  = document.getElementById('outfitClose');
    if (outfitClose) outfitClose.addEventListener('click', closeOutfit);
    var ob = document.getElementById('outfitBtn');
    if (ob) ob.addEventListener('click', function (e) { e.stopPropagation(); openOutfit(); });
  }

  /* ---------- 画仓库栏 ---------- */
  function renderBar() {
    if (!barEl) return;
    barEl.innerHTML = '';
    for (var i = 0; i < SLOTS; i++) {
      var it = slots[i];
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'inv-slot' + (i === selected ? ' open' : '') + (it ? ' has' : '');
      d.innerHTML = '<span class="inv-key">' + (i === 9 ? 0 : i + 1) + '</span>' +
                    '<span class="inv-icon">' + (it ? it.icon : '') + '</span>' +
                    '<span class="inv-name">' + (it ? it.name : '') + '</span>' +
                    (it ? '<span class="inv-val">¥' + it.value + '</span>' : '');
      d.addEventListener('click', function (e) { e.stopPropagation(); openSlot(i); });
      barEl.appendChild(d);
    }
    if (hand) {
      var h = document.createElement('div');
      h.className = 'inv-hand';
      h.innerHTML = '<span class="inv-key">手持</span><span class="inv-icon">' + hand.icon + '</span>' +
                    '<span class="inv-name">' + hand.name + '</span>' +
                    '<span class="inv-val">¥' + hand.value + '</span>';
      barEl.appendChild(h);
    }
    if (onChange) onChange();
  }

  /* ---------- 打开某格 ---------- */
  function openSlot(i) {
    selected = i;
    renderBar();
    if (!popEl) return;
    var it = slots[i];
    popTitle.textContent = '第 ' + (i === 9 ? 10 : i + 1) + ' 格';
    var html = '';
    if (it) {
      html += '<p class="slot-desc">' + it.desc + '</p>';
      html += '<p class="slot-price">价值 ¥' + it.value + '</p>';
      html += '<div class="slot-actions">';
      if (hand && hand.id === it.id) {
        html += '<button type="button" data-act="put">放回这一格</button>';
      } else if (!hand) {
        html += '<button type="button" data-act="take">取出</button>';
        if (it.id === 'phone' || it.tool || it.flashlight) {
          html += '<button type="button" data-act="use">使用</button>';
        }
        else if (it.food) html += '<button type="button" data-act="eat">吃掉</button>';
        /* 穿戴品：穿上就戴在身上，别的 NPC 看得见 */
        if (it.wear) {
          var worn = outfit[it.wear] === it.id;
          html += '<button type="button" data-act="wear">' +
                  (worn ? '脱下' : '穿上') + '</button>';
        }
        if (storeCap > 0) html += '<button type="button" data-act="store">放进箱子</button>';
      } else {
        html += '<button type="button" data-act="swap">和手持的交换</button>';
      }
      html += '</div>';
    } else {
      html = '<p class="slot-desc">空格子。</p>';
      if (hand) html += '<div class="slot-actions"><button type="button" data-act="put">把手持的放进来</button></div>';
    }
    popBody.innerHTML = html;
    popEl.hidden = false;

    popBody.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var act = b.getAttribute('data-act');
        if (act === 'take') { hand = slots[i]; slots[i] = null; }
        else if (act === 'put') { if (hand) { slots[i] = hand; hand = null; } }
        else if (act === 'swap') { var tmp = slots[i]; slots[i] = hand; hand = tmp; }
        else if (act === 'use') { closeSlot(); useItem(slots[i]); return; }
        else if (act === 'eat') {
          closeSlot();
          VR.eat && VR.eat(slots[i]);
          return;
        }
        else if (act === 'wear') {
          var one = slots[i];
          var wkey = one.wear;
          if (wkey) {
            if (outfit[wkey] === one.id) equip(wkey, null);
            else equip(wkey, one.id);
          }
          openSlot(i);
          return;
        }
        else if (act === 'store') {
          var moved = putInStore(slots[i]);
          if (moved) slots[i] = null;
          closeSlot();
          if (!moved) VR.engine && VR.engine.showBanner('箱子放不下', '先把箱子里的东西取出来');
          return;
        }
        openSlot(i);
      });
    });
  }

  function closeSlot() {
    selected = -1;
    if (popEl) popEl.hidden = true;
    renderBar();
  }

  /* ---------- 使用 / 吃 ---------- */
  function useItem(it) {
    if (!it) return;
    if (it.id === 'phone') { openPhone(); return; }
    /* 手电筒：打开 / 关掉 */
    if (it.flashlight) {
      var on = VR.engine && VR.engine.toggleFlashlight ? VR.engine.toggleFlashlight() : false;
      VR.engine.showBanner(on ? '手电筒打开了' : '手电筒关上了',
        on ? '晚上走在街上就有光了' : '省点电');
      VR.economy && VR.economy.updateHud && VR.economy.updateHud();
      return;
    }
    /* 工具：挥一下 */
    if (it.tool && VR.economy) { VR.economy.swingTool(it); return; }
  }
  function eatItem(it) {
    if (!it) return;
    if (!it.food) return;
    VR.eat && VR.eat(it);
  }

  /* ---------- 手机 ---------- */
  function openPhone() {
    if (!phoneEl) return;
    phoneEl.hidden = false;
    if (phoneCall) {
      phoneCall.disabled = false;
      phoneCall.textContent = '拨打 110';
    }
  }
  function closePhone() {
    if (phoneEl) phoneEl.hidden = true;
  }
  function callPolice() {
    if (phoneCall) { phoneCall.disabled = true; phoneCall.textContent = '正在接通…'; }
    VR.onCallPolice && VR.onCallPolice();
    setTimeout(function () {
      if (phoneCall) phoneCall.textContent = '已接通 · 有人在赶来';
    }, 1200);
  }

  /* ---------- 键盘 ---------- */
  function onKey(e) {
    if (VR.dialogue && VR.dialogue.isOpen && VR.dialogue.isOpen()) return;  // 对话优先
    if (VR.ui && VR.ui.isOpen && VR.ui.isOpen()) return;                   // 商店界面优先
    var idx = null;
    if (e.code === 'Digit1') idx = 0;
    else if (e.code === 'Digit2') idx = 1;
    else if (e.code === 'Digit3') idx = 2;
    else if (e.code === 'Digit4') idx = 3;
    else if (e.code === 'Digit5') idx = 4;
    else if (e.code === 'Digit6') idx = 5;
    else if (e.code === 'Digit7') idx = 6;
    else if (e.code === 'Digit8') idx = 7;
    else if (e.code === 'Digit9') idx = 8;
    else if (e.code === 'Digit0') idx = 9;
    if (e.code === 'KeyC' && !VR.ui.isOpen()) {
      e.preventDefault();
      if (outfitPanel && !outfitPanel.hidden) closeOutfit();
      else openOutfit();
      return;
    }
    if (idx === null) return;
    e.preventDefault();
    if (selected === idx) closeSlot();
    else openSlot(idx);
  }

  /* ================================================================
     装扮栏
     ================================================================ */
  function openOutfit() {
    if (!outfitPanel) return;
    outfitPanel.hidden = false;
    if (VR.ui && VR.ui.setOpen) VR.ui.setOpen('outfit', true);
    renderOutfit();
  }
  function closeOutfit() {
    if (outfitPanel) outfitPanel.hidden = true;
    if (VR.ui && VR.ui.setOpen) VR.ui.setOpen('outfit', false);
  }

  function renderOutfit() {
    if (!outfitSlotsEl || !outfitListEl) return;
    /* 五个格子 */
    outfitSlotsEl.innerHTML = '';
    for (var i = 0; i < WEAR_SLOTS.length; i++) {
      (function (sl) {
        var it = outfit[sl.key] ? item(outfit[sl.key]) : null;
        var cell = document.createElement('div');
        cell.className = 'outfit-slot' + (outfitSel === sl.key ? ' on' : '');
        cell.innerHTML = '<span class="ico">' + (it ? it.icon : '·') + '</span>' +
                         '<span class="nm">' + (it ? it.name : '空') + '</span>' +
                         '<span class="kind">' + sl.name + '</span>';
        cell.addEventListener('click', function () { outfitSel = sl.key; renderOutfit(); });
        outfitSlotsEl.appendChild(cell);
      })(WEAR_SLOTS[i]);
    }

    /* 能装到这个部位的东西 */
    outfitListEl.innerHTML = '';
    var cur = outfit[outfitSel];
    if (cur) {
      var row0 = document.createElement('div');
      row0.className = 'panel-row';
      row0.innerHTML = '<span class="ico">✖</span><span class="nm">脱下来</span><span class="pr"></span>';
      var b0 = document.createElement('button');
      b0.type = 'button'; b0.textContent = '取下';
      b0.addEventListener('click', function () { equip(outfitSel, null); });
      row0.appendChild(b0);
      outfitListEl.appendChild(row0);
    }
    var any = false;
    for (var j = 0; j < slots.length; j++) {
      (function (idx) {
        var it = slots[idx];
        if (!it) return;
        var d = VR.ITEMS[it.id];
        if (!d || !d.wear) return;
        if (d.wear !== outfitSel) return;
        any = true;
        var row = document.createElement('div');
        row.className = 'panel-row';
        row.innerHTML = '<span class="ico">' + it.icon + '</span>' +
                        '<span class="nm">' + it.name + ' <small>' + it.desc + '</small></span>' +
                        '<span class="pr">¥' + it.value + '</span>';
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = (cur === it.id) ? '穿着' : '穿上';
        b.addEventListener('click', function () { equip(outfitSel, it.id); });
        row.appendChild(b);
        outfitListEl.appendChild(row);
      })(j);
    }
    if (!any && !cur) {
      outfitListEl.innerHTML = '<p class="panel-empty">你还没有能穿这个部位的东西。' +
        '服装店和珠宝店有卖。</p>';
    }
  }

  /* 穿上 / 脱下 */
  function equip(slotKey, itemId) {
    if (!slotKey) return;
    /* 传物品 id 的话，自己找部位 */
    if (!itemId && slotKey && VR.ITEMS[slotKey]) {
      itemId = slotKey;
      slotKey = VR.ITEMS[slotKey].wear;
    }
    /* 同一件只能穿一个地方 —— 先脱掉原来那件 */
    for (var i = 0; i < WEAR_SLOTS.length; i++) {
      var sl = WEAR_SLOTS[i];
      if (outfit[sl.key] && itemId && outfit[sl.key] === itemId && sl.key !== slotKey) {
        outfit[sl.key] = null;
      }
    }
    outfit[slotKey] = itemId || null;
    applyOutfit();
    renderOutfit();
  }

  function applyOutfit() {
    var total = 0;
    for (var i = 0; i < WEAR_SLOTS.length; i++) {
      var id = outfit[WEAR_SLOTS[i].key];
      if (id && VR.ITEMS[id]) total += VR.ITEMS[id].value || 0;
    }
    VR.game.outfitValue = total;
    if (VR.engine && VR.engine.setOutfit) VR.engine.setOutfit(outfit);
  }

  /* ================================================================
     买 / 卖 / 存
     ================================================================ */
  function freeSlot() {
    for (var i = 0; i < SLOTS; i++) if (!slots[i]) return i;
    return -1;
  }

  /* 买东西：返回 {ok:true} 或 {ok:false, reason:'full'|'noMoney'|'bad'} */
  function buy(id, price) {
    var it = item(id);
    if (!it) return { ok: false, reason: 'bad' };
    if (VR.game.money < price) return { ok: false, reason: 'noMoney' };
    var i = freeSlot();
    if (i < 0) return { ok: false, reason: 'full' };
    slots[i] = it;
    VR.game.money -= price;
    renderBar();
    return { ok: true, slot: i, item: it };
  }

  /* 顶掉指定格子，买新东西 */
  function buyReplace(id, price, slotIndex) {
    var it = item(id);
    if (!it || slotIndex < 0 || slotIndex >= SLOTS) return { ok: false, reason: 'bad' };
    if (VR.game.money < price) return { ok: false, reason: 'noMoney' };
    slots[slotIndex] = it;
    VR.game.money -= price;
    renderBar();
    return { ok: true, slot: slotIndex, item: it };
  }

  /* 卖掉身上的东西（按价值六折收） */
  function sell(slotIndex, rate) {
    if (slotIndex < 0 || slotIndex >= SLOTS) return { ok: false };
    var it = slots[slotIndex];
    if (!it) return { ok: false };
    var price = Math.floor(it.value * (rate === undefined ? 0.6 : rate));
    VR.game.money += price;
    slots[slotIndex] = null;
    renderBar();
    return { ok: true, price: price, item: it };
  }

  /* 箱子 */
  function setStoreCap(n) {
    storeCap = n;
    while (store.length < storeCap) store.push(null);
    if (store.length > storeCap) store.length = storeCap;
  }
  function putInStore(it) {
    if (!it || storeCap <= 0) return false;
    for (var i = 0; i < store.length; i++) {
      if (!store[i]) { store[i] = it; return true; }
    }
    return false;
  }
  function takeFromStore(i) {
    if (i < 0 || i >= store.length || !store[i]) return null;
    var it = store[i];
    var f = freeSlot();
    if (f < 0) return null;
    store[i] = null;
    slots[f] = it;
    renderBar();
    return it;
  }

  /* 最值钱的东西（被小偷盯上的目标） */
  function mostValuable() {
    var best = null, bi = -1;
    for (var i = 0; i < SLOTS; i++) {
      if (!slots[i]) continue;
      if (!best || slots[i].value > best.value) { best = slots[i]; bi = i; }
    }
    return { item: best, slot: bi };
  }

  VR.inventory = {
    init: init,
    slots: function () { return slots; },
    store: function () { return store; },
    storeCap: function () { return storeCap; },
    hand: function () { return hand; },
    has: function (id) {
      if (hand && hand.id === id) return true;
      return slots.some(function (s) { return s && s.id === id; });
    },
    give: function (id, toSlot) {
      var it = item(id); if (!it) return;
      var i = (toSlot === undefined) ? freeSlot() : toSlot;
      if (i < 0) return;
      slots[i] = it;
      renderBar();
    },
    closeSlot: closeSlot,
    closePhone: closePhone,
    openSlot: openSlot,
    buy: buy,
    buyReplace: buyReplace,
    sell: sell,
    freeSlot: freeSlot,
    setStoreCap: setStoreCap,
    putInStore: putInStore,
    takeFromStore: takeFromStore,
    mostValuable: mostValuable,
    onChange: function (fn) { onChange = fn; },
    outfit: function () { return outfit; },
    wearSlots: WEAR_SLOTS,
    equip: equip,
    applyOutfit: applyOutfit,
    openOutfit: openOutfit,
    closeOutfit: closeOutfit
  };

})(window.VR = window.VR || {});
