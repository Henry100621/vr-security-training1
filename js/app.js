/* ================================================================
   面向青少年的安保 VR 实训交互系统
   零构建：双击 index.html 即可打开，无依赖安装。

   文件分工：
     js/engine.js      运行时：渲染器 / 玩家 / 碰撞 / NPC / 交互 / 场景切换
     js/inventory.js   玩家仓库栏（10 格）+ 手机
     js/dialogue.js    对话框（分支选项）
     js/app.js         本文件：提示文案 + 危险 NPC 逻辑 + 启动
     js/scenes/*.js    各场景的内容

   · 3D 使用 Three.js UMD（three.min.js）从 CDN 引入，
     不用 ES module —— file:// 下 ESM 会被 CORS 拦掉。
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
    police: {
      title: '警察',
      body: '遇到持刀或被追赶时，第一件事就是跑到穿制服的警察身边，' +
            '不要自己躲进角落，也不要试图夺刀。'
    },
    stationPolice: {
      title: '值班警察',
      body: '站厅里值守的警察是可以求助的人。' +
            '先说清楚"你在哪、你要去哪、发生了什么"，再听他的安排。' +
            '不需要害怕时也可以问他路 —— 主动开口比一个人乱逛安全。'
    },
    calledPolice: {
      title: '你叫来的警察',
      body: '报警之后警察会赶到附近，但他需要你告诉他位置和情况。' +
            '站在原地、走到他身边，把你看到的、听到的说清楚。' +
            '如果四周本来就很安全，警察会确认一下就离开了 —— ' +
            '这很正常，报了警不代表一定出事了。'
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
    pond: {
      title: '池塘边的警示',
      body: '这个池塘看起来不深，但水下可能有青苔、淤泥和看不见的深坑，' +
            '岸边也未必有护栏。翻越围栏、往水里扔东西、' +
            '甚至为了捡一个球下水，都可能滑倒呛水。' +
            '看到有人靠近水边，及时提醒一句；自己不去。'
    },
    balcony: {
      title: '高层阳台的警示',
      body: '阳台很高，护栏只是防止物品坠落的，不是用来让人踩的。' +
            '把身体探出去、坐在栏杆上、往下扔东西，都可能失足坠落，' +
            '楼下经过的人也会被砸伤。'
    },
    traffic: {
      title: '路口的警示',
      body: '小区门口车多、视线被车挡住。过马路先看两边，' +
            '走人行横道，不要从车前面或车后面突然穿出来。' +
            '司机开车门时也看不见你 —— 离停在路边的车远一点。'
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
    fence: {
      title: '护栏',
      body: '护栏是为了让你走人行通道、别走到铁轨上。' +
            '不要翻越护栏，也不要为了拍照靠近轨道 —— ' +
            '火车进站时人离轨道很近也很危险。'
    },
    trainBoard: {
      title: '乘车须知',
      body: '上车前记住三件事：这趟车到哪个站、下一站在哪、' +
            '到站后从哪个门出。车门关的时候不要抢上抢下。'
    },
    warehouseNote: {
      title: '陌生的地方',
      body: '你到了一个不该来的地方。趁没人注意，' +
            '先看清出口在哪，然后原路返回 —— ' +
            '不要往深处走，不要碰任何东西。'
    },
    warehouseExit: {
      title: '侧门',
      body: '门没锁严，外面有光。出去以后先站在能看到人的地方，' +
            '再想办法联系大人或报警。'
    },
    townExit: {
      title: '出镇',
      body: '出镇的路只有一条，天黑前最好回家。' +
            '走之前跟家里说一声要去哪、跟谁一起 —— 这不是小事。'
    },
    toStation: {
      title: '进站口',
      body: '进站前记住自己是从哪个门进来的、回程的车在哪个方向。' +
            '在陌生的地方，先认路再往前走。'
    },
    backInside: {
      title: '回到大厅',
      body: '进站前记住自己是从哪个门进来的、回程的车在哪个方向。' +
            '在陌生的地方，先认路再往前走。'
    },
    backToTown: {
      title: '回镇上',
      body: '走大路，不走田埂。夜里一个人不要抄近道。'
    },
    trainExit: {
      title: '到站了',
      body: '下车前先确认站名和车厢号，看清指示牌再走。' +
            '不要跟着人流盲目挤，也不要在站台上跑。'
    },
    attendant: {
      title: '乘务员',
      body: '穿制服的乘务员是车上最值得信任的人。' +
            '在车上拿不准的事 —— 坐过站、找不到路、有陌生人搭话 —— 都可以找他。'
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
    }
  };

  /* ================================================================
     游戏状态
     ================================================================ */
  VR.game = {
    scene: 'station',
    incident: null,          // 'knife' | 'standoff' | 'warehouse'
    police: null,            // { x, z } —— 你报警叫来的警察
    guard: null,             // { x, z } —— 站厅值守的穿制服的人
    uniformed: [],           // 本场景里可以求助的穿制服的人（位置）
    calm: 0,                 // 冷静值
    chased: false,
    caught: false,
    luring: false,           // 骗子引诱中
    bound: false,            // 被绑住，不能动
    hostages: null,          // 仓库里被绑的人质
    bindRope: null,          // 绑住玩家的绳子对象
    policeCalled: false,     // 已经打过 110
    policeEta: 0,            // 警察到达倒计时
    phoneUsed: false,
    lureTarget: { x: -11.4, z: -10.6 },
    warehouseDone: false,

    /* ---------- 经济 / 生活 ---------- */
    money: 10000,             // 身上的钱
    hunger: 10,               // 饥饿度，10 格
    hungerTimer: 0,
    clock: 0,                 // 一天里的秒数（0~1200）
    day: 1,                   // 第几天
    darkness: 0,              // 0 白天 → 1 深夜
    house: null,              // { id, name, slots } 买下来的房子
    workedAt: {},             // 在哪家店打过工
    interiorId: null,         // 当前在哪个室内
    interiorFrom: null,      // 从哪家店进来的（{x,z,yaw}），出店要回到那儿
    interiorDoor: null,       // 室内门口位置（小偷从这儿进来）
    doorLocked: false,        // 门锁了没
    thievesWarned: false,
    outfitValue: 0               /* 身上穿戴的总价值 —— 越贵越招人看 */
  };

  /* ================================================================
     场景之间的往返
     ================================================================ */
  VR.goExterior = function () {
    /* 出站 → 小镇街区（火车站前头那条大街） */
    VR.engine.fadeOut(400, function () {
      VR.engine.loadScene('town', { instant: true, spawn: { x: 0, z: 24.0, yaw: 0 } });
      VR.engine.fadeIn(400);
    });
  };
  VR.goStation = function () {
    VR.engine.fadeOut(400, function () {
      VR.engine.loadScene('station', { instant: true });
      VR.engine.fadeIn(400);
    });
  };
  VR.boardTrain = function () {
    VR.engine.fadeOut(600, function () {
      VR.engine.loadScene('train', { instant: true });
      VR.engine.fadeIn(500);
    });
  };

  /* ================================================================
     危险 NPC
     ================================================================ */

  /* ---- 骗子：好几套话术，每次遇到的不一样 ---- */
  var trickScripts = [
    [ /* 一、问路的 */
      {
        who: '陌生叔叔', tone: 'neutral',
        text: '小朋友，你是不是找不到出口了？出口那头的门锁着，我带你绕过去吧。',
        choices: [
          { label: '不用了，我找得到。', value: 'refuse', hint: '自己找工作人员' },
          { label: '好呀，谢谢叔叔。', value: 'follow', hint: '跟着他走' }
        ]
      },
      {
        who: '陌生叔叔', tone: 'warn',
        text: '别跟外面那些穿制服的吵，他们不管事。我认识这儿的人，跟我走就对了。',
        choices: [
          { label: '我还是去找警察叔叔。', value: 'refuse', hint: '找穿制服的' },
          { label: '那好吧……', value: 'follow', hint: '还是跟他走' }
        ]
      }
    ],
    [ /* 二、帮忙的 */
      {
        who: '陌生女人', tone: 'neutral',
        text: '孩子，你东西掉了是不是？捡起来 —— 跟我来，我帮你找失物招领处。',
        choices: [
          { label: '我没掉东西。', value: 'refuse', hint: '别跟着走' },
          { label: '真的吗？在哪儿？', value: 'follow', hint: '跟她走' }
        ]
      },
      {
        who: '陌生女人', tone: 'warn',
        text: '失物招领在后面那栋楼里，那边的人不认生。你跟我走，别从正门挤。',
        choices: [
          { label: '我从正门走。', value: 'refuse', hint: '走正门' },
          { label: '好……你带路。', value: 'follow', hint: '还是跟她走' }
        ]
      }
    ],
    [ /* 三、说认识人的 */
      {
        who: '陌生叔叔', tone: 'neutral',
        text: '这么晚了还在车站？家里人知道吗？我跟你爸妈同事，顺路送你一段。',
        choices: [
          { label: '我自己能回去。', value: 'refuse', hint: '不用他送' },
          { label: '真的？那太好了。', value: 'follow', hint: '让他送' }
        ]
      },
      {
        who: '陌生叔叔', tone: 'warn',
        text: '别信站里那些人，他们拿你没用的证件骗小孩。你跟我走，我给你找个安全的地方。',
        choices: [
          { label: '我要去找值班警察。', value: 'refuse', hint: '找穿制服的' },
          { label: '那……带我去吧。', value: 'follow', hint: '还是跟他走' }
        ]
      }
    ],
    [ /* 四、卖东西的 */
      {
        who: '路边摊主', tone: 'neutral',
        text: '小朋友要不要看个玩具？很便宜的，五十块，买回家你爸妈肯定高兴。',
        choices: [
          { label: '我不需要玩具。', value: 'refuse', hint: '不要东西' },
          { label: '那……我看看。', value: 'follow', hint: '跟他走' }
        ]
      },
      {
        who: '路边摊主', tone: 'warn',
        text: '我摊子在这边收摊了，东西都在我车上。跟我去拿，挑个你喜欢的。',
        choices: [
          { label: '不去，我在这儿等。', value: 'refuse', hint: '别去没人的地方' },
          { label: '好吧，你带路。', value: 'follow', hint: '还是跟他走' }
        ]
      }
    ]
  ];

  function startTrickster(npc) {
    (async function () {
      /* 每次随机挑一套话术 */
      var tricksterLines = trickScripts[Math.floor(Math.random() * trickScripts.length)];
      for (var i = 0; i < tricksterLines.length; i++) {
        var ans = await VR.dialogue.open(tricksterLines[i]);
        if (ans !== 'follow') {
          VR.engine.showBanner('你没有跟他走', '做得对 —— 先找穿制服的人确认');
          /* 说完就走开，别一直跟着玩家 */
          VR.engine.sendHome(npc);
          return;
        }
      }
      /* 跟着走了：他往没人的地方走，玩家被"带走" */
      VR.game.luring = true;
      VR.engine.showBanner('他带你往里走', '跟着他走了……');
      await VR.engine.walkNpcTo(npc, VR.game.lureTarget.x, VR.game.lureTarget.z);
      await VR.engine.sleep(900);
      VR.engine.fadeOut(1100, function () {
        /* 到了仓库：玩家是被绑着的（要在 loadScene 之后设，
           因为切场景会重置这个状态） */
        VR.engine.loadScene('warehouse', { instant: true });
        VR.game.bound = true;
        VR.game.hostages = VR.game.hostages || [];
        VR.engine.fadeIn(700);
        VR.game.luring = false;
        VR.engine.showBanner('你被带到了仓库', '双手被绑住了 —— 想办法脱身');
        VR.startWarehouseScene();
      });
    })();
  }

  /* ---- 持刀者：概率很低，但很危险 ---- */
  function startKnife(npc) {
    VR.game.chased = true;
    VR.game.incident = 'knife';
    npc.kind = 'chase';
    npc.route = null;
    npc.target = VR.engine.player.pos;
    /* 速度：比走路(3.0)快，但比玩家小跑(6.4)慢 —— 跑得掉 */
    npc.speed = 3.6;
    npc.wait = 0;
    VR.engine.showBanner('有人掏出了刀', '快跑到穿制服的警察身边！');
  }

  /* ---- 被抓住：围上来 → 多轮对话决定结局 ---- */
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

  /* 每一句之后劫匪的反应 —— 让玩家看得见自己说对了没有 */
  var STANDOFF_REACT = {
    calm:  '（他盯着你看了两秒，没从你脸上看出什么）\n',
    yield: '（他骂了一句，声音没那么凶了）\n',
    shout: '（他一把捂住你的嘴，低声骂："找死！"）\n'
  };

  async function startStandoff() {
    VR.game.chased = false;
    VR.game.incident = 'standoff';
    VR.engine.showBanner('你被围住了', '周围围上来一群人 —— 警察正在赶来');
    await VR.engine.sleep(1400);

    /* 没有冷静值条 —— 你自己判断该说什么。
       每一句的开头会接上你上一句的反应 */
    var calm = 0;
    var react = '';
    for (var i = 0; i < standoffLines.length; i++) {
      var line = standoffLines[i];
      var ans = await VR.dialogue.open({
        who: line.who, tone: line.tone, text: react + line.text,
        choices: line.choices
      });
      react = STANDOFF_REACT[ans] || '';
      calm += CALM_GAIN[ans] || 0;
    }

    if (calm >= 6) {
      await VR.engine.sleep(600);
      VR.engine.showBanner('警察制服了劫匪', '你保持冷静、说清楚了，警察成功抓住了他');
    } else {
      await VR.engine.sleep(600);
      VR.engine.showBanner('游戏结束', '劫匪趁乱跑了，你还受了伤');
      VR.engine.endGame('游戏结束', '被劫匪围住时没能等到警察。' +
        '记住：先跑到有警察、有监控、人多的地方，再想办法。');
    }
  }

  /* ================================================================
     打电话报警 —— 警察赶来
     ================================================================ */
  VR.onCallPolice = function () {
    if (VR.game.policeCalled) {
      VR.engine.showBanner('已经打过电话了', '警察正在赶来 —— 往有光的地方跑');
      return;
    }
    VR.game.policeCalled = true;
    VR.game.phoneUsed = true;
    VR.engine.showBanner('报警电话已接通', '警察正在赶来 —— 记住你的位置');
    VR.game.policeEta = 14;          /* 秒 */
  };

  /* 在当前场景生成警察 */
  function spawnPolice(x, z) {
    var p = VR.engine.makeStatic({
      x: x, z: z, yaw: 0,
      shirt: VR.engine.M.navy, pants: VR.engine.M.navyLt, hair: VR.engine.M.hair3,
      cap: VR.engine.M.navy, badge: true, belt: VR.engine.M.screen
    });
    VR.game.police = { x: x, z: z, npc: p };
    /* 叫来的警察也是"可以求助的穿制服的人" */
    VR.game.uniformed.push({ x: x, z: z });
    /* 可以跟他说话 —— 但只会说"你报的警？附近情况怎么样"，
       绝不会凭空说"劫匪已被逮捕" */
    VR.engine.registerInteract('calledPolice', p.n.group,
      new VR.engine.T.Vector3(0, 1.40, 0.18), function () {
        VR.onInteract('calledPolice');
      });
    VR.engine.ctx.hotspot(x, z, 0.6);
    return p;
  }

  var CAUGHT_REACT = {
    calm:  '（他狐疑地看了你一眼，没说话）\n',
    yield: '（他以为你认怂了，手上松了点劲）\n',
    shout: '（他捂住你的嘴："小声点！"）\n'
  };

  /* ================================================================
     仓库剧情
     —— 玩家被绑着；用手机报警 → 警察赶来
     —— 警察到了，劫匪会把你拖走 / 你不断挣脱
     —— 只有跑到警察身边才结束；被劫匪抓住则进入选择对话
     ================================================================ */
  var warehouseLines = [
    {
      who: '陌生叔叔', tone: 'warn',
      text: '别动。手机给我 —— 你爸妈不是让你别跟陌生人走吗？',
      choices: [
        { label: '（沉默，把手机藏到身后）', value: 'hide', hint: '拖延' },
        { label: '你们要干什么！放开我！', value: 'shout', hint: '暴露手机' },
        { label: '（假装听话，慢慢把手伸向口袋）', value: 'slow', hint: '争取时间' }
      ]
    },
    {
      who: '陌生叔叔', tone: 'warn',
      text: '这里没人会来。这地方偏得很，你喊破喉咙也没用。',
      choices: [
        { label: '（大声喊"有人吗！救命！"）', value: 'shout', hint: '也许有人听见' },
        { label: '（不出声，继续拖延）', value: 'slow', hint: '等机会' },
        { label: '（说我把钱都给你）', value: 'yield', hint: '让他放松警惕' }
      ]
    }
  ];

  async function startWarehouseScene() {
    VR.game.bound = true;
    VR.game.hostages = VR.game.hostages || [];
    VR.engine.showBanner('你被绑住了', '动不了 —— 用手机报警（第 1 格）');

    /* 仓库里的对话：玩家可以选择怎么应对 */
    for (var i = 0; i < warehouseLines.length; i++) {
      var ans = await VR.dialogue.open({
        who: warehouseLines[i].who, tone: warehouseLines[i].tone, text: warehouseLines[i].text,
        choices: warehouseLines[i].choices
      });
      if (ans === 'shout') {
        /* 喊叫 → 警察更可能及时到 */
        VR.game.calm += 1;
        VR.game.policeEta = Math.max(3, VR.game.policeEta - 6);
      } else if (ans === 'slow' || ans === 'hide') {
        VR.game.calm += 1;
      } else {
        VR.game.calm -= 1;
      }
    }
    VR.engine.showBanner('想办法脱身', '按 1 打开仓库栏，用手机报警');
  }

  /* ================================================================
     当人质 —— 警察来了以后，绑匪把你拽住当人质
     你要同时和绑匪、警方说话，说错了就出不去了
     没有冷静值条：说得对不对，看他们各自的反应
     ================================================================ */
  var hostageLines = [
    {
      who: '绑匪', tone: 'warn',
      text: '（他一把揪住你的胳膊，刀横在你脖子上）别动！谁上前一步我就撕票！',
      choices: [
        { label: '警察叔叔，别开枪！', value: 'call' },
        { label: '（装害怕，小声说）别伤害我……', value: 'beg' },
        { label: '（一句话不说，等他露破绽）', value: 'silent' }
      ]
    },
    {
      who: '警察', tone: 'police',
      text: '（门外传来扩音器的声音）里面的人听着，我们已经包围了。' +
            '小朋友你别怕，慢慢往门口这边走 —— 我们不会伤害你。',
      choices: [
        { label: '他在我脖子上有刀！', value: 'tell' },
        { label: '我不敢动……', value: 'frozen' },
        { label: '（大声）我知道了！', value: 'loud' }
      ]
    },
    {
      who: '绑匪', tone: 'warn',
      text: '（他把你往门口推了推）让开！让我出去，我就不伤他！',
      choices: [
        { label: '警察叔叔，快把他抓起来！', value: 'shout' },
        { label: '（小声）你先放了我，我就跟他们说是你逼我的', value: 'lie' },
        { label: '（继续沉默）', value: 'silent' }
      ]
    },
    {
      who: '警察', tone: 'police',
      text: '最后一次机会 —— 把刀放下，我们不会开枪。' +
            '小朋友，你能听见我们说话吗？',
      choices: [
        { label: '能！刀在右边！', value: 'detail' },
        { label: '（点点头，但不敢出声）', value: 'nod' },
        { label: '（吓哭了）', value: 'cry' }
      ]
    }
  ];

  /* 每句之后，屋里屋外的人会怎么反应 */
  var HOSTAGE_REACT = {
    call:   '（外面的警察听见了你的声音，扩音器关掉了）\n',
    beg:    '（他看你服软了，手上的劲儿松了一点点）\n',
    silent: '（他盯着你不说话，手里的刀又靠近了一点）\n',
    tell:   '（他一下僵住了 —— 你说中了）\n',
    frozen: '（他见你不敢动，更得意了）\n',
    loud:   '（他被你的喊声吓了一跳，刀尖在你脖子上划出一道红印）\n',
    shout:  '（他被你的喊声逼得往后缩了半步）\n',
    lie:    '（他信了你 —— 但只信了一秒）\n',
    detail: '（外面的警察同时动了一下）\n',
    nod:    '（他看出来你不敢作声）\n',
    cry:    '（他慌了 —— 慌的人最容易做错事）\n'
  };
  var HOSTAGE_SCORE = {
    call: 1, beg: -1, silent: 0, tell: 2, frozen: -1, loud: -1,
    shout: 1, lie: -2, detail: 2, nod: 0, cry: -1
  };

  async function hostageScene() {
    var g = VR.game;
    var score = 0, react = '';
    for (var i = 0; i < hostageLines.length; i++) {
      var L = hostageLines[i];
      var ans = await VR.dialogue.open({
        who: L.who, tone: L.tone, text: react + L.text, choices: L.choices
      });
      react = HOSTAGE_REACT[ans] || '';
      score += HOSTAGE_SCORE[ans] || 0;
    }

    /* 结算 —— 说话的方式决定谁赢 */
    if (score >= 2) {
      /* 警察抓到了空子 */
      g.bound = false;
      g.boundBy = null;
      if (g.bindRope) g.bindRope.visible = false;
      if (g.tricksterNpc) {
        g.tricksterNpc.kind = 'flee';
        g.tricksterNpc.target = VR.engine.player.pos;
        g.tricksterNpc.wait = 0.2;
      }
      VR.engine.showBanner('警察冲了进来', '他放开了你 —— 快到警察身边去！');
      VR.engine.endGameTimer = null;
    } else if (score <= -2) {
      /* 他把你拖走了 */
      g.bound = false;
      VR.engine.showBanner('他慌了，拽着你就跑', '……');
      VR.engine.endGame('你被拖走了',
        '绑匪趁乱把你带出了仓库。' +
        '记住：被控制住的时候别激怒他、也别一直沉默 —— ' +
        '要尽量让警察知道你在这儿、你看见了什么。');
    } else {
      /* 僵住了 —— 他放开你跑了 */
      g.bound = false;
      g.boundBy = null;
      if (g.bindRope) g.bindRope.visible = false;
      if (g.tricksterNpc) {
        g.tricksterNpc.kind = 'flee';
        g.tricksterNpc.target = VR.engine.player.pos;
        g.tricksterNpc.wait = 0.2;
      }
      VR.engine.showBanner('他放开你跑了', '别愣着 —— 到警察那边去！');
    }
  }

  /* 仓库每帧：警察倒计时 / 人质 / 追逐 / 结局 */
  function updateWarehouse(dt) {
    var g = VR.game;
    if (g.warehouseDone) return;

    var p = VR.engine.player.pos;
    var trick = g.tricksterNpc;

    /* 警察到达 */
    if (g.policeCalled && g.policeEta > 0) {
      g.policeEta -= dt;
      if (g.policeEta <= 0 && !g.police) {
        /* 警察从侧门进来 */
        spawnPolice(7.0, -6.0);
        if (g.bindRope) g.bindRope.visible = false;
        VR.engine.showBanner('警察到了！', '他们冲进仓库 —— 绑匪把你当人质了');
        /* 绑匪一把抓住你 —— 人质那一段开始 */
        g.hostageDone = true;
        g.bound = true;
        g.boundBy = 'trickster';
        if (g.bindRope) g.bindRope.visible = true;
        if (trick) {
          trick.kind = 'static';
          trick.n.group.position.set(p.x + 0.85, 0, p.z + 0.35);
          trick.n.group.rotation.y = Math.PI * 0.85;
        }
        hostageScene();
      }
    }

    /* 绑匪放了你以后，他还会扑过来 —— 你要摆脱他、跑到警察身边
       （你被当人质抓着的时候不会来追） */
    if (g.police && !g.bound && trick &&
        trick.kind !== 'chase' && trick.kind !== 'flee') {
      trick.kind = 'chase';
      trick.target = VR.engine.player.pos;
      trick.speed = 3.2;
      trick.wait = 0;
    }

    /* 玩家跑到警察身边 → 结束 */
    if (g.police && !g.bound) {
      var pd = Math.hypot(p.x - g.police.x, p.z - g.police.z);
      if (pd < 2.4) {
        g.warehouseDone = true;
        if (trick) trick.kind = 'flee';
        VR.engine.showBanner('警察制服了劫匪', '仓库里的人都被救了 —— 你也安全了');
        VR.engine.endGame('你被救出来了',
          '警察及时赶到，制服了劫匪，仓库里被绑的人也都得救了。' +
          '记住：手机是保命的工具，记住 110；' +
          '陌生人带你走的时候，先打电话。');
        return;
      }
    }

    /* 被劫匪抓住 → 选择对话，决定警察来不来得及
       （人质那一段演完之前不会发生） */
    if (trick && trick.kind === 'chase' && !g.caught && !g.bound) {
      var td = Math.hypot(p.x - trick.n.group.position.x, p.z - trick.n.group.position.z);
      if (td < 1.5) {
        g.caught = true;
        warehouseCaught();
      }
    }
  }

  /* 被劫匪抓住后的对话 —— 结果取决于之前的表现 */
  var caughtLines = [
    {
      who: '陌生叔叔', tone: 'warn',
      text: '别挣扎了！警察？这里离警察局可有二十公里。',
      choices: [
        { label: '（假装认输，等他放松）', value: 'calm', hint: '冷静 +2' },
        { label: '我已经报警了，他们马上就到！', value: 'shout', hint: '可能更快' },
        { label: '（拼命喊）', value: 'shout', hint: '对抗 −2' }
      ]
    },
    {
      who: '陌生叔叔', tone: 'warn',
      text: '你手机呢？刚才是不是偷偷报了警？',
      choices: [
        { label: '（说没有）', value: 'calm', hint: '冷静 +2' },
        { label: '报了！你马上就会被抓！', value: 'shout', hint: '对抗 −2' },
        { label: '（不说话）', value: 'calm', hint: '冷静 +2' }
      ]
    }
  ];

  async function warehouseCaught() {
    var g = VR.game;
    VR.engine.showBanner('你被抓住了', '他在问手机的事 —— 你的回答决定结局');
    var calm = g.calm;
    var react2 = '';
    for (var i = 0; i < caughtLines.length; i++) {
      var ans = await VR.dialogue.open({
        who: caughtLines[i].who, tone: caughtLines[i].tone,
        text: react2 + caughtLines[i].text,
        choices: caughtLines[i].choices
      });
      react2 = CAUGHT_REACT[ans] || '';
      calm += CALM_GAIN[ans] || 0;
    }
    /* 结局：警察够不够近 + 冷静值够不够高 */
    var near = g.police ? Math.hypot(VR.engine.player.pos.x - g.police.x,
                                     VR.engine.player.pos.z - g.police.z) : 99;
    if (calm >= 4 || near < 8) {
      VR.engine.showBanner('警察冲了进来', '他们听到了喊声 —— 劫匪被制服了');
      VR.engine.endGame('你被救出来了',
        '你的冷静和喊声让警察及时赶到，劫匪被制服了。' +
        '记住：被控制住的时候，保持冷静、记住特征、' +
        '大声说出你看到的东西，比挣扎更有用。');
    } else {
      VR.engine.showBanner('游戏结束', '警察来的时候已经太晚了');
      VR.engine.endGame('游戏结束',
        '没人知道你在哪里。记住：进陌生的地方之前，' +
        '先告诉大人你的位置，并且把 110 存在手机里。');
    }
  }

  /* ================================================================
     场景交互回调
     ================================================================ */
  VR.startTrickster = startTrickster;
  VR.startStandoff = startStandoff;
  VR.startKnife = startKnife;
  VR.startWarehouseScene = startWarehouseScene;
  VR.spawnPolice = spawnPolice;

  VR.onInteract = function (key) {
    if (key === 'trickster') {
      var npc = VR.game.tricksterNpc;
      if (npc) startTrickster(npc);
      return;
    }
    if (key === 'knife') {
      VR.engine.showTip('knife');
      var k = VR.game.knifeNpc;
      if (k) startKnife(k);
      return;
    }
    if (key === 'police') {
      /* 站厅里值守的穿制服的人。
         只有"现在真的有持刀的人"才说警察冲了过去；
         否则就只是普通的求助提示，绝不凭空说"劫匪已被逮捕"。 */
      if (VR.game.chased && VR.game.knifeNpc) {
        VR.game.chased = false;
        VR.engine.showBanner('你跑到警察身边了', '警察冲向了持刀的人');
        VR.engine.showTip('police');
        VR.game.knifeNpc.kind = 'flee';
        VR.game.knifeNpc.target = VR.engine.player.pos;
        VR.game.knifeNpc.wait = 0.2;
      } else {
        VR.engine.showBanner('值班警察', '他让你把位置说清楚 —— 有什么情况直接告诉他');
        VR.engine.showTip('stationPolice');
      }
      return;
    }
    if (key === 'calledPolice') {
      /* 你自己叫来的警察 —— 他只关心"发生了什么、在哪里" */
      VR.engine.showBanner('是你报的警', '他正在附近查看 —— 站在他身边，把位置说清楚');
      VR.engine.showTip('calledPolice');
      return;
    }
    VR.engine.showTip(key);
  };

  /* ================================================================
     进店 / 出店
     ================================================================ */
  VR.enterInterior = function (id, opts) {
    opts = opts || {};
    VR.game.interiorId = id;
    VR.game.interiorFloor = opts.floor || VR.game.interiorFloor || 1;
    /* 记住是从哪儿进来的 —— 出店要回到那家店门口 */
    VR.game.interiorFrom = (VR.game.shopDoors && VR.game.shopDoors[id]) || null;
    VR.engine.fadeOut(320, function () {
      VR.engine.loadScene('interior', { instant: true });
      VR.engine.fadeIn(320);
    });
  };

  /* ================================================================
     电梯：选楼层
     ================================================================ */
  VR.chooseFloor = async function (buildingId) {
    var def = VR.SHOPS[buildingId] || { name: '公寓' };
    /* 这栋楼有哪几层 */
    var floors = {};
    Object.keys(VR.ROOMS).forEach(function (rid) {
      var rm = VR.ROOMS[rid];
      if (rm.building === buildingId) floors[rm.floor] = true;
    });
    var list = Object.keys(floors).sort();
    if (list.length <= 1) {
      await VR.dialogue.open({
        who: '电梯', tone: 'shop', text: '这栋楼就一层。',
        choices: [{ label: '好。', value: 'ok' }]
      });
      return;
    }
    var CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八'];
    var choices = [];
    list.forEach(function (f) {
      var rooms = Object.keys(VR.ROOMS).filter(function (rid) {
        var rm = VR.ROOMS[rid];
        return rm.building === buildingId && rm.floor === Number(f);
      });
      choices.push({ label: CN[Number(f)] + '楼（' + rooms.join('、') + '）', value: f });
    });
    choices.push({ label: '不上了。', value: 'no' });
    var ans = await VR.dialogue.open({
      who: '电梯', tone: 'shop',
      text: '到几楼？',
      choices: choices
    });
    if (!ans || ans === 'no') return;
    VR.enterInterior(buildingId, { floor: Number(ans) });
  };

  /* ================================================================
     房门：钥匙对得上才能开
     ================================================================ */
  VR.tryEnterRoom = function (roomId) {
    var rm = VR.ROOMS[roomId];
    if (!rm) return;
    var keyId = 'key' + roomId;
    if (!VR.inventory.has(keyId)) {
      VR.engine.showBanner('门锁着', rm.name + ' 不是你的房间 —— 你没有这间房的钥匙');
      VR.engine.showTip('roomNoKey');
      return;
    }
    VR.game.roomId = roomId;
    VR.game.interiorId = rm.building;
    VR.engine.fadeOut(300, function () {
      VR.engine.loadScene('interior', { instant: true });
      VR.engine.fadeIn(300);
    });
  };

  VR.leaveRoom = function () {
    var rm = VR.game.roomId ? VR.ROOMS[VR.game.roomId] : null;
    VR.game.roomId = null;
    VR.game.interiorId = rm ? rm.building : 'flat';
    VR.game.interiorFloor = rm ? rm.floor : 1;
    VR.engine.fadeOut(300, function () {
      VR.engine.loadScene('interior', { instant: true });
      VR.engine.fadeIn(300);
    });
  };

  /* 出店：回到你进去的那家店的门口（不是每次都回街口） */
  VR.leaveInterior = function () {
    VR.game.interiorId = null;
    var door = VR.game.interiorFrom;
    var spawn = (door && door.x !== undefined)
      ? { x: door.x, z: door.z, yaw: door.yaw }
      : { x: 0, z: 24.0, yaw: 0 };
    VR.engine.fadeOut(320, function () {
      VR.engine.loadScene('town', { instant: true, spawn: spawn });
      VR.engine.fadeIn(320);
    });
  };

  /* ================================================================
     和店里的老板聊天
     —— 买东西 / 问路 / 问能不能打工 / 谈工钱
     ================================================================ */
  var ASK_PLACES = [
    '珠宝店在主街北头，右手边第一间，招牌是金色的。',
    '银行就在斜对面那栋灰楼，进门左手边是柜台。',
    '面馆在主街中段，门口挂着红色招牌，闻着味就能找到。',
    '古玩店在主街北头，左手边第一间。',
    '旅店再往南走两站地，绿色招牌，门口有张长椅。',
    '公司在大街最南头，灰蓝色的大楼，进门要登记。',
    '想吃东西的话，水果店在面馆斜对面，面馆边上就有。'
  ];

  async function talkToOwner(id) {
    var def = VR.SHOPS[id];
    if (!def) return;
    var g = VR.game;

    /* 已经在这个店上班了 → 先处理打卡 */
    if (g.job && g.job.shopId === id) {
      await clockOutTalk(def);
      return;
    }

    var choices = [];
    if (def.kind === 'bank') {
      choices.push({ label: '我想存钱 / 取钱。', value: 'bank' });
      choices.push({ label: '我想看看房子。', value: 'house' });
      choices.push({ label: '我想卖点东西。', value: 'sell' });
    } else if (def.kind === 'hall') {
      choices.push({ label: '我想租一间房。', value: 'rent' });
    } else {
      choices.push({ label: '我想买点东西。', value: 'buy' });
    }
    choices.push({ label: '这儿怎么走？', value: 'ask' });
    if (def.hire) {
      choices.push({ label: '能不能在你这儿打工？', value: 'work' });
      choices.push({ label: '工钱能商量吗？', value: 'haggle' });
    }
    choices.push({ label: '谢谢，我先走了。', value: 'bye' });

    var ans = await VR.dialogue.open({
      who: def.owner, tone: 'shop',
      text: introLine(def),
      choices: choices
    });

    if (ans === 'buy') { VR.economy.openShop(id); return; }
    if (ans === 'sell') { VR.economy.openShop(id); VR.economy.openSell && VR.economy.openSell(id); return; }
    if (ans === 'bank') { await bankMenu(); return; }
    if (ans === 'house') { await bankHouses(); return; }
    if (ans === 'rent') { await rentRoom(id); return; }
    if (ans === 'ask') {
      var place = ASK_PLACES[Math.floor(Math.random() * ASK_PLACES.length)];
      await VR.dialogue.open({
        who: def.owner, tone: 'shop',
        text: place + '\n再往前一直走就是出镇的路。',
        choices: [{ label: '知道了，谢谢。', value: 'ok' }]
      });
      return;
    }
    if (ans === 'work') { await offerWork(id); return; }
    if (ans === 'haggle') { await haggle(id); return; }
  }

  VR.talkToOwner = talkToOwner;

  function introLine(def) {
    if (def.kind === 'bank') return '存钱取钱、买房都在这儿。有什么事？';
    if (def.kind === 'hotel') return '住一晚，还是问路？';
    if (def.kind === 'flat') return '租房、问路，都行。';
    if (def.kind === 'office') return '来上班的？说说看。';
    return '看看？看上什么跟我说。';
  }

  /* 能不能打工 */
  async function offerWork(id) {
    var def = VR.SHOPS[id];
    if (!def.hire) {
      await VR.dialogue.open({
        who: def.owner, tone: 'shop', text: '我们这儿不缺人。',
        choices: [{ label: '好吧。', value: 'ok' }]
      });
      return;
    }
    var wage = def.wages[0];
    var hours = def.shift || 8;
    var ans = await VR.dialogue.open({
      who: def.owner, tone: 'shop',
      text: '能干活。一个班 ' + hours + ' 小时，工钱 ' + wage + ' 块。\n' +
            '上班的时候，把东西卖给街上的客人 —— 卖一份你能抽一成。\n' +
            '待够了时间再来打卡下班。时间不够，工钱是要倒扣的。',
      choices: [
        { label: '行，我上班。', value: 'yes' },
        { label: '再想想。', value: 'no' }
      ]
    });
    if (ans !== 'yes') return;
    VR.economy.clockIn(id);
    var left = VR.economy.jobStockLeft();
    VR.engine.showBanner('打卡上班', '老板给了你 ' + left + ' 件货 —— 去街上问人买不买，' +
      hours + ' 小时以后回来打卡下班');
  }

  /* 已经上班了 → 打卡下班 */
  async function clockOutTalk(def) {
    var j = VR.game.job;
    var worked = (VR.game.clock - j.start) / VR.CYCLE.hourSec;
    var ans = await VR.dialogue.open({
      who: def.owner, tone: 'shop',
      text: '今天上了 ' + worked.toFixed(1) + ' 小时（这个班要 ' + j.hours + ' 小时）。' +
            '下班了？',
      choices: [
        { label: '下班了。', value: 'out' },
        { label: '再干一会儿。', value: 'more' }
      ]
    });
    if (ans !== 'out') return;
    var r = VR.economy.clockOut();
    if (!r) return;
    if (r.full) {
      await VR.dialogue.open({
        who: def.owner, tone: 'shop',
        text: '时间够了。工钱 ' + r.wage + ' 块，还有卖货提成 ' + r.sales + ' 块，都在你兜里。',
        choices: [{ label: '谢谢老板。', value: 'ok' }]
      });
      VR.engine.showBanner('下班了', '工钱 ' + r.wage + ' 块 + 提成 ' + r.sales + ' 块');
    } else {
      await VR.dialogue.open({
        who: def.owner, tone: 'shop',
        text: '时间没够啊…… 工钱先扣 ' + r.cut + ' 块。下回早来点。',
        choices: [{ label: '知道了。', value: 'ok' }]
      });
      VR.engine.showBanner('下班了', '时间不够 —— 工钱被扣了 ' + r.cut + ' 块');
    }
    /* 货没卖完 —— 照价赔 */
    if (r.owed > 0) {
      await VR.dialogue.open({
        who: def.owner, tone: 'warn',
        text: '还有 ' + r.leftCount + ' 件没卖出去…… 那就照价赔，' + r.owed + ' 块。',
        choices: [{ label: '……对不起。', value: 'ok' }]
      });
      VR.engine.showBanner('货没卖完', '扣了 ' + r.owed + ' 块 —— 下次早点开始卖');
    }
  }

  /* ================================================================
     租房间 —— 交了钱给你钥匙，一把钥匙对应一间房
     ================================================================ */
  async function rentRoom(buildingId) {
    var g = VR.game;
    var rooms = Object.keys(VR.ROOMS).filter(function (rid) {
      var rm = VR.ROOMS[rid];
      return rm.building === buildingId && rm.rent;
    });
    if (!rooms.length) {
      await VR.dialogue.open({
        who: '前台', tone: 'shop', text: '暂时没有空房。',
        choices: [{ label: '好。', value: 'ok' }]
      });
      return;
    }
    var choices = [];
    rooms.forEach(function (rid) {
      choices.push({ label: rid + ' —— ¥' + VR.ROOMS[rid].rent + ' 一晚', value: rid });
    });
    choices.push({ label: '不租了。', value: 'no' });
    var ans = await VR.dialogue.open({
      who: '前台', tone: 'shop',
      text: '租一间？晚上睡在这儿能直接跳到第二天早上。',
      choices: choices
    });
    if (!ans || ans === 'no') return;
    var rm = VR.ROOMS[ans];
    if (g.money < rm.rent) {
      await VR.dialogue.open({
        who: '前台', tone: 'shop',
        text: '还差 ¥' + (rm.rent - g.money) + ' —— 先去赚点。',
        choices: [{ label: '知道了。', value: 'ok' }]
      });
      return;
    }
    g.money -= rm.rent;
    VR.inventory.give('key' + ans);
    VR.economy.updateHud();
    await VR.dialogue.open({
      who: '前台', tone: 'shop',
      text: '这是 ' + ans + ' 的钥匙。坐电梯到 ' + rm.floor + ' 楼，' +
            '走廊上找 ' + ans + ' 那扇门。',
      choices: [{ label: '好。', value: 'ok' }]
    });
    VR.engine.showBanner('拿到钥匙了', ans + ' 的钥匙 —— 坐电梯到 ' + rm.floor + ' 楼');
  }

  /* ================================================================
     取款机
     ================================================================ */
  VR.useAtm = async function () {
    var g = VR.game;
    var ans = await VR.dialogue.open({
      who: '取款机', tone: 'shop',
      text: '卡里的余额：' + (g.bank || 0) + ' 块。' +
            '（存着的钱每天有 ' + Math.round(VR.CYCLE.bankRate * 100) + '% 利息）',
      choices: [
        { label: '取 500 块', value: 'w500' },
        { label: '取 2000 块', value: 'w2000' },
        { label: '存 1000 块进去', value: 'd1000' },
        { label: '把身上的钱都存起来', value: 'dall' },
        { label: '查询余额', value: 'q' },
        { label: '不取了。', value: 'no' }
      ]
    });
    if (ans === 'w500') VR.economy.bankWithdraw(500);
    else if (ans === 'w2000') VR.economy.bankWithdraw(2000);
    else if (ans === 'd1000') VR.economy.bankDeposit(1000);
    else if (ans === 'dall') VR.economy.bankDeposit(g.money);
    else if (ans === 'q') {
      await VR.dialogue.open({
        who: '取款机', tone: 'shop',
        text: '卡里 ' + (g.bank || 0) + ' 块，身上 ' + g.money + ' 块。',
        choices: [{ label: '好。', value: 'ok' }]
      });
      return;
    } else return;
    VR.economy.updateHud();
    await VR.dialogue.open({
      who: '取款机', tone: 'shop',
      text: '好了。卡里 ' + (g.bank || 0) + ' 块，身上 ' + g.money + ' 块。',
      choices: [{ label: '谢谢。', value: 'ok' }]
    });
  };

  /* ================================================================
     银行：存钱有利息
     ================================================================ */
  async function bankMenu() {
    var g = VR.game;
    var pct = Math.round(VR.CYCLE.bankRate * 100);
    var ans = await VR.dialogue.open({
      who: '柜员', tone: 'shop',
      text: '存钱有利息，每天 ' + pct + '%。\n' +
            '你身上 ' + g.money + ' 块，账上 ' + (g.bank || 0) + ' 块。',
      choices: [
        { label: '存 1000 块', value: 'd1000' },
        { label: '存 5000 块', value: 'd5000' },
        { label: '把身上的钱都存起来', value: 'dall' },
        { label: '取 1000 块', value: 'w1000' },
        { label: '把账上的钱全取出来', value: 'wall' },
        { label: '我再想想', value: 'bye' }
      ]
    });
    var res = null;
    if (ans === 'd1000') res = VR.economy.bankDeposit(1000);
    else if (ans === 'd5000') res = VR.economy.bankDeposit(5000);
    else if (ans === 'dall') res = VR.economy.bankDeposit(g.money);
    else if (ans === 'w1000') res = VR.economy.bankWithdraw(1000);
    else if (ans === 'wall') res = VR.economy.bankWithdraw(g.bank || 0);
    if (!res) return;
    if (!res.ok) {
      await VR.dialogue.open({
        who: '柜员', tone: 'shop', text: res.why + '。',
        choices: [{ label: '好。', value: 'ok' }]
      });
      return;
    }
    await VR.dialogue.open({
      who: '柜员', tone: 'shop',
      text: '好了，账上现在 ' + res.balance + ' 块。明天再来，利息就到你账上了。',
      choices: [{ label: '好。', value: 'ok' }]
    });
  }

  /* 谈工钱 */
  async function haggle(id) {
    var def = VR.SHOPS[id];
    var done = VR.game.workedAt[id] || 0;
    if (!done) {
      await VR.dialogue.open({
        who: def.owner, tone: 'shop',
        text: '干几天再说吧 —— 现在谈不了。',
        choices: [{ label: '行。', value: 'ok' }]
      });
      return;
    }
    var better = def.wages[1];
    if (better <= def.wages[0]) {
      var a2 = await VR.dialogue.open({
        who: def.owner, tone: 'shop', text: '就这个价了，干不干？',
        choices: [
          { label: '行，我干。', value: 'yes' },
          { label: '算了。', value: 'no' }
        ]
      });
      if (a2 === 'yes') g_work(id, def.wages[0]);
      return;
    }
    var ans = await VR.dialogue.open({
      who: def.owner, tone: 'shop',
      text: '你干得还行……行吧，一个班给你 ' + better + ' 块。',
      choices: [
        { label: '成交！', value: 'yes' },
        { label: '还是原来那个价吧。', value: 'no' }
      ]
    });
    if (ans !== 'yes') return;
    g_work(id, better);
  }

  function g_work(id, wage) {
    VR.game.workedAt[id] = (VR.game.workedAt[id] || 0) + 1;
    var def = VR.SHOPS[id];
    VR.economy.startWork('在' + def.name + '干活', wage, 12);
  }

  /* 银行：买房 */
  async function bankHouses() {
    var g = VR.game;
    if (g.house) {
      await VR.dialogue.open({
        who: '柜员', tone: 'shop',
        text: '你已经有房子啦 —— ' + g.house.name + '，' + g.house.slots + ' 格箱子。',
        choices: [{ label: '好。', value: 'ok' }]
      });
      return;
    }
    var labels = [];
    for (var i = 0; i < VR.HOUSES.length; i++) {
      var h = VR.HOUSES[i];
      labels.push({ label: h.name + ' —— ¥' + h.price + '（' + h.slots + ' 格箱子）', value: h.id });
    }
    var ans = await VR.dialogue.open({
      who: '柜员', tone: 'shop',
      text: '有三种：\n· 小户型，便宜，箱子少\n· 两居室，够住\n· 带院子的，最贵，箱子最多。',
      choices: labels.concat([{ label: '我再想想。', value: 'no' }])
    });
    if (!ans || ans === 'no') return;
    var pick = null;
    for (var j = 0; j < VR.HOUSES.length; j++) if (VR.HOUSES[j].id === ans) pick = VR.HOUSES[j];
    if (!pick) return;
    if (g.money < pick.price) {
      await VR.dialogue.open({
        who: '柜员', tone: 'shop',
        text: '还差 ¥' + (pick.price - g.money) + ' —— 去店里打几天工吧。',
        choices: [{ label: '知道了。', value: 'ok' }]
      });
      return;
    }
    var sure = await VR.dialogue.open({
      who: '柜员', tone: 'shop',
      text: '买下 ' + pick.name + ' 要 ¥' + pick.price + '，房里有 ' + pick.slots + ' 个箱子。确定吗？',
      choices: [
        { label: '确定，买了。', value: 'yes' },
        { label: '再想想。', value: 'no' }
      ]
    });
    if (sure !== 'yes') return;
    g.money -= pick.price;
    g.house = { id: pick.id, name: pick.name, slots: pick.slots, room: pick.room };
    VR.inventory.setStoreCap(pick.slots);
    /* 售卖员给你钥匙 —— 一把钥匙对应一间房 */
    var keyId = 'key' + pick.room;
    VR.inventory.give(keyId);
    VR.economy.updateHud();
    await VR.dialogue.open({
      who: '柜员', tone: 'shop',
      text: '恭喜！这是 ' + pick.room + ' 的钥匙 —— ' +
            '公寓 ' + pick.room + ' 那间就是你的了。' +
            '进去以后，屋里有床（晚上才能躺下睡）和柜子（' + pick.slots + ' 个格子）。',
      choices: [{ label: '谢谢！', value: 'ok' }]
    });
    VR.engine.showBanner('你有房子了！', pick.room + ' 的钥匙 · ' + pick.slots + ' 格箱子');
  }

  /* 睡觉 —— 只有晚上才能躺下睡 */
  VR.sleepHere = function (where) {
    var cost = 0;
    if (where === 'hotel') cost = 120;
    else if (where === 'flat') cost = 60;
    /* 大白天睡不着 —— 床是晚上才有用 */
    if (!VR.economy.isNight()) {
      VR.engine.showBanner('现在是大白天', '躺下也睡不着 —— 等天黑再来');
      VR.engine.showTip('bedDay');
      return;
    }
    if (cost > VR.game.money) {
      VR.engine.showBanner('钱不够', '住一晚要 ¥' + cost + ' —— 先去赚点');
      return;
    }
    VR.game.money -= cost;
    var name = where === 'home' ? '自己家'
      : where === 'room' ? (VR.game.roomId || '房间')
      : (VR.SHOPS[where] ? VR.SHOPS[where].name : '房间');
    VR.economy.sleep(name);
  };

  /* 街上主动搭话的陌生人 —— 好几种搭讪方式 */
  var SCAM_PITCHES = [
    { who: '陌生男人', text: '哎小朋友！你这手机什么型号？我这儿有便宜的，比店里便宜一半，要不要看看？',
      choices: [
        { label: '不看，我走了。', value: 'no' },
        { label: '（好奇）便宜的？拿来看看。', value: 'yes' },
        { label: '（反问）你不是这条街上的人吧？', value: 'ask' }
      ] },
    { who: '陌生阿姨', text: '孩子，你一个人呀？我家孩子跟你差不多大，来，阿姨给你糖吃。',
      choices: [
        { label: '不用了。', value: 'no' },
        { label: '（接过来）谢谢阿姨。', value: 'yes' },
        { label: '（站着不动，看她要干什么）', value: 'ask' }
      ] },
    { who: '穿polo衫的男人', text: '小朋友帮叔叔个忙呗 —— 我手机没电了，你按这个号打一下，我给你钱。',
      choices: [
        { label: '我没钱。', value: 'no' },
        { label: '（接过手机）……', value: 'yes' },
        { label: '（反问）你不是本地人吧？', value: 'ask' }
      ] },
    { who: '戴眼镜的青年', text: '我在找一个人 —— 你认识穿蓝色外套的小朋友吗？给你十块钱帮忙问问。',
      choices: [
        { label: '我不认识。', value: 'no' },
        { label: '（想了想）好像见过……', value: 'yes' },
        { label: '（打量他）你找人是干什么的？', value: 'ask' }
      ] },
    { who: '拎着袋子的女人', text: '哎，我东西太多了拿不动，你帮我拿一下好不好？',
      choices: [
        { label: '不行。', value: 'no' },
        { label: '（伸手接过袋子）', value: 'yes' },
        { label: '（盯着她的袋子看）', value: 'ask' }
      ] }
  ];

  VR.scamTalk = async function () {
    var pitch = SCAM_PITCHES[Math.floor(Math.random() * SCAM_PITCHES.length)];
    var ans = await VR.dialogue.open({
      who: pitch.who, tone: 'neutral',
      text: pitch.text,
      choices: pitch.choices
    });
    if (ans === 'yes') {
      /* 上了当 —— 钱没了 */
      var loss = Math.min(VR.game.money, 200);
      VR.game.money -= loss;
      VR.economy.updateHud();
      await VR.dialogue.open({
        who: pitch.who, tone: 'neutral',
        text: '喏，好东西吧？……哎不对，这街上没人卖这个啊。' +
              '（他拿着钱一溜烟跑了）',
        choices: [{ label: '……', value: 'ok' }]
      });
      VR.engine.showBanner('被骗了', '少了 ' + loss + ' 块 —— 不认识的人给的便宜货不能要');
    } else if (ans === 'ask') {
      await VR.dialogue.open({
        who: pitch.who, tone: 'neutral',
        text: '我……我路过的！（他转身就走，越走越快）',
        choices: [{ label: '（没追）', value: 'ok' }]
      });
      VR.engine.showBanner('你多问了一句', '他心虚跑了 —— 这就是破绽');
    }
  };

  /* 提示文案 */
  VR.TIPS.roomNoKey = {
    title: '门锁着',
    body: '一把钥匙对应一间房。没有这间房的钥匙，进不去。' +
          '买房或者租旅馆的时候，店里的老板会给你钥匙。'
  };
  VR.TIPS.bedDay = {
    title: '白天的床',
    body: '床是晚上才有用 —— 白天躺下去睡不着，也省不了一整天。' +
          '睡不着的时候可以去街上找点事做：卖点东西、问路、' +
          '或者去店里打工。'
  };
  VR.TIPS.noBuy = {
    title: '他不买',
    body: '不是每个人都想要。街上的人有的买、有的不要 —— ' +
          '多问几个人，总有人要的。卖不完是要扣钱的。'
  };
  VR.TIPS.noJob = {
    title: '你还没上班',
    body: '先到任意一家店里，找老板说"能不能在你这儿打工"。' +
          '上班以后老板会给你一批货，你把它们卖给街上的人。'
  };

  /* 新的一天：存款结息 */
  VR.onNewDay = function () {
    VR.game.thievesWarned = false;
    VR.economy.bankInterest();
  };

  /* 有人挨了打 —— 绑匪挨打就会松手 */
  VR.onNpcHurt = function (npc, result) {
    var g = VR.game;
    if (!npc) return;
    if (g.tricksterNpc === npc || (g.tricksterNpc && npc.n === g.tricksterNpc.n)) {
      if (g.bound) {
        g.bound = false;
        g.boundBy = null;
        if (g.bindRope) g.bindRope.visible = false;
        VR.engine.showBanner('他松手了', '趁现在 —— 快跑！');
      }
      if (result === 'down') {
        npc.kind = 'static';
        VR.engine.showBanner('绑匪被打倒了', '他不动了 —— 快到警察身边去');
      }
    }
  };

  /* game over：钱归零 */
  VR.onGameOver = function () {
    VR.game.money = 0;
    VR.economy.updateHud();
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
    VR.inventory.init();
    VR.economy.init();
    VR.engine.loadScene('station', { instant: true });
    /* 每帧检查：仓库剧情 / 警察倒计时 */
    VR.engine.onUpdate(function (dt) {
      /* 时间、饥饿、昼夜、小偷 */
      VR.economy.update(dt);
      if (VR.game.scene === 'warehouse') { updateWarehouse(dt); return; }
      /* 其它场景：报警后警察赶来 */
      if (VR.game.policeCalled && !VR.game.police) {
        VR.game.policeEta -= dt;
        if (VR.game.policeEta <= 0) {
          var p = VR.engine.player.pos;
          spawnPolice(p.x + 3.5, p.z + 3.5);
          /* 中性说法 —— 有没有出事要看现场，不能张口就"劫匪已被逮捕" */
          VR.engine.showBanner('警察赶到了', '他朝你走过来 —— 站到他身边，把情况说清楚');
        }
      }
    });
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
