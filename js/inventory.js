/* ================================================================
   玩家仓库栏 + 手机
   —— 10 个格子，物品可以在格子之间自由移动
   —— 数字键 1~9 / 0 打开对应格子
   —— 手机里���报警电话，打出去警察会来
   ================================================================ */
(function (VR) {
  'use strict';

  var SLOTS = 10;
  var slots = [];        // 每格：null 或 { id, name, icon, desc, action? }
  var hand = null;       // 拿在手上的物品
  var selected = -1;     // 当前打开的格子
  var barEl, popEl, popTitle, popBody, phoneEl, phoneCall;

  /* ---------- 物品定义 ---------- */
  var ITEMS = {
    phone: {
      id: 'phone', name: '手机', icon: '📱',
      desc: '一部旧手机，屏幕上只有一个号码 —— 报警电话 110。',
      usable: true
    }
  };

  function grabDom() {
    barEl     = document.getElementById('invBar');
    popEl     = document.getElementById('slotPop');
    popTitle  = document.getElementById('slotTitle');
    popBody   = document.getElementById('slotBody');
    phoneEl   = document.getElementById('phonePanel');
    phoneCall = document.getElementById('phoneCall');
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
                    '<span class="inv-name">' + (it ? it.name : '') + '</span>';
      d.addEventListener('click', function (e) { e.stopPropagation(); openSlot(i); });
      barEl.appendChild(d);
    }
    if (hand) {
      var h = document.createElement('div');
      h.className = 'inv-hand';
      h.innerHTML = '<span class="inv-key">手持</span><span class="inv-icon">' + hand.icon + '</span>' +
                    '<span class="inv-name">' + hand.name + '</span>';
      barEl.appendChild(h);
    }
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
      html += '<div class="slot-actions">';
      if (hand && hand.id === it.id) {
        html += '<button type="button" data-act="put">放回这一格</button>';
      } else if (!hand) {
        html += '<button type="button" data-act="take">取出</button>';
        if (it.usable) html += '<button type="button" data-act="use">使用</button>';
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
        openSlot(i);
      });
    });
  }

  function closeSlot() {
    selected = -1;
    if (popEl) popEl.hidden = true;
    renderBar();
  }

  /* ---------- 使用物品（手机） ---------- */
  function useItem(it) {
    if (!it) return;
    if (it.id === 'phone') { openPhone(); return; }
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
    if (idx === null) return;
    e.preventDefault();
    if (selected === idx) closeSlot();
    else openSlot(idx);
  }

  /* ---------- 初始化 ---------- */
  function init() {
    grabDom();
    slots = [];
    for (var i = 0; i < SLOTS; i++) slots.push(null);
    slots[0] = ITEMS.phone;      // 手机在第 1 格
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

  VR.inventory = {
    init: init,
    slots: function () { return slots; },
    hand: function () { return hand; },
    has: function (id) {
      if (hand && hand.id === id) return true;
      return slots.some(function (s) { return s && s.id === id; });
    },
    give: function (id, toSlot) {
      var it = ITEMS[id]; if (!it) return;
      var i = (toSlot === undefined) ? 0 : toSlot;
      slots[i] = it;
      renderBar();
    },
    closeSlot: closeSlot,
    closePhone: closePhone,
    openSlot: openSlot
  };

})(window.VR = window.VR || {});
