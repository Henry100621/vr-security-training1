/* ================================================================
   场景：火车站大厅（室内）
   原来的单文件版本直接摆在这里，现在由 engine.js 提供运行时。
   ================================================================ */
(function (VR) {
  'use strict';

  VR.scenes = VR.scenes || {};

  VR.scenes.station = {
    title: '火车站大厅',
    subtitle: '先看清出口、报警按钮和穿制服的人在哪里',
    spawn: { x: 0, z: 8.4, yaw: 0 },
    look: { bg: 0xe9ecef, fog: 0xe9ecef, fogNear: 34, fogFar: 84,
            amb: 0.74, hemi: 0.28, key: 0.26, fill: 0.14,
            sky: ['#b8c8d4', '#dbe6ec', '#eef2f4'] },

    build: function (ctx) {
      var T = ctx.T;
    /* ================= 房间结构 =================
       平面（俯视，x 向右，z 向下 = 朝向观众）：
         z=-13  ┌─────────[ 主入口门 ]───────────┐  后墙
                │  入口大厅（可疑人员站在门口）      │
         z=-3.6 │══隔断A══╗      ╔══隔断B═══│  两道隔断，各带一个门洞
                │  门洞   ║      ║  门洞    │  中间 4.5m 宽通道
                │  候车区  ║      ║  服务台/围栏│
         z=11   └──────────────────────────┘  前墙
    ================================================= */

    /* 地面 + 格线 */
    var ground = new ctx.T.Mesh(new ctx.T.PlaneGeometry(70, 70), ctx.M.floor);
    ground.rotation.x = -Math.PI / 2; ctx.scene.add(ground);
    var grid = new ctx.T.GridHelper(38, 38, 0xc0c0b8, 0xdadad2);
    grid.position.y = 0.004; grid.material.transparent = true; grid.material.opacity = 0.6;
    ctx.scene.add(grid);

    /* 天花板 + 灯带 */
    var ceil = new ctx.T.Mesh(new ctx.T.PlaneGeometry(27, 25), ctx.M.ceil);
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, ctx.ceilH, -1); ctx.scene.add(ceil);
    for (var li = 0; li < 5; li++) ctx.box(0.30, 0.07, 20, ctx.M.lamp, -8 + li * 4, ctx.ceilH - 0.10, -2);

    /* 外墙：后墙留主入口门洞，前墙、左右墙封闭 */
    ctx.solid(6.3,  ctx.ceilH, 0.3, ctx.M.wall,  -9.85, ctx.ceilH / 2, -13);   // 后墙左段
    ctx.solid(15.1, ctx.ceilH, 0.3, ctx.M.wall,   5.45, ctx.ceilH / 2, -13);   // 后墙右段
    ctx.solid(4.6,  3.0,    0.3, ctx.M.wall,  -4.40, 4.90,     -13);     // 门上方
    ctx.solid(0.3,  ctx.ceilH, 26, ctx.M.wall, -13,  ctx.ceilH / 2, -1);      // 左墙
    ctx.solid(0.3,  ctx.ceilH, 26, ctx.M.wall,  13,  ctx.ceilH / 2, -1);      // 右墙
    ctx.solid(26.3, ctx.ceilH, 0.3, ctx.M.wall,  0,  ctx.ceilH / 2, 11);       // 前墙
    /* 门框 */
    ctx.solid(0.30, 3.60, 0.50, ctx.M.trim, -6.70, 1.80, -12.60);
    ctx.solid(0.30, 3.60, 0.50, ctx.M.trim, -2.10, 1.80, -12.60);
    ctx.solid(5.00, 0.30, 0.50, ctx.M.trim, -4.40, 3.55, -12.60);

    /* ============================================================
       门里是门廊，门外是白天的街 —— 不能是一堵白墙
       站在大厅里要一眼看出"那边有亮光"，才知道那是出口
       ============================================================ */
    ctx.solid(0.3, 3.4, 4.8, ctx.M.wallIn, -7.05, 1.70, -15.30);   /* 门廊左壁 */
    ctx.solid(0.3, 3.4, 4.8, ctx.M.wallIn, -1.75, 1.70, -15.30);   /* 门廊右壁 */
    ctx.box(5.6, 0.20, 4.8, ctx.M.wallIn, -4.40, 3.50, -15.30);     /* 门廊顶 */
    ctx.box(5.6, 0.06, 4.8, ctx.M.trim,  -4.40, 0.03, -15.30);     /* 门廊地坪 */
    /* 门外的街 */
    ctx.box(8.0, 6.4, 0.20, ctx.mat(0xdcebf2), -4.40, 3.20, -18.60);   /* 天空 */
    ctx.box(8.0, 1.30, 0.26, ctx.M.concrete, -4.40, 0.65, -18.40);      /* 人行道 */
    ctx.box(8.0, 0.60, 0.26, ctx.M.leafDeep,  -4.40, 1.60, -18.40);      /* 绿化带 */
    ctx.box(1.6, 3.4, 0.30, ctx.M.brick,    -7.60, 1.70, -18.00);         /* 远处的楼 */
    ctx.box(1.6, 2.8, 0.30, ctx.M.concrete, -1.20, 1.40, -18.00);
    /* 雨棚的外沿（从门里看出去） */
    ctx.box(6.6, 0.30, 3.6, ctx.M.trim, -4.40, 3.60, -14.80);
    /* 人走不出这扇门 —— 出站靠按门上的牌子 */
    ctx.invisibleBlocker(6.0, 4.0, 0.5, -4.40, 2.0, -12.95);

    /* 玻璃门（两扇，中间一条竖框） */
    var glassMat = ctx.mat(0xdff0f6, { transparent: true, opacity: 0.30 });
    var door = ctx.group(-4.40, 0, -12.94, 0);
    ctx.part(door, 2.20, 2.94, 0.06, glassMat, -1.14, 1.53, 0);
    ctx.part(door, 2.20, 2.94, 0.06, glassMat,  1.14, 1.53, 0);
    ctx.part(door, 0.10, 3.00, 0.10, ctx.M.metal, 0, 1.53, 0);
    ctx.part(door, 2.24, 0.12, 0.10, ctx.M.metal, -1.14, 0.09, 0);
    ctx.part(door, 2.24, 0.12, 0.10, ctx.M.metal,  1.14, 0.09, 0);
    ctx.part(door, 2.24, 0.12, 0.10, ctx.M.metal, -1.14, 2.97, 0);
    ctx.part(door, 2.24, 0.12, 0.10, ctx.M.metal,  1.14, 2.97, 0);
    ctx.part(door, 0.09, 1.10, 0.10, ctx.M.metal, -0.55, 1.30, 0.06);   /* 推手 */
    ctx.part(door, 0.09, 1.10, 0.10, ctx.M.metal,  0.55, 1.30, 0.06);
    /* 门上的绿色安全条 */
    ctx.part(door, 2.16, 0.16, 0.03, ctx.M.signGreen, -1.14, 2.40, 0.04);
    ctx.part(door, 2.16, 0.16, 0.03, ctx.M.signGreen,  1.14, 2.40, 0.04);
    ctx.scene.add(door);

    /* 门头的大指示牌 —— 大厅里任何地方抬头都能看见 */
    ctx.box(4.4, 1.05, 0.14, ctx.M.signGreen, -4.40, 4.05, -12.72);
    ctx.decal(function (g, W, H) {
      g.clearRect(0, 0, W, H);
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      /* 字号跟着画布高度走 —— 写死像素会被裁成乱码 */
      g.font = 'bold ' + Math.round(H * 0.42) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
      g.fillText('出站口', W * 0.38, H * 0.38);
      g.font = 'bold ' + Math.round(H * 0.20) + 'px Arial,sans-serif';
      g.fillText('EXIT', W * 0.38, H * 0.66);
      /* 往下指的箭头 */
      g.beginPath();
      g.fillStyle = '#ffffff';
      g.moveTo(W * 0.80, H * 0.88);
      g.lineTo(W * 0.93, H * 0.58);
      g.lineTo(W * 0.845, H * 0.58);
      g.lineTo(W * 0.845, H * 0.12);
      g.lineTo(W * 0.755, H * 0.12);
      g.lineTo(W * 0.755, H * 0.58);
      g.lineTo(W * 0.67, H * 0.58);
      g.closePath();
      g.fill();
    }, 4.20, 0.92, -4.40, 4.05, -12.62, 0, false);

    /* 内隔断 A（x -13 ~ -4，带门洞 x -8.5 ~ -6.3） */
    ctx.solid(4.5, ctx.ceilH, 0.3, ctx.M.wall, -10.75, ctx.ceilH / 2, -3.6);
    ctx.solid(2.3, ctx.ceilH, 0.3, ctx.M.wall,  -5.15, ctx.ceilH / 2, -3.6);
    ctx.solid(2.2, 3.0,    0.3, ctx.M.wall,  -7.40, 4.90,     -3.6);
    ctx.solid(0.25, 3.60, 0.45, ctx.M.trim,  -8.50, 1.80, -3.35);
    ctx.solid(0.25, 3.60, 0.45, ctx.M.trim,  -6.30, 1.80, -3.35);
    ctx.solid(2.50, 0.25, 0.45, ctx.M.trim,  -7.40, 3.55, -3.35);

    /* 内隔断 B（x 0.5 ~ 13，带门洞 x 4.0 ~ 6.2） */
    ctx.solid(3.5, ctx.ceilH, 0.3, ctx.M.wall, 2.25, ctx.ceilH / 2, -3.6);
    ctx.solid(6.8, ctx.ceilH, 0.3, ctx.M.wall, 9.60, ctx.ceilH / 2, -3.6);
    ctx.solid(2.2, 3.0,    0.3, ctx.M.wall, 5.10, 4.90,     -3.6);
    ctx.solid(0.25, 3.60, 0.45, ctx.M.trim,  4.00, 1.80, -3.35);
    ctx.solid(0.25, 3.60, 0.45, ctx.M.trim,  6.20, 1.80, -3.35);
    ctx.solid(2.50, 0.25, 0.45, ctx.M.trim,  5.10, 3.55, -3.35);

    /* 墙裙线 */
    ctx.solid(6.3,  0.12, 0.42, ctx.M.trim, -9.85, 0.06, -12.80, true);
    ctx.solid(15.1, 0.12, 0.42, ctx.M.trim,  5.45, 0.06, -12.80, true);
    ctx.solid(4.5,  0.12, 0.42, ctx.M.trim, -10.75, 0.06, -3.45, true);
    ctx.solid(2.3,  0.12, 0.42, ctx.M.trim, -5.15, 0.06, -3.45, true);
    ctx.solid(3.5,  0.12, 0.42, ctx.M.trim, 2.25, 0.06, -3.45, true);
    ctx.solid(6.8,  0.12, 0.42, ctx.M.trim, 9.60, 0.06, -3.45, true);
    ctx.solid(0.42, 0.12, 26,  ctx.M.trim, -12.80, 0.06, -1, true);

    /* 后墙横窗 */
    ctx.box(7.2, 2.4, 0.08, ctx.M.glass, 7.4, 4.0, -12.82);
    ctx.box(7.6, 0.16, 0.22, ctx.M.trim, 7.4, 2.72, -12.82);
    ctx.box(7.6, 0.16, 0.22, ctx.M.trim, 7.4, 5.28, -12.82);
    ctx.box(0.16, 2.7, 0.22, ctx.M.trim, 3.60, 4.0, -12.82);
    ctx.box(0.16, 2.7, 0.22, ctx.M.trim, 11.20, 4.0, -12.82);
    ctx.box(0.12, 2.4, 0.20, ctx.M.trim, 7.40, 4.0, -12.82);

    /* 墙面消防箱 */
    ctx.box(1.1, 1.4, 0.28, ctx.mat(0xc25a48), -12.70, 1.9, -6.0);
    ctx.box(0.86, 1.16, 0.06, ctx.mat(0xd8d8d2), -12.54, 1.9, -6.0);

    /* 吊装监控摄像头 ×2 */
    function cctv(x, z) {
      ctx.cyl(0.05, 0.05, 0.55, ctx.M.metal, x, ctx.ceilH - 0.28, z, 10);
      ctx.sphere(0.30, ctx.mat(0xdadad3), x, ctx.ceilH - 0.72, z);
      var lens = new ctx.T.Mesh(new ctx.T.CylinderGeometry(0.13, 0.15, 0.20, 18), ctx.mat(0x4a5058));
      lens.rotation.x = Math.PI / 2.6; lens.position.set(x, ctx.ceilH - 0.82, z + 0.16); ctx.scene.add(lens);
    }
    cctv(-3.0, -6.5);
    cctv(3.0, -1.0);

    /* 服务台（沿 x 方向）+ 显示器 */
    ctx.solid(5.0, 1.05, 1.2, ctx.M.desk, 8.9, 0.52, -1.6);
    ctx.solid(5.2, 0.10, 1.35, ctx.M.trim, 8.9, 1.08, -1.6);
    ctx.box(1.1, 0.62, 0.06, ctx.M.screen, 8.4, 1.46, -1.9);
    ctx.box(1.3, 0.08, 0.24, ctx.M.trim, 8.4, 1.14, -1.9);

    /* 排队围栏（服务台前，蛇形） */
    var beltPts = [[7.0, 0.4], [10.6, 0.4], [10.6, 2.0], [7.0, 2.0], [7.0, 3.6], [10.6, 3.6]];
    for (var bi = 0; bi < beltPts.length; bi++) {
      ctx.solid(0.32, 1.0, 0.32, ctx.M.metal, beltPts[bi][0], 0.5, beltPts[bi][1]);
      ctx.cyl(0.21, 0.21, 0.07, ctx.M.trim, beltPts[bi][0], 1.02, beltPts[bi][1], 14);
    }
    for (var bj = 0; bj < beltPts.length - 1; bj++) {
      var a = beltPts[bj], b = beltPts[bj + 1];
      var horiz = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]);
      var len = horiz ? Math.abs(a[0] - b[0]) : Math.abs(a[1] - b[1]);
      var belt = ctx.box(horiz ? len : 0.05, 0.09, horiz ? 0.05 : len, ctx.M.belt,
                    (a[0] + b[0]) / 2, 0.92, (a[1] + b[1]) / 2);
      if (!horiz) belt.rotation.y = Math.PI / 2;
    }

    /* 候车长椅 ×2 + 垃圾桶 */
    function bench(x, z, ry) {
      var g = new ctx.T.Group(); g.position.set(x, 0, z); g.rotation.y = ry || 0;
      var seat = new ctx.T.Mesh(new ctx.T.BoxGeometry(3.4, 0.14, 0.8), ctx.M.trim); seat.position.y = 0.44; g.add(seat);
      var back = new ctx.T.Mesh(new ctx.T.BoxGeometry(3.4, 0.44, 0.12), ctx.M.trim); back.position.set(0, 0.68, -0.34); g.add(back);
      var l1 = new ctx.T.Mesh(new ctx.T.BoxGeometry(0.14, 0.44, 0.7), ctx.M.trim); l1.position.set(-1.5, 0.22, 0); g.add(l1);
      var l2 = new ctx.T.Mesh(new ctx.T.BoxGeometry(0.14, 0.44, 0.7), ctx.M.trim); l2.position.set(1.5, 0.22, 0); g.add(l2);
      g.updateMatrixWorld(true);
      ctx.blockGroup(g);
      ctx.scene.add(g);
    }
    bench(-10.4, 0.8, Math.PI / 2);
    bench(-10.4, -1.6, Math.PI / 2);
    ctx.solid(0.52, 0.8, 0.52, ctx.M.metal, -7.4, 0.4, 4.2);

    /* 绿植 ×2（高的那个不可跨越，低的可跨越） */
    function plant(x, z, h) {
      ctx.solid(0.68, 0.56, 0.68, ctx.M.pot, x, 0.28, z);
      ctx.cyl(0.30, 0.30, 0.05, ctx.mat(0x6f6f68), x, 0.56, z, 16);
      ctx.cyl(0.05, 0.06, 1.1, ctx.mat(0x7d8a74), x, 1.1, z, 8);
      ctx.sphere(0.46, ctx.M.leaf, x, 1.65, z);
      ctx.sphere(0.34, ctx.M.leaf, x + 0.28, 1.35, z - 0.16);
      ctx.sphere(0.30, ctx.M.leaf, x - 0.24, 1.45, z + 0.14);
    }
    plant(-11.6, -8.0);
    plant(11.8, 6.5);

    /* 导视立牌 */
    ctx.solid(0.14, 1.9, 0.14, ctx.M.metal, -6.6, 0.95, -6.2);
    ctx.box(1.1, 0.72, 0.06, ctx.M.panel, -6.6, 2.05, -6.2);
    ctx.box(0.9, 0.08, 0.03, ctx.M.trim, -6.6, 2.22, -6.16);
    ctx.box(0.7, 0.06, 0.03, ctx.M.trim, -6.6, 2.02, -6.16);

    /* 地面安全警戒线 + 门口地垫 */
    ctx.box(7.0, 0.02, 0.10, ctx.mat(0xd2d2ca), 6.2, 0.012, 0.9);
    ctx.box(3.6, 0.02, 1.6, ctx.mat(0xdadad3), -4.4, 0.012, -10.8);

    /* ================= 装饰物 =================
       原则：贴墙 / 挂墙的东西不进 blockers 也不进 occluders，
       否则会挡住玩家、也会挡住交互射线。只有落地家具才挡人。
       ================================================ */

    /* --- 墙面：海报 / 公告栏 / 指示牌 --- */
    function wallPanel(x, y, z, ry, w, h, face, accent) {
      var g = ctx.group(x, 0, z, ry);
      ctx.part(g, w, h, 0.04, ctx.M.trim, 0, y, 0);              /* 画框 */
      ctx.part(g, w - 0.10, h - 0.10, 0.03, face, 0, y, 0.03); /* 画面 */
      ctx.part(g, w - 0.34, 0.10, 0.02, accent, 0, y + h * 0.26, 0.05);
      ctx.part(g, w - 0.60, 0.05, 0.02, ctx.M.paper, -0.10, y - h * 0.02, 0.05);
      ctx.part(g, w - 0.44, 0.05, 0.02, ctx.M.paper, -0.10, y - h * 0.14, 0.05);
      return g;
    }
    /* 公告栏 —— 可交互（贴左墙，进门后右手边） */
    var board = ctx.group(-12.78, 0, -10.2, Math.PI / 2);
    ctx.part(board, 2.30, 1.60, 0.10, ctx.M.wood, 0, 1.85, 0);
    ctx.part(board, 2.10, 1.40, 0.04, ctx.M.paper, 0, 1.85, 0.07);
    ctx.part(board, 1.30, 0.24, 0.03, ctx.M.navy, -0.30, 2.30, 0.10);      /* 标题条 */
    ctx.part(board, 0.72, 0.56, 0.02, ctx.M.led, 0.42, 1.62, 0.10);         /* 通知小图 */
    ctx.part(board, 0.90, 0.08, 0.02, ctx.M.paper, -0.42, 1.86, 0.10);
    ctx.part(board, 0.72, 0.06, 0.02, ctx.M.paper, -0.42, 1.66, 0.10);
    ctx.part(board, 0.72, 0.06, 0.02, ctx.M.paper, -0.42, 1.52, 0.10);
    ctx.part(board, 0.46, 0.06, 0.02, ctx.M.caution, 0.42, 1.20, 0.10);
    ctx.hotspot(-12.3, -10.2, 0.55);
    ctx.interact('board', board, new ctx.T.Vector3(0, 1.85, 0.12));

    /* 疏散指示牌（立柱式），可交互 */
    var exitG = ctx.group(-2.6, 0, 5.6, 0);
    ctx.part(exitG, 0.10, 1.30, 0.10, ctx.M.metal, 0, 0.65, 0);
    ctx.part(exitG, 0.78, 0.34, 0.06, ctx.M.signGreen, 0, 1.42, 0);
    ctx.part(exitG, 0.66, 0.22, 0.03, ctx.M.signGlow, 0, 1.42, 0.04);
    ctx.part(exitG, 0.26, 0.05, 0.02, ctx.M.signGreen, -0.12, 1.42, 0.06);
    ctx.hotspot(-2.6, 5.6, 0.5);
    ctx.interact('exit', exitG, new ctx.T.Vector3(0, 1.42, 0.08));

    /* 墙面海报若干（纯装饰，不挡人） */
    wallPanel(-12.78, 2.05, 1.6, Math.PI / 2, 1.20, 1.60, ctx.M.led, ctx.M.navy);
    wallPanel(-12.78, 2.05, 5.6, Math.PI / 2, 1.20, 1.60, ctx.M.caution, ctx.M.terracotta);
    wallPanel(12.78, 2.05, 2.4, -Math.PI / 2, 1.20, 1.60, ctx.M.terracotta, ctx.M.paper);
    wallPanel(12.78, 2.05, 6.6, -Math.PI / 2, 1.20, 1.60, ctx.M.teal, ctx.M.paper);
    wallPanel(7.4, 2.20, -12.78, 0, 1.30, 1.70, ctx.M.caution, ctx.M.navy);
    wallPanel(-11.0, 2.20, -12.78, 0, 1.30, 1.70, ctx.M.plum, ctx.M.paper);
    wallPanel(0, 2.20, 10.78, Math.PI, 1.60, 1.90, ctx.M.navy, ctx.M.caution);
    wallPanel(-7.0, 2.20, 10.78, Math.PI, 1.60, 1.90, ctx.M.wood, ctx.M.paper);

    /* --- 落地家具：自动售货机 / 储物柜 / 垃圾桶 / 座椅 --- */
    function vending(x, z, ry) {
      var g = ctx.group(x, 0, z, ry);
      ctx.part(g, 1.05, 1.95, 0.62, ctx.M.trim, 0, 0.975, 0);
      ctx.part(g, 0.86, 1.34, 0.06, ctx.M.screen, 0, 1.16, 0.32);     /* 货道玻璃 */
      for (var r = 0; r < 4; r++) {
        for (var c = 0; c < 4; c++) {
          ctx.part(g, 0.15, 0.20, 0.04,
               [ctx.M.caution, ctx.M.terracotta, ctx.M.teal, ctx.M.plum][(r + c) % 4],
               -0.30 + c * 0.20, 1.68 - r * 0.31, 0.33);
        }
      }
      ctx.part(g, 0.94, 0.42, 0.08, ctx.M.panel, 0, 0.30, 0.31);       /* 取货口 */
      ctx.part(g, 0.34, 0.24, 0.04, ctx.M.led, 0.30, 0.86, 0.33);      /* 显示屏 */
      ctx.part(g, 0.24, 0.10, 0.03, ctx.M.caution, -0.30, 0.86, 0.33);
      return ctx.blockGroup(g);
    }
    vending(11.6, -10.4, -Math.PI / 2);

    function lockers(x, z, ry) {
      var g = ctx.group(x, 0, z, ry);
      ctx.part(g, 1.90, 1.80, 0.50, ctx.M.trim, 0, 0.90, 0);
      var cols = [ctx.M.navy, ctx.M.teal, ctx.M.wood, ctx.M.terracotta];
      for (var i = 0; i < 4; i++) {
        var cx = -0.71 + i * 0.47;
        ctx.part(g, 0.44, 1.66, 0.04, cols[i], cx, 0.90, 0.26);
        ctx.part(g, 0.10, 0.04, 0.03, ctx.M.paper, cx + 0.14, 1.44, 0.29);
        ctx.part(g, 0.05, 0.14, 0.04, ctx.M.metal, cx + 0.16, 0.86, 0.28);
      }
      return ctx.blockGroup(g);
    }
    lockers(-10.9, -12.4, 0);

    /* 分类垃圾桶：三色，呼应"可回收/厨余/其他" */
    function bins(x, z, ry) {
      var g = ctx.group(x, 0, z, ry);
      var cs = [ctx.M.binBlue, ctx.M.binGreen, ctx.M.binGray];
      for (var i = 0; i < 3; i++) {
        var bx = -0.62 + i * 0.62;
        ctx.part(g, 0.52, 0.78, 0.46, cs[i], bx, 0.39, 0);
        ctx.part(g, 0.56, 0.08, 0.50, ctx.M.trim, bx, 0.82, 0);
        ctx.part(g, 0.34, 0.16, 0.02, ctx.M.paper, bx, 0.58, 0.24);
      }
      return ctx.blockGroup(g);
    }
    bins(9.9, 5.2, -0.35);
    bins(-6.6, 2.2, 0.2);

    /* 服务台旁的高脚凳 */
    function stool(x, z) {
      var g = ctx.group(x, 0, z, 0);
      ctx.partCyl(g, 0.17, 0.17, 0.07, ctx.M.wood, 0, 0.66, 0, 14);
      ctx.partCyl(g, 0.04, 0.04, 0.64, ctx.M.metal, 0, 0.32, 0, 10);
      ctx.partCyl(g, 0.20, 0.20, 0.04, ctx.M.metal, 0, 0.02, 0, 14);
      return ctx.blockGroup(g);
    }
    stool(7.9, 0.6); stool(9.5, 0.6);

    /* 报刊架 / 资料架 */
    function rack(x, z, ry) {
      var g = ctx.group(x, 0, z, ry);
      ctx.part(g, 0.80, 0.06, 0.46, ctx.M.wood, 0, 1.05, 0);
      ctx.part(g, 0.80, 0.06, 0.46, ctx.M.wood, 0, 0.62, 0);
      ctx.part(g, 0.06, 0.62, 0.44, ctx.M.wood, -0.37, 0.84, 0);
      ctx.part(g, 0.06, 0.62, 0.44, ctx.M.wood, 0.37, 0.84, 0);
      ctx.part(g, 0.30, 0.38, 0.03, ctx.M.caution, -0.14, 1.26, -0.10);
      ctx.part(g, 0.30, 0.38, 0.03, ctx.M.terracotta, 0.16, 1.26, -0.06);
      ctx.part(g, 0.30, 0.38, 0.03, ctx.M.teal, -0.12, 0.86, -0.08);
      return ctx.blockGroup(g);
    }
    rack(-11.2, 6.4, 0.4);

    /* --- 吊挂指示牌（悬在天花板下，标示各区域） --- */
    function hangingSign(x, z, ry, w, face) {
      var g = ctx.group(x, 0, z, ry);
      ctx.part(g, w, 0.46, 0.06, ctx.M.trim, 0, 3.30, 0);
      ctx.part(g, w - 0.08, 0.34, 0.03, face, 0, 3.30, 0.04);
      /* 吊杆：从牌顶一直拉到天花板 */
      var rodH = ctx.ceilH - 3.53;
      ctx.part(g, 0.06, rodH, 0.06, ctx.M.metal, -w * 0.35, 3.53 + rodH / 2, 0);
      ctx.part(g, 0.06, rodH, 0.06, ctx.M.metal,  w * 0.35, 3.53 + rodH / 2, 0);
      /* 箭头 + 文字块 */
      ctx.part(g, 0.34, 0.07, 0.02, ctx.M.paper, -w * 0.22, 3.30, 0.06);
      ctx.part(g, 0.22, 0.05, 0.02, ctx.M.paper, -w * 0.22, 3.16, 0.06);
      ctx.part(g, 0.16, 0.10, 0.02, ctx.M.paper, w * 0.26, 3.30, 0.06);
      return g;
    }
    hangingSign(-7.4, 0.4, 0, 2.10, ctx.M.navy);
    hangingSign(2.2, -5.4, 0, 2.10, ctx.M.teal);
    hangingSign(-4.4, -8.0, 0, 2.10, ctx.M.caution);

    /* --- 天花板：筒灯 + 空调出风口 --- */
    for (var dl = 0; dl < 6; dl++) {
      var dx = -11 + dl * 4.4;
      ctx.cyl(0.16, 0.20, 0.12, ctx.M.lamp, dx, ctx.ceilH - 0.09, -10.2, 14);
      ctx.cyl(0.16, 0.20, 0.12, ctx.M.lamp, dx, ctx.ceilH - 0.09, 7.0, 14);
    }
    for (var av = 0; av < 5; av++) {
      ctx.box(0.90, 0.10, 0.60, ctx.M.trim, -10 + av * 5, ctx.ceilH - 0.06, -1.6);
      ctx.box(0.78, 0.04, 0.48, ctx.M.screen, -10 + av * 5, ctx.ceilH - 0.11, -1.6);
    }

    /* --- 消防栓 / 灭火器箱（贴墙，带红色） --- */
    function fireCab(x, y, z, ry) {
      var g = ctx.group(x, 0, z, ry);
      ctx.part(g, 0.62, 0.92, 0.24, ctx.M.fire, 0, y, 0);
      ctx.part(g, 0.48, 0.74, 0.04, ctx.M.paper, 0, y, 0.13);
      ctx.part(g, 0.30, 0.08, 0.02, ctx.M.fire, 0, y + 0.22, 0.16);
      return g;
    }
    fireCab(-12.68, 1.55, 0.2, Math.PI / 2);
    fireCab(12.68, 1.55, 8.4, -Math.PI / 2);

    /* --- 立式广告灯箱（贴墙摆，不挡通道，给空处加颜色） --- */
    function lightBox(x, z, ry) {
      var g = ctx.group(x, 0, z, ry);
      ctx.part(g, 0.86, 2.10, 0.26, ctx.M.trim, 0, 1.05, 0);
      ctx.part(g, 0.70, 1.86, 0.05, ctx.M.led, 0, 1.05, 0.15);
      ctx.part(g, 0.52, 0.11, 0.02, ctx.M.paper, 0, 1.54, 0.18);
      ctx.part(g, 0.40, 0.08, 0.02, ctx.M.paper, 0, 1.34, 0.18);
      ctx.part(g, 0.50, 0.46, 0.02, ctx.M.navy, 0, 0.74, 0.18);
      ctx.part(g, 0.26, 0.26, 0.02, ctx.M.caution, -0.10, 0.82, 0.19);
      ctx.part(g, 0.34, 0.05, 0.02, ctx.M.led, 0, 0.20, 0.14);
      return ctx.blockGroup(g);
    }
    lightBox(-12.30, 3.4, Math.PI / 2);
    lightBox(12.30, 4.4, -Math.PI / 2);

    /* --- 更多绿植：填充角落 --- */
    function plant2(x, z, s, leafM) {
      var g = ctx.group(x, 0, z, 0);
      ctx.part(g, 0.60 * s, 0.52 * s, 0.60 * s, ctx.M.pot, 0, 0.26 * s, 0);
      ctx.partCyl(g, 0.26 * s, 0.26 * s, 0.05, ctx.M.trim, 0, 0.54 * s, 0, 14);
      ctx.partCyl(g, 0.045, 0.055, 1.05 * s, ctx.M.wood, 0, 1.05 * s, 0, 8);
      ctx.partSph(g, 0.42 * s, leafM, 0, 1.58 * s, 0);
      ctx.partSph(g, 0.30 * s, ctx.M.leafDeep, 0.26 * s, 1.30 * s, -0.14 * s);
      ctx.partSph(g, 0.26 * s, ctx.M.leafWarm, -0.22 * s, 1.40 * s, 0.12 * s);
      return ctx.blockGroup(g);
    }
    plant2(12.2, 3.0, 1.0, ctx.M.leaf);
    plant2(-12.0, -6.0, 0.85, ctx.M.leafDeep);
    plant2(4.6, 9.4, 1.1, ctx.M.leafWarm);
    plant2(-1.6, -11.4, 0.9, ctx.M.leaf);
    plant2(-6.2, 8.6, 1.15, ctx.M.leafDeep);

    /* --- 地面色块：给功能区铺一层淡色，暗示分区 --- */
    ctx.box(5.4, 0.015, 3.0, ctx.mat(0xdfe3e6), -9.0, 0.008, 4.6);   /* 候车区 */
    ctx.box(4.2, 0.015, 3.4, ctx.mat(0xe6e2da), 8.8, 0.008, 2.0);   /* 服务区 */
    ctx.box(4.6, 0.015, 2.6, ctx.mat(0xe8e4dd), -4.4, 0.008, -10.4); /* 入口区 */

    /* --- 地面导向线（黄），从入口指向服务台 --- */
    for (var gl = 0; gl < 9; gl++) {
      var gx = -2.6 + gl * 1.15;
      ctx.box(0.62, 0.016, 0.09, ctx.M.caution, gx, 0.009, -3.0);
    }
    ctx.box(0.09, 0.016, 3.4, ctx.M.caution, 6.9, 0.009, -1.4);


    /* ================= 可交互对象 ================= */
    /* 1) 可疑人员 —— 刚从入口那边过来，会主动朝你走过来搭话 */
    /* 站在隔断 A 的门洞里（x -8.4 ~ -6.4），从这个位置能直接看见大厅 */
    var person = ctx.makeApproach({
      x: -7.4, z: -3.1, yaw: 0,
      shirt: ctx.M.cloth, pants: ctx.mat(0x474f59), skin: ctx.M.skin, hair: ctx.M.hair,
      speed: 1.9, stopAt: 1.7
    });
    person.n.group.scale.setScalar(1.08);
    var ring = new ctx.T.Mesh(new ctx.T.TorusGeometry(0.34, 0.022, 8, 40), ctx.M.ring);
    ring.position.set(0, 2.72, 0.06); person.n.group.add(ring);
    ctx.ring(ring);
    ctx.interact('person', person.n.group, new ctx.T.Vector3(0, 1.30, 0.30));

    /* 2) 报警按钮 —— 服务台旁的立柱面板 */
    var alarm = new ctx.T.Group();
    alarm.position.set(5.9, 0, -1.9);
    alarm.rotation.y = -0.70;
    var post = new ctx.T.Mesh(new ctx.T.CylinderGeometry(0.09, 0.09, 1.35, 14), ctx.M.trim);
    post.position.y = 0.675; alarm.add(post);
    var panel = new ctx.T.Mesh(new ctx.T.BoxGeometry(0.86, 0.62, 0.13), ctx.M.panel);
    panel.position.y = 1.58; alarm.add(panel);
    var btn = new ctx.T.Mesh(new ctx.T.CylinderGeometry(0.15, 0.15, 0.12, 24), ctx.M.button);
    btn.rotation.x = Math.PI / 2; btn.position.set(0, 1.58, 0.09); alarm.add(btn);
    var plate = new ctx.T.Mesh(new ctx.T.BoxGeometry(0.6, 0.1, 0.04), ctx.M.trim);
    plate.position.set(0, 1.87, 0.06); alarm.add(plate);
    ctx.scene.add(alarm);
    ctx.hotspot(5.9, -1.9, 0.70);
    ctx.interact('alarm', alarm, new ctx.T.Vector3(0, 1.58, 0.10));

    /* 3) 保安员 —— 站在隔断墙边值守，可交互 */
    var guardN = ctx.makeStatic({
      x: 3.2, z: -2.55, yaw: 0.9,
      shirt: ctx.M.navy, pants: ctx.M.navyLt, skin: ctx.M.skin, hair: ctx.M.hair3,
      cap: ctx.M.navy, badge: true, belt: ctx.M.screen
    });
    ctx.hotspot(3.2, -2.55, 0.6);
    ctx.interact('guard', guardN.n.group, new ctx.T.Vector3(0, 1.40, 0.18));

    /* 4) 服务台工作人员 —— 站在服务台后面，面朝排队的人，可交互 */
    var staffN = ctx.makeStatic({
      x: 8.4, z: -2.5, yaw: 0,
      shirt: ctx.M.teal, pants: ctx.M.cloth2, skin: ctx.M.skin, hair: ctx.M.hair2, badge: true
    });
    ctx.hotspot(8.4, -2.5, 0.6);
    ctx.interact('staff', staffN.n.group, new ctx.T.Vector3(0, 1.40, 0.18));

    /* ================= 其他 NPC =================
       大部分 NPC 不可交互 —— 它们只负责"有人在场"，
       这正是安全训练想传达的日常感：陌生环境里，先看周围有没有穿制服的人。
       ================================================ */

    /* 保洁阿姨 —— 推着清洁车在候车区来回巡逻 */
    ctx.makePatrol({
      shirt: ctx.M.olive, pants: ctx.M.cloth2, skin: ctx.M.skin, hair: ctx.M.hair2,
      apron: ctx.M.sand, carry: ctx.M.binGray, speed: 0.72,
      path: [[-8.2, 3.4], [-11.6, 3.4], [-11.6, 7.6], [-8.2, 7.6]]
    });

    /* 巡逻保安 —— 沿中庭长廊来回走（避开玩家出生点 0,8.4） */
    ctx.makePatrol({
      shirt: ctx.M.navy, pants: ctx.M.navyLt, skin: ctx.M.skin, hair: ctx.M.hair3,
      cap: ctx.M.navy, badge: true, speed: 0.95,
      path: [[-1.2, -1.0], [-1.2, 5.6], [2.4, 5.6], [2.4, -1.0]]
    });

    /* 拎行李的旅客 —— 在入口大厅慢慢走 */
    ctx.makePatrol({
      shirt: ctx.M.plum, pants: ctx.M.cloth2, skin: ctx.M.skin, hair: ctx.M.hair,
      carry: ctx.M.terracotta, bag: ctx.M.navy, speed: 0.62,
      path: [[-8.4, -6.4], [-2.6, -6.4], [-2.6, -11.2], [-8.4, -11.2]]
    });

    /* 学生 —— 背书包在服务区晃 */
    ctx.makePatrol({
      shirt: ctx.M.terracotta, pants: ctx.M.cloth2, skin: ctx.M.skin, hair: ctx.M.hair3,
      bag: ctx.M.caution, scale: 0.88, speed: 0.85,
      path: [[6.2, 1.0], [11.4, 1.0], [11.4, 5.0], [6.2, 5.0]]
    });

    /* 穿浅色外套的家长 —— 在候车区踱步 */
    ctx.makePatrol({
      shirt: ctx.M.sand, pants: ctx.M.cloth2, skin: ctx.M.skin, hair: ctx.M.hair2,
      speed: 0.55,
      path: [[-11.0, -4.6], [-7.0, -4.6], [-7.0, -8.4], [-11.0, -8.4]]
    });

    /* 站着的 NPC（不移动，只呼吸转头）—— 服务台排队的人 */
    ctx.makeStatic({ x: 7.4, z: 1.6, yaw: Math.PI, shirt: ctx.M.navyLt, pants: ctx.M.cloth2, hair: ctx.M.hair, carry: ctx.M.binBlue });
    ctx.makeStatic({ x: 9.2, z: 3.0, yaw: Math.PI * 0.9, shirt: ctx.M.olive, pants: ctx.M.cloth2, hair: ctx.M.hair2, bag: ctx.M.teal });
    ctx.makeStatic({ x: 10.6, z: 1.4, yaw: Math.PI * 1.1, shirt: ctx.M.plum, pants: ctx.M.cloth2, hair: ctx.M.hair3, scale: 0.92 });

    /* 候车长椅上坐着的人 —— 用静态 NPC 摆成坐姿 */
    /* 坐姿要点：上半身下沉到座面高度，胯部前移，大腿水平伸向前 */
    function seated(x, z, ry, opt) {
      var n = ctx.makeNpc(opt);
      /* 站姿胯高 0.80，坐到座面（0.51）上要下沉 0.29 */
      n.group.position.set(x, -0.29, z);
      n.group.rotation.y = ry;
      /* 大腿前伸到接近水平 */
      n.legL.rotation.x = -1.45; n.legR.rotation.x = -1.45;
      /* 膝盖弯回来，小腿垂到地面 */
      n.kneeL.rotation.x = 1.50; n.kneeR.rotation.x = 1.50;
      /* 上半身略微后仰，手放在大腿上 */
      n.body.rotation.x = 0.06;
      n.armL.rotation.x = -0.75; n.armR.rotation.x = -0.75;
      ctx.scene.add(n.group);
      ctx.npcs.push({ n: n, path: null, baseY: -0.29,
                  phase: Math.random() * 6.28, sway: Math.random() * 6.28 });
      return n;
    }
    seated(-10.4, 1.9, Math.PI / 2, { shirt: ctx.M.slate, pants: ctx.M.cloth2, skin: ctx.M.skin, hair: ctx.M.hair2 });
    seated(-10.4, -1.5, Math.PI / 2, { shirt: ctx.M.caution, pants: ctx.M.cloth2, skin: ctx.M.skin, hair: ctx.M.hair3, scale: 0.9 });
    seated(-10.4, -2.9, Math.PI / 2, { shirt: ctx.M.leafDeep, pants: ctx.M.cloth2, skin: ctx.M.skin, hair: ctx.M.hair });

    /* 靠墙站着的人 / 服务台前的人 */
    ctx.makeStatic({ x: 11.9, z: -6.4, yaw: -1.4, shirt: ctx.M.leafWarm, pants: ctx.M.cloth2, hair: ctx.M.hair2, scale: 0.94 });
    ctx.makeStatic({ x: -2.2, z: -11.6, yaw: 0.6, shirt: ctx.M.sand, pants: ctx.M.cloth2, hair: ctx.M.hair, carry: ctx.M.binGreen });

    /* ============================================================
       危险角色
       —— 警察：安全的一方。被持刀者追时，只有跑到警察身边才有用。
       —— 骗子：搭话骗你跟着走，被骗走会到废弃仓库。
       —— 持刀者：概率很低，但一旦出现就要往警察那边跑。
       ============================================================ */

    /* 警察（站在大厅中间值守，不乱走动 —— 玩家要跑来找他） */
    var police = ctx.makeStatic({
      x: 0.0, z: -2.2, yaw: 0,
      shirt: ctx.M.navy, pants: ctx.M.navyLt, hair: ctx.M.hair3,
      cap: ctx.M.navy, badge: true, belt: ctx.M.screen
    });
    /* 大厅值守的保安 —— 他是"可以求助的人"，不是"你报警叫来的警察"。
       game.police 留给"报警后赶来的警察"，两者不能混，否则
       在大厅里报警会因为已有 police 而永远叫不来人 */
    VR.game.guard = { x: 0.0, z: -2.2 };
    /* 本场景可以求助的穿制服的人 */
    VR.game.uniformed = [{ x: 0.0, z: -2.2 }];
    ctx.hotspot(0.0, -2.2, 0.65);
    ctx.interact('police', police.n.group, new ctx.T.Vector3(0, 1.40, 0.18), function () {
      VR.onInteract('police');
    });

    /* 骗子：装作要帮忙的陌生人，会主动凑过来搭话骗你跟着走 */
    /* 站在入口大厅靠里的位置，能直接看见你走过来的方向 */
    var trickster = ctx.makeApproach({
      x: -3.4, z: -6.0, yaw: 0.6,
      shirt: ctx.M.plum, pants: ctx.M.cloth2, hair: ctx.M.hair2,
      speed: 1.7, stopAt: 1.7, maxFollow: 45,
      /* 走到你跟前就自己开口 —— 不用你按 E */
      autoTalk: true, onTalk: function () { VR.startTrickster(trickster); }
    });
    VR.game.tricksterNpc = trickster;
    ctx.interact('trickster', trickster.n.group, new ctx.T.Vector3(0, 1.35, 0.2), function () {
      VR.onInteract('trickster');
    });

    /* 持刀者：概率很低（大约三成场景才有）。
       站在服务区一侧的角落，等玩家走近到能看见他的距离才动手 —— */
    /* 这样玩家还有时间反应，能朝警察那边跑 */
    if (Math.random() < 0.3) {
      var knife = ctx.makeStatic({
        x: 10.2, z: 1.0, yaw: -2.0,
        shirt: ctx.M.dark, pants: ctx.M.dark, hair: ctx.M.hair3,
        hold: { w: 0.05, h: 0.36, d: 0.03, m: ctx.M.steel }
      });
      VR.game.knifeNpc = knife;
      ctx.interact('knife', knife.n.group, new ctx.T.Vector3(0, 1.35, 0.2), function () {
        VR.onInteract('knife');
      });
    }

    /* 骗子会把人带到后面没人的角落（隔断 A 的门洞 x -8.5~-6.3） */
    VR.scenes.station.lureSpot = { x: -11.4, z: -10.6 };
    VR.game.lureTarget = { x: -11.4, z: -10.6 };
    /* 骗子带路的路线：从隔断 A 的门洞穿过去，再走到最里面的角落 */
    trickster.route = [[-7.4, -5.0], [-7.4, -2.6], [-9.5, -5.0], [-11.4, -10.6]];

    /* ============================================================
       场景出口：去站外的小区
       —— 门边立一块可按的指示牌，位置低，伸手就能够到
       ============================================================ */
    /* 出口就是这扇门本身 —— 站到跟前按 E 就出站 */
    ctx.hotspot(-4.40, -11.6, 0.9);
    ctx.interact('toExterior', door, new ctx.T.Vector3(0, 1.50, 0.10), function () {
      VR.goExterior();
    });

    /* ============================================================
       地面指引 —— 一路画到出口，别让玩家在大厅里瞎转
       ============================================================ */
    var P = VR.props;
    /* 色带 + 箭头：从大厅中间一路指到出站口 */
    P.exitRoute(ctx, [[1.2, 7.5], [1.2, -2.0], [-1.0, -4.6], [-4.4, -9.4], [-4.4, -10.4]], {
      mat: ctx.M.signGreen, width: 0.34, arrowEvery: 3.2, size: 1.9, y: 0.02
    });
    /* 门口的地面字 */
    P.floorExit(ctx, -4.4, -11.4, 0, -1, { w: 2.8, d: 2.8, y: 0.02 });

    /* 门边再立一块矮牌，方便不抬头的人也找得到 */
    var toOut = ctx.group(-7.55, 0, -12.20, 0);
    ctx.part(toOut, 0.16, 1.55, 0.16, ctx.M.metal, 0, 0.78, 0);
    ctx.part(toOut, 0.95, 0.52, 0.10, ctx.M.signGreen, 0, 1.62, 0);
    ctx.part(toOut, 0.66, 0.11, 0.03, ctx.M.paper, -0.06, 1.66, 0.06);
    ctx.part(toOut, 0.42, 0.08, 0.03, ctx.M.paper, -0.10, 1.50, 0.06);
    ctx.hotspot(-7.55, -11.6, 0.6);
    ctx.interact('toExteriorSign', toOut, new ctx.T.Vector3(0, 1.62, 0.10), function () {
      VR.goExterior();
    });
    VR.TIPS.toExteriorSign = {
      title: '出站口',
      body: '顺着地上的绿色箭头走，就能到出站口。' +
            '出站前再看一眼自己在哪、要去哪 —— 别在陌生的地方乱走。'
    };

    },

    /* ============================================================
       每帧：持刀者发现你 → 追逐 / 被抓 / 跑到警察身边
       ============================================================ */
    update: function (dt, now) {
      var g = VR.game;

      /* 被骗子引诱：玩家被"带着走"，跟着他到没人的角落 */
      if (g.luring && g.tricksterNpc) {
        var tn = g.tricksterNpc.n.group;
        var tp = VR.engine.player.pos;
        var ldx = tn.position.x - tp.x, ldz = tn.position.z - tp.z;
        var ld = Math.hypot(ldx, ldz);
        if (ld > 1.5) {
          var ls = Math.min(1.15 * dt, ld - 1.4);
          tp.x += ldx / ld * ls;
          tp.z += ldz / ld * ls;
        }
        /* 玩家被带走时不能自己跑 */
        VR.engine.setLocked(true);
        return;
      }

      if (!g.knifeNpc) return;

      var kn = g.knifeNpc.n.group;
      var p = VR.engine.player.pos;
      var d = Math.hypot(p.x - kn.position.x, p.z - kn.position.z);

      /* 还没动手：玩家走近到能看清他的距离，他才掏刀冲过来 */
      if (!g.chased) {
        if (d < 9.0 && !g.knifeTriggered) {
          g.knifeTriggered = true;
          VR.startKnife(g.knifeNpc);
        }
        return;
      }

      /* 警察：只要站到穿制服的人身边，他就会行动
         —— 值守的保安（guard）和报警叫来的警察（police）都算 */
      if (g.uniformed && g.uniformed.length) {
        for (var u = 0; u < g.uniformed.length; u++) {
          var uu = g.uniformed[u];
          var pd = Math.hypot(p.x - uu.x, p.z - uu.z);
          if (pd < 2.6) {
            g.chased = false;
            g.knifeNpc.kind = 'flee';
            g.knifeNpc.target = p;
            g.knifeNpc.wait = 0.2;
            VR.engine.showBanner('警察挡在了你前面', '他冲向了持刀的人 —— 你安全了');
            VR.TIPS.police = {
              title: '警察',
              body: '遇到持刀或被追赶时，第一件事就是跑到穿制服的警察身边，' +
                    '不要自己躲进角落，也不要试图夺刀。'
            };
            return;
          }
        }
      }

      /* 被抓：距离足够近就被劫匪围住 */
      /* 给玩家一点时间：持刀者冲过来的速度比小跑慢，跑得掉 */
      if (d < 1.6 && !g.caught) {
        g.caught = true;
        VR.startStandoff();
      }
    }
  };

})(window.VR = window.VR || {});
