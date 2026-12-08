/* ================================================================
   场景：另一个小区（坐火车到的）
   —— 和火车站外那个小区不一样：老式院子、窄巷、门口有石墩
   —— 同样有日常生活细节和温馨提醒
   —— 危险点也不同：老式楼梯扶手、堆放的杂物、生锈的自行车棚
   ================================================================ */
(function (VR) {
  'use strict';

  VR.scenes = VR.scenes || {};

  VR.scenes.town = {
    title: '青石巷小区',
    subtitle: '另一个小区 —— 陌生的地方，先认路',
    spawn: { x: 0, z: 9.0, yaw: Math.PI },
    look: { bg: 0xe4e0d6, fog: 0xe4e0d6, fogNear: 20, fogFar: 62,
            amb: 0.78, hemi: 0.28, key: 0.30, fill: 0.14 },

    build: function (ctx) {
      var T = ctx.T;
      var M = ctx.M;

      /* ---------- 地面：老院子，砖铺 ---------- */
      ctx.box(38, 0.4, 34, M.brick, 0, -0.2, 0);
      ctx.box(38, 0.05, 3.0, M.concrete, 0, 0.03, 0);
      ctx.box(3.0, 0.05, 30, M.concrete, -7.0, 0.03, 0);
      ctx.box(3.0, 0.05, 30, M.concrete,  7.0, 0.03, 0);

      /* ---------- 老楼（边界）：更矮、更旧、颜色深 ---------- */
      function oldBlock(x, z, w, d, h, ry) {
        var g = ctx.group(x, 0, z, ry);
        ctx.part(g, w, h, d, M.rust, 0, h / 2, 0);
        ctx.part(g, w + 0.4, 0.4, d + 0.4, M.roof, 0, h + 0.2, 0);
        /* 外挂楼梯 —— 老楼的样子，也是危险点 */
        for (var f = 0; f < Math.floor(h / 3); f++) {
          ctx.part(g, 1.1, 0.14, 2.4, M.concrete, w / 2 - 0.6, 3.0 + f * 3.0, 0);
          ctx.part(g, 1.1, 0.85, 0.06, M.metal, w / 2 - 0.6, 3.5 + f * 3.0, 1.2);
          ctx.part(g, 1.1, 0.85, 0.06, M.metal, w / 2 - 0.6, 3.5 + f * 3.0, -1.2);
        }
        /* 窗户 */
        for (var r = 0; r < Math.floor(h / 2.6); r++) {
          for (var cx = -w / 2 + 1.4; cx < w / 2 - 0.8; cx += 2.4) {
            ctx.part(g, 1.0, 1.2, 0.14, M.window2, cx, 2.2 + r * 2.6, -d / 2 - 0.05);
          }
        }
        /* 单元门 */
        ctx.part(g, 1.6, 2.5, 0.14, M.wood, 0, 1.25, -d / 2 - 0.06);
        ctx.part(g, 1.0, 0.4, 0.06, M.navy, 0, 2.9, -d / 2 - 0.08);
        ctx.blockGroup(g);
        return g;
      }
      oldBlock(-13.5, -2.0, 8.0, 9.0, 9.0, 0);
      oldBlock(-13.5, 8.0, 8.0, 8.0, 9.0, 0);
      oldBlock(13.5, -2.0, 8.0, 9.0, 9.0, 0);
      oldBlock(13.5, 8.0, 8.0, 8.0, 9.0, 0);
      oldBlock(-6.0, -13.5, 9.0, 6.0, 9.0, 0);
      oldBlock(6.0, -13.5, 9.0, 6.0, 9.0, 0);

      /* ---------- 门口石墩 + 铁门 ---------- */
      for (var st = 0; st < 4; st++) {
        var sx = -6 + st * 4;
        ctx.partCyl(ctx.group(sx, 0, 12.6, 0), 0.24, 0.28, 0.85, M.concrete, 0, 0.42, 0, 12);
        ctx.partSph(ctx.group(sx, 0, 12.6, 0), 0.26, M.concrete, 0, 0.92, 0);
      }
      ctx.box(12.0, 0.07, 0.07, M.metal, 0, 1.05, 12.6);
      for (var bar = 0; bar < 12; bar++) {
        ctx.box(0.05, 1.0, 0.05, M.metal, -5.5 + bar, 0.55, 12.6);
      }

      /* ---------- 危险点：老式外挂楼梯（锈掉的扶手） ---------- */
      var stairNpc = ctx.makeApproach({
        x: -9.4, z: -2.0, yaw: 1.4,
        shirt: M.olive, pants: M.cloth2, skin: M.skin, hair: M.hair2,
        speed: 0.5, stopAt: 1.7
      });
      ctx.interact('oldStair', stairNpc.n.group, new ctx.T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.warn('老式外挂楼梯', '扶手锈了，台阶也窄，别跑', 'oldStair');
      });
      VR.TIPS.oldStair = {
        title: '老式外挂楼梯的警示',
        body: '这种外挂楼梯的扶手可能已经锈松，台阶也窄。' +
              '不要扶着扶手跑、不要在楼梯上跳，也不要在这些地方打闹。' +
              '看到小孩在上面玩，要提醒他慢慢走。'
      };

      /* ---------- 危险点：堆放的杂物（绊倒 + 消防通道） ---------- */
      var junkNpc = ctx.makeApproach({
        x: 9.0, z: 4.0, yaw: -1.2,
        shirt: M.sand, pants: M.cloth2, skin: M.skin, hair: M.hair,
        speed: 0.5, stopAt: 1.7
      });
      ctx.interact('junk', junkNpc.n.group, new ctx.T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.warn('堆放的杂物', '挡住路，也挡消防通道', 'junk');
      });
      VR.TIPS.junk = {
        title: '堆放杂物的警示',
        body: '旧家具和纸箱堆在楼道里，既容易绊倒，也挡住了消防通道 —— ' +
              '着火的时候，消防员进不来，你也跑不掉。' +
              '看到有人堆东西，可以提醒物业清理。'
      };

      /* ---------- 温馨提醒：巷口的邻居 ---------- */
      var neighbour = ctx.makeApproach({
        x: 3.0, z: 9.0, yaw: -1.6,
        shirt: M.navyLt, pants: M.cloth2, skin: M.skin, hair: M.hair2,
        speed: 0.45, stopAt: 1.7
      });
      ctx.interact('neighbour', neighbour.n.group, new ctx.T.Vector3(0, 1.35, 0.2));

      /* ---------- 日常 NPC ---------- */
      /* 搬着凳子的邻居 */
      ctx.makeApproach({
        x: -4.0, z: 4.0, yaw: 1.0,
        shirt: M.plum, pants: M.cloth2, hair: M.hair2, carry: M.wood,
        speed: 0.5, stopAt: 1.7
      });
      /* 在门口择菜的奶奶 */
      ctx.makeStatic({ x: -1.6, z: 10.6, yaw: 2.6, shirt: M.sand, pants: M.cloth2, hair: M.hair, carry: M.binGreen });
      /* 下棋的两个大爷 */
      ctx.makeStatic({ x: 8.6, z: 10.2, yaw: 2.2, shirt: M.navy, pants: M.cloth2, hair: M.hair3 });
      ctx.makeStatic({ x: 9.6, z: 10.5, yaw: -2.0, shirt: M.olive, pants: M.cloth2, hair: M.hair });
      /* 骑车的孩子 */
      ctx.makePatrol({
        shirt: M.caution, pants: M.cloth2, hair: M.hair3, bag: M.terracotta, scale: 0.85,
        speed: 0.85, path: [[-9.0, 2.0], [-9.0, 9.0], [-2.0, 9.0], [-2.0, 2.0]]
      });
      /* 散步的 */
      ctx.makePatrol({
        shirt: M.leafWarm, pants: M.cloth2, hair: M.hair2,
        speed: 0.42, path: [[11.0, 6.0], [11.0, -3.0], [4.0, -3.0], [4.0, 6.0]]
      });
      /* 收衣服的 */
      ctx.makeApproach({
        x: -13.0, z: 6.0, yaw: 0.4,
        shirt: M.teal, pants: M.cloth2, hair: M.hair,
        speed: 0.42, stopAt: 1.7
      });

      /* ---------- 日常细节 ---------- */
      /* 竹椅 + 小桌 */
      var table = ctx.group(8.6, 0, 11.0, 0);
      ctx.part(table, 1.3, 0.08, 1.3, M.wood, 0, 0.72, 0);
      ctx.part(table, 0.10, 0.70, 0.10, M.wood, -0.5, 0.36, -0.5);
      ctx.part(table, 0.10, 0.70, 0.10, M.wood, 0.5, 0.36, -0.5);
      ctx.part(table, 0.10, 0.70, 0.10, M.wood, -0.5, 0.36, 0.5);
      ctx.part(table, 0.10, 0.70, 0.10, M.wood, 0.5, 0.36, 0.5);
      ctx.partCyl(table, 0.16, 0.13, 0.12, M.paper, 0.3, 0.82, 0.2, 10);
      ctx.blockGroup(table);
      /* 两把竹椅 */
      [8.0, 9.4].forEach(function (cx) {
        var ch = ctx.group(cx, 0, 12.0, 0);
        ctx.part(ch, 0.55, 0.07, 0.55, M.wood, 0, 0.44, 0);
        ctx.part(ch, 0.55, 0.60, 0.07, M.wood, 0, 0.72, -0.24);
        ctx.part(ch, 0.07, 0.44, 0.07, M.wood, -0.22, 0.22, -0.22);
        ctx.part(ch, 0.07, 0.44, 0.07, M.wood, 0.22, 0.22, -0.22);
        ctx.part(ch, 0.07, 0.44, 0.07, M.wood, -0.22, 0.22, 0.22);
        ctx.part(ch, 0.07, 0.44, 0.07, M.wood, 0.22, 0.22, 0.22);
        ctx.blockGroup(ch);
      });

      /* 堆放的杂物（危险点的一部分） */
      var junk = ctx.group(10.2, 0, 5.6, 0.3);
      ctx.part(junk, 1.2, 0.9, 1.0, M.crate, 0, 0.45, 0);
      ctx.part(junk, 0.9, 0.7, 0.8, M.rust, 0.8, 0.35, 0.5);
      ctx.part(junk, 1.4, 0.5, 0.7, M.wood, -0.6, 0.25, -0.7);
      ctx.blockGroup(junk);

      /* 旧自行车棚 */
      var shed = ctx.group(-12.5, 0, 4.0, 0);
      ctx.part(shed, 4.0, 0.12, 2.6, M.rust, 0, 2.1, 0);
      for (var sp = 0; sp < 4; sp++) {
        ctx.part(shed, 0.08, 2.0, 0.08, M.rust, -1.5 + sp * 1.0, 1.05, 1.2);
      }
      ctx.part(shed, 0.08, 2.0, 0.08, M.rust, -1.5, 1.05, -1.2);
      ctx.part(shed, 0.08, 2.0, 0.08, M.rust, 1.5, 1.05, -1.2);
      ctx.blockGroup(shed);

      /* 晾衣绳 */
      var rope = ctx.group(-7.0, 0, 6.5, 0);
      ctx.part(rope, 0.08, 2.3, 0.08, M.rust, -1.2, 1.15, 0);
      ctx.part(rope, 0.08, 2.3, 0.08, M.rust,  1.2, 1.15, 0);
      ctx.part(rope, 2.6, 0.03, 0.03, M.dark, 0, 2.25, 0);
      [[-0.8, M.teal, 0.5], [0.2, M.paper, 0.6]].forEach(function (c) {
        ctx.part(rope, 0.5, c[2], 0.03, c[1], c[0], 2.25 - c[2] / 2, 0);
      });
      ctx.blockGroup(rope);

      /* 社区公告栏 */
      var boardG = ctx.group(-5.6, 0, 11.2, Math.PI);
      ctx.part(boardG, 0.07, 1.9, 0.07, M.rust, -0.85, 0.95, 0);
      ctx.part(boardG, 0.07, 1.9, 0.07, M.rust,  0.85, 0.95, 0);
      ctx.part(boardG, 1.9, 1.25, 0.08, M.wood, 0, 1.65, 0);
      ctx.part(boardG, 1.7, 1.05, 0.03, M.paper, 0, 1.65, 0.05);
      ctx.part(boardG, 1.1, 0.18, 0.02, M.navy, -0.2, 2.0, 0.08);
      ctx.part(boardG, 0.65, 0.45, 0.02, M.led, 0.42, 1.52, 0.08);
      ctx.hotspot(-5.6, 10.6, 0.5);
      ctx.interact('communityTip', boardG, new ctx.T.Vector3(0, 1.65, 0.10));

      /* 门口提示牌：这是哪儿、怎么回车站 */
      var townSign = ctx.group(0, 0, 13.6, Math.PI);
      ctx.part(townSign, 0.07, 2.2, 0.07, M.metal, -0.8, 1.1, 0);
      ctx.part(townSign, 0.07, 2.2, 0.07, M.metal,  0.8, 1.1, 0);
      ctx.part(townSign, 1.9, 0.6, 0.05, M.navy, 0, 2.3, 0);
      ctx.part(townSign, 1.4, 0.11, 0.02, M.paper, -0.1, 2.34, 0.04);
      ctx.part(townSign, 1.0, 0.08, 0.02, M.paper, -0.2, 2.18, 0.04);
      ctx.hotspot(0, 13.6, 0.5);
      ctx.interact('townSign', townSign, new ctx.T.Vector3(0, 2.3, 0.08), function () {
        VR.engine.showTip('townSign');
        VR.engine.showBanner('青石巷小区', '坐车回火车站外的小区');
      });

      /* 回火车站外的小区（坐车回去） */
      var backHome = ctx.group(-4.6, 0, 12.4, Math.PI);
      ctx.part(backHome, 1.9, 0.5, 0.06, M.signGreen, 0, 1.7, 0);
      ctx.part(backHome, 1.3, 0.11, 0.02, M.paper, -0.1, 1.74, 0.04);
      ctx.hotspot(-4.6, 12.4, 0.5);
      ctx.interact('backHome', backHome, new ctx.T.Vector3(0, 1.7, 0.1), function () {
        VR.engine.fadeOut(600, function () {
          VR.engine.loadScene('community', { instant: true });
          VR.engine.fadeIn(500);
          VR.engine.showBanner('火车站外的小区', '回来了 —— 认得这条路了');
        });
      });

      /* 路灯 */
      [-10, -3, 4, 11].forEach(function (lx) {
        ctx.cyl(0.08, 0.10, 4.0, M.rust, lx, 2.0, 3.0, 10);
        ctx.partCyl(ctx.group(lx, 0, 3.0, 0), 0.24, 0.16, 0.30, M.lamp, 0, 4.1, 0, 12);
      });

      ctx.setBounds({ minX: -9.6, maxX: 9.6, minZ: -10.4, maxZ: 11.8 });
    }
  };

})(window.VR = window.VR || {});
