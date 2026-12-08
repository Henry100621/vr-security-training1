/* ================================================================
   场景：小镇
   —— 火车站只是镇子里的一栋建筑，从站厅出来就是街面
   —— 街上有店铺、菜场、居民楼、学校、公园、公交站
   —— 镇子边缘有出镇的路，走出去就是"镇外"
   ================================================================ */
(function (VR) {
  'use strict';

  VR.scenes = VR.scenes || {};

  VR.scenes.town = {
    title: '小镇',
    subtitle: '火车站只是镇上的一栋楼 —— 出站先看看周围',
    spawn: { x: 0, z: 13.0, yaw: 0 },
    look: { bg: 0xd6e4ec, fog: 0xd6e4ec, fogNear: 30, fogFar: 108,
            amb: 0.84, hemi: 0.30, key: 0.34, fill: 0.16 },

    build: function (ctx) {
      var T = ctx.T;
      var M = ctx.M;

      /* ============================================================
         地面：一条南北向的主街
         ============================================================ */
      ctx.box(80, 0.4, 80, M.grass, 0, -0.2, 0);
      ctx.box(13, 0.06, 52, M.asphalt, 0, 0.02, 4);        /* 主街 */
      ctx.box(20, 0.08, 8.0, M.concrete, 0, 0.04, 12.0);  /* 站前广场 */
      ctx.box(46, 0.06, 8, M.asphalt, -22, 0.02, 22);      /* 东西向支路 */

      /* 人行道 */
      [-6.5, 6.5].forEach(function (sx) {
        ctx.box(2.6, 0.09, 50, M.concrete, sx, 0.045, 4);
      });
      /* 路面中线 */
      for (var lm = 0; lm < 24; lm++) {
        ctx.box(0.16, 0.02, 1.5, M.paper, 0, 0.03, -20 + lm * 2);
      }
      /* 斑马线（站前） */
      for (var zx = 0; zx < 9; zx++) {
        ctx.box(0.55, 0.02, 4.2, M.paper, -5.2 + zx * 1.3, 0.03, 8.0);
      }

      /* ============================================================
         火车站（镇子里的那栋建筑）
         ============================================================ */
      var st = ctx.group(0, 0, 20.5, 0);
      ctx.part(st, 20, 8.5, 9, M.concrete, 0, 4.25, 0);      /* 主体 */
      ctx.part(st, 21, 0.7, 10, M.trim, 0, 8.8, 0);          /* 檐口 */
      ctx.part(st, 21, 0.35, 10, M.roof, 0, 9.2, 0);
      /* 正立面：大门 + 玻璃幕墙 + 站名 */
      ctx.part(st, 7.0, 4.4, 0.3, M.glass, 0, 2.9, -4.6);
      ctx.part(st, 0.4, 4.4, 0.4, M.metal, -3.5, 2.9, -4.65);
      ctx.part(st, 0.4, 4.4, 0.4, M.metal, 3.5, 2.9, -4.65);
      ctx.part(st, 1.2, 3.2, 0.5, M.trim, -2.6, 1.6, -4.7);  /* 侧门 */
      ctx.part(st, 1.2, 3.2, 0.5, M.trim, 2.6, 1.6, -4.7);
      ctx.part(st, 6.6, 1.0, 0.3, M.navy, 0, 5.9, -4.65);   /* 站名底板 */
      ctx.part(st, 4.8, 0.3, 0.06, M.paper, 0, 5.95, -4.82);
      /* 钟楼 */
      ctx.part(st, 2.4, 3.0, 2.4, M.concrete, -7.6, 10.0, 0);
      ctx.part(st, 1.4, 1.4, 0.2, M.paper, -7.6, 10.2, -1.25);
      ctx.partCyl(st, 0.05, 0.05, 0.9, M.metal, -7.6, 10.2, -1.3, 8);

      /* 进站门（站外 → 站内）—— 立式指示牌，牌子朝街那面，伸手能够到 */
      var backIn = ctx.group(2.6, 0, 15.6, Math.PI);
      ctx.part(backIn, 0.16, 1.5, 0.16, M.metal, 0, 0.75, 0);
      ctx.part(backIn, 1.1, 0.5, 0.1, M.signGreen, 0, 1.6, 0);
      ctx.part(backIn, 0.75, 0.11, 0.03, M.paper, -0.05, 1.64, 0.06);
      ctx.hotspot(2.6, 15.6, 0.55);
      ctx.interact('backInside', backIn, new ctx.T.Vector3(0, 1.6, 0.1), function () {
        VR.engine.loadScene('station');
      });

      /* 出站口（站门旁边的另一个牌子） */
      var toStation = ctx.group(-4.6, 0, 15.6, Math.PI);
      ctx.part(toStation, 0.16, 1.5, 0.16, M.metal, 0, 0.75, 0);
      ctx.part(toStation, 0.9, 0.5, 0.1, M.signGreen, 0, 1.6, 0);
      ctx.part(toStation, 0.6, 0.11, 0.03, M.paper, -0.05, 1.64, 0.06);
      ctx.hotspot(-4.6, 15.6, 0.55);
      ctx.interact('toStation', toStation, new ctx.T.Vector3(0, 1.6, 0.1), function () {
        VR.engine.loadScene('station');
      });

      /* ============================================================
         街边建筑
         ============================================================ */
      function shop(x, z, ry, w, d, h, wallM, roofM, name, signM) {
        var g = ctx.group(x, 0, z, ry);
        ctx.part(g, w, h, d, wallM, 0, h / 2, 0);
        ctx.part(g, w + 0.5, 0.45, d + 0.5, roofM, 0, h + 0.22, 0);
        /* 一层：橱窗 + 门 */
        ctx.part(g, w - 1.4, 1.9, 0.16, M.glass, 0, 1.15, -d / 2 - 0.05);
        ctx.part(g, 1.3, 2.4, 0.18, M.wood, w / 2 - 1.4, 1.2, -d / 2 - 0.06);
        /* 二层以上：窗 */
        var rows = Math.floor((h - 3.2) / 2.6);
        for (var r = 0; r < rows; r++) {
          for (var cx = -w / 2 + 1.5; cx < w / 2 - 0.8; cx += 2.4) {
            ctx.part(g, 1.2, 1.4, 0.14, M.window2, cx, 4.6 + r * 2.6, -d / 2 - 0.05);
            ctx.part(g, 1.4, 0.12, 0.22, M.trim, cx, 3.85 + r * 2.6, -d / 2 - 0.09);
          }
        }
        /* 招牌 */
        ctx.part(g, Math.min(w - 1.0, 4.4), 0.7, 0.12, signM, 0, 3.35, -d / 2 - 0.08);
        ctx.part(g, Math.min(w - 2.0, 3.0), 0.16, 0.05, M.paper, 0, 3.4, -d / 2 - 0.15);
        ctx.blockGroup(g);
        return g;
      }

      /* 主街西侧 */
      shop(-13.5, 12.0, Math.PI / 2, 11, 8, 7.0, M.brick, M.roof, '菜场', M.teal);
      shop(-13.5, 1.0, Math.PI / 2, 10, 8, 8.5, M.brick, M.roof, '杂货铺', M.caution);
      shop(-13.5, -10.0, Math.PI / 2, 12, 8, 6.0, M.brick, M.roof, '小学', M.terracotta);
      /* 主街东侧 */
      shop(13.5, 11.0, -Math.PI / 2, 12, 8, 7.5, M.brick, M.roof, '诊所', M.paper);
      shop(13.5, 0.0, -Math.PI / 2, 11, 8, 9.0, M.brick, M.roof, '邮局', M.navy);
      shop(13.5, -10.0, -Math.PI / 2, 12, 8, 6.5, M.brick, M.roof, '面馆', M.terracotta);
      /* 街角：银行 + 便利店 */
      shop(-22.0, 22.0, 0, 12, 9, 8.0, M.concrete, M.roof, '银行', M.navy);
      shop(22.0, 22.0, 0, 11, 9, 6.5, M.concrete, M.roof, '便利店', M.signGreen);

      /* ============================================================
         居民楼（小区外围，围出中间的空地）
         ============================================================ */
      function apartment(x, z, ry, w, d, h) {
        var g = ctx.group(x, 0, z, ry);
        ctx.part(g, w, h, d, M.brick, 0, h / 2, 0);
        ctx.part(g, w + 0.4, 0.4, d + 0.4, M.roof, 0, h + 0.2, 0);
        var rows = Math.floor((h - 3) / 2.6);
        for (var r = 0; r < rows; r++) {
          for (var cx = -w / 2 + 1.4; cx < w / 2 - 0.8; cx += 2.4) {
            ctx.part(g, 1.1, 1.3, 0.14, M.window2, cx, 2.6 + r * 2.6, -d / 2 - 0.05);
            ctx.part(g, 1.6, 0.14, 0.9, M.concrete, cx, 1.85 + r * 2.6, -d / 2 - 0.5);
            ctx.part(g, 1.6, 0.85, 0.06, M.metal, cx, 2.2 + r * 2.6, -d / 2 - 0.95);
          }
        }
        /* 单元门 */
        ctx.part(g, 1.8, 2.6, 0.16, M.metal, 0, 1.3, -d / 2 - 0.08);
        ctx.part(g, 1.4, 0.8, 0.06, M.glass, 0, 1.9, -d / 2 - 0.17);
        ctx.part(g, 1.2, 0.4, 0.06, M.navy, 0, 3.1, -d / 2 - 0.1);
        ctx.blockGroup(g);
        return g;
      }
      apartment(-16.0, -22.0, 0, 12, 8, 15.0);
      apartment(0.0, -25.5, 0, 14, 8, 18.0);
      apartment(16.0, -22.0, 0, 12, 8, 12.5);

      /* ============================================================
         公园（小区中间的空地）
         ============================================================ */
      ctx.box(26, 0.08, 16, M.grass, 0, 0.04, -14.0);
      /* 步道 */
      ctx.box(24, 0.10, 2.2, M.concrete, 0, 0.05, -14.0);
      ctx.box(2.2, 0.10, 15, M.concrete, 0, 0.05, -14.0);
      /* 池塘 */
      var pond = ctx.group(-7.0, 0, -18.0, 0);
      ctx.part(pond, 6.4, 0.20, 4.4, M.concrete, 0, 0.10, 0);
      ctx.part(pond, 5.8, 0.16, 3.8, M.water, 0, 0.22, 0);
      ctx.part(pond, 6.8, 0.34, 0.30, M.concrete, 0, 0.17, 2.3);
      ctx.part(pond, 6.8, 0.34, 0.30, M.concrete, 0, 0.17, -2.3);
      ctx.part(pond, 0.30, 0.34, 4.4, M.concrete, 3.2, 0.17, 0);
      ctx.part(pond, 0.30, 0.34, 4.4, M.concrete, -3.2, 0.17, 0);
      for (var pf = 0; pf < 16; pf++) {
        var pang = pf / 16 * Math.PI * 2;
        ctx.cyl(0.05, 0.05, 0.9, M.metal, -7.0 + Math.cos(pang) * 3.5, 0.45, -18.0 + Math.sin(pang) * 2.5, 8);
      }
      ctx.blockGroup(pond);

      /* 树 */
      function tree(x, z, s) {
        var g = ctx.group(x, 0, z, 0);
        ctx.partCyl(g, 0.16 * s, 0.20 * s, 2.2 * s, M.wood, 0, 1.1 * s, 0, 8);
        ctx.partSph(g, 1.0 * s, M.leafDeep, 0, 2.6 * s, 0);
        ctx.partSph(g, 0.7 * s, M.leafWarm, 0.5 * s, 2.2 * s, 0.3 * s);
        ctx.blockGroup(g);
      }
      tree(-9.5, -10.5, 1.0); tree(9.5, -10.5, 0.9);
      tree(-9.5, -17.5, 1.1); tree(9.5, -17.5, 0.95);
      tree(-4.5, 8.0, 1.0); tree(4.5, 8.0, 0.85);
      tree(-4.5, -4.0, 0.9); tree(4.5, -4.0, 1.05);

      /* 长椅 + 路灯 + 垃圾桶 */
      [[-3.5, -16.4], [3.5, -16.4], [-8.0, -11.5]].forEach(function (b) {
        var g = ctx.group(b[0], 0, b[1], 0);
        ctx.part(g, 2.4, 0.10, 0.6, M.wood, 0, 0.46, 0);
        ctx.part(g, 2.4, 0.40, 0.10, M.wood, 0, 0.68, -0.26);
        ctx.part(g, 0.12, 0.44, 0.55, M.metal, -1.0, 0.22, 0);
        ctx.part(g, 0.12, 0.44, 0.55, M.metal, 1.0, 0.22, 0);
        ctx.blockGroup(g);
      });
      [[-7.5, 10.0], [7.5, 10.0], [-7.5, 2.0], [7.5, 2.0], [-7.5, -6.0], [7.5, -6.0]].forEach(function (lp) {
        ctx.cyl(0.09, 0.11, 4.4, M.metal, lp[0], 2.2, lp[1], 10);
        ctx.partCyl(ctx.group(lp[0], 0, lp[1], 0), 0.26, 0.18, 0.34, M.lamp, 0, 4.5, 0, 12);
      });

      /* 公交站 */
      var bus = ctx.group(9.0, 0, 7.0, 0);
      ctx.part(bus, 6.0, 0.12, 2.4, M.roof, 0, 2.5, 0);
      for (var bp = 0; bp < 4; bp++) {
        ctx.part(bus, 0.09, 2.5, 0.09, M.metal, -2.7 + bp * 1.8, 1.25, 1.1);
      }
      ctx.part(bus, 5.4, 0.06, 0.4, M.signGreen, 0, 2.75, 1.2);
      ctx.part(bus, 3.4, 0.5, 0.12, M.navy, 0, 2.2, -1.15);
      ctx.part(bus, 2.6, 0.12, 0.04, M.paper, 0, 2.25, -1.22);
      ctx.part(bus, 2.2, 0.08, 0.14, M.wood, 0, 0.55, -0.9);   /* 候车椅 */
      ctx.part(bus, 2.2, 0.08, 0.14, M.wood, 0, 0.55, 0.9);
      ctx.blockGroup(bus);

      /* 停着的车 —— 轮子要挂在车身上，跟着车一起转 */
      function car(x, z, ry, bodyM) {
        var g = ctx.group(x, 0, z, ry);
        ctx.part(g, 4.2, 0.85, 1.8, bodyM, 0, 0.75, 0);
        ctx.part(g, 2.2, 0.72, 1.7, M.glass, -0.2, 1.45, 0);
        ctx.part(g, 0.9, 0.25, 0.06, M.paper, 0.9, 1.75, 0);
        [[-1.4, 0.86], [-1.4, -0.86], [1.4, 0.86], [1.4, -0.86]].forEach(function (w) {
          var wheel = ctx.partCyl(g, 0.36, 0.36, 0.22, M.dark, w[0], 0.36, w[1], 12);
          wheel.rotation.x = Math.PI / 2;          /* 轮子要立起来 */
        });
        ctx.blockGroup(g);
      }
      /* 停在路边，不要停在路中间 */
      car(-9.8, 14.5, 0.05, M.terracotta);
      car(9.9, 14.0, Math.PI + 0.04, M.slate);

      /* ============================================================
         出镇的路 —— 镇子边缘
         ============================================================ */
      var outSign = ctx.group(0, 0, -30.5, 0);
      ctx.part(outSign, 0.16, 2.2, 0.16, M.metal, 0, 1.1, 0);
      ctx.part(outSign, 2.2, 0.6, 0.1, M.signGreen, 0, 2.3, 0);
      ctx.part(outSign, 1.6, 0.12, 0.03, M.paper, -0.1, 2.34, 0.06);
      ctx.hotspot(0, -30.5, 0.6);
      ctx.interact('townExit', outSign, new ctx.T.Vector3(0, 2.3, 0.1), function () {
        VR.engine.loadScene('outskirts');
      });
      VR.TIPS.townExit = {
        title: '出镇',
        body: '出镇的路只有一条，天黑前最好回家。' +
              '走之前跟家里说一声要去哪、跟谁一起 —— 这不是小事。'
      };

      /* ============================================================
         NPC —— 镇上的日常
         ============================================================ */
      /* 买菜回来的阿姨 */
      ctx.makeApproach({
        x: -8.5, z: 11.0, yaw: 0.4,
        shirt: M.plum, pants: M.cloth2, hair: M.hair2, carry: M.binGreen,
        speed: 0.9, stopAt: 1.7
      });
      /* 送孩子上学的家长 */
      ctx.makePatrol({
        shirt: M.navyLt, pants: M.cloth2, hair: M.hair, bag: M.caution,
        speed: 0.85, path: [[-3.0, 16.0], [-3.0, -6.0], [-11.0, -6.0], [-11.0, 16.0]]
      });
      /* 上学的小孩 */
      ctx.makePatrol({
        shirt: M.terracotta, pants: M.cloth2, hair: M.hair3, bag: M.teal, scale: 0.78,
        speed: 1.0, path: [[-1.0, 14.0], [-1.0, -4.0], [-9.0, -4.0], [-9.0, 14.0]]
      });
      /* 遛狗的大爷 */
      ctx.makePatrol({
        shirt: M.sand, pants: M.cloth2, hair: M.hair2,
        speed: 0.5, path: [[6.0, 10.0], [6.0, -12.0], [-2.0, -12.0], [-2.0, 10.0]]
      });
      /* 骑三轮车送货的 */
      ctx.makePatrol({
        shirt: M.olive, pants: M.cloth2, hair: M.hair,
        speed: 0.7, path: [[-11.0, 6.0], [-11.0, 20.0], [11.0, 20.0], [11.0, 6.0]]
      });
      /* 公交站等车的人 */
      ctx.makeStatic({ x: 10.1, z: 7.0, yaw: Math.PI, shirt: M.slate, pants: M.cloth2, hair: M.hair3 });
      ctx.makeStatic({ x: 11.5, z: 7.4, yaw: Math.PI, shirt: M.terracotta, pants: M.cloth2, hair: M.hair2, scale: 0.92 });
      /* 公园长椅上的两个人 */
      ctx.makeStatic({ x: -3.5, z: -16.0, yaw: 0.3, shirt: M.sage, pants: M.cloth2, hair: M.hair2 });
      ctx.makeStatic({ x: -1.6, z: -16.2, yaw: -0.4, shirt: M.caution, pants: M.cloth2, hair: M.hair });
      /* 店门口抽烟的 */
      ctx.makeStatic({ x: -8.0, z: 5.0, yaw: 1.2, shirt: M.cloth2, pants: M.cloth2, hair: M.hair3 });

      /* 危险区提示 NPC —— 池塘边 */
      var pondNpc = ctx.makeApproach({
        x: -4.2, z: -16.6, yaw: 2.4,
        shirt: M.terracotta, pants: M.cloth2, hair: M.hair2,
        speed: 0.7, stopAt: 1.7
      });
      ctx.interact('pond', pondNpc.n.group, new ctx.T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.warn('池塘边', '这个水很深，岸边也滑', 'pond');
      });
      VR.TIPS.pond = {
        title: '池塘边的警示',
        body: '这个池塘看起来不深，但水下可能有青苔、淤泥和看不见的深坑，' +
              '岸边也未必有护栏。翻越围栏、往水里扔东西、' +
              '甚至为了捡一个球下水，都可能滑倒呛水。' +
              '看到有人靠近水边，及时提醒一句；自己不去。'
      };

      /* 危险区提示 NPC —— 阳台下 */
      var balNpc = ctx.makeApproach({
        x: 3.0, z: -21.0, yaw: 0.2,
        shirt: M.sand, pants: M.cloth2, hair: M.hair,
        speed: 0.7, stopAt: 1.7
      });
      ctx.interact('balcony', balNpc.n.group, new ctx.T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.warn('高层阳台下', '别往上看太久，也别站在下面', 'balcony');
      });
      VR.TIPS.balcony = {
        title: '高层阳台的警示',
        body: '阳台很高，护栏只是防止物品坠落，' +
              '不是用来让人踩的。把身体探出去、坐在栏杆上、' +
              '或者往下扔东西，都可能失足坠落，' +
              '楼下经过的人也会被砸伤。' +
              '晾衣服用晾衣杆，别把身体探出去。'
      };

      /* 街坊邻居 */
      var neighbour = ctx.makeApproach({
        x: -7.0, z: 6.0, yaw: 1.0,
        shirt: M.navyLt, pants: M.cloth2, hair: M.hair2,
        speed: 0.7, stopAt: 1.7
      });
      ctx.interact('neighbour', neighbour.n.group, new ctx.T.Vector3(0, 1.35, 0.2));

      /* 镇子公告牌 */
      var boardG = ctx.group(-8.6, 0, 13.4, 0.3);
      ctx.part(boardG, 0.07, 2.0, 0.07, M.metal, -0.9, 1.0, 0);
      ctx.part(boardG, 0.07, 2.0, 0.07, M.metal, 0.9, 1.0, 0);
      ctx.part(boardG, 2.0, 1.3, 0.08, M.wood, 0, 1.7, 0);
      ctx.part(boardG, 1.8, 1.1, 0.03, M.paper, 0, 1.7, 0.05);
      ctx.part(boardG, 1.2, 0.20, 0.02, M.navy, -0.2, 2.05, 0.08);
      ctx.part(boardG, 0.65, 0.45, 0.02, M.led, 0.42, 1.52, 0.08);
      ctx.hotspot(-8.6, 12.8, 0.5);
      ctx.interact('communityTip', boardG, new ctx.T.Vector3(0, 1.7, 0.10));

      /* 边界 */
      ctx.setBounds({ minX: -26.0, maxX: 26.0, minZ: -32.0, maxZ: 30.0 });
    }
  };

})(window.VR = window.VR || {});
