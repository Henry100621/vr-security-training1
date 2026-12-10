/* ================================================================
   街景构件库 —— 站前街区 / 小镇主街 共用
   每个函数都接收 ctx（引擎的场景工具集）和一个配置对象，
   返回 Group，方便调用方再往上挂东西。
   约定：沿街商铺的"正面"是本地的 -Z 方向。
   ================================================================ */
(function (VR) {
  'use strict';

  var P = {};

  /* ---------- 沿街商铺 ----------
     o: { x, z, ry, w(面宽), d(进深), h(层高), wall, roof, sign(招牌色), awning }
     正面朝本地 -Z。 */
  P.shop = function (ctx, o) {
    var M = ctx.M;
    var w = o.w || 10, d = o.d || 8, h = o.h || 7;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    var fz = -d / 2;                       /* 正面所在的面 */

    ctx.part(g, w, h, d, o.wall || M.brick, 0, h / 2, 0);
    ctx.part(g, w + 0.5, 0.45, d + 0.5, o.roof || M.roof, 0, h + 0.22, 0);
    /* 女儿墙 */
    ctx.part(g, w + 0.2, 0.5, 0.25, M.trim, 0, h + 0.5, d / 2 - 0.1);

    /* 一层：橱窗 + 门 + 门槛台阶 */
    ctx.part(g, w - 2.2, 1.9, 0.16, M.glass, -0.7, 1.15, fz - 0.05);
    ctx.part(g, 0.16, 2.0, 0.22, M.metal, -w / 2 + 0.5, 1.2, fz - 0.08);
    ctx.part(g, 1.3, 2.4, 0.18, M.wood, w / 2 - 1.5, 1.2, fz - 0.06);
    ctx.part(g, 0.5, 0.14, 0.05, M.paper, w / 2 - 1.5, 1.55, fz - 0.16);
    ctx.part(g, w - 1.0, 0.14, 0.7, M.trim, 0, 0.07, fz - 0.3);

    /* 招牌（挑出来的那种） */
    var signM = o.sign || M.teal;
    ctx.part(g, Math.min(w - 0.6, 5.0), 0.75, 0.14, signM, 0, 3.5, fz - 0.12);
    ctx.part(g, Math.min(w - 1.6, 3.4), 0.18, 0.05, M.paper, 0, 3.56, fz - 0.20);
    /* 雨棚 */
    if (o.awning !== false) {
      ctx.part(g, w - 1.2, 0.12, 1.5, o.awning || M.caution, 0, 2.85, fz - 0.7);
      ctx.part(g, w - 1.2, 0.34, 0.12, o.awning || M.caution, 0, 2.7, fz - 1.4);
    }

    /* 二层以上：窗 + 窗台 + 晾衣杆 */
    var rows = Math.max(0, Math.floor((h - 3.4) / 2.6));
    for (var r = 0; r < rows; r++) {
      for (var cx = -w / 2 + 1.5; cx < w / 2 - 0.9; cx += 2.4) {
        ctx.part(g, 1.2, 1.4, 0.14, M.window2, cx, 4.9 + r * 2.6, fz - 0.05);
        ctx.part(g, 1.4, 0.12, 0.24, M.trim, cx, 4.15 + r * 2.6, fz - 0.10);
        ctx.part(g, 1.5, 0.06, 0.06, M.metal, cx, 4.05 + r * 2.6, fz - 0.30);
      }
    }
    /* 空调外机 */
    if (o.ac !== false && rows > 0) {
      ctx.part(g, 0.8, 0.6, 0.5, M.trim, -w / 2 + 1.6, 4.4, fz - 0.45);
      ctx.part(g, 0.6, 0.06, 0.06, M.metal, -w / 2 + 1.6, 4.05, fz - 0.70);
    }
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 居民楼 ---------- */
  P.apartment = function (ctx, o) {
    var M = ctx.M;
    var w = o.w || 12, d = o.d || 8, h = o.h || 14;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    var fz = -d / 2;
    ctx.part(g, w, h, d, o.wall || M.brick, 0, h / 2, 0);
    ctx.part(g, w + 0.4, 0.4, d + 0.4, M.roof, 0, h + 0.2, 0);
    var rows = Math.max(1, Math.floor((h - 3) / 2.6));
    for (var r = 0; r < rows; r++) {
      for (var cx = -w / 2 + 1.4; cx < w / 2 - 0.9; cx += 2.4) {
        ctx.part(g, 1.1, 1.3, 0.14, M.window2, cx, 2.6 + r * 2.6, fz - 0.05);
        /* 阳台 */
        ctx.part(g, 1.6, 0.14, 0.9, M.concrete, cx, 1.85 + r * 2.6, fz - 0.5);
        ctx.part(g, 1.6, 0.85, 0.06, M.metal, cx, 2.2 + r * 2.6, fz - 0.95);
        ctx.part(g, 0.08, 0.85, 0.9, M.metal, cx - 0.8, 2.2 + r * 2.6, fz - 0.5);
        ctx.part(g, 0.08, 0.85, 0.9, M.metal, cx + 0.8, 2.2 + r * 2.6, fz - 0.5);
      }
    }
    /* 单元门 */
    ctx.part(g, 1.8, 2.6, 0.16, M.metal, 0, 1.3, fz - 0.08);
    ctx.part(g, 1.4, 0.8, 0.06, M.glass, 0, 1.9, fz - 0.17);
    ctx.part(g, 1.2, 0.4, 0.06, M.navy, 0, 3.1, fz - 0.10);
    /* 楼号牌 */
    ctx.part(g, 0.5, 0.35, 0.05, M.paper, 1.2, 3.1, fz - 0.15);
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 行道树 ----------
     只有树干挡人 —— 树冠不该把人拦在外面 */
  P.tree = function (ctx, o) {
    var M = ctx.M;
    var s = o.s || 1;
    var g = ctx.group(o.x, 0, o.z, 0);
    /* 树池 */
    ctx.part(g, 1.2, 0.12, 1.2, M.concrete, 0, 0.05, 0);
    ctx.partCyl(g, 0.16 * s, 0.20 * s, 2.2 * s, M.wood, 0, 1.1 * s, 0, 8);
    ctx.partSph(g, 1.0 * s, M.leafDeep, 0, 2.6 * s, 0);
    ctx.partSph(g, 0.7 * s, M.leafWarm, 0.5 * s, 2.2 * s, 0.3 * s);
    ctx.partSph(g, 0.55 * s, M.leafDeep, -0.5 * s, 2.9 * s, -0.2 * s);
    /* 挡人的只有树干 */
    ctx.invisibleBlocker(0.44, 1.3, 0.44, o.x, 0.65, o.z);
    return g;
  };

  /* ---------- 路灯 ---------- */
  P.lamp = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, 0);
    ctx.partCyl(g, 0.09, 0.13, 0.3, M.metal, 0, 0.15, 0, 10);
    ctx.partCyl(g, 0.08, 0.10, 4.2, M.metal, 0, 2.3, 0, 10);
    ctx.part(g, 0.9, 0.10, 0.10, M.metal, 0.45, 4.35, 0);
    ctx.partCyl(g, 0.26, 0.18, 0.34, M.lamp, 0.9, 4.2, 0, 12);
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 长椅 ---------- */
  P.bench = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    ctx.part(g, 2.4, 0.10, 0.6, M.wood, 0, 0.46, 0);
    ctx.part(g, 2.4, 0.40, 0.10, M.wood, 0, 0.68, -0.26);
    ctx.part(g, 0.12, 0.44, 0.55, M.metal, -1.0, 0.22, 0);
    ctx.part(g, 0.12, 0.44, 0.55, M.metal, 1.0, 0.22, 0);
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 垃圾桶 ---------- */
  P.bin = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, 0);
    ctx.partCyl(g, 0.28, 0.24, 0.8, o.m || M.binGray, 0, 0.4, 0, 12);
    ctx.partCyl(g, 0.30, 0.30, 0.08, M.dark, 0, 0.84, 0, 12);
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 小汽车（轮子挂在车身上） ---------- */
  P.car = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    ctx.part(g, 4.2, 0.85, 1.8, o.body || M.slate, 0, 0.75, 0);
    ctx.part(g, 2.2, 0.72, 1.7, M.glass, -0.2, 1.45, 0);
    ctx.part(g, 0.9, 0.25, 0.06, M.paper, 0.9, 1.75, 0);
    ctx.part(g, 4.3, 0.22, 1.86, M.dark, 0, 0.42, 0);
    [[-1.4, 0.86], [-1.4, -0.86], [1.4, 0.86], [1.4, -0.86]].forEach(function (w) {
      var wheel = ctx.partCyl(g, 0.36, 0.36, 0.22, M.dark, w[0], 0.36, w[1], 12);
      wheel.rotation.x = Math.PI / 2;
    });
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 自行车 ---------- */
  P.bike = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    ctx.part(g, 1.05, 0.06, 0.05, M.metal, 0, 0.62, 0);
    ctx.part(g, 0.06, 0.55, 0.06, M.metal, 0, 0.35, 0);
    ctx.part(g, 0.05, 0.05, 0.5, M.metal, 0, 0.66, 0);
    var w1 = ctx.partCyl(g, 0.33, 0.33, 0.05, M.dark, -0.55, 0.33, 0, 14);
    w1.rotation.x = Math.PI / 2;
    var w2 = ctx.partCyl(g, 0.33, 0.33, 0.05, M.dark, 0.55, 0.33, 0, 14);
    w2.rotation.x = Math.PI / 2;
    ctx.part(g, 0.42, 0.10, 0.24, M.caution, -0.15, 0.80, 0);   /* 车筐 */
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 电动车（两轮 + 遮阳棚那种） ---------- */
  P.ebike = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    ctx.part(g, 1.6, 0.55, 0.7, o.body || M.teal, 0, 0.55, 0);
    ctx.part(g, 0.5, 0.42, 0.6, M.glass, -0.55, 0.95, 0);
    ctx.part(g, 0.5, 0.5, 0.62, o.body || M.teal, -0.55, 1.05, 0);
    ctx.part(g, 0.1, 0.9, 0.1, M.metal, 0.62, 0.95, 0);
    ctx.part(g, 0.7, 0.08, 0.6, M.metal, 0.55, 1.38, 0);        /* 遮阳棚 */
    var w1 = ctx.partCyl(g, 0.30, 0.30, 0.12, M.dark, -0.62, 0.30, 0, 12);
    w1.rotation.x = Math.PI / 2;
    var w2 = ctx.partCyl(g, 0.30, 0.30, 0.12, M.dark, 0.62, 0.30, 0, 12);
    w2.rotation.x = Math.PI / 2;
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 遮阳棚（摊子 / 门口） ---------- */
  P.stall = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    var w = o.w || 2.6;
    ctx.part(g, w, 0.10, 1.4, M.wood, 0, 0.85, 0);             /* 案板 */
    ctx.part(g, 0.08, 0.85, 0.08, M.metal, -w / 2 + 0.1, 0.42, 0.5);
    ctx.part(g, 0.08, 0.85, 0.08, M.metal, w / 2 - 0.1, 0.42, 0.5);
    ctx.part(g, w + 0.4, 0.12, 2.0, o.canvas || M.caution, 0, 2.2, 0.2);  /* 顶棚 */
    ctx.part(g, 0.08, 2.2, 0.08, M.metal, -w / 2 - 0.1, 1.1, -0.6);
    ctx.part(g, 0.08, 2.2, 0.08, M.metal, w / 2 + 0.1, 1.1, -0.6);
    /* 货 */
    for (var i = 0; i < 5; i++) {
      ctx.part(g, 0.3, 0.22, 0.3, i % 2 ? M.olive : M.terracotta,
        -w / 2 + 0.4 + i * 0.45, 1.0, -0.1);
    }
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 报刊亭 ---------- */
  P.kiosk = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    ctx.part(g, 2.2, 2.4, 1.6, M.trim, 0, 1.2, 0);
    ctx.part(g, 2.5, 0.14, 2.0, M.roof, 0, 2.5, 0);
    ctx.part(g, 1.6, 1.0, 0.10, M.glass, 0, 1.5, -0.82);
    ctx.part(g, 0.9, 0.5, 0.08, M.navy, -0.5, 2.1, -0.82);
    ctx.part(g, 0.5, 0.4, 0.06, M.caution, 0.55, 2.1, -0.82);
    ctx.part(g, 2.3, 0.5, 0.08, M.paper, 0, 0.75, -0.84);        /* 报纸架 */
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 自行车棚 ---------- */
  P.bikeShelter = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    var w = o.w || 5;
    ctx.part(g, w, 0.12, 2.6, M.roof, 0, 2.3, 0);
    ctx.part(g, w + 0.3, 0.12, 0.16, M.trim, 0, 2.42, -1.3);
    for (var i = 0; i <= 4; i++) {
      ctx.part(g, 0.09, 2.3, 0.09, M.metal, -w / 2 + i * (w / 4), 1.15, -1.2);
      ctx.part(g, 0.09, 2.3, 0.09, M.metal, -w / 2 + i * (w / 4), 1.15, 1.2);
    }
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 电动车充电桩 ---------- */
  P.charger = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    ctx.part(g, 0.55, 1.5, 0.35, M.trim, 0, 0.75, 0);
    ctx.part(g, 0.42, 0.4, 0.06, M.led, 0, 1.15, -0.19);
    ctx.part(g, 0.5, 0.14, 0.5, M.dark, 0, 0.07, 0);
    ctx.part(g, 0.5, 0.5, 0.05, M.caution, 0, 0.5, -0.20);
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 邮筒 ---------- */
  P.mailbox = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    ctx.partCyl(g, 0.26, 0.26, 1.1, M.fire, 0, 0.55, 0, 12);
    ctx.partSph(g, 0.26, M.fire, 0, 1.1, 0);
    ctx.part(g, 0.34, 0.08, 0.06, M.dark, 0, 0.95, -0.24);
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 消防栓 ---------- */
  P.hydrant = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, 0);
    ctx.partCyl(g, 0.13, 0.15, 0.6, M.fire, 0, 0.3, 0, 10);
    ctx.partCyl(g, 0.17, 0.13, 0.16, M.fire, 0, 0.66, 0, 10);
    ctx.part(g, 0.30, 0.12, 0.12, M.fire, 0, 0.45, 0);
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 护栏（马路中间 / 路口） ---------- */
  P.railing = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    var len = o.len || 4;
    ctx.part(g, len, 0.08, 0.08, M.metal, 0, 0.95, 0);
    ctx.part(g, len, 0.07, 0.07, M.metal, 0, 0.55, 0);
    var n = Math.max(2, Math.round(len / 1.4));
    for (var i = 0; i <= n; i++) {
      ctx.part(g, 0.09, 1.0, 0.09, M.metal, -len / 2 + i * (len / n), 0.5, 0);
    }
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 花坛 ---------- */
  P.planter = function (ctx, o) {
    var M = ctx.M;
    var w = o.w || 2.4, d = o.d || 1.2;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    ctx.part(g, w, 0.45, d, M.concrete, 0, 0.22, 0);
    ctx.part(g, w - 0.22, 0.10, d - 0.22, M.soil, 0, 0.44, 0);   /* 土 */
    /* 几丛矮灌木，不要一整块绿色板子 */
    var n = Math.max(2, Math.round(w / 0.9));
    for (var i = 0; i < n; i++) {
      var bx = -w / 2 + 0.55 + i * ((w - 1.1) / (n - 1));
      ctx.partSph(g, 0.30 + (i % 2) * 0.06, i % 2 ? M.leafDeep : M.leafWarm,
        bx, 0.56, (i % 2 ? 0.12 : -0.12));
    }
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 红绿灯 ---------- */
  P.trafficLight = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    ctx.partCyl(g, 0.11, 0.13, 3.2, M.metal, 0, 1.6, 0, 10);
    ctx.partCyl(g, 0.20, 0.24, 0.16, M.concrete, 0, 0.08, 0, 10);
    ctx.part(g, 0.34, 0.98, 0.30, M.screen, 0, 3.35, 0);      /* 灯箱 */
    /* 三个灯（朝本地 -Z） */
    var r = ctx.partCyl(g, 0.085, 0.085, 0.06, M.fire, 0, 3.68, -0.17, 10);
    r.rotation.x = Math.PI / 2;
    var a = ctx.partCyl(g, 0.085, 0.085, 0.06, M.caution, 0, 3.36, -0.17, 10);
    a.rotation.x = Math.PI / 2;
    var gr = ctx.partCyl(g, 0.085, 0.085, 0.06, M.signGreen, 0, 3.04, -0.17, 10);
    gr.rotation.x = Math.PI / 2;
    ctx.part(g, 0.24, 0.46, 0.06, M.caution, 0, 2.4, -0.16);   /* 行人按钮 */
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 井盖 ---------- */
  P.manhole = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, 0);
    ctx.partCyl(g, 0.36, 0.36, 0.04, M.binGray, 0, 0.05, 0, 16);
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 空调外机（贴在楼面上） ---------- */
  P.acUnit = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, o.y || 0, o.z, o.ry || 0);
    ctx.part(g, 0.85, 0.65, 0.5, M.trim, 0, 0, 0);          /* 机身 */
    ctx.part(g, 0.72, 0.58, 0.05, M.binGray, 0, 0, -0.26); /* 面板 */
    ctx.partCyl(g, 0.19, 0.19, 0.04, M.dark, 0, 0, -0.30, 14);  /* 风扇 */
    ctx.part(g, 0.06, 0.06, 0.55, M.metal, -0.3, -0.4, -0.2);
    ctx.part(g, 0.06, 0.06, 0.55, M.metal, 0.3, -0.4, -0.2);
    return g;   /* 贴墙的，不进碰撞体 */
  };

  /* ================================================================
     地面指引 —— 画在地板上的"出口"箭头和路线
     玩家最容易走丢的就是"出口到底在哪儿"，所以地面上一路都有提示
     ================================================================ */

  /* 画一个大箭头（画布里朝上 = 世界里的 -Z 方向） */
  function drawArrow(g, W, H, color) {
    g.fillStyle = color;
    g.beginPath();
    var cx = W / 2;
    g.moveTo(cx, H * 0.08);
    g.lineTo(cx + W * 0.30, H * 0.46);
    g.lineTo(cx + W * 0.15, H * 0.46);
    g.lineTo(cx + W * 0.15, H * 0.92);
    g.lineTo(cx - W * 0.15, H * 0.92);
    g.lineTo(cx - W * 0.15, H * 0.46);
    g.lineTo(cx - W * 0.30, H * 0.46);
    g.closePath();
    g.fill();
  }

  /* 直接画一块地面贴图（场景里要用自定义图案时走这里） */
  P.floorDecal = function (ctx, draw, w, d, x, z, ry, y) {
    return ctx.floorDecal(draw, w, d, x, z, ry, y);
  };

  /* 地面箭头：dirX/dirZ 指向它要指引的方向 */
  P.floorArrow = function (ctx, x, z, dirX, dirZ, opts) {    opts = opts || {};
    var ang = Math.atan2(-dirX, -dirZ);
    var size = opts.size || 1.7;
    return ctx.floorDecal(function (g, W, H) {
      g.clearRect(0, 0, W, H);
      drawArrow(g, W, H, opts.color || 'rgba(38,150,92,0.90)');
    }, size, size, x, z, ang, opts.y, 'arrow:' + (opts.color || 'g'));
  };

  /* 地面文字牌：写着"出口 EXIT"，底下带个箭头 */
  P.floorExit = function (ctx, x, z, dirX, dirZ, opts) {
    opts = opts || {};
    var ang = Math.atan2(-dirX, -dirZ);
    var w = opts.w || 3.2, d = opts.d || 3.2;
    var label = opts.label || '出口';
    var sub = opts.sub || 'EXIT';
    return ctx.floorDecal(function (g, W, H) {
      g.clearRect(0, 0, W, H);
      /* 底板 */
      g.fillStyle = opts.bg || 'rgba(30,120,74,0.88)';
      roundRect(g, W * 0.05, H * 0.30, W * 0.90, H * 0.62, 26);
      g.fill();
      /* 文字 */
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'bold ' + Math.round(H * 0.23) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
      g.fillText(label, W / 2, H * 0.50);
      g.font = 'bold ' + Math.round(H * 0.12) + 'px Arial,sans-serif';
      g.fillText(sub, W / 2, H * 0.72);
      /* 箭头指向前方 */
      g.save();
      g.translate(W * 0.5, H * 0.245);
      g.scale(0.42, 0.42);
      g.translate(-W / 2, -H / 2);
      drawArrow(g, W, H, '#ffffff');
      g.restore();
    }, w, d, x, z, ang, opts.y);
  };

  /* 地面路线条：两点之间铺一条实心色带 */
  P.floorLine = function (ctx, x1, z1, x2, z2, w, m, y) {
    var dx = x2 - x1, dz = z2 - z1;
    var len = Math.hypot(dx, dz);
    if (len < 0.05) return null;
    var yy = (y === undefined ? 0.115 : y);
    var g = ctx.group((x1 + x2) / 2, yy, (z1 + z2) / 2, Math.atan2(dx, dz));
    ctx.part(g, w, 0.016, len, m, 0, 0, 0);
    return g;
  };

  /* 整条指引路线：沿线铺色带 + 撒箭头 */
  P.exitRoute = function (ctx, pts, opts) {
    opts = opts || {};
    var m = opts.mat || ctx.M.signGreen;
    var w = opts.width || 0.30;
    var arrowEvery = opts.arrowEvery || 3.0;
    for (var i = 0; i < pts.length - 1; i++) {
      P.floorLine(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, m, opts.y);
    }
    /* 沿路线撒箭头 */
    for (var s = 0; s < pts.length - 1; s++) {
      var ax = pts[s][0], az = pts[s][1];
      var bx = pts[s + 1][0], bz = pts[s + 1][1];
      var dx = bx - ax, dz = bz - az;
      var len = Math.hypot(dx, dz);
      var ux = dx / len, uz = dz / len;
      var t = arrowEvery * 0.5;
      while (t < len - 0.4) {
        P.floorArrow(ctx, ax + ux * t, az + uz * t, ux, uz, opts);
        t += arrowEvery;
      }
    }
  };

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  /* ---------- 床 ---------- */
  P.bed = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    ctx.part(g, 1.4, 0.35, 2.1, M.wood, 0, 0.18, 0);
    ctx.part(g, 1.35, 0.22, 2.0, M.paper, 0, 0.45, 0);
    ctx.part(g, 1.35, 0.10, 1.2, ctx.mat(0xb9c6cf), 0, 0.58, 0.30);
    ctx.part(g, 0.9, 0.16, 0.4, M.paper, 0, 0.62, -0.75);
    ctx.part(g, 1.5, 0.9, 0.12, M.wood, 0, 0.60, -1.05);
    ctx.blockGroup(g);
    return g;
  };

  /* ---------- 猫 ---------- */
  P.cat = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, 0);
    var fur = ctx.mat(o.color || 0xc9a37a);
    var belly = ctx.mat(0xe8dccb);
    /* 身子 */
    var body = ctx.partSph(g, 0.17, fur, 0, 0.26, 0);
    body.scale.set(1.0, 0.82, 1.55);
    /* 头 */
    var head = ctx.partSph(g, 0.125, fur, 0, 0.36, 0.24);
    /* 耳朵 */
    [-0.07, 0.07].forEach(function (ex) {
      var ear = ctx.partCyl(g, 0.0, 0.055, 0.11, fur, ex, 0.47, 0.23, 6);
      ear.rotation.z = ex * 1.6;
    });
    /* 眼睛 */
    [-0.055, 0.055].forEach(function (ex) {
      ctx.partSph(g, 0.022, ctx.mat(0x2b2a28), ex, 0.385, 0.335);
    });
    /* 鼻子 */
    ctx.partSph(g, 0.02, ctx.mat(0xd08a86), 0, 0.335, 0.355);
    /* 腿 */
    [-0.085, 0.085].forEach(function (ex) {
      [-0.11, 0.13].forEach(function (ez) {
        ctx.partCyl(g, 0.032, 0.032, 0.20, belly, ex, 0.10, ez, 6);
      });
    });
    /* 尾巴 */
    var tail = ctx.partCyl(g, 0.028, 0.018, 0.34, fur, 0, 0.34, -0.26, 6);
    tail.rotation.x = -0.9;
    return g;
  };

  /* ---------- 狗 ---------- */
  P.dog = function (ctx, o) {
    var M = ctx.M;
    var g = ctx.group(o.x, 0, o.z, 0);
    var fur = ctx.mat(o.color || 0xa98456);
    var belly = ctx.mat(0xe4d6c0);
    var body = ctx.partSph(g, 0.21, fur, 0, 0.34, 0);
    body.scale.set(0.95, 0.85, 1.5);
    var head = ctx.partSph(g, 0.155, fur, 0, 0.52, 0.30);
    /* 嘴 */
    ctx.part(g, 0.11, 0.08, 0.16, belly, 0, 0.46, 0.41);
    ctx.partSph(g, 0.03, ctx.mat(0x2b2a28), 0, 0.50, 0.48);
    /* 眼睛 */
    [-0.062, 0.062].forEach(function (ex) {
      ctx.partSph(g, 0.026, ctx.mat(0x2b2a28), ex, 0.555, 0.42);
    });
    /* 耳朵（垂着） */
    [-0.115, 0.115].forEach(function (ex) {
      ctx.part(g, 0.06, 0.16, 0.05, fur, ex, 0.50, 0.28);
    });
    /* 腿 */
    [-0.105, 0.105].forEach(function (ex) {
      [-0.14, 0.15].forEach(function (ez) {
        ctx.partCyl(g, 0.042, 0.038, 0.28, belly, ex, 0.14, ez, 6);
      });
    });
    /* 尾巴 */
    var tail = ctx.partCyl(g, 0.035, 0.022, 0.30, fur, 0, 0.50, -0.30, 6);
    tail.rotation.x = 0.8;
    return g;
  };

  /* ---------- 门面装饰：每家店长得不一样 ---------- */
  /* o.style: luxury / bank / hotel / cloth / food / tool / antique / store / pharmacy / pawn / home */
  P.decorateFront = function (ctx, g, o) {
    var M = ctx.M;
    var w = o.w || 10, d = o.d || 8;
    var fz = -d / 2;
    var st = o.style || 'plain';

    function column(x, h, m) {
      ctx.part(g, 0.42, h, 0.42, m || M.trim, x, h / 2, fz - 0.22);
      ctx.part(g, 0.56, 0.18, 0.56, M.trim, x, h + 0.06, fz - 0.22);
      ctx.part(g, 0.56, 0.18, 0.56, M.trim, x, 0.09, fz - 0.22);
    }
    function plant(x) {
      var pg = ctx.group(x, 0, fz - 0.75, 0);
      ctx.part(pg, 0.42, 0.42, 0.42, M.terracotta, 0, 0.21, 0);
      ctx.partSph(pg, 0.34, M.leafDeep, 0, 0.62, 0);
      ctx.partSph(pg, 0.24, M.leafWarm, 0.14, 0.78, 0.06);
      ctx.blockGroup(pg);
    }
    function lamp(x) {
      ctx.part(g, 0.14, 0.5, 0.14, M.metal, x, 3.1, fz - 0.2);
      ctx.part(g, 0.34, 0.34, 0.34, M.lamp, x, 3.35, fz - 0.2);
    }

    if (st === 'luxury') {
      /* 珠宝店：深色石墙 + 金色包边 + 绒绳 + 立柱 */
      ctx.part(g, w + 0.3, 0.28, 0.34, ctx.mat(0xc9a227), 0, 4.22, fz - 0.14);
      ctx.part(g, w + 0.3, 0.22, 0.34, ctx.mat(0xc9a227), 0, 3.05, fz - 0.14);
      column(-w / 2 + 0.6, 4.3, ctx.mat(0xd8cdb8));
      column(w / 2 - 0.6, 4.3, ctx.mat(0xd8cdb8));
      plant(-w / 2 + 1.9); plant(w / 2 - 1.9);
      /* 绒绳（两根柱子中间垂一条） */
      [-2.6, 2.6].forEach(function (x) {
        ctx.partCyl(g, 0.05, 0.09, 0.95, ctx.mat(0xc9a227), x, 0.47, fz - 1.5, 8);
        ctx.partSph(g, 0.09, ctx.mat(0xc9a227), x, 0.98, fz - 1.5);
      });
      ctx.part(g, 4.9, 0.09, 0.09, ctx.mat(0x8a6a3a), 0, 0.82, fz - 1.5);
      /* 射灯 */
      [-3.2, 0, 3.2].forEach(function (x) { lamp(x); });
    } else if (st === 'bank') {
      /* 银行：灰石柱 + 庄重的门 + 监控 + 提示牌 */
      column(-w / 2 + 1.0, 5.0, ctx.mat(0xb8bcc0));
      column(w / 2 - 1.0, 5.0, ctx.mat(0xb8bcc0));
      ctx.part(g, 3.2, 0.7, 0.1, ctx.mat(0x3d5568), 0, 3.6, fz - 0.2);
      /* 摄像头 */
      ctx.part(g, 0.16, 0.16, 0.5, M.metal, w / 2 - 1.4, 4.2, fz - 0.5);
      ctx.partSph(g, 0.11, M.dark, w / 2 - 1.4, 4.15, fz - 0.75);
      plant(w / 2 - 2.6);
    } else if (st === 'hotel') {
      /* 旅店：素净的墙 + 旧招牌 + 门口的小灯 + 房号牌 */
      ctx.part(g, 2.6, 0.8, 0.1, ctx.mat(0x6b6357), 0, 3.5, fz - 0.2);
      ctx.part(g, 1.0, 0.5, 0.06, M.paper, -0.6, 3.5, fz - 0.28);
      lamp(-w / 2 + 1.2); lamp(w / 2 - 1.2);
      /* 门口的旧地毯 */
      ctx.part(g, 2.4, 0.04, 1.1, ctx.mat(0x6b5b45), 0, 0.04, fz - 0.75);
      /* 房号牌 */
      ctx.part(g, 0.5, 0.7, 0.06, M.metal, 1.9, 2.2, fz - 0.1);
    } else if (st === 'cloth') {
      /* 服装店：亮色 + 门口的衣架 + 模特 */
      ctx.part(g, w + 0.2, 0.24, 0.3, ctx.mat(0xd8a8c0), 0, 4.2, fz - 0.14);
      /* 衣架 */
      [-2.6, 2.6].forEach(function (x) {
        ctx.partCyl(g, 0.04, 0.04, 1.5, M.metal, x, 0.75, fz - 1.1, 6);
        ctx.partCyl(g, 0.03, 0.03, 0.9, M.metal, x, 1.5, fz - 1.1, 6);
      });
      ctx.part(g, 0.06, 0.06, 0.9, M.metal, 0, 1.5, fz - 1.1);
      /* 挂着的衣服 */
      [[-0.5, 0xb08fc0], [-0.1, 0x6f9ab0], [0.35, 0xc0705c]].forEach(function (c) {
        ctx.part(g, 0.34, 0.7, 0.16, ctx.mat(c[1]), c[0], 1.05, fz - 1.1);
      });
      /* 模特 */
      [-3.6, 3.6].forEach(function (x) {
        ctx.partCyl(g, 0.05, 0.08, 1.5, M.metal, x, 0.75, fz - 0.9, 6);
        ctx.partCyl(g, 0.30, 0.18, 0.7, ctx.mat(0xd8c8b0), x, 1.75, fz - 0.9, 8);
      });
    } else if (st === 'food') {
      /* 餐馆：红灯笼 + 菜单牌 + 蒸笼 */
      [-1.9, 1.9].forEach(function (x) {
        ctx.partSph(g, 0.26, ctx.mat(0xc0392b), x, 3.15, fz - 0.45);
        ctx.part(g, 0.5, 0.06, 0.5, ctx.mat(0x8a2a20), x, 3.42, fz - 0.45);
      });
      /* 菜单牌 */
      ctx.part(g, 1.5, 1.1, 0.08, ctx.mat(0x2b2a28), 3.4, 2.2, fz - 0.16);
      ctx.part(g, 1.2, 0.8, 0.04, M.paper, 3.4, 2.2, fz - 0.22);
      /* 门口的蒸笼 */
      var st2 = ctx.group(-3.6, 0, fz - 1.0, 0);
      ctx.partCyl(st2, 0.42, 0.42, 0.34, M.wood, 0, 0.17, 0, 14);
      ctx.partCyl(st2, 0.46, 0.46, 0.06, M.trim, 0, 0.37, 0, 14);
      ctx.blockGroup(st2);
    } else if (st === 'tool') {
      /* 五金店：工作台 + 铁桶 + 挂着的钳子 */
      var bench = ctx.group(-3.4, 0, fz - 1.0, 0);
      ctx.part(bench, 1.8, 0.12, 0.8, M.wood, 0, 0.85, 0);
      ctx.part(bench, 0.12, 0.85, 0.12, M.metal, -0.7, 0.42, -0.3);
      ctx.part(bench, 0.12, 0.85, 0.12, M.metal, 0.7, 0.42, -0.3);
      ctx.part(bench, 0.5, 0.3, 0.4, M.rust, -0.4, 1.06, 0);
      ctx.blockGroup(bench);
      ctx.partCyl(g, 0.32, 0.28, 0.6, M.rust, 3.6, 0.3, fz - 1.0, 12);
      /* 挂着的钳子 */
      [-0.7, 0, 0.7].forEach(function (x) {
        ctx.part(g, 0.08, 0.55, 0.08, M.metal, x, 2.6, fz - 0.25);
        ctx.part(g, 0.22, 0.14, 0.1, M.rust, x, 2.3, fz - 0.25);
      });
    } else if (st === 'antique') {
      /* 古玩店：旧木门 + 石狮子 + 杂物 */
      ctx.part(g, w + 0.2, 0.22, 0.32, ctx.mat(0x6b4f36), 0, 4.2, fz - 0.14);
      /* 石狮子 */
      [-w / 2 + 1.6, w / 2 - 1.6].forEach(function (x) {
        ctx.part(g, 0.5, 0.7, 0.6, ctx.mat(0x9a9186), x, 0.35, fz - 1.1);
        ctx.partSph(g, 0.22, ctx.mat(0x9a9186), x, 0.82, fz - 1.1);
      });
      /* 门口堆的旧箱子 */
      var bx = ctx.group(w / 2 - 2.6, 0, fz - 1.1, 0.4);
      ctx.part(bx, 0.9, 0.7, 0.8, M.crate, 0, 0.35, 0);
      ctx.part(bx, 0.7, 0.5, 0.6, M.crate, 0.2, 0.9, 0.1);
      ctx.blockGroup(bx);
      lamp(-w / 2 + 1.0);
    } else if (st === 'store') {
      /* 便利店：亮绿 + 自动售货机 */
      ctx.part(g, w + 0.2, 0.3, 0.32, ctx.mat(0x3f9a63), 0, 4.25, fz - 0.14);
      var vm = ctx.group(w / 2 - 2.2, 0, fz - 1.0, 0);
      ctx.part(vm, 1.0, 1.9, 0.6, M.trim, 0, 0.95, 0);
      ctx.part(vm, 0.8, 1.1, 0.06, M.glass, 0, 1.25, -0.32);
      ctx.part(vm, 0.5, 0.16, 0.05, M.screen, 0, 0.55, -0.32);
      ctx.blockGroup(vm);
      lamp(-w / 2 + 1.0);
    } else if (st === 'pharmacy') {
      /* 药店：白墙 + 绿十字 + 海报 */
      ctx.part(g, 1.2, 0.34, 0.12, ctx.mat(0x2f8f6a), 0, 3.7, fz - 0.16);
      ctx.part(g, 0.34, 1.2, 0.12, ctx.mat(0x2f8f6a), 0, 3.7, fz - 0.16);
      ctx.part(g, 1.0, 1.4, 0.06, M.paper, -w / 2 + 2.2, 2.3, fz - 0.1);
      ctx.part(g, 0.7, 0.9, 0.04, ctx.mat(0x9fb4bd), -w / 2 + 2.2, 2.4, fz - 0.14);
      plant(w / 2 - 2.4);
    } else if (st === 'pawn') {
      /* 典当行：栅栏窗 + 小灯 + 旧招牌 */
      ctx.part(g, w + 0.1, 0.24, 0.3, ctx.mat(0x7a6a4a), 0, 4.15, fz - 0.14);
      for (var bx2 = -3.2; bx2 <= 3.2; bx2 += 0.8) {
        ctx.part(g, 0.07, 2.0, 0.07, M.metal, bx2, 1.2, fz - 0.14);
      }
      lamp(-w / 2 + 1.0); lamp(w / 2 - 1.0);
    } else if (st === 'home') {
      /* 自己的家：阳台上摆两盆花 */
      plant(-w / 2 + 1.6); plant(w / 2 - 1.6);
      ctx.part(g, 2.2, 0.9, 0.08, ctx.mat(0xb08fc0), 0, 2.6, fz - 0.12);
    }
  };

  /* ---------- 街边店铺（正面朝本地 -Z） ----------
     o: { x, z, ry, w, d, h, name, sign(招牌色), wall, accent }
     返回 { group, door, doorGroup } —— doorGroup 可以注册成交互对象 */
  P.shopfront = function (ctx, o) {
    var M = ctx.M;
    var w = o.w || 10, d = o.d || 8, h = o.h || 7.5;
    var g = ctx.group(o.x, 0, o.z, o.ry || 0);
    var fz = -d / 2;

    ctx.part(g, w, h, d, o.wall || M.brick, 0, h / 2, 0);
    ctx.part(g, w + 0.5, 0.45, d + 0.5, M.roof, 0, h + 0.22, 0);
    ctx.part(g, w + 0.2, 0.5, 0.25, M.trim, 0, h + 0.5, d / 2 - 0.1);

    /* 一层：门 + 橱窗
       门要挂在楼房的组下面，才会跟着楼一起转到位 */
    var door = new ctx.T.Group();
    door.position.set(0, 0, fz - 0.02);
    g.add(door);
    ctx.part(door, 1.7, 2.7, 0.14, M.wood, 0, 1.35, 0);
    ctx.part(door, 1.9, 0.16, 0.24, M.trim, 0, 2.78, -0.02);
    ctx.part(door, 0.10, 0.10, 0.10, M.metal, 0.55, 1.25, -0.10);   /* 门把手 */
    ctx.part(door, 1.5, 0.5, 0.06, M.glass, 0, 2.05, -0.09);
    ctx.part(g, 0.9, 2.7, 0.14, M.wood, -w / 2 + 1.4, 1.35, fz - 0.02);  /* 侧门 */
    /* 橱窗：整条一条，比一扇一扇拼省很多网格 */
    var glassW = w - 4.8;
    ctx.part(g, glassW, 2.0, 0.12, M.window2, 1.7, 1.35, fz - 0.04);
    ctx.part(g, glassW + 0.2, 0.14, 0.26, M.trim, 1.7, 0.38, fz - 0.08);
    ctx.part(g, 0.12, 2.05, 0.20, M.trim, 1.7 - glassW / 2, 1.35, fz - 0.06);
    ctx.part(g, 0.12, 2.05, 0.20, M.trim, 1.7 + glassW / 2, 1.35, fz - 0.06);

    /* 招牌 —— 店名要看得见 */
    var signM = o.sign || M.teal;
    var signW = Math.min(w - 0.8, 6.0);
    ctx.part(g, signW, 0.95, 0.16, signM, 0, 3.55, fz - 0.12);
    if (o.label) {
      ctx.decal(function (c2, W, H) {
        c2.clearRect(0, 0, W, H);
        c2.fillStyle = '#ffffff';
        c2.textAlign = 'center';
        c2.textBaseline = 'middle';
        var fs = Math.min(H * 0.78, (W * 0.86) / Math.max(1, o.label.length));
        c2.font = 'bold ' + Math.round(fs) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
        c2.fillText(o.label, W / 2, H / 2);
      }, signW - 0.35, 0.72, 0, 3.55, fz - 0.22, Math.PI, false, g, false,
         'sign:' + o.label);
    } else {
      ctx.part(g, Math.min(w - 2.0, 4.0), 0.22, 0.05, M.paper, 0, 3.62, fz - 0.22);
    }
    /* 台阶 */
    ctx.part(g, w - 1.0, 0.12, 0.8, M.concrete, 0, 0.06, fz - 0.4);

    /* 二层以上：窗 */
    var rows = Math.max(0, Math.floor((h - 3.6) / 2.8));
    for (var r = 0; r < rows; r++) {
      ctx.part(g, w - 2.4, 1.5, 0.14, M.window2, 0, 5.3 + r * 2.8, fz - 0.05);
      ctx.part(g, w - 2.2, 0.14, 0.26, M.trim, 0, 4.48 + r * 2.8, fz - 0.10);
    }
    /* 空调外机 */
    if (rows > 0) ctx.part(g, 0.85, 0.65, 0.5, M.trim, -w / 2 + 1.8, 4.6, fz - 0.45);

    /* 每家店按自己的风格再收拾一番 */
    P.decorateFront(ctx, g, o);

    ctx.blockGroup(g);
    return { group: g, door: door, focus: new ctx.T.Vector3(0, 1.40, -0.12) };
  };

  VR.props = P;
})(window.VR = window.VR || {});
