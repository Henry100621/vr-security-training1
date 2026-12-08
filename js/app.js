/* ================================================================
   面向青少年的安保 VR 实训交互系统
   零构建：双击 index.html 即可打开，无依赖安装。

   文件分工：
     js/engine.js    运行时：渲染器 / 玩家 / 碰撞 / NPC / 交互 / 场景切换
     js/dialogue.js  对话框（分支选项）
     js/scenes/*.js  各场景的内容
     js/app.js       本文件：全局提示文案 + 危险 NPC 逻辑 + 启动

   · 3D 使用 Three.js UMD（three.min.js）从 CDN 引入，
     不用 ES module —— file:// 下 ESM 会被 CORS 拦掉。
     同理，所有脚本都用普通 <script src> 引入而非 type="module"，
     保证 file:// 下双击打开仍然能跑。
   · 第一人称用 PointerLockControls（r148+ 已移除非模块版
     examples/js，故在 engine.js 内联一份等价实现，API 一致）。
   · 第三人称是独立的跟随相机，不复用指针锁相机的旋转。
   · 位移用 requestAnimationFrame 的 delta time 计算，帧率无关。
   · 碰撞用 Box3 包围盒判定，不引入物理引擎。
   ================================================================ */
(function (VR) {
  'use strict';

  /* ================================================================
     提示文案
     ================================================================ */
  VR.TIPS = {
    person: {
      title: '可疑人员',
      body: '陌生人主动搭话、要求带路或代为看管物品时，不要单独跟随。' +
            '先走到有监控、人多的开阔地带，再向老师、家长或保安报告。'
    },
    alarm: {
      title: '报警按钮',
      body: '遇到威胁时，先按报警按钮并大声呼救，记住对方特征与逃跑方向。' +
            '不要独自追赶或试图制服对方，应立刻找老师，或拨打 110。'
    },
    guard: {
      title: '保安员',
      body: '穿制服的保安员是可以求助的人。遇到自己处理不了的事，先找他，' +
            '记住他胸牌上的编号和值班位置，需要时能准确说出你所在的区域。'
    },
    staff: {
      title: '服务台工作人员',
      body: '不确定该怎么做时，先找穿制服的工作人员确认。尤其是有人带你"走捷径"、' +
            '说自己是"你爸妈的朋友"的时候，一定先问过工作人员再决定。'
    },
    board: {
      title: '安全须知公告栏',
      body: '进出的第一件事：看清安全出口在哪、报警按钮在哪、值班室在哪。' +
            '心里有数，遇到事就不慌。'
    },
    exit: {
      title: '疏散指示牌',
      body: '记住离你最近的安全出口方向。被困时不要乘电梯，贴着疏散指示走楼梯，' +
            '到室外空旷处再报警。'
    },
    door: {
      title: '出站口',
      body: '出站前先在站外看一眼地形：地铁口在哪、公交站在哪、' +
            '回程的车什么时候来。别一出站门就跟着陌生人走。'
    },
    trainBoard: {
      title: '乘车须知',
      body: '上车前记住三件事：这趟车到哪个站、下一站在哪、' +
            '到站后从哪个门出。车门关的时候不要抢上抢下。'
    },
    fence: {
      title: '护栏',
      body: '护栏是为了让你走人行通道、别走到铁轨上。' +
            '不要翻越护栏，也不要为了拍照靠近轨道 —— ' +
            '火车进站时人离轨道很近也很危险。'
    },
    pond: {
      title: '池塘边',
      body: '水池边的地面通常很滑，边缘也可能没有护栏。' +
            '不要翻越围栏、也不要往水里扔东西，更不要为捡玩具下水。'
    },
    balcony: {
      title: '高层阳台',
      body: '阳台的护栏不是用来攀爬的。不要把身体探出去、' +
            '不要倚靠、不要往下扔东西，也不要在阳台上追逐打闹。'
    },
    neighbour: {
      title: '街坊邻居',
      body: '在小区里见到拎菜、遛狗、接孩子的人，都是邻居。' +
            '路上互相打个招呼，遇到陌生人问路，' +
            '可以先问物业或者门卫，别急着跟人走。'
    },
    communityTip: {
      title: '小区生活提醒',
      body: '小区是家的地方，但也可能有陌生人出入。' +
            '收快递、开门前先看一眼；晚上一个人走，' +
            '走有灯、有人的路。'
    },
    warehouseNote: {
      title: '陌生的地方',
      body: '你到了一个不该来的地方。趁没人注意，' +
            '先看清出口在哪，然后原路返回 —— ' +
            '不要往深处走，不要碰任何东西。'
    },
    police: {
      title: '警察',
      body: '遇到持刀或被追赶时，第一件事就是跑到穿制服的警察身边，' +
            '不要自己躲进角落，也不要试图夺刀。' +
            '跑到他面前，把你看到的特征说清楚。'
    },
    trickster: {
      title: '陌生叔叔',
      body: '他说能带你出去，但真正的工作人员就在大厅里。' +
            '不熟悉的成年人说"我认识这儿"的时候，要先找穿制服的人确认。'
    },
    knife: {
      title: '持刀的人',
      body: '有人拿着刀在靠近你 —— 不要靠近，不要试图夺刀。' +
            '马上往有穿制服的警察的方向跑，' +
            '边跑边大声呼救，让周围的人都看到。'
    },
    backHome: {
      title: '回程',
      body: '记住回去的路：出小区、穿过马路、进火车站。' +
            '在陌生的地方，先记住自己是从哪个门进来的。'
    },
    carSign1: {
      title: '车厢标识',
      body: '上车前确认这是第几节车厢、往哪个方向坐。' +
            '找座位、看站名，比跟着别人挤更重要。'
    },
    carSign2: {
      title: '车厢标识',
      body: '车厢号和方向牌贴在门边。' +
            '下车前对一下站名和车厢号，坐过站比走错门更麻烦。'
    },
    oldStair: {
      title: '老式外挂楼梯的警示',
      body: '这种外挂楼梯的扶手可能已经锈松，台阶也窄。' +
            '不要扶着扶手跑、不要在楼梯上跳，也不要在这些地方打闹。' +
            '看到小孩在上面玩，要提醒他慢慢走。'
    },
    junk: {
      title: '堆放杂物的警示',
      body: '旧家具和纸箱堆在楼道里，既容易绊倒，也挡住了消防通道 —— ' +
            '着火的时候，消防员进不来，你也跑不掉。' +
            '看到有人堆东西，可以提醒物业清理。'
    },
    trainExit: {
      title: '到站了',
      body: '下车前先确认站名和车厢号，看清指示牌再走。' +
            '不要跟着人流盲目挤，也不要在站台上跑。'
    },
    toExterior: {
      title: '出站口',
      body: '出站前先在站外看一眼地形：地铁口在哪、公交站在哪、' +
            '回程的车什么时候来。别一出站门就跟着陌生人走。'
    },
    backInside: {
      title: '回到大厅',
      body: '进站前记住自己是从哪个门进来的、回程的车在哪个方向。' +
            '在陌生的地方，先认路再往前走。'
    },
    townSign: {
      title: '青石巷小区',
      body: '到了一个新的小区。先看看自己是从哪个门进来的、' +
            '回去的路怎么走，再往里走。'
    }
  };

  /* ================================================================
     游戏状态
     ================================================================ */
  VR.game = {
    scene: 'station',
    /* 危险事件：一旦发生，玩家要么逃脱，要么被抓 */
    incident: null,
    /* 场景内是否有警察（玩家要跑到警察身边才会获救） */
    police: null,
    /* 玩家被围住后的"冷静值"，累积到阈值才有机会被警察带走 */
    calm: 0,
    /* 玩家当前是否处于"被追逐"状态 */
    chased: false,
    /* 持刀者是否已经扑上来（距离足够近就被抓） */
    caught: false,
    /* 骗子引诱中：玩家被"带走" */
    luring: false,
    /* 骗子要带的没人的角落 */
    lureTarget: { x: -11.4, z: -10.6 }
  };

  /* ================================================================
     场景之间的往返
     ================================================================ */
  /* 站内 → 站外的小区 */
  VR.goExterior = function () {
    VR.game.scene = 'community';
    VR.engine.fadeOut(400, function () {
      VR.engine.loadScene('community', { instant: true });
      VR.engine.fadeIn(400);
    });
  };
  /* 站外 → 站内（回大厅） */
  VR.goStation = function () {
    VR.engine.fadeOut(400, function () {
      VR.engine.loadScene('station', { instant: true });
      VR.engine.fadeIn(400);
    });
  };
  /* 上火车 → 车厢 */
  VR.boardTrain = function () {
    VR.engine.fadeOut(600, function () {
      VR.engine.loadScene('train', { instant: true });
      VR.engine.fadeIn(500);
    });
  };

  /* ================================================================
     危险 NPC
     ================================================================ */

  /* ---- 骗子：搭话骗你跟着走 ---- */
  /* 被骗走 → 黑屏 → 废弃仓库 */
  var tricksterLines = [
    {
      who: '陌生叔叔', tone: 'neutral',
      text: '小朋友，你是不是找不到出口了？我带你出去吧，走这边近。',
      choices: [
        { label: '不用了，我找得到。', value: 'refuse', hint: '自己找工作人员' },
        { label: '好呀，谢谢叔叔。', value: 'follow', hint: '跟着他走' }
      ]
    },
    {
      who: '陌生叔叔', tone: 'warn',
      text: '别跟那些穿制服的吵，他们不管事。我认识这儿的人，跟我走就对了。',
      choices: [
        { label: '我还是去找警察叔叔。', value: 'refuse', hint: '找穿制服的' },
        { label: '那好吧……', value: 'follow', hint: '还是跟他走' }
      ]
    }
  ];

  function startTrickster(npc) {
    (async function () {
      for (var i = 0; i < tricksterLines.length; i++) {
        var ans = await VR.dialogue.open(tricksterLines[i]);
        if (ans !== 'follow') {
          VR.TIPS.trickster = {
            title: '陌生叔叔',
            body: '他说能带你出去，但真正的的工作人员就在大厅里。' +
                  '不熟悉的成年人说"我认识这儿"的时候，要先找穿制服的人确认。'
          };
          VR.engine.showBanner('你没有跟他走', '做得对 —— 先找穿制服的人确认');
          return;
        }
      }
      /* 跟着走了：他往没人的地方走，玩家被"带走" */
      VR.game.luring = true;
      VR.engine.showBanner('他带你往里走', '跟着他走了……');
      await VR.engine.walkNpcTo(npc, VR.game.lureTarget.x, VR.game.lureTarget.z);
      /* 黑屏 */
      await VR.engine.sleep(900);
      VR.engine.fadeOut(1100, function () {
        VR.engine.loadScene('warehouse', { instant: true });
        VR.engine.fadeIn(700);
        VR.game.luring = false;
      });
    })();
  }

  /* ---- 持刀者：概率很低，但很危险 ---- */
  /* 必须跑到警察身边，警察才会行动 */
  function startKnife(npc) {
    VR.game.chased = true;
    VR.game.incident = 'knife';
    npc.kind = 'chase';
    npc.route = null;            /* 不再绕路，直冲玩家 */
    npc.target = VR.engine.player.pos;
    /* 速度：比走路(3.0)快，但比玩家小跑(6.4)慢 —— 跑得掉 */
    npc.speed = 3.6;
    npc.wait = 0;
    VR.engine.showBanner('有人掏出了刀', '快跑到穿制服的警察身边！');
  }

  /* ---- 被抓住：围上来 → 警察到场 → 多轮对话决定结局 ---- */
  var standoffLines = [
    {
      who: '劫匪', tone: 'warn',
      text: '别跑！把手机和钱包交出来，我不会伤害你。',
      choices: [
        { label: '（保持沉默，不动）', value: 'calm', hint: '冷静 +2' },
        { label: '我什么都没看见，你走就行。', value: 'yield', hint: '退让 +1' },
        { label: '放开我！我要喊人了！', value: 'shout', hint: '对抗 −2' }
      ]
    },
    {
      who: '劫匪', tone: 'warn',
      text: '你叫什么？哪个学校的？家里电话多少？',
      choices: [
        { label: '（不回答，继续沉默）', value: 'calm', hint: '冷静 +2' },
        { label: '我不想说。', value: 'yield', hint: '退让 +1' },
        { label: '你管我！', value: 'shout', hint: '对抗 −2' }
      ]
    },
    {
      who: '劫匪', tone: 'warn',
      text: '别往那边看！那边的人听不见你。',
      choices: [
        { label: '（看向警察来的方向）', value: 'calm', hint: '冷静 +2' },
        { label: '（低下头）', value: 'yield', hint: '退让 +1' },
        { label: '（大声呼救）', value: 'shout', hint: '对抗 −2' }
      ]
    },
    {
      who: '警察', tone: 'police',
      text: '别怕，站到我身后。你刚才看见他拿刀了？他往哪个方向跑的？',
      choices: [
        { label: '他往东边跑了，手里拿着刀。', value: 'calm', hint: '冷静 +2' },
        { label: '（继续描述他的样子）', value: 'calm', hint: '冷静 +2' },
        { label: '（点点头，不说话）', value: 'yield', hint: '退让 +1' }
      ]
    }
  ];

  var CALM_GAIN = { calm: 2, yield: 1, shout: -2 };

  async function startStandoff() {
    VR.game.chased = false;
    VR.game.incident = 'standoff';
    VR.engine.showBanner('你被围住了', '周围围上来一群人 —— 警察正在赶来');
    await VR.engine.sleep(1400);

    var calm = 0;
    for (var i = 0; i < standoffLines.length; i++) {
      var line = standoffLines[i];
      var ans = await VR.dialogue.open({
        who: line.who, tone: line.tone, text: line.text,
        choices: line.choices,
        meter: { label: '冷静值', value: Math.max(0, Math.min(1, calm / 8)) }
      });
      calm += CALM_GAIN[ans] || 0;
    }

    VR.engine.showBanner('', '');
    if (calm >= 6) {
      await VR.engine.sleep(600);
      VR.engine.showBanner('警察制服了劫匪', '你保持冷静、说清楚了，警察成功抓住了他');
      VR.TIPS.standoff = {
        title: '脱险了',
        body: '你做得对：保持冷静、不激怒对方、记住特征，' +
              '在警察面前把看到的说清楚。这些都是能救命的。'
      };
    } else {
      await VR.engine.sleep(600);
      VR.engine.showBanner('游戏结束', '劫匪趁乱跑了，你还受了伤');
      VR.TIPS.standoff = {
        title: '游戏结束',
        body: '遇到持刀的人，最要紧的是"跑到人多的地方"和"记住他的样子"。' +
              '不要独自对抗，也不要和劫匪争辩 —— 先让自己安全。'
      };
      VR.engine.endGame('游戏结束', '被劫匪围住时没能等到警察。' +
        '记住：先跑到有警察、有监控、人多的地方，再想办法。');
    }
  }

  /* ================================================================
     场景交互回调
     ================================================================ */
  VR.startTrickster = startTrickster;
  VR.startStandoff = startStandoff;
  VR.startKnife = startKnife;

  VR.onInteract = function (key) {
    /* 骗子：对话把他引走 */
    if (key === 'trickster') {
      var npc = VR.game.tricksterNpc;
      if (npc) startTrickster(npc);
      return;
    }
    /* 持刀者：靠近就开始追，同时给出提示 */
    if (key === 'knife') {
      VR.engine.showTip('knife');
      var k = VR.game.knifeNpc;
      if (k) startKnife(k);
      return;
    }
    /* 警察：靠近就安全 */
    if (key === 'police') {
      VR.game.chased = false;
      VR.engine.showBanner('你跑到警察身边了', '警察冲向了持刀的人');
      VR.engine.showTip('police');
      VR.TIPS.police = {
        title: '警察',
        body: '遇到持刀或被追赶时，跑到穿制服的警察身边，' +
              '不要自己躲进角落，也不要试图夺刀。'
      };
      return;
    }
    /* 其余走默认提示 */
    VR.engine.showTip(key);
  };

  /* ================================================================
     启动
     ================================================================ */
  var CDNS = [
    'https://registry.npmmirror.com/three/0.149.0/files/build/three.min.js',
    'https://unpkg.com/three@0.149.0/build/three.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.149.0/three.min.js'
  ];
  var TIMEOUT = 7000;

  function loadThree(i) {
    if (i >= CDNS.length) { VR.startFallback('CDN 不可达'); return; }
    var s = document.createElement('script');
    var settled = false;
    s.src = CDNS[i];
    s.onload = function () {
      if (settled) return; settled = true;
      if (window.THREE) VR.startEngine(); else loadThree(i + 1);
    };
    s.onerror = function () { if (settled) return; settled = true; loadThree(i + 1); };
    document.head.appendChild(s);
    setTimeout(function () {
      if (settled) return; settled = true;
      if (window.THREE) { VR.startEngine(); return; }
      s.parentNode && s.parentNode.removeChild(s);
      loadThree(i + 1);
    }, TIMEOUT);
  }

  VR.startEngine = function () {
    VR.engine.init();
    VR.engine.loadScene('station', { instant: true });
  };

  /* Three.js 完全不可用时的纯 CSS 3D 降级版 */
  VR.startFallback = function (reason) {
    var stage = document.getElementById('stage');
    var css3d = document.getElementById('css3d');
    var cssRoom = document.getElementById('cssRoom');
    var tipBox = document.getElementById('tip');
    var tipTitle = document.getElementById('tipTitle');
    var tipBody = document.getElementById('tipBody');
    var modeBtn = document.getElementById('modeBtn');
    var statusTx = document.getElementById('statusText');
    if (!stage) return;
    css3d.hidden = false;
    modeBtn.textContent = 'CSS 3D 降级版本';
    modeBtn.disabled = true;
    modeBtn.style.opacity = '.55';
    modeBtn.style.cursor = 'default';
    statusTx.textContent = '3D 引擎不可用（' + reason + '）· 已切换到 CSS 3D 降级版本';

    var rotX = -22, rotY = 24, zoom = 1;
    function apply() {
      rotY = Math.min(Math.max(rotY, -80), 80);
      rotX = Math.min(Math.max(rotX, -70), 20);
      zoom  = Math.min(Math.max(zoom, 0.55), 2.1);
      cssRoom.style.transform =
        'translate(-50%,-50%) rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg) scale(' + zoom + ')';
    }
    apply();

    var dragging = false, lastX = 0, lastY = 0, moved = 0, downTarget = null;
    cssRoom.addEventListener('pointerdown', function (e) {
      dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
      downTarget = e.target;
      cssRoom.setPointerCapture && cssRoom.setPointerCapture(e.pointerId);
    });
    cssRoom.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      rotY += dx * 0.4; rotX -= dy * 0.3; apply();
    });
    cssRoom.addEventListener('pointerup', function () {
      if (!dragging) return;
      dragging = false;
      if (moved < 6) {
        var obj = downTarget && downTarget.closest ? downTarget.closest('.css-obj') : null;
        if (obj) {
          var t = VR.TIPS[obj.getAttribute('data-tip')];
          tipTitle.textContent = t.title; tipBody.textContent = t.body;
          tipBox.classList.add('show');
        } else { tipBox.classList.remove('show'); }
      }
    });
    cssRoom.addEventListener('pointercancel', function () { dragging = false; });
    cssRoom.addEventListener('wheel', function (e) {
      e.preventDefault(); zoom *= (1 - Math.sign(e.deltaY) * 0.1); apply();
    }, { passive: false });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') tipBox.classList.remove('show');
    });
  };

  loadThree(0);

})(window.VR = window.VR || {});
