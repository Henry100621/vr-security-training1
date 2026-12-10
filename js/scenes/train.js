/* ================================================================
   场景：列车车厢
   —— 走廊式车厢（两节），窗外风景流动
   —— 沿途的安全提示广播，在不同车厢响起
   —— 可能发生的突发事件
   ================================================================ */
(function (VR) {
  'use strict';

  VR.scenes = VR.scenes || {};

  /* 沿途安全提示：按车厢不同，给不同的重点 */
  VR.TRAIN_BROADCASTS = {
    car1: [
      '下一站：阳光小区。请提前收好物品，带好随身包，不要在门口停留。',
      '车门关闭时请不要抢上抢下，等下一班车更安全。',
      '在车厢内请保管好手机和钱包，有陌生人搭话可以找乘务员。'
    ],
    car2: [
      '前方到站，请提前准备下车，不要堵在门口。',
      '下车后走人行通道，不要从车前车后突然穿出。',
      '本次列车终点站：阳光小区。感谢您的乘坐。'
    ]
  };

  /* 突发事件：上车 / 到站时可能碰到 */
  VR.TRAIN_EVENTS = [
    {
      who: '旁边的乘客', tone: 'neutral',
      text: '小朋友，你要去哪个小区呀？这条线我天天坐，要不要我带你去？',
      choices: [
        { label: '谢谢，我自己认得路。', value: 'refuse' },
        { label: '好啊，那麻烦您了。', value: 'follow' }
      ],
      followText: '但他带你下了车，绕进了一条没有人的小路……'
    },
    {
      who: '乘务员', tone: 'calm',
      text: '刚才那位乘客说带你回家，但我看他没穿工服。你认识他吗？',
      choices: [
        { label: '不认识，刚才差点跟他走了。', value: 'report' },
        { label: '认识的，他是我邻居。', value: 'lie' }
      ]
    },
    {
      who: '乘务员', tone: 'warn',
      text: '有人反映你的包里一直有响动。能把包打开看一下吗？',
      choices: [
        { label: '（当众打开包配合检查）', value: 'open' },
        { label: '（把包抱紧不给看）', value: 'refuse' }
      ]
    }
  ];

  VR.scenes.train = {
    title: '列车车厢',
    subtitle: '记住这趟车到哪个站 —— 不要跟陌生人走',
    spawn: { x: 0, z: 8.5, yaw: Math.PI },
    look: { bg: 0xcfe3f0, fog: 0xd4e6f2, fogNear: 30, fogFar: 120,
            amb: 0.80, hemi: 0.32, key: 0.40, fill: 0.18,
            sky: ['#5f9fd0', '#a9cfe9', '#e6f1f7'] },

    build: function (ctx) {
      var T = ctx.T;
      var M = ctx.M;

      /* ---------- 车厢结构（两节，中间一个连接处） ---------- */
      function car(cx) {
        /* 地板 / 顶 */
        ctx.box(4.4, 0.2, 13.0, M.floor, cx, -0.1, 0);
        ctx.box(4.4, 0.16, 13.0, M.ceil, cx, 2.75, 0);
        /* 两侧墙 + 窗 */
        [-2.2, 2.2].forEach(function (wx) {
          ctx.box(0.14, 1.05, 13.0, M.panel, cx + wx, 0.52, 0);      /* 窗下板 */
          ctx.box(0.14, 0.75, 13.0, M.panel, cx + wx, 2.35, 0);      /* 窗上板 */
          ctx.box(0.10, 1.05, 13.0, M.glass, cx + wx, 1.55, 0);      /* 窗玻璃 */
        });
        /* 立柱 */
        for (var p = 0; p < 7; p++) {
          [-2.2, 2.2].forEach(function (wx) {
            ctx.box(0.20, 2.8, 0.16, M.trim, cx + wx, 1.4, -6 + p * 2);
          });
        }
        /* 座椅（两侧对坐） */
        for (var r = 0; r < 4; r++) {
          var rz = -4.6 + r * 3.1;
          [-2.0, 2.0].forEach(function (sx) {
            ctx.box(0.72, 0.12, 1.9, M.wood, cx + sx, 0.50, rz);
            ctx.box(0.14, 0.60, 1.9, M.trim, cx + sx * 1.16, 0.85, rz);
            ctx.box(0.10, 0.42, 1.9, M.metal, cx + sx * 1.05, 0.25, rz);
          });
        }
        /* 行李架 */
        [-2.1, 2.1].forEach(function (wx) {
          ctx.box(0.62, 0.07, 11.0, M.metal, cx + wx, 2.25, 0);
          for (var g2 = 0; g2 < 6; g2++) {
            ctx.box(0.05, 0.30, 0.05, M.metal, cx + wx, 2.42, -5 + g2 * 2);
          }
        });
        /* 吊环 */
        for (var h = 0; h < 8; h++) {
          var hz = -5.5 + h * 1.5;
          ctx.partCyl(ctx.group(cx, 0, hz, 0), 0.03, 0.03, 0.55, M.metal, 0, 2.2, 0, 8);
          ctx.partCyl(ctx.group(cx, 0, hz, 0), 0.10, 0.10, 0.04, M.metal, 0, 1.90, 0, 12);
        }
        /* 顶灯 */
        for (var l = 0; l < 4; l++) {
          ctx.box(1.1, 0.08, 0.5, M.lamp, cx, 2.62, -4.5 + l * 3.0);
        }
      }
      car(-2.9);
      car(2.9);
      /* 连接处（可以走过去） */
      ctx.box(1.6, 0.2, 1.6, M.floor, 0, -0.1, 0);
      ctx.box(0.16, 2.6, 1.6, M.dark, -0.75, 1.3, 0);
      ctx.box(0.16, 2.6, 1.6, M.dark, 0.75, 1.3, 0);
      ctx.box(1.6, 0.2, 1.6, M.ceil, 0, 2.75, 0);

      /* ---------- 车厢标识 ---------- */
      var sign1 = ctx.group(-2.9, 0, 3.4, 0);
      ctx.part(sign1, 1.0, 0.32, 0.05, M.navy, 0, 2.45, -2.1);
      ctx.part(sign1, 0.7, 0.10, 0.02, M.paper, -0.1, 2.48, -2.14);
      ctx.hotspot(-2.9, 3.0, 0.45);
      ctx.interact('carSign1', sign1, new ctx.T.Vector3(0, 2.45, -2.14));

      var sign2 = ctx.group(2.9, 0, 3.4, 0);
      ctx.part(sign2, 1.0, 0.32, 0.05, M.navy, 0, 2.45, -2.1);
      ctx.part(sign2, 0.7, 0.10, 0.02, M.paper, -0.1, 2.48, -2.14);
      ctx.hotspot(2.9, 3.0, 0.45);
      ctx.interact('carSign2', sign2, new ctx.T.Vector3(0, 2.45, -2.14));

      /* ---------- 到站门：下车去小区 ---------- */
      var doorOut = ctx.group(0, 0, -6.0, 0);
      ctx.part(doorOut, 1.4, 2.2, 0.10, M.metal, 0, 1.1, 0);
      ctx.part(doorOut, 1.5, 0.34, 0.06, M.signGreen, 0, 2.35, 0);
      ctx.part(doorOut, 1.0, 0.11, 0.02, M.paper, -0.1, 2.37, 0.04);
      ctx.hotspot(0, -5.4, 0.6);
      ctx.interact('trainExit', doorOut, new ctx.T.Vector3(0, 2.35, 0.1), function () {
        VR.engine.fadeOut(600, function () {
          VR.engine.loadScene('town', { instant: true, spawn: { x: 0, z: 24.0, yaw: 0 } });
          VR.engine.fadeIn(500);
          VR.engine.showBanner('青石巷小区', '到了 —— 一个陌生的小区，先认路');
        });
      });
      VR.TIPS.trainExit = {
        title: '到站了',
        body: '下车前先确认站名和车厢号，看清指示牌再走。' +
              '不要跟着人流盲目挤，也不要在站台上跑。'
      };

      /* ---------- 乘务员 + 乘客 ---------- */
      /* 乘务员（制服 + 帽子） */
      var attendant = ctx.makeStatic({
        x: 0.0, z: -1.0, yaw: Math.PI,
        shirt: M.navy, pants: M.navyLt, hair: M.hair3, cap: M.navy, badge: true
      });
      ctx.hotspot(0.0, -1.0, 0.5);
      ctx.interact('attendant', attendant.n.group, new ctx.T.Vector3(0, 1.35, 0.2));
      VR.TIPS.attendant = {
        title: '乘务员',
        body: '穿制服的乘务员是车上最值得信任的人。' +
              '在车上拿不准的事 —— 坐过站、找不到路、有陌生人搭话 —— 都可以找他。'
      };

      /* 坐在座位上的乘客 */
      ctx.makeStatic({ x: -2.0, z: -4.6, yaw: -Math.PI / 2, shirt: M.olive, pants: M.cloth2, hair: M.hair2, bag: M.plum });
      ctx.makeStatic({ x: 2.0, z: -1.5, yaw: Math.PI / 2, shirt: M.terracotta, pants: M.cloth2, hair: M.hair3 });
      ctx.makeStatic({ x: -2.0, z: 1.6, yaw: -Math.PI / 2, shirt: M.slate, pants: M.cloth2, hair: M.hair, scale: 0.9 });
      ctx.makeStatic({ x: 2.0, z: 4.7, yaw: Math.PI / 2, shirt: M.teal, pants: M.cloth2, hair: M.hair2, carry: M.caution });
      ctx.makeStatic({ x: 2.9, z: -4.6, yaw: Math.PI / 2, shirt: M.sand, pants: M.cloth2, hair: M.hair2 });

      /* ---------- 窗外的风景（会往后移动） ---------- */
      var scenery = ctx.group(0, 0, 0, 0);
      var props = [];
      function farBuilding(x, z, w, h, d) {
        var g = ctx.group(x, 0, z, 0);
        ctx.part(g, w, h, d, M.concrete, 0, h / 2, 0);
        ctx.part(g, w + 0.3, 0.4, d + 0.3, M.roof, 0, h + 0.2, 0);
        props.push(g);
        return g;
      }
      function tree(x, z, s) {
        var g = ctx.group(x, 0, z, 0);
        ctx.partCyl(g, 0.16 * s, 0.20 * s, 2.2 * s, M.wood, 0, 1.1 * s, 0, 8);
        ctx.partSph(g, 1.0 * s, M.leafDeep, 0, 2.6 * s, 0);
        ctx.partSph(g, 0.7 * s, M.leafWarm, 0.5 * s, 2.2 * s, 0.3 * s);
        props.push(g);
        return g;
      }
      function pole(x, z) {
        var g = ctx.group(x, 0, z, 0);
        ctx.partCyl(g, 0.12, 0.14, 7.0, M.metal, 0, 3.5, 0, 8);
        ctx.part(g, 2.4, 0.14, 0.14, M.metal, 0, 6.6, 0);
        props.push(g);
        return g;
      }
      /* 沿线路两侧摆一圈，循环使用 */
      var SEG = 26;
      for (var seg = 0; seg < 4; seg++) {
        var base = -SEG * 1.5 + seg * SEG;
        farBuilding(base + 6, 14, 7, 9, 6);
        farBuilding(base + 18, 16, 9, 13, 7);
        tree(base + 12, 11, 1.0);
        tree(base + 24, 12, 0.8);
        pole(base + 4, 9.5);
        pole(base + 17, 9.5);
      }
      /* 地面（跟着一起动） */
      var groundStrip = ctx.group(0, 0, 0, 0);
      ctx.part(groundStrip, 60, 0.2, SEG * 4, M.grass, 0, -0.55, 0);
      props.push(groundStrip);

      VR.game.trainProps = props;
      VR.game.trainScroll = 0;

      /* ---------- 广播 / 事件 状态 ---------- */
      VR.game.trainT = 0;
      VR.game.trainIdx = 0;
      VR.game.trainEventT = 16;
      VR.game.trainEventDone = false;

      ctx.setBounds({ minX: -2.0, maxX: 2.0, minZ: -6.4, maxZ: 6.4 });
    },

    update: function (dt, now) {
      var g = VR.game;
      if (!g.trainProps) return;

      /* 风景往后移动 —— 循环 */
      g.trainScroll += dt * 14.0;
      var SEG = 26, SPAN = SEG * 4;
      for (var i = 0; i < g.trainProps.length; i++) {
        var p = g.trainProps[i];
        p.position.z += dt * 14.0;
        if (p.position.z > 26) p.position.z -= SPAN;
      }

      /* 定时广播 */
      g.trainT += dt;
      if (g.trainT > 7.0) {
        g.trainT = 0;
        /* 玩家在哪节车厢，就播那节的提示 */
        var car = VR.engine.player.pos.x < 0 ? 'car1' : 'car2';
        var list = VR.TRAIN_BROADCASTS[car];
        var idx = g.trainIdx % list.length;
        g.trainIdx++;
        VR.engine.showBanner('车厢广播', list[idx]);
      }

      /* 突发事件（只来一次） */
      if (!g.trainEventDone) {
        g.trainEventT -= dt;
        if (g.trainEventT <= 0) {
          g.trainEventDone = true;
          runTrainEvent();
        }
      }
    }
  };

  /* 车厢里的突发事件：一次对话，影响后续 */
  async function runTrainEvent() {
    var ev = VR.TRAIN_EVENTS[0];
    VR.engine.showBanner('有人跟你搭话', '');
    var ans = await VR.dialogue.open({
      who: ev.who, tone: ev.tone, text: ev.text, choices: ev.choices
    });
    if (ans === 'follow') {
      /* 跟着走 —— 黑屏，然后落到社区后面的巷子里 */
      VR.engine.showBanner('你跟着他下了车', ev.followText);
      await VR.engine.sleep(1400);
      VR.engine.fadeOut(1000, function () {
        VR.engine.loadScene('warehouse', { instant: true });
        VR.engine.fadeIn(700);
      });
    } else if (ans === 'refuse') {
      VR.engine.showBanner('你没有跟他走', '在车上，遇到陌生人搭话可以找乘务员');
    } else if (ans === 'report') {
      VR.engine.showBanner('你告诉了乘务员', '这正是应该做的事 —— 相信穿制服的人');
    }
  }

})(window.VR = window.VR || {});
