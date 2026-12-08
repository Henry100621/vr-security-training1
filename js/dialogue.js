/* ================================================================
   对话系统 —— 分支选项 + 事件回调
   用于两种场合：
     · 骗子的搭话（选"跟着走"就会被带进仓库）
     · 被劫匪围住后的多轮对话（累积"冷静值"决定结局）
   ================================================================ */
(function (VR) {
  'use strict';

  var el, whoEl, textEl, choiceEl, meterEl, meterFill;
  var resolveFn = null;

  function grab() {
    el       = document.getElementById('dialog');
    whoEl    = document.getElementById('dlgWho');
    textEl   = document.getElementById('dlgText');
    choiceEl = document.getElementById('dlgChoices');
    meterEl  = document.getElementById('dlgMeter');
    meterFill= document.getElementById('dlgMeterFill');
  }

  /* 打开一段对话
     spec = {
       who: '说话人', tone: 'neutral' | 'warn' | 'scared' | 'calm',
       text: '正文',
       choices: [{ label:'选项文字', value:任意值, hint:'小字说明' }],
       meter: {label:'冷静值', value: 0..1}   // 可选，显示一条进度条
     }
     返回 Promise，resolve 成玩家选中的 value */
  function open(spec) {
    if (!el) grab();
    return new Promise(function (resolve) {
      resolveFn = resolve;
      whoEl.textContent = spec.who || '';
      whoEl.className = 'dlg-who tone-' + (spec.tone || 'neutral');
      textEl.textContent = spec.text || '';
      el.className = 'dialog show tone-' + (spec.tone || 'neutral');

      if (spec.meter) {
        meterEl.hidden = false;
        meterEl.querySelector('.meter-label').textContent = spec.meter.label || '';
        meterFill.style.width = Math.round(spec.meter.value * 100) + '%';
      } else {
        meterEl.hidden = true;
      }

      choiceEl.innerHTML = '';
      (spec.choices || []).forEach(function (c, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'dlg-choice';
        b.innerHTML = '<span class="k">' + (i + 1) + '</span><span class="t">' + c.label + '</span>' +
                      (c.hint ? '<span class="h">' + c.hint + '</span>' : '');
        b.addEventListener('click', function () { close(c.value); });
        choiceEl.appendChild(b);
      });

      /* 数字键选择 */
      choiceEl._key = function (e) {
        if (e.key >= '1' && e.key <= '9') {
          var idx = parseInt(e.key, 10) - 1;
          var btns = choiceEl.querySelectorAll('.dlg-choice');
          if (btns[idx]) btns[idx].click();
        }
      };
      document.addEventListener('keydown', choiceEl._key);
      VR.engine.setLocked(true);
      if (VR.engine.controls) VR.engine.controls.unlock();
    });
  }

  function close(value) {
    if (choiceEl && choiceEl._key) document.removeEventListener('keydown', choiceEl._key);
    el.className = 'dialog';
    VR.engine.setLocked(false);
    var r = resolveFn;
    resolveFn = null;
    if (r) r(value);
  }

  VR.dialogue = {
    open: open,
    close: close,
    isOpen: function () { return !!resolveFn; }
  };
})(window.VR = window.VR || {});
