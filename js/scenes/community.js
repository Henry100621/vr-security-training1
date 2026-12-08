/* ================================================================
   场景：火车站外的小区
   —— 走出站门就是小区，四周由居民楼（楼层）围成边界
   —— 一侧是铁路：护栏拦住徒步上轨道，但火车可以上，
      坐车去另一个小区
   —— 日常生活细节很多：遛狗、买菜、聊天、晾衣服、骑车
   —— 危险区提示 NPC：池塘边、高层阳台、路口
   ================================================================ */
(function (VR) {
  'use strict';

  VR.scenes = VR.scenes || {};

  /* 危险区提示：说清楚"这个动作为什么危险"，而不是只说"别去" */
  VR.DANGER_TIPS = {
    pond: {
      title: '池塘边的警示',
      body: '这个池塘看起来不深，但水下可能有青苔、淤泥和看不见的深坑，' +
            '岸边也未必有护栏。翻越围栏、往水里扔东西、' +
            '甚至为了捡一个球下水，都可能滑倒呛水。' +
            '看到有人靠近水边，及时提醒一句；自己不去。'
    },
    balcony: {
      title: '高层阳台的警示',
      body: '阳台很高，护栏只是防止物品坠落，' +
            '不是用来让人踩的。把身体探出去、坐在栏杆上、' +
            '或者往下扔东西，都可能失足坠落，' +
            '楼下经过的人也会被砸伤。' +
            '晾衣服用晾衣杆，别把身体探出去。'
    },
    traffic: {
      title: '路口的警示',
      body: '小区门口车多、视线被车挡住。过马路先看两边，' +
            '走人行横道，不要从车前面或车后面突然穿出来。' +
            '司机开车门时也看不见你 —— 离停在路边的车远一点。'
    }
  };

  VR.scenes.community = {
    title: '火车站外的小区',
    subtitle: '出了站门就是居民区 —— 认路、认人、认标志',
    spawn: { x: 0, z: 10.5, yaw: Math.PI },
    look: { bg: 0xdfe9ef, fog: 0xdfe9ef, fogNear: 24, fogFar: 74,
            amb: 0.82, hemi: 0.30, key: 0.32, fill: 0.14 },

    build: function (ctx) {
      var T = ctx.T;
      var M = ctx.M;

      /* ============================================================
         地面：小区在车站南边，铁路在北边
         ============================================================ */
      ctx.box(46, 0.4, 40, M.grass, 0, -0.2, 0);
      /* 小区主路（南北向，从站门通向铁路） */
      ctx.box(5.0, 0.06, 30, M.concrete, 0, 0.03, 0);
      /* 横向支路 */
      ctx.box(38, 0.06, 3.4, M.concrete, 0, 0.03, -2.0);
      ctx.box(38, 0.06, 3.4, M.concrete, 0, 0.03, 6.5);
      /* 车站门前广场 */
      ctx.box(12, 0.06, 6.0, M.asphalt, 0, 0.02, 12.0);

      /* ============================================================
         车站（南边）—— 玩家走出来的地方
         ============================================================ */
      var station = ctx.group(0, 0, 14.5, 0);
      ctx.part(station, 24, 8.0, 2.4, M.concrete, 0, 4.0, 0);
      ctx.part(station, 18, 1.6, 0.3, M.glass, 0, 5.4, -1.3);
      ctx.part(station, 25.0, 0.6, 2.6, M.trim, 0, 8.1, 0);
      /* 门洞 */
      ctx.part(station, 1.4, 3.4, 0.4, M.trim, -3.4, 1.7, -1.3);
      ctx.part(station, 1.4, 3.4, 0.4, M.trim,  3.4, 1.7, -1.3);
      ctx.part(station, 8.2, 0.7, 0.4, M.trim, 0, 3.9, -1.3);
      ctx.part(station, 4.4, 0.5, 0.25, M.navy, 0, 4.55, -1.3);
      ctx.part(station, 3.4, 0.14, 0.03, M.paper, 0, 4.55, -1.45);
      /* 站名 */
      ctx.part(station, 5.6, 0.75, 0.2, M.paper, 0, 6.7, -1.3);
      ctx.part(station, 4.2, 0.12, 0.03, M.navy, 0, 6.8, -1.42);
      /* 回大厅 */
      var backIn = ctx.group(0, 0, 12.9, Math.PI);
      ctx.part(backIn, 2.6, 0.42, 0.08, M.signGreen, 0, 3.0, 0);
      ctx.part(backIn, 1.8, 0.13, 0.03, M.paper, 0, 3.04, 0.05);
      ctx.hotspot(0, 12.9, 0.65);
      ctx.interact('backInside', backIn, new ctx.T.Vector3(0, 3.0, 0.1), function () {
        VR.goStation();
      });

      /* ============================================================
         铁路（北边）—— 护栏拦住徒步上轨道，火车可以坐
         ============================================================ */
      ctx.box(46, 0.3, 8.0, M.ballast, 0, -0.05, -14.6);
      for (var sl = 0; sl < 40; sl++) {
        ctx.box(0.5, 0.10, 3.2, M.wood, -22 + sl * 1.15, 0.10, -14.6);
      }
      ctx.box(46, 0.10, 0.10, M.steel, 0, 0.20, -13.9);
      ctx.box(46, 0.10, 0.10, M.steel, 0, 0.20, -15.3);

      /* 站台 + 站台边黄线 */
      ctx.box(46, 0.5, 3.2, M.concrete, 0, 0.10, -11.6);
      for (var yl = 0; yl < 22; yl++) {
        ctx.box(1.1, 0.02, 0.34, M.caution, -21 + yl * 2.0, 0.36, -10.2);
      }

      /* 护栏：站在小区和轨道之间，人走不过去，但可以靠近 */
      function fenceRow(x0, x1, z) {
        var n = Math.round((x1 - x0) / 2.4);
        for (var f = 0; f <= n; f++) {
          var fx = x0 + (x1 - x0) * f / n;
          ctx.cyl(0.05, 0.05, 1.15, M.metal, fx, 0.575, z, 10);
        }
        ctx.box(Math.abs(x1 - x0), 0.07, 0.07, M.metal, (x0 + x1) / 2, 1.10, z);
        ctx.box(Math.abs(x1 - x0), 0.06, 0.06, M.metal, (x0 + x1) / 2, 0.62, z);
      }
      fenceRow(-21, -8.0, -10.6);
      fenceRow(-8.0, 8.0, -10.6);
      fenceRow(8.0, 21, -10.6);
      /* 整排护栏作为碰撞体：翻不过去，也就上不了轨道 */
      ctx.box(42, 1.2, 0.24, M.metal, 0, 0.6, -10.6, true);

      /* 护栏上的警示牌（可交互） */
      var fenceSign = ctx.group(5.0, 0, -10.3, 0);
      ctx.part(fenceSign, 0.06, 1.5, 0.06, M.metal, -0.75, 0.75, 0);
      ctx.part(fenceSign, 0.06, 1.5, 0.06, M.metal,  0.75, 0.75, 0);
      ctx.part(fenceSign, 1.7, 0.66, 0.05, M.caution, 0, 1.42, 0);
      ctx.part(fenceSign, 1.3, 0.10, 0.02, M.dark, -0.1, 1.55, 0.04);
      ctx.part(fenceSign, 1.0, 0.07, 0.02, M.dark, -0.2, 1.40, 0.04);
      ctx.hotspot(5.0, -9.8, 0.55);
      ctx.interact('fence', fenceSign, new ctx.T.Vector3(0, 1.42, 0.10));

      /* 停靠的火车（可以上车） */
      var train = ctx.group(-12.0, 0, -13.0, 0);
      var CAR = 5.4;
      for (var c = 0; c < 4; c++) {
        var cx = c * (CAR + 0.35);
        ctx.part(train, CAR, 2.5, 2.6, M.paper, cx + CAR / 2, 1.75, 0);
        ctx.part(train, CAR, 0.30, 2.7, M.navy, cx + CAR / 2, 0.65, 0);
        ctx.part(train, CAR, 0.16, 2.7, M.terracotta, cx + CAR / 2, 2.60, 0);
        for (var w = 0; w < 3; w++) {
          ctx.part(train, 1.15, 0.85, 0.10, M.window2, cx + 1.1 + w * 1.6, 2.05, 1.33);
          ctx.part(train, 1.15, 0.85, 0.10, M.window2, cx + 1.1 + w * 1.6, 2.05, -1.33);
        }
        /* 车门 —— 第 2 节那扇开着，是上车口 */
        ctx.part(train, 1.15, 2.0, 0.12, M.metal, cx + 3.3, 1.55, 1.32);
        ctx.part(train, 1.15, 2.0, 0.12, M.metal, cx + 3.3, 1.55, -1.32);
        if (c === 1) ctx.part(train, 1.3, 0.10, 0.8, M.metal, cx + 3.3, 0.62, 1.85);
        ctx.part(train, 0.35, 2.0, 2.2, M.dark, cx + CAR + 0.18, 1.6, 0);
      }
      for (var t = 0; t < 4; t++) {
        for (var ax = 0; ax < 2; ax++) {
          ctx.cyl(0.42, 0.42, 0.20, M.dark, -12.0 + 1.6 + t * 4.4, 0.45, -13.0 + (ax ? 1.1 : -1.1), 14);
        }
      }
      ctx.partCyl(train, 0.22, 0.22, 0.16, M.lamp, -12.0 + 4 * (CAR + 0.35) + 0.2, 1.4, 1.0, 12);

      /* 上车点 */
      var boardG = ctx.group(-12.0 + 1.6 + 1 * (CAR + 0.35) + 3.3, 0, -11.0, 0);
      ctx.part(boardG, 1.0, 0.6, 0.05, M.caution, 0, 1.5, 0);
      ctx.part(boardG, 0.7, 0.09, 0.02, M.dark, 0, 1.58, 0.04);
      ctx.part(boardG, 0.5, 0.07, 0.02, M.dark, 0, 1.42, 0.04);
      ctx.hotspot(boardG.position.x, -11.0, 0.55);
      ctx.interact('trainBoard', boardG, new ctx.T.Vector3(0, 1.5, 0.08), function () {
        VR.boardTrain();
      });

      /* ============================================================
         居民楼（东西两侧）—— 作为地图边界
         ============================================================ */
      function residential(x, z, w, d, h, ry) {
        var g = ctx.group(x, 0, z, ry);
        ctx.part(g, w, h, d, M.brick, 0, h / 2, 0);
        ctx.part(g, w + 0.5, 0.45, d + 0.5, M.roof, 0, h + 0.22, 0);
        /* 单元门 */
        ctx.part(g, 1.7, 2.6, 0.14, M.metal, 0, 1.3, -d / 2 - 0.06);
        ctx.part(g, 1.4, 0.75, 0.06, M.glass, 0, 1.8, -d / 2 - 0.12);
        ctx.part(g, 1.1, 0.42, 0.06, M.navy, 0, 3.1, -d / 2 - 0.08);
        ctx.part(g, 0.7, 0.12, 0.02, M.paper, 0, 3.15, -d / 2 - 0.12);
        /* 窗户 + 阳台 */
        var rows = Math.floor((h - 3) / 2.6);
        for (var r = 0; r < rows; r++) {
          var y = 3.6 + r * 2.6;
          for (var cx = -w / 2 + 1.5; cx < w / 2 - 1.0; cx += 2.5) {
            ctx.part(g, 1.15, 1.35, 0.14, M.window2, cx, y, -d / 2 - 0.05);
            ctx.part(g, 1.8, 0.16, 1.0, M.concrete, cx, y - 0.78, -d / 2 - 0.58);
            ctx.part(g, 1.8, 0.95, 0.06, M.metal, cx, y - 0.30, -d / 2 - 1.06);
          }
        }
        ctx.blockGroup(g);
        return g;
      }
      /* 西侧两栋 */
      residential(-15.5, -2.0, 8.0, 9.0, 15.0, 0);
      residential(-15.5, 8.5, 8.0, 8.0, 12.5, 0);
      /* 东侧两栋 */
      residential(15.5, -3.0, 8.0, 9.0, 18.0, 0);
      residential(15.5, 7.5, 8.0, 8.0, 13.5, 0);
      /* 北侧（铁路对面）一栋，压住边界 */
      residential(-8.0, -18.5, 9.0, 6.0, 12.0, 0);
      residential(8.0, -18.5, 9.0, 6.0, 13.5, 0);
      /* 南侧两栋，和车站一起夹住广场 */
      residential(-13.0, 18.5, 8.0, 6.0, 12.5, 0);
      residential(13.0, 18.5, 8.0, 6.0, 15.0, 0);

      /* ============================================================
         危险区 1：池塘（小区中庭）
         ============================================================ */
      var pond = ctx.group(-8.5, 0, 5.0, 0);
      ctx.part(pond, 6.4, 0.20, 4.4, M.concrete, 0, 0.10, 0);
      ctx.part(pond, 5.8, 0.16, 3.8, M.water, 0, 0.22, 0);
      ctx.part(pond, 6.8, 0.34, 0.30, M.concrete, 0, 0.17, 2.3);
      ctx.part(pond, 6.8, 0.34, 0.30, M.concrete, 0, 0.17, -2.3);
      ctx.part(pond, 0.30, 0.34, 4.4, M.concrete, 3.2, 0.17, 0);
      ctx.part(pond, 0.30, 0.34, 4.4, M.concrete, -3.2, 0.17, 0);
      /* 池边围栏 */
      for (var pf = 0; pf < 16; pf++) {
        var ang = pf / 16 * Math.PI * 2;
        ctx.cyl(0.05, 0.05, 0.9, M.metal, -8.5 + Math.cos(ang) * 3.5, 0.45, 5.0 + Math.sin(ang) * 2.5, 8);
      }
      /* 池边提示 NPC */
      var pondNpc = ctx.makeApproach({
        x: -5.4, z: 4.6, yaw: 2.6,
        shirt: M.terracotta, pants: M.cloth2, skin: M.skin, hair: M.hair2,
        speed: 0.5, stopAt: 1.7
      });
      ctx.interact('pond', pondNpc.n.group, new ctx.T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.warn('池塘边', '这里的水很深，岸边也滑', 'pond');
      });
      VR.TIPS.pond = VR.DANGER_TIPS.pond;

      /* ============================================================
         危险区 2：高层阳台（东侧楼下）
         ============================================================ */
      var balNpc = ctx.makeApproach({
        x: 11.6, z: -3.2, yaw: 1.2,
        shirt: M.sand, pants: M.cloth2, skin: M.skin, hair: M.hair,
        speed: 0.5, stopAt: 1.7
      });
      ctx.interact('balcony', balNpc.n.group, new ctx.T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.warn('高层阳台下', '别往上看太久，也别站在下面', 'balcony');
      });
      VR.TIPS.balcony = VR.DANGER_TIPS.balcony;

      /* ============================================================
         危险区 3：小区门口马路
         ============================================================ */
      var roadNpc = ctx.makeApproach({
        x: -3.4, z: 10.4, yaw: Math.PI,
        shirt: M.navyLt, pants: M.cloth2, skin: M.skin, hair: M.hair3,
        speed: 0.5, stopAt: 1.7
      });
      ctx.interact('traffic', roadNpc.n.group, new ctx.T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.warn('小区门口', '过马路先看两边', 'traffic');
      });
      VR.TIPS.traffic = VR.DANGER_TIPS.traffic;

      /* ============================================================
         温馨提醒 NPC：邻居
         ============================================================ */
      var neighbour = ctx.makeApproach({
        x: 2.2, z: 7.4, yaw: -1.9,
        shirt: M.navyLt, pants: M.cloth2, skin: M.skin, hair: M.hair2,
        speed: 0.45, stopAt: 1.7
      });
      ctx.interact('neighbour', neighbour.n.group, new ctx.T.Vector3(0, 1.35, 0.2));

      /* ============================================================
         日常 NPC —— 会走来走去，也会朝你过来
         ============================================================ */

      /* 遛狗的大爷（狗跟着他走） */
      var dogWalk = ctx.makePatrol({
        shirt: M.sand, pants: M.cloth2, hair: M.hair,
        speed: 0.5, path: [[-4.0, 9.0], [-4.0, 3.0], [2.0, 3.0], [2.0, 9.0]]
      });
      var dog = ctx.group(-4.0, 0, 9.6, 0);
      ctx.part(dog, 0.72, 0.36, 0.30, M.wood, 0, 0.32, 0);
      ctx.partSph(dog, 0.17, M.wood, 0.36, 0.50, 0);
      ctx.part(dog, 0.16, 0.20, 0.14, M.wood, 0.50, 0.44, 0);
      for (var dl = 0; dl < 4; dl++) {
        ctx.part(dog, 0.07, 0.24, 0.07, M.wood, -0.26 + dl * 0.16, 0.12, 0.11);
        ctx.part(dog, 0.07, 0.24, 0.07, M.wood, -0.26 + dl * 0.16, 0.12, -0.11);
      }
      ctx.blockGroup(dog);
      VR.game.dogFollow = { dog: dog, owner: dogWalk };

      /* 买菜回来的阿姨 —— 朝着大门走（像刚回来） */
      ctx.makeApproach({
        x: -6.0, z: 8.0, yaw: -1.4,
        shirt: M.plum, pants: M.cloth2, hair: M.hair2, carry: M.binGreen,
        speed: 0.45, stopAt: 1.7
      });
      /* 推婴儿车的 */
      ctx.makePatrol({
        shirt: M.teal, pants: M.cloth2, hair: M.hair3, bag: M.caution,
        speed: 0.42, path: [[3.5, 8.5], [3.5, 1.5], [-2.5, 1.5], [-2.5, 8.5]]
      });
      /* 坐在一起聊天的两位 */
      ctx.makeStatic({ x: 6.4, z: 6.6, yaw: 2.2, shirt: M.olive, pants: M.cloth2, hair: M.hair });
      ctx.makeStatic({ x: 7.4, z: 6.9, yaw: -2.0, shirt: M.terracotta, pants: M.cloth2, hair: M.hair2 });
      /* 楼下看手机的年轻人 */
      ctx.makeApproach({
        x: 11.0, z: 2.4, yaw: -1.0,
        shirt: M.slate, pants: M.cloth2, hair: M.hair3,
        speed: 0.4, stopAt: 1.7
      });
      /* 遛弯回来的老奶奶 */
      ctx.makePatrol({
        shirt: M.sand, pants: M.cloth2, hair: M.hair2, carry: M.binBlue,
        speed: 0.38, path: [[10.5, 6.0], [10.5, -1.0], [5.5, -1.0], [5.5, 6.0]]
      });
      /* 送孩子上学的家长 */
      ctx.makePatrol({
        shirt: M.navyLt, pants: M.cloth2, hair: M.hair,
        speed: 0.6, path: [[-2.0, 11.0], [-2.0, 7.0], [2.0, 7.0], [2.0, 11.0]]
      });

      /* ============================================================
         日常生活细节
         ============================================================ */
      function flowerBed(x, z, w, d) {
        var g = ctx.group(x, 0, z, 0);
        ctx.part(g, w, 0.42, d, M.concrete, 0, 0.21, 0);
        ctx.part(g, w - 0.4, 0.12, d - 0.4, M.soil, 0, 0.42, 0);
        for (var i = 0; i < Math.max(2, Math.floor(w * 2)); i++) {
          ctx.partSph(g, 0.22, i % 2 ? M.leafWarm : M.leafDeep,
                      -w / 2 + 0.5 + (i * 0.9) % (w - 1), 0.52, (i % 2 ? 0.2 : -0.2) * d);
        }
        ctx.blockGroup(g);
      }
      flowerBed(6.0, 9.0, 3.2, 2.0);
      flowerBed(-11.5, 3.0, 2.4, 3.0);
      flowerBed(11.5, 8.5, 3.0, 2.4);

      /* 晾衣绳 */
      var rope = ctx.group(-13.5, 0, 7.5, 0);
      ctx.part(rope, 0.08, 2.4, 0.08, M.metal, -1.2, 1.2, 0);
      ctx.part(rope, 0.08, 2.4, 0.08, M.metal,  1.2, 1.2, 0);
      ctx.part(rope, 2.6, 0.03, 0.03, M.dark, 0, 2.3, 0);
      [[-0.8, M.teal, 0.5], [-0.1, M.terracotta, 0.62], [0.6, M.paper, 0.45]].forEach(function (c) {
        ctx.part(rope, 0.5, c[2], 0.03, c[1], c[0], 2.3 - c[2] / 2, 0);
      });
      ctx.blockGroup(rope);

      /* 健身器材 */
      var gym = ctx.group(-11.0, 0, 0.5, 0);
      ctx.part(gym, 0.10, 1.3, 0.10, M.metal, -0.7, 0.65, 0);
      ctx.part(gym, 0.10, 1.3, 0.10, M.metal,  0.7, 0.65, 0);
      ctx.part(gym, 1.7, 0.09, 0.09, M.metal, 0, 1.25, 0);
      ctx.part(gym, 1.7, 0.09, 0.09, M.metal, 0, 0.72, 0);
      ctx.blockGroup(gym);

      /* 小卖部 */
      var shop = ctx.group(12.0, 0, 10.5, -Math.PI / 2);
      ctx.part(shop, 5.0, 3.2, 3.0, M.concrete, 0, 1.6, 0);
      ctx.part(shop, 5.4, 0.4, 3.4, M.trim, 0, 3.4, 0);
      ctx.part(shop, 3.2, 1.5, 0.12, M.glass, 0, 2.1, 1.55);
      ctx.part(shop, 4.2, 0.6, 0.2, M.navy, 0, 3.9, 1.6);
      ctx.part(shop, 2.0, 0.4, 0.1, M.caution, 0, 1.1, 1.6);
      ctx.blockGroup(shop);

      /* 自行车棚 + 停着的自行车 */
      var shed = ctx.group(-12.0, 0, 10.0, 0);
      ctx.part(shed, 5.0, 0.12, 3.0, M.roof, 0, 2.3, 0);
      for (var sp = 0; sp < 5; sp++) {
        ctx.part(shed, 0.09, 2.2, 0.09, M.metal, -2.0 + sp * 1.0, 1.15, 1.4);
      }
      ctx.part(shed, 0.09, 2.2, 0.09, M.metal, -2.0, 1.15, -1.4);
      ctx.part(shed, 0.09, 2.2, 0.09, M.metal, 2.0, 1.15, -1.4);
      ctx.blockGroup(shed);
      for (var bi = 0; bi < 4; bi++) {
        var bike = ctx.group(-12.9 + bi * 1.05, 0, 9.9, 0);
        ctx.part(bike, 0.05, 0.6, 0.05, M.dark, -0.5, 0.42, 0);
        ctx.part(bike, 0.05, 0.6, 0.05, M.dark, 0.5, 0.42, 0);
        ctx.part(bike, 1.0, 0.05, 0.05, M.dark, 0, 0.68, 0);
        ctx.part(bike, 0.4, 0.05, 0.05, M.dark, 0.1, 0.45, 0);
        ctx.part(bike, 0.4, 0.5, 0.05, M.terracotta, -0.15, 0.62, 0);
        ctx.blockGroup(bike);
      }

      /* 路灯 */
      [-9, -3, 3, 9].forEach(function (lx) {
        ctx.cyl(0.09, 0.11, 4.4, M.metal, lx, 2.2, 4.4, 10);
        ctx.partCyl(ctx.group(lx, 0, 4.4, 0), 0.26, 0.18, 0.34, M.lamp, 0, 4.5, 0, 12);
      });

      /* 垃圾桶 */
      [[-9.5, 8.5], [9.5, -1.5]].forEach(function (b) {
        var g = ctx.group(b[0], 0, b[1], 0);
        ctx.part(g, 0.55, 0.85, 0.5, M.metal, 0, 0.42, 0);
        ctx.part(g, 0.60, 0.08, 0.55, M.trim, 0, 0.88, 0);
        ctx.blockGroup(g);
      });

      /* 社区公告牌 */
      var boardG = ctx.group(-4.8, 0, 10.6, Math.PI);
      ctx.part(boardG, 0.07, 2.0, 0.07, M.metal, -0.9, 1.0, 0);
      ctx.part(boardG, 0.07, 2.0, 0.07, M.metal,  0.9, 1.0, 0);
      ctx.part(boardG, 2.0, 1.3, 0.08, M.wood, 0, 1.7, 0);
      ctx.part(boardG, 1.8, 1.1, 0.03, M.paper, 0, 1.7, 0.05);
      ctx.part(boardG, 1.2, 0.20, 0.02, M.navy, -0.2, 2.05, 0.08);
      ctx.part(boardG, 0.7, 0.5, 0.02, M.led, 0.45, 1.55, 0.08);
      ctx.part(boardG, 0.6, 0.08, 0.02, M.caution, 0.35, 1.25, 0.08);
      ctx.hotspot(-4.8, 10.0, 0.5);
      ctx.interact('communityTip', boardG, new ctx.T.Vector3(0, 1.7, 0.10));

      /* ============================================================
         边界
         ============================================================ */
      ctx.setBounds({ minX: -11.4, maxX: 11.4, minZ: -9.6, maxZ: 12.2 });
    },

    update: function (dt, now) {
      /* 狗跟着遛狗大爷 */
      var df = VR.game.dogFollow;
      if (df && df.owner && df.owner.n) {
        var o = df.owner.n.group;
        var dx = o.position.x - df.dog.position.x;
        var dz = o.position.z - df.dog.position.z;
        var d = Math.hypot(dx, dz);
        if (d > 1.3) {
          var s = Math.min(d - 1.0, 1.4 * dt);
          df.dog.position.x += dx / d * s;
          df.dog.position.z += dz / d * s;
          df.dog.rotation.y = Math.atan2(dx, dz);
        }
      }
    }
  };

})(window.VR = window.VR || {});
