/* ================================================================
   场景：站前街区
   —— 火车站出站口外面的一条小街区
   —— 车站是街区北头的一栋楼，两边是沿街商铺，南头是路口
   —— 出了站门就有街面：菜店、便利店、药店、报刊亭、公交站、
      出租车候客区、菜市场摊子、自行车棚、充电桩、垃圾和杂物
   ================================================================ */
(function (VR) {
  'use strict';

  VR.scenes = VR.scenes || {};

  VR.scenes.block = {
    title: '站前街区',
    subtitle: '出了站门就是街面 —— 先看清楚这是哪儿',
    /* 站在车站雨棚下，正对着街面（-Z 方向） */
    spawn: { x: 0, z: 10.4, yaw: 0 },
    look: { bg: 0xd6e4ec, fog: 0xd6e4ec, fogNear: 32, fogFar: 110,
            amb: 0.84, hemi: 0.30, key: 0.34, fill: 0.16 },

    build: function (ctx) {
      var T = ctx.T;
      var M = ctx.M;
      var P = VR.props;

      /* ============================================================
         地面 —— 主街（南北）+ 横街（东西）+ 站前广场
         ============================================================ */
      ctx.box(70, 0.4, 70, M.grass, 0, -0.2, 0);              /* 底 */
      ctx.box(10, 0.06, 46, M.asphalt, 0, 0.02, 5);           /* 主街 x[-5,5] z[-18,28] */
      ctx.box(60, 0.06, 8, M.asphalt, 0, 0.02, -16);          /* 横街 z[-20,-12] */
      ctx.box(30, 0.08, 8, M.concrete, 0, 0.04, 8);           /* 站前广场 z[4,12] */

      /* 人行道 */
      [-6.6, 6.6].forEach(function (sx) {
        ctx.box(3.2, 0.09, 13.6, M.concrete, sx, 0.045, -2.8);   /* 主街两侧 z[-9.6,4] */
      });
      /* 横街两侧的人行道 —— 连着的，路口才有"街"的样子 */
      ctx.box(60, 0.09, 2.4, M.concrete, 0, 0.045, -10.8);       /* 北侧 z[-12,-9.6] */
      ctx.box(60, 0.09, 2.4, M.concrete, 0, 0.045, -21.2);       /* 南侧 z[-22.4,-20] */
      /* 通往小镇的过街通道 */
      ctx.box(14, 0.09, 12, M.concrete, 0, 0.045, -27);

      /* 路面中线 + 斑马线 */
      for (var lm = 0; lm < 12; lm++) {
        ctx.box(0.16, 0.02, 1.5, M.paper, 0, 0.03, -10 + lm * 2);
      }
      for (var zx = 0; zx < 8; zx++) {
        ctx.box(0.55, 0.02, 4.2, M.paper, -3.85 + zx * 1.1, 0.03, 1.0);  /* 主街斑马线 */
      }
      for (var cx2 = 0; cx2 < 8; cx2++) {
        ctx.box(4.2, 0.02, 0.55, M.paper, -13.75 + cx2 * 1.1, 0.03, -16); /* 横街斑马线 */
      }
      /* 停止线 */
      ctx.box(9.4, 0.02, 0.3, M.paper, 0, 0.03, -1.6);
      ctx.box(0.3, 0.02, 7.4, M.paper, -4.6, 0.03, -16);

      /* ============================================================
         火车站 —— 街区北头的一栋楼
         正面（立面）在 z = 12
         ============================================================ */
      ctx.solid(30, 9.5, 10, M.concrete, 0, 4.75, 17);        /* 主体 z[12,22] */
      ctx.box(31, 0.8, 11, M.trim, 0, 9.9, 17);               /* 檐口 */
      ctx.box(31, 0.4, 11, M.roof, 0, 10.5, 17);              /* 屋顶 */
      /* 钟楼 */
      ctx.box(3.4, 3.8, 3.4, M.concrete, -11.5, 12.2, 17);
      ctx.box(3.8, 0.4, 3.8, M.trim, -11.5, 14.3, 17);
      ctx.box(1.7, 1.7, 0.12, M.paper, -11.5, 12.5, 15.28);
      ctx.box(0.10, 0.9, 0.06, M.dark, -11.5, 12.9, 15.2);
      ctx.box(0.7, 0.10, 0.06, M.dark, -11.2, 12.5, 15.2);

      /* 立面：玻璃幕墙 + 站名 + 电子屏 */
      ctx.box(12, 4.8, 0.35, M.glass, 0, 2.9, 11.85);
      for (var mu = -5; mu <= 5; mu += 2.5) {
        ctx.box(0.16, 4.8, 0.45, M.metal, mu, 2.9, 11.8);
      }
      ctx.box(12.4, 0.35, 0.6, M.trim, 0, 5.45, 11.75);       /* 幕墙上沿 */
      ctx.box(9.0, 1.4, 0.4, M.navy, 0, 6.5, 11.8);           /* 站名底板 */
      ctx.box(6.4, 0.46, 0.06, M.paper, 0, 6.62, 11.56);      /* 站名 */
      ctx.box(0.34, 0.46, 0.06, M.paper, -4.2, 6.62, 11.56);
      ctx.box(0.34, 0.46, 0.06, M.paper, 4.2, 6.62, 11.56);
      ctx.box(6.0, 0.8, 0.15, M.screen, 0, 4.9, 11.78);       /* 电子屏 */
      ctx.box(2.2, 0.22, 0.05, M.led, -1.2, 4.9, 11.68);
      ctx.box(1.4, 0.22, 0.05, M.led, 1.4, 4.9, 11.68);
      /* 售票窗口 */
      ctx.box(2.6, 1.3, 0.2, M.glass, 10.5, 1.6, 11.8);
      ctx.box(2.9, 0.3, 0.35, M.trim, 10.5, 2.4, 11.75);
      ctx.box(0.9, 0.9, 0.12, M.paper, 10.5, 2.9, 11.78);

      /* 台阶 + 无障碍坡道 */
      for (var stp = 0; stp < 3; stp++) {
        ctx.box(13, 0.14, 0.55, M.concrete, 0, 0.07 + stp * 0.14, 11.6 - stp * 0.55);
      }
      ctx.box(2.2, 0.12, 5.0, M.concrete, -8.2, 0.06, 10.0);  /* 坡道 */

      /* 雨棚（出站口就在雨棚下） */
      ctx.box(17, 0.30, 3.8, M.trim, 0, 4.7, 10.4);
      ctx.box(17, 0.12, 0.35, M.metal, 0, 4.48, 8.6);
      [-7.5, 7.5].forEach(function (px) {
        [8.9, 11.9].forEach(function (pz) {
          ctx.box(0.30, 4.55, 0.30, M.metal, px, 2.27, pz);
        });
      });
      for (var lt = 0; lt < 5; lt++) {
        ctx.box(2.6, 0.08, 0.4, M.lamp, -6.4 + lt * 3.2, 4.5, 9.2);
      }
      /* 雨棚下的隔离栏（人车分流） */
      P.railing(ctx, { x: -5.6, z: 8.4, ry: 0, len: 3.0 });
      P.railing(ctx, { x: 5.6, z: 8.4, ry: 0, len: 3.0 });

      /* ============================================================
         沿街商铺
         —— 正面朝本地 -Z；西侧 ry = -PI/2，东侧 ry = PI/2
         ============================================================ */
      /* 西侧：生鲜超市 */
      P.shop(ctx, {
        x: -12.2, z: 0, ry: -Math.PI / 2, w: 8, d: 8, h: 7.0,
        wall: M.brick, roof: M.roof, sign: M.teal, awning: M.caution
      });
      /* 西侧：修车铺 */
      P.shop(ctx, {
        x: -12.2, z: -7, ry: -Math.PI / 2, w: 6, d: 8, h: 6.0,
        wall: M.brick, roof: M.roof, sign: M.olive, awning: M.terracotta
      });
      /* 东侧：便利店 */
      P.shop(ctx, {
        x: 12.2, z: 1.5, ry: Math.PI / 2, w: 5, d: 8, h: 7.5,
        wall: M.concrete, roof: M.roof, sign: M.signGreen, awning: M.signGreen
      });
      /* 东侧：药店 */
      P.shop(ctx, {
        x: 12.2, z: -8, ry: Math.PI / 2, w: 6, d: 8, h: 6.5,
        wall: M.concrete, roof: M.roof, sign: M.paper, awning: M.paper
      });

      /* 街角商铺（横街南侧，面朝北） */
      P.shop(ctx, {
        x: -13, z: -26.4, ry: Math.PI, w: 12, d: 8, h: 6.5,
        wall: M.brick, roof: M.roof, sign: M.caution, awning: M.caution
      });
      P.shop(ctx, {
        x: 13, z: -26.4, ry: Math.PI, w: 12, d: 8, h: 5.5,
        wall: M.brick, roof: M.roof, sign: M.terracotta, awning: M.terracotta
      });
      /* 横街对面那排楼 —— 挡住视线尽头，别让街看着没有尽头 */
      P.apartment(ctx, { x: -24, z: -29, ry: Math.PI, w: 12, d: 9, h: 13.0 });
      P.apartment(ctx, { x: 24, z: -29, ry: Math.PI, w: 12, d: 9, h: 11.0 });
      P.apartment(ctx, { x: 0, z: -34, ry: Math.PI, w: 16, d: 9, h: 15.0 });

      /* 商铺二层往外挂的空调外机（凸出墙面一点，别埋进去） */
      P.acUnit(ctx, { x: -7.9, y: 4.4, z: 2.0, ry: -Math.PI / 2 });
      P.acUnit(ctx, { x: -7.9, y: 7.0, z: -6.0, ry: -Math.PI / 2 });
      P.acUnit(ctx, { x: 7.9, y: 4.4, z: -7.0, ry: Math.PI / 2 });

      /* ============================================================
         站前广场 —— 公交站、出租车位、菜摊、公告栏
         ============================================================ */
      /* 公交站台 */
      var bus = ctx.group(11.0, 0, 8.6, -Math.PI / 2);
      ctx.part(bus, 7.0, 0.14, 2.6, M.roof, 0, 2.6, 0);
      ctx.part(bus, 7.2, 0.12, 0.3, M.metal, 0, 2.72, -1.2);
      for (var bp = 0; bp < 4; bp++) {
        ctx.part(bus, 0.10, 2.55, 0.10, M.metal, -2.7 + bp * 1.8, 1.3, 1.1);
      }
      ctx.part(bus, 5.6, 0.08, 0.4, M.signGreen, 0, 2.85, 1.3);
      ctx.part(bus, 3.6, 0.55, 0.12, M.navy, 0, 2.25, -1.35);
      ctx.part(bus, 2.8, 0.13, 0.04, M.paper, 0, 2.3, -1.42);
      ctx.part(bus, 2.4, 0.09, 0.15, M.wood, 0, 0.58, -1.0);
      ctx.part(bus, 2.4, 0.09, 0.15, M.wood, 0, 0.58, 1.0);
      ctx.blockGroup(bus);
      ctx.hotspot(11.0, 6.6, 0.6, 0.13);
      ctx.interact('busStop', bus, new T.Vector3(0, 2.30, -1.42), function () {
        VR.engine.showTip('busStop');
      });

      /* 出租车候客区（地面画线 + 一辆出租车） */
      ctx.box(6.4, 0.02, 2.8, M.trim, -10.5, 0.03, 5.2);
      ctx.box(0.14, 0.02, 2.6, M.paper, -13.5, 0.04, 5.2);
      ctx.box(0.14, 0.02, 2.6, M.paper, -7.5, 0.04, 5.2);
      P.car(ctx, { x: -10.5, z: 5.2, ry: 0, body: M.caution });
      ctx.hotspot(-13.2, 5.2, 0.6, 0.13);
      var taxiSign = ctx.group(-13.2, 0, 5.2, 0);
      ctx.part(taxiSign, 0.14, 2.4, 0.14, M.metal, 0, 1.2, 0);
      ctx.part(taxiSign, 1.1, 0.45, 0.10, M.caution, 0, 2.5, 0);
      ctx.part(taxiSign, 0.7, 0.11, 0.03, M.paper, -0.1, 2.55, 0.06);
      ctx.blockGroup(taxiSign);
      ctx.interact('taxiStand', taxiSign, new T.Vector3(0, 2.5, 0.06), function () {
        VR.engine.showTip('taxiStand');
      });

      /* 菜摊 */
      P.stall(ctx, { x: -6.5, z: 7.0, ry: 0.2, w: 3.0 });
      /* 公告栏 */
      var notice = ctx.group(-5.0, 0, 4.8, 0.25);
      ctx.part(notice, 0.08, 2.0, 0.08, M.metal, -0.95, 1.0, 0);
      ctx.part(notice, 0.08, 2.0, 0.08, M.metal, 0.95, 1.0, 0);
      ctx.part(notice, 2.1, 1.35, 0.09, M.wood, 0, 1.7, 0);
      ctx.part(notice, 1.9, 1.15, 0.03, M.paper, 0, 1.7, 0.055);
      ctx.part(notice, 1.3, 0.20, 0.02, M.navy, -0.2, 2.08, 0.085);
      ctx.part(notice, 0.65, 0.45, 0.02, M.led, 0.45, 1.52, 0.085);
      ctx.blockGroup(notice);
      ctx.hotspot(-5.0, 4.3, 0.5, 0.13);
      ctx.interact('blockNotice', notice, new T.Vector3(0, 1.7, 0.09), function () {
        VR.engine.showTip('blockNotice');
      });

      /* 广场上的长椅、花坛、树 */
      P.bench(ctx, { x: -3.6, z: 7.2, ry: Math.PI });
      P.bench(ctx, { x: 3.4, z: 7.2, ry: Math.PI });
      P.planter(ctx, { x: -0.6, z: 5.4, w: 3.0, d: 1.3 });
      P.planter(ctx, { x: -8.4, z: 10.6, w: 2.6, d: 1.3 });
      /* 广场西边的自行车棚 */
      P.bikeShelter(ctx, { x: -13.5, z: 6.0, ry: Math.PI / 2, w: 4.0 });
      [[-5.4, 10.4], [7.6, 10.4], [-12.6, 9.0], [13.0, 5.0]].forEach(function (t) {
        P.tree(ctx, { x: t[0], z: t[1], s: 1.0 });
      });

      /* ============================================================
         街上的人行道、树、灯、垃圾桶
         ============================================================ */
      [-6.6, 6.6].forEach(function (sx) {
        [1.0, -5.0, -10.5].forEach(function (tz) {
          P.tree(ctx, { x: sx, z: tz, s: 0.95 });
        });
      });
      [-7.9, 7.9].forEach(function (lx) {
        [3.6, -2.6, -8.8].forEach(function (lz) {
          P.lamp(ctx, { x: lx, z: lz });
        });
      });
      /* 横街两侧 */
      [[-14, -10.6], [14, -10.6], [-14, -21.6], [14, -21.6]].forEach(function (l) {
        P.lamp(ctx, { x: l[0], z: l[1] });
      });
      P.bin(ctx, { x: 7.9, z: 0.4, m: M.binBlue });
      P.bin(ctx, { x: -7.9, z: -6.6, m: M.binGray });
      P.bin(ctx, { x: 12.6, z: -21.4, m: M.binGreen });
      P.mailbox(ctx, { x: -7.6, z: 5.0, ry: 0.2 });
      P.hydrant(ctx, { x: 7.6, z: -9.2 });
      P.manhole(ctx, { x: -3.2, z: -1.0 });
      P.manhole(ctx, { x: 9.5, z: -14.5 });

      /* 路口红绿灯 + 隔离护栏 */
      P.trafficLight(ctx, { x: 6.4, z: -1.2, ry: -Math.PI / 2 });
      P.trafficLight(ctx, { x: -6.4, z: -1.2, ry: Math.PI / 2 });
      P.trafficLight(ctx, { x: 6.4, z: -20.6, ry: Math.PI });
      P.railing(ctx, { x: -13.5, z: -20.4, ry: 0, len: 5.0 });
      P.railing(ctx, { x: 13.5, z: -20.4, ry: 0, len: 5.0 });

      /* ============================================================
         小巷（东侧两栋楼之间）—— 堆着杂物
         ============================================================ */
      var alley = ctx.group(10.7, 0, -3.7, 0);
      ctx.part(alley, 0.9, 1.1, 0.9, M.crate, -0.7, 0.55, 0.2);
      ctx.part(alley, 0.8, 0.8, 0.8, M.crate, -0.7, 1.45, 0.2);
      ctx.part(alley, 1.1, 0.6, 0.6, M.wood, 0.7, 0.3, 0.6);
      ctx.part(alley, 0.7, 0.9, 0.7, M.binGray, 1.3, 0.45, -0.1);
      ctx.blockGroup(alley);
      P.bike(ctx, { x: 9.3, z: -4.6, ry: 1.9 });
      P.bike(ctx, { x: 11.6, z: -2.3, ry: 0.4 });
      /* 充电桩（贴着北墙，中间留出能走的道） */
      P.charger(ctx, { x: 8.9, z: -1.5, ry: -Math.PI / 2 });
      P.charger(ctx, { x: 10.3, z: -1.5, ry: -Math.PI / 2 });

      /* ============================================================
         停着的车
         ============================================================ */
      P.car(ctx, { x: 15.0, z: -13.2, ry: 0, body: M.slate });
      P.car(ctx, { x: 19.4, z: -13.2, ry: 0, body: M.terracotta });
      P.car(ctx, { x: -4.3, z: -6.0, ry: Math.PI / 2, body: M.cloth2 });
      P.ebike(ctx, { x: 6.9, z: 3.0, ry: Math.PI });
      /* 街角的小卖部 */
      P.kiosk(ctx, { x: -7.0, z: -11.0, ry: 0 });

      /* ============================================================
         场景通行 —— 牌子要低，伸手够得到
         ============================================================ */
      /* 回站厅 */
      var toStation = ctx.group(3.0, 0, 10.4, Math.PI);
      ctx.part(toStation, 0.16, 1.5, 0.16, M.metal, 0, 0.75, 0);
      ctx.part(toStation, 1.0, 0.5, 0.10, M.signGreen, 0, 1.62, 0);
      ctx.part(toStation, 0.68, 0.11, 0.03, M.paper, -0.05, 1.66, 0.06);
      ctx.blockGroup(toStation);
      ctx.hotspot(3.0, 10.0, 0.55, 0.13);
      ctx.interact('blockToStation', toStation, new T.Vector3(0, 1.62, 0.08), function () {
        VR.engine.loadScene('station');
      });

      /* 往小镇主街 */
      var toTown = ctx.group(0, 0, -21.2, 0);
      ctx.part(toTown, 0.16, 1.6, 0.16, M.metal, 0, 0.8, 0);
      ctx.part(toTown, 1.3, 0.55, 0.10, M.signGreen, 0, 1.72, 0);
      ctx.part(toTown, 0.9, 0.12, 0.03, M.paper, -0.06, 1.76, 0.06);
      ctx.part(toTown, 0.6, 0.10, 0.03, M.paper, -0.14, 1.58, 0.06);
      ctx.blockGroup(toTown);
      ctx.hotspot(0, -21.6, 0.6, 0.13);
      ctx.interact('blockToTown', toTown, new T.Vector3(0, 1.72, 0.08), function () {
        VR.engine.loadScene('town', { spawn: { x: 0, z: 20.0, yaw: 0 } });
      });

      /* 报刊亭 */
      var kiosk = P.kiosk(ctx, { x: 8.8, z: -10.4, ry: 0 });
      ctx.hotspot(8.8, -11.7, 0.55, 0.13);
      ctx.interact('blockNews', kiosk, new T.Vector3(0, 1.5, -0.86), function () {
        VR.engine.showTip('blockNews');
      });

      /* ============================================================
         NPC —— 街面上的日常
         ============================================================ */
      /* 卖菜的摊主 */
      ctx.makeStatic({ x: -5.4, z: 6.4, yaw: 0.4, shirt: M.sand, pants: M.cloth2, hair: M.hair2 });
      /* 买菜的阿姨 */
      ctx.makeApproach({
        x: -4.2, z: 8.2, yaw: 0.6,
        shirt: M.plum, pants: M.cloth2, hair: M.hair2, carry: M.binGreen,
        speed: 0.9, stopAt: 1.7
      });
      /* 送快递的小哥 */
      ctx.makePatrol({
        shirt: M.olive, pants: M.cloth2, hair: M.hair, bag: M.caution,
        speed: 1.15, path: [[-6.0, 8.6], [6.0, 8.6], [6.0, 11.2], [-6.0, 11.2]]
      });
      /* 推婴儿车的家长 */
      ctx.makePatrol({
        shirt: M.navyLt, pants: M.cloth2, hair: M.hair2, scale: 0.95,
        speed: 0.75, path: [[6.0, 6.0], [6.0, -8.0], [3.0, -8.0], [3.0, 6.0]]
      });
      /* 放学的学生 */
      ctx.makePatrol({
        shirt: M.terracotta, pants: M.cloth2, hair: M.hair3, bag: M.teal, scale: 0.8,
        speed: 1.05, path: [[-3.0, 9.0], [-3.0, -8.0], [-6.0, -8.0], [-6.0, 9.0]]
      });
      /* 遛狗的大爷 */
      ctx.makePatrol({
        shirt: M.sand, pants: M.cloth2, hair: M.hair2,
        speed: 0.6, path: [[-14.0, -14.0], [-6.0, -14.0], [-6.0, -19.0], [-14.0, -19.0]]
      });
      /* 修车师傅 */
      ctx.makeStatic({ x: -9.0, z: -7.0, yaw: Math.PI / 2, shirt: M.dark, pants: M.cloth2, hair: M.hair });
      /* 看报纸的人 */
      ctx.makeStatic({ x: 9.9, z: -11.4, yaw: Math.PI, shirt: M.slate, pants: M.cloth2, hair: M.hair3 });
      /* 巷子里抽烟聊天的两个人 */
      ctx.makeStatic({ x: 8.7, z: -4.7, yaw: 1.0, shirt: M.cloth2, pants: M.cloth2, hair: M.hair });
      ctx.makeStatic({ x: 8.6, z: -3.8, yaw: -0.6, shirt: M.olive, pants: M.cloth2, hair: M.hair2 });
      /* 出租车站等车的人 */
      ctx.makeStatic({ x: -8.2, z: 5.6, yaw: 1.2, shirt: M.plum, pants: M.cloth2, hair: M.hair2 });

      /* 街坊邻居 */
      var neighbour = ctx.makeApproach({
        x: -6.0, z: 2.4, yaw: 1.0,
        shirt: M.navyLt, pants: M.cloth2, hair: M.hair2,
        speed: 0.7, stopAt: 1.7
      });
      ctx.interact('neighbour', neighbour.n.group, new T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.showTip('neighbour');
        VR.engine.sendHome(neighbour);
      });

      /* ============================================================
         危险区提示 NPC —— 会明确说清"这个动作为什么危险"
         ============================================================ */
      /* 路口 / 马路 */
      var roadNpc = ctx.makeApproach({
        x: 5.2, z: 0.6, yaw: -1.4,
        shirt: M.caution, pants: M.cloth2, hair: M.hair2,
        speed: 0.7, stopAt: 1.7
      });
      ctx.interact('crossing', roadNpc.n.group, new T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.warn('马路口', '别从车前面车后头穿出来', 'crossing');
        VR.engine.sendHome(roadNpc);
      });
      VR.TIPS.crossing = {
        title: '马路口的警示',
        body: '路口的车多、视线被车挡住。过马路先看两边，走斑马线，' +
              '不要从停着的车前面或后面突然钻出来 —— 司机看不见你。' +
              '司机开车门时人更看不见你，离停在路边的车远一点。' +
              '看红绿灯，不要看手机过马路。'
      };

      /* 电动车充电棚 */
      var chargeNpc = ctx.makeApproach({
        x: 7.4, z: -3.2, yaw: -1.6,
        shirt: M.teal, pants: M.cloth2, hair: M.hair,
        speed: 0.7, stopAt: 1.7
      });
      ctx.interact('charging', chargeNpc.n.group, new T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.warn('充电棚', '电动车充电别离人太近', 'charging');
        VR.engine.sendHome(chargeNpc);
      });
      VR.TIPS.charging = {
        title: '电动车充电处的警示',
        body: '楼道、车棚里的电动车充电，一旦电池起火就会烧得很快，' +
              '浓烟能让人看不清路、更出不了门。' +
              '充电的地方要有人管、旁边不能堆纸箱和衣物，' +
              '发现有人把车推进楼道里充电，要告诉大人或物业。'
      };

      /* 小巷 */
      var alleyNpc = ctx.makeApproach({
        x: 9.0, z: -3.0, yaw: 1.9,
        shirt: M.sand, pants: M.cloth2, hair: M.hair2,
        speed: 0.7, stopAt: 1.7
      });
      ctx.interact('alleyTip', alleyNpc.n.group, new T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.warn('小巷子', '堆着杂物，灯也暗', 'alleyTip');
        VR.engine.sendHome(alleyNpc);
      });
      VR.TIPS.alleyTip = {
        title: '小巷子的警示',
        body: '这条巷子里堆着纸箱、旧自行车，路灯也不亮。' +
              '走进去容易被绊倒，也看不清里面有没有人。' +
              '晚上不要一个人钻小巷子；' +
              '堆物把通道堵住的地方，也可能是消防通道，着火时出不来。'
      };

      /* ============================================================
         提示文案
         ============================================================ */
      VR.TIPS.busStop = {
        title: '公交站台',
        body: '等车要站在站台上、有灯有人的地方，不要站在车道边。' +
              '上车前看清车上的路线牌，坐过站比走错门还麻烦。' +
              '下车后先等车停稳、看清后面有没有车，再往前走。'
      };
      VR.TIPS.taxiStand = {
        title: '出租车候客区',
        body: '正规出租车停靠区有明显的划线和站牌。' +
              '上车前看清车牌和计价器，' +
              '陌生人主动说"我送你"的时候，先看是不是正规的车。'
      };
      VR.TIPS.blockNotice = {
        title: '站前街区公告栏',
        body: '出站第一件事：确认这是哪儿、往哪儿走、怎么回家。' +
              '公告栏上通常写着失物招领、招工和片区提示。' +
              '记住自己家在哪个方向、天黑前能不能赶到，' +
              '心里有数，遇到事就不慌。'
      };
      VR.TIPS.blockNews = {
        title: '报刊亭',
        body: '报刊亭是街上最方便打听消息的地方。' +
              '看看今天的天气、停水停电通知、班线车时间，' +
              '也顺便看看这条街上今天有没有什么提醒。'
      };
      VR.TIPS.blockToStation = {
        title: '进站口',
        body: '进站前把包收好，手机、钥匙、钱都拿在手里。' +
              '大厅里人多眼杂，贵重的东西别露在外面。'
      };
      VR.TIPS.blockToTown = {
        title: '往主街',
        body: '顺着主街走就是镇子中心，路上有店、有灯、有人。' +
              '天黑前尽量走在有人看着的街上。'
      };

      /* ============================================================
         地面指引 —— 沿街一路指到出口
         ============================================================ */
      /* 往南：穿过路口去小镇主街 */
      P.exitRoute(ctx, [[0, 5.0], [0, -9.0], [0, -19.5]], {
        mat: M.signGreen, width: 0.30, arrowEvery: 4.0, size: 1.8
      });
      P.floorExit(ctx, 0, -20.4, 0, -1, { w: 2.8, d: 2.8, label: '出口', sub: 'EXIT' });

      /* 往北：回车站 */
      P.floorArrow(ctx, 1.4, 9.9, 0.6, 1.0, { size: 1.5 });
      P.floorDecal(ctx, function (g, W, H) {
        g.clearRect(0, 0, W, H);
        g.fillStyle = 'rgba(30,120,74,0.88)';
        g.beginPath();
        g.moveTo(W * 0.10, H * 0.34);
        g.lineTo(W * 0.90, H * 0.34);
        g.lineTo(W * 0.90, H * 0.92);
        g.lineTo(W * 0.10, H * 0.92);
        g.closePath();
        g.fill();
        g.fillStyle = '#ffffff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = 'bold 108px "Microsoft YaHei","PingFang SC",sans-serif';
        g.fillText('进站', W * 0.5, H * 0.50);
        g.font = 'bold 52px Arial,sans-serif';
        g.fillText('ENTRANCE', W * 0.5, H * 0.73);
      }, 2.4, 2.4, 1.4, 11.0, Math.PI);

      /* 边界 */
      ctx.setBounds({ minX: -28.0, maxX: 28.0, minZ: -29.0, maxZ: 24.0 });
    }
  };

})(window.VR = window.VR || {});
