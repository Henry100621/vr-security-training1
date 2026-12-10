/* ================================================================
   场景：小镇街区（唯一的大街区）
   —— 北头是火车站，前头是站前广场
   —— 一条主街到底，两边全是能进去的店：
      珠宝店 / 银行 / 面馆 / 公寓 / 旅店 / 公司
      古玩店 / 书店 / 水果店 / 便利店 / 药店 / 典当行
   —— 南头是出镇的路
   ================================================================ */
(function (VR) {
  'use strict';

  VR.scenes = VR.scenes || {};

  /* 沿街店铺：西边和东边各一排 */
  var WEST = [
    { id: 'jewel',   z: 13,  sign: 0xd8b34a, style: 'luxury' },
    { id: 'noodle',  z: 2,   sign: 0xb2745f, style: 'food' },
    { id: 'tool',    z: -9,  sign: 0x8a6a4a, style: 'tool' },
    { id: 'flat',    z: -20, sign: 0x5b8a7c, style: 'hotel' },
    { id: 'hotel',   z: -31, sign: 0x87905f, style: 'hotel' },
    { id: 'office',  z: -42, sign: 0x6a7b92, style: 'office' }
  ];
  var EAST = [
    { id: 'cloth',   z: 23.5, sign: 0xb08fc0, w: 9, style: 'cloth' },
    { id: 'antique', z: 13,  sign: 0x9c7f6c, style: 'antique' },
    { id: 'bookshop',z: 2,   sign: 0x87905f, style: 'plain' },
    { id: 'fruit',   z: -9,  sign: 0x6b8f5c, style: 'food' },
    { id: 'store',   z: -20, sign: 0x4f9d6a, style: 'store' },
    { id: 'pharmacy',z: -31, sign: 0x9fb4bd, style: 'pharmacy' },
    { id: 'pawn',    z: -42, sign: 0xd7a648, style: 'pawn' }
  ];

  VR.scenes.town = {
    title: '小镇街区',
    subtitle: '整条街都在这儿 —— 店、摊子、人，还有你住的地方',
    spawn: { x: 0, z: 24.0, yaw: 0 },
    look: { bg: 0xcfe3f0, fog: 0xd8e9f4, fogNear: 48, fogFar: 165,
            amb: 0.80, hemi: 0.34, key: 0.42, fill: 0.18,
            sky: ['#5f9fd0', '#a9cfe9', '#e6f1f7'],
            nightBg: 0x121a26, nightFog: 0x151f2c,
            nightSky: ['#070d18', '#0e1826', '#1b2735'] },

    build: function (ctx) {
      var T = ctx.T;
      var M = ctx.M;
      var P = VR.props;
      var shoppers = [];

      /* ============================================================
         地面：一条南北向的主街，北头是站前广场，南头是出镇口
         ============================================================ */
      ctx.box(110, 0.4, 130, M.grass, 0, -0.2, -10);
      ctx.box(10, 0.06, 84, M.asphalt, 0, 0.02, -12);          /* 主街 z[-54,30] */
      ctx.box(18, 0.08, 9, M.concrete, 0, 0.04, 24);           /* 站前广场 */

      /* 人行道 */
      [-7.0, 7.0].forEach(function (sx) {
        ctx.box(4.0, 0.09, 84, M.concrete, sx, 0.045, -12);   /* x[5,9] */
      });
      /* 路面中线 */
      for (var lm = 0; lm < 30; lm++) {
        ctx.box(0.16, 0.02, 1.6, M.paper, 0, 0.03, -50 + lm * 2.6);
      }
      /* 斑马线 */
      for (var zx = 0; zx < 8; zx++) {
        ctx.box(0.55, 0.02, 4.2, M.paper, -3.85 + zx * 1.1, 0.03, 18.0);
        ctx.box(0.55, 0.02, 4.2, M.paper, -3.85 + zx * 1.1, 0.03, -6.0);
        ctx.box(0.55, 0.02, 4.2, M.paper, -3.85 + zx * 1.1, 0.03, -30.0);
      }

      /* ============================================================
         火车站（北头）
         ============================================================ */
      ctx.solid(16, 9.5, 10, M.concrete, 0, 4.75, 33);         /* 主体 z[28,38] */
      ctx.box(17, 0.8, 11, M.trim, 0, 9.9, 33);
      ctx.box(17, 0.4, 11, M.roof, 0, 10.5, 33);
      ctx.box(3.0, 3.4, 3.0, M.concrete, 6.0, 12.0, 33);       /* 钟楼 */
      ctx.box(1.5, 1.5, 0.12, M.paper, 6.0, 12.2, 31.45);
      ctx.box(0.10, 0.85, 0.06, M.dark, 6.0, 12.5, 31.38);
      /* 立面 */
      ctx.box(9.0, 4.6, 0.30, M.glass, 0, 2.9, 27.85);
      for (var mu = -4; mu <= 4; mu += 2) ctx.box(0.14, 4.6, 0.40, M.metal, mu, 2.9, 27.8);
      ctx.box(9.4, 0.35, 0.6, M.trim, 0, 5.45, 27.75);
      ctx.box(6.6, 1.3, 0.4, M.navy, 0, 6.5, 27.8);           /* 站名 */
      ctx.box(4.8, 0.42, 0.06, M.paper, 0, 6.6, 27.58);
      ctx.box(5.0, 0.75, 0.15, M.screen, 0, 4.8, 27.82);
      /* 雨棚 */
      ctx.box(13, 0.30, 4.4, M.trim, 0, 4.6, 26.2);
      [-5.6, 5.6].forEach(function (px) {
        [24.4, 28.0].forEach(function (pz) { ctx.box(0.30, 4.45, 0.30, M.metal, px, 2.22, pz); });
      });
      /* 出站门（玻璃门） */
      var stDoor = ctx.group(0, 0, 27.86, 0);
      ctx.part(stDoor, 4.4, 3.0, 0.10, ctx.mat(0xdff0f6, { transparent: true, opacity: 0.34 }), 0, 1.55, 0);
      ctx.part(stDoor, 0.12, 3.0, 0.14, M.metal, -2.2, 1.55, 0);
      ctx.part(stDoor, 0.12, 3.0, 0.14, M.metal, 2.2, 1.55, 0);
      ctx.part(stDoor, 0.10, 1.2, 0.12, M.metal, -1.1, 1.30, -0.08);
      ctx.part(stDoor, 0.10, 1.2, 0.12, M.metal, 1.1, 1.30, -0.08);
      ctx.scene.add(stDoor);
      ctx.hotspot(0, 26.6, 0.9, 0.13);
      ctx.interact('toStation', stDoor, new T.Vector3(0, 1.50, -0.10), function () {
        VR.goStation();
      });
      /* 门头牌 + 地面指引 —— 一眼就能看出回火车站的路 */
      ctx.box(5.2, 1.1, 0.16, ctx.M.signGreen, 0, 4.05, 27.66);
      ctx.decal(function (g2, W, H) {
        g2.clearRect(0, 0, W, H);
        g2.fillStyle = '#ffffff';
        g2.textAlign = 'center';
        g2.textBaseline = 'middle';
        /* 字号要跟着画布高度走 —— 写死像素会被裁成乱码 */
        g2.font = 'bold ' + Math.round(H * 0.42) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
        g2.fillText('进站口', W * 0.34, H * 0.36);
        g2.font = 'bold ' + Math.round(H * 0.20) + 'px Arial,sans-serif';
        g2.fillText('TO STATION', W * 0.34, H * 0.66);
        /* 往上的箭头（指北 = 回到火车站） */
        g2.beginPath();
        g2.fillStyle = '#ffffff';
        g2.moveTo(W * 0.80, H * 0.12);
        g2.lineTo(W * 0.93, H * 0.42);
        g2.lineTo(W * 0.845, H * 0.42);
        g2.lineTo(W * 0.845, H * 0.88);
        g2.lineTo(W * 0.755, H * 0.88);
        g2.lineTo(W * 0.755, H * 0.42);
        g2.lineTo(W * 0.67, H * 0.42);
        g2.closePath();
        g2.fill();
      }, 4.9, 0.95, 0, 4.05, 27.56, Math.PI, false);
      P.floorArrow(ctx, 0, 21.6, 0, 1.0, { size: 2.2 });
      P.floorDecal(ctx, function (g2, W, H) {
        g2.clearRect(0, 0, W, H);
        g2.fillStyle = 'rgba(30,120,74,0.88)';
        g2.beginPath();
        g2.moveTo(W * 0.08, H * 0.30);
        g2.lineTo(W * 0.92, H * 0.30);
        g2.lineTo(W * 0.92, H * 0.92);
        g2.lineTo(W * 0.08, H * 0.92);
        g2.closePath();
        g2.fill();
        g2.fillStyle = '#ffffff';
        g2.textAlign = 'center';
        g2.textBaseline = 'middle';
        g2.font = 'bold 104px "Microsoft YaHei","PingFang SC",sans-serif';
        g2.fillText('进站口', W * 0.5, H * 0.48);
        g2.font = 'bold 46px Arial,sans-serif';
        g2.fillText('TO STATION', W * 0.5, H * 0.73);
      }, 2.8, 2.8, 0, 24.0, Math.PI);

      /* ============================================================
         沿街店铺
         ============================================================ */
      function addShop(list, side) {
        for (var i = 0; i < list.length; i++) {
          (function (info) {
            var def = VR.SHOPS[info.id];
            var ry = side < 0 ? -Math.PI / 2 : Math.PI / 2;
            var gx = side < 0 ? -13 : 13;
            var front = P.shopfront(ctx, {
              x: gx, z: info.z, ry: ry, w: info.w || 10, d: 8,
              h: info.id === 'office' ? 9.5 : 7.5,
              sign: ctx.mat(info.sign), wall: M.brick, label: def.name,
              style: info.style
            });
            /* 记下店门的位置：从哪家店出来，就回到哪家店门口 */
            VR.game.shopDoors = VR.game.shopDoors || {};
            /* 门面在 gx - side*4（西边是 -8，东边是 +8）。
               出门要站到街上那一侧：再往街的方向走 0.9m */
            VR.game.shopDoors[info.id] = {
              x: gx - side * 5.5, z: info.z,               /* 站到门口的街上 */
              yaw: side < 0 ? -Math.PI / 2 : Math.PI / 2     /* 出门朝着街 */
            };
            /* 门可以按 —— 进去 */
            var key = 'door_' + info.id;
            ctx.hotspot(gx - side * 4.3, info.z, 0.75, 0.13);
            ctx.interact(key, front.door, front.focus, function () {
              VR.enterInterior(info.id);
            });
            VR.TIPS[key] = {
              title: def.name,
              body: '推门进去看看。店里的人可以聊天，也可以问他们这儿能不能打工。'
            };
          })(list[i]);
        }
      }
      addShop(WEST, -1);
      addShop(EAST, 1);

      /* ============================================================
         自家 —— 买了房子以后，这里就是你的门
         ============================================================ */
      var homeB = P.shopfront(ctx, {
        x: -13.0, z: 23.5, ry: -Math.PI / 2, w: 9, d: 8, h: 6.5,
        sign: ctx.mat(0x8a7286), wall: M.concrete, label: '自家', style: 'home'
      });
      ctx.hotspot(-8.7, 23.5, 0.75, 0.13);
      VR.game.shopDoors = VR.game.shopDoors || {};
      VR.game.shopDoors.home = { x: -7.5, z: 23.5, yaw: -Math.PI / 2 };
      ctx.interact('door_home', homeB.door, homeB.focus, function () {
        if (VR.game.house && VR.game.house.room) VR.tryEnterRoom(VR.game.house.room);
        else if (VR.game.house) VR.enterInterior('home');
        else {
          VR.engine.showBanner('这里是你自己的房子？', '还没买呢 —— 去银行问问房价');
          VR.engine.showTip('houseHint');
        }
      });
      VR.TIPS.door_home = {
        title: '自家',
        body: '有了自己的房子，门牌上会写你的名字。' +
              '房里有床（能睡觉跳过晚上）和箱子（东西多的时候存起来）。'
      };
      VR.TIPS.houseHint = {
        title: '还没有自己的房子',
        body: '去街上的银行问问。房子不便宜，但买了就永远归你，' +
              '家里有箱子，贵的首饰放进去比揣在身上安全。'
      };

      /* ============================================================
         街的尽头是银行 —— 这里就是这条街的终点，没有别的街区了
         ============================================================ */
      var bankB = P.shopfront(ctx, {
        x: 0, z: -54, ry: Math.PI, w: 18, d: 8, h: 8.5,
        sign: ctx.mat(0x33475b), wall: M.concrete, label: '银行', style: 'bank'
      });
      ctx.hotspot(0, -49.9, 0.85, 0.13);
      ctx.interact('door_bank', bankB.door, bankB.focus, function () {
        VR.enterInterior('bank');
      });
      VR.game.shopDoors = VR.game.shopDoors || {};
      VR.game.shopDoors.bank = { x: 0, z: -48.6, yaw: Math.PI };
      VR.TIPS.door_bank = {
        title: '银行',
        body: '这条街到这儿就到底了。银行能存钱（每天有利息）、取钱，也能买房。'
      };
      /* 街尽头的挡车桩 —— 让人知道这儿是终点 */
      [-2.6, 2.6].forEach(function (bx) {
        ctx.partCyl(ctx.group(bx, 0, -50.6, 0), 0.16, 0.20, 0.9, M.metal, 0, 0.45, 0, 12);
      });

      /* ============================================================
         街上：树、灯、长椅、垃圾桶、车
         ============================================================ */
      for (var tz = -46; tz < 20; tz += 6.5) {
        P.tree(ctx, { x: -5.6, z: tz, s: 0.95 });
        P.tree(ctx, { x: 5.6, z: tz, s: 0.9 });
      }
      for (var lz = -44; lz < 20; lz += 11) {
        P.lamp(ctx, { x: -7.4, z: lz });
        P.lamp(ctx, { x: 7.4, z: lz });
      }
      [[-6.3, 8], [6.3, -5], [-6.3, -16], [6.3, -27], [-6.3, -36]].forEach(function (b) {
        P.bench(ctx, { x: b[0], z: b[1], ry: b[0] < 0 ? Math.PI / 2 : -Math.PI / 2 });
      });
      P.bin(ctx, { x: -5.4, z: 16, m: M.binBlue });
      P.bin(ctx, { x: 5.4, z: -8, m: M.binGray });
      P.bin(ctx, { x: -5.4, z: -34, m: M.binGreen });
      P.mailbox(ctx, { x: 7.4, z: 26.5 });
      P.hydrant(ctx, { x: -7.2, z: -16 });
      P.manhole(ctx, { x: -3.2, z: 4 });
      P.manhole(ctx, { x: 3.4, z: -22 });
      P.trafficLight(ctx, { x: 6.2, z: 18.0, ry: -Math.PI / 2 });
      P.trafficLight(ctx, { x: -6.2, z: 18.0, ry: Math.PI / 2 });
      P.railing(ctx, { x: -7.4, z: -48.0, ry: 0, len: 6.0 });

      /* 停着的车 */
      P.car(ctx, { x: -4.2, z: -12.0, ry: Math.PI / 2, body: M.slate });
      P.car(ctx, { x: 4.2, z: -24.0, ry: Math.PI / 2, body: M.terracotta });
      P.car(ctx, { x: -4.2, z: -37.0, ry: Math.PI / 2, body: M.cloth2 });
      P.ebike(ctx, { x: 7.0, z: 12.0, ry: Math.PI });
      P.ebike(ctx, { x: -7.0, z: -30.0, ry: 0 });

      /* 水果摊 */
      P.stall(ctx, { x: 6.4, z: -13.8, ry: -Math.PI / 2, w: 2.8 });
      P.stall(ctx, { x: -6.4, z: 5.6, ry: Math.PI / 2, w: 2.8 });

      /* 公交站台（站前广场） */
      var bus = ctx.group(6.6, 0, 20.0, -Math.PI / 2);
      ctx.part(bus, 6.0, 0.12, 2.4, M.roof, 0, 2.5, 0);
      for (var bp = 0; bp < 4; bp++) ctx.part(bus, 0.09, 2.5, 0.09, M.metal, -2.7 + bp * 1.8, 1.25, 1.1);
      ctx.part(bus, 5.4, 0.06, 0.4, M.signGreen, 0, 2.75, 1.2);
      ctx.part(bus, 3.4, 0.5, 0.12, M.navy, 0, 2.2, -1.15);
      ctx.part(bus, 2.6, 0.12, 0.04, M.paper, 0, 2.25, -1.22);
      ctx.part(bus, 2.2, 0.08, 0.14, M.wood, 0, 0.55, -0.9);
      ctx.part(bus, 2.2, 0.08, 0.14, M.wood, 0, 0.55, 0.9);
      ctx.blockGroup(bus);
      ctx.hotspot(6.6, 18.0, 0.6, 0.13);
      ctx.interact('busStop', bus, new T.Vector3(0, 2.30, -1.42), function () {
        VR.engine.showTip('busStop');
      });

      /* 出租车候客区 */
      ctx.box(6.4, 0.02, 2.8, M.trim, -4.5, 0.03, 25.0);
      P.car(ctx, { x: -4.5, z: 25.0, ry: 0, body: M.caution });
      var taxiSign = ctx.group(-7.2, 0, 25.0, 0);
      ctx.part(taxiSign, 0.14, 2.4, 0.14, M.metal, 0, 1.2, 0);
      ctx.part(taxiSign, 1.1, 0.45, 0.10, M.caution, 0, 2.5, 0);
      ctx.part(taxiSign, 0.7, 0.11, 0.03, M.paper, -0.1, 2.55, 0.06);
      ctx.blockGroup(taxiSign);
      ctx.hotspot(-7.2, 24.4, 0.6, 0.13);
      ctx.interact('taxiStand', taxiSign, new T.Vector3(0, 2.5, 0.06), function () {
        VR.engine.showTip('taxiStand');
      });

      /* 公告栏 */
      var notice = ctx.group(-8.4, 0, 26.5, 0.3);
      ctx.part(notice, 0.08, 2.0, 0.08, M.metal, -0.95, 1.0, 0);
      ctx.part(notice, 0.08, 2.0, 0.08, M.metal, 0.95, 1.0, 0);
      ctx.part(notice, 2.1, 1.35, 0.09, M.wood, 0, 1.7, 0);
      ctx.part(notice, 1.9, 1.15, 0.03, M.paper, 0, 1.7, 0.055);
      ctx.part(notice, 1.3, 0.20, 0.02, M.navy, -0.2, 2.08, 0.085);
      ctx.part(notice, 0.65, 0.45, 0.02, M.led, 0.42, 1.52, 0.085);
      ctx.blockGroup(notice);
      ctx.hotspot(-8.4, 25.9, 0.5, 0.13);
      ctx.interact('communityTip', notice, new T.Vector3(0, 1.7, 0.09), function () {
        VR.engine.showTip('communityTip');
      });

      /* 地面指引：从广场一路指到街尽头的银行 */
      P.exitRoute(ctx, [[0, 21.0], [0, -12.0], [0, -40.0], [0, -47.0]], {
        mat: M.signGreen, width: 0.30, arrowEvery: 6.0, size: 1.8
      });
      P.floorExit(ctx, 0, -47.5, 0, -1, { w: 2.8, d: 2.8, label: '银行', sub: 'BANK' });

      /* ============================================================
         NPC —— 街上的人
         ============================================================ */
      /* 街上的人 —— 上班的时候，他们就是你的客人。
         每个人买不买不一样：有的看见货就掏钱，有的看一眼就摇头。 */
      var streetPeople = [];
      var REFUSE = [
        '这个我用不上。',
        '我家不缺这个。',
        '我得想想……算了吧。',
        '这个我不要，你找别人吧。',
        '便宜没好货，我不要。'
      ];
      function citizen(rec) {
        rec.buys = Math.random() < 0.55;
        rec.refuse = REFUSE[Math.floor(Math.random() * REFUSE.length)];
        return rec;
      }
      streetPeople.push(citizen(ctx.makePatrol({
        shirt: M.plum, pants: M.cloth2, hair: M.hair2, bag: M.binGreen, speed: 0.9,
        path: [[-4.0, 18.0], [-4.0, -30.0], [4.0, -30.0], [4.0, 18.0]]
      })));
      streetPeople.push(citizen(ctx.makePatrol({
        shirt: M.terracotta, pants: M.cloth2, hair: M.hair3, bag: M.teal, scale: 0.8, speed: 1.1,
        path: [[-2.0, 20.0], [-2.0, -8.0], [-4.0, -8.0], [-4.0, 20.0]]
      })));
      streetPeople.push(citizen(ctx.makePatrol({
        shirt: M.olive, pants: M.cloth2, hair: M.hair, bag: M.caution, speed: 0.85,
        path: [[4.0, 16.0], [4.0, -44.0], [-4.0, -44.0], [-4.0, 16.0]]
      })));
      streetPeople.push(citizen(ctx.makePatrol({
        shirt: M.sand, pants: M.cloth2, hair: M.hair2, speed: 0.55,
        path: [[6.0, 8.0], [6.0, -18.0], [-6.0, -18.0], [-6.0, 8.0]]
      })));
      /* 站着聊天的人 */
      streetPeople.push(citizen(ctx.makeStatic({ x: 6.6, z: 12.0, yaw: -1.4, shirt: M.cloth2, pants: M.cloth2, hair: M.hair })));
      streetPeople.push(citizen(ctx.makeStatic({ x: 5.9, z: 13.0, yaw: -1.0, shirt: M.olive, pants: M.cloth2, hair: M.hair2 })));
      streetPeople.push(citizen(ctx.makeStatic({ x: -6.6, z: -8.0, yaw: 1.3, shirt: M.cloth, pants: M.cloth2, hair: M.hair3 })));

      /* ============================================================
         猫和狗 —— 自己在街上溜达，你一靠近就躲
         （它们进不了店 —— 店是实心的）
         ============================================================ */
      function animal(kind, x, z, color, speed) {
        var g = (kind === 'cat')
          ? P.cat(ctx, { x: x, z: z, color: color })
          : P.dog(ctx, { x: x, z: z, color: color });
        return VR.engine.makeAnimal({ group: g, x: x, z: z, speed: speed || 1.0 });
      }
      animal('cat', -4.2, 8.0, 0xc9a37a, 1.1);
      animal('cat', 3.6, -3.0, 0x6b6b70, 1.2);
      animal('cat', -2.8, -26.0, 0xe0d0b8, 1.0);
      animal('dog', 4.4, -12.0, 0xa98456, 1.0);
      animal('dog', -3.4, -36.0, 0xd8d0c4, 0.9);

      /* 主动搭话的骗子 —— 走到你跟前就开口，不用你按 E */
      var scammer = ctx.makeApproach({
        x: 3.6, z: -14.0, yaw: 0,
        shirt: M.cloth, pants: M.cloth2, hair: M.hair2,
        speed: 1.4, stopAt: 1.7, maxFollow: 40,
        autoTalk: true, onTalk: function () { VR.scamTalk(); }
      });
      ctx.interact('scammer', scammer.n.group, new T.Vector3(0, 1.35, 0.2), function () {
        VR.scamTalk();
      });
      VR.TIPS.scammer = {
        title: '陌生男人',
        body: '这种人自己凑上来搭话、还要你掏钱的 —— 十有八九有目的。' +
              '不认识的人给的东西、让的便宜，别要。'
      };
      /* 水果摊主 */
      streetPeople.push(citizen(ctx.makeStatic({ x: 6.4, z: -9.6, yaw: -Math.PI / 2, shirt: M.sand, pants: M.cloth2, hair: M.hair2 })));
      /* 公交站等车的人 */
      streetPeople.push(citizen(ctx.makeStatic({ x: 7.4, z: 22.5, yaw: Math.PI, shirt: M.slate, pants: M.cloth2, hair: M.hair3 })));
      streetPeople.push(citizen(ctx.makeStatic({ x: 7.4, z: 24.0, yaw: Math.PI, shirt: M.terracotta, pants: M.cloth2, hair: M.hair2, scale: 0.92 })));

      /* 保安 —— 银行和珠宝店这种地方必须有 */
      var guardSeq = 0;
      function guard(x, z, yaw, look) {
        guardSeq++;
        var g = ctx.makeStatic({
          x: x, z: z, yaw: yaw,
          shirt: M.navy, pants: M.navyLt, hair: M.hair3,
          cap: M.navy, badge: true, belt: M.screen
        });
        ctx.hotspot(x, z, 0.6, 0.13);
        ctx.interact('guard_' + (look || 'x') + '_' + guardSeq, g.n.group, new T.Vector3(0, 1.40, 0.18), function () {
          VR.engine.showTip('guardTip');
        });
        return g;
      }
      guard(-8.4, -47.0, Math.PI / 2, 'bank');          /* 银行门口 */
      guard(8.4, -47.0, -Math.PI / 2, 'bank');
      guard(-5.8, 16.2, Math.PI / 2, 'jewel');           /* 珠宝店门口（别挡着门） */
      VR.TIPS.guardTip = {
        title: '保安',
        body: '银行、珠宝店这种地方一定有保安。' +
              '进不去、觉得不对劲的时候，找穿制服的人 —— ' +
              '他们能带你进去，也能替你打电话。'
      };

      /* 会进店的人 —— 走到门口就进去待一会儿再出来 */
      function shopper(x, z, doorX, doorZ, shirt, hair, speed) {
        var rec = citizen(ctx.makePatrol({
          shirt: shirt, pants: M.cloth2, hair: hair, speed: speed || 0.8,
          path: [[x, z], [doorX, doorZ], [x, z]]
        }));
        shoppers.push({ rec: rec, door: { x: doorX, z: doorZ }, until: 0, inside: false, wait: 6 + Math.random() * 8 });
        streetPeople.push(rec);
      }
      shopper(4.0, 14.0, 7.6, 13.0, M.cloth, M.hair, 0.95);
      shopper(-4.0, 4.0, -7.6, 2.0, M.plum, M.hair2, 0.85);
      shopper(3.0, -18.0, 7.6, -20.0, M.olive, M.hair3, 0.95);
      /* 去银行和珠宝店的人 */
      shopper(2.0, -40.0, 0, -49.6, M.slate, M.hair2, 0.8);
      shopper(-2.0, -44.0, 0, -49.6, M.terracotta, M.hair, 0.75);
      shopper(2.0, 16.0, -7.6, 13.0, M.binGreen, M.hair3, 0.85);
      /* 更多人进进出出 —— 酒店、公寓也有人在进 */
      shopper(-2.0, -18.0, -7.6, -20.0, M.slate, M.hair2, 0.75);
      shopper(2.0, -28.0, 7.6, -31.0, M.caution, M.hair, 0.7);
      shopper(-3.0, 4.0, 7.6, 2.0, M.terracotta, M.hair3, 0.8);
      shopper(3.0, -6.0, -7.6, -9.0, M.olive, M.hair2, 0.75);
      shopper(-1.5, -38.0, 7.6, -42.0, M.plum, M.hair, 0.7);

      /* 街上的人都能问"买不买" —— 上班时卖货，没上班就聊两句。
         放在最后注册，因为上面还有店员、摊主、进出店的人要加进来。 */
      for (var sp = 0; sp < streetPeople.length; sp++) {
        (function (rec, idx) {
          ctx.interact('sellNpc_' + idx, rec.n.group, new T.Vector3(0, 1.35, 0.2), function () {
            VR.economy.openSellTo(rec);
          });
          VR.TIPS['sellNpc_' + idx] = {
            title: '街上的路人',
            body: '上班的时候，问问他买不买你手里的货。' +
                  '有人买、有人不要 —— 卖不完是要扣钱的。'
          };
        })(streetPeople[sp], sp);
      }

      /* 危险区提示 NPC —— 路口 */
      var roadNpc = ctx.makeApproach({
        x: 5.4, z: 17.0, yaw: -1.4,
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

      /* 街坊邻居 */
      var neighbour = ctx.makeApproach({
        x: -6.4, z: 8.0, yaw: 1.0,
        shirt: M.navyLt, pants: M.cloth2, hair: M.hair2,
        speed: 0.7, stopAt: 1.7
      });
      ctx.interact('neighbour', neighbour.n.group, new T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.showTip('neighbour');
        VR.engine.sendHome(neighbour);
      });

      /* 饥饿提醒 */
      var foodNpc = ctx.makeApproach({
        x: 4.0, z: -10.0, yaw: 2.0,
        shirt: M.terracotta, pants: M.cloth2, hair: M.hair,
        speed: 0.7, stopAt: 1.7
      });
      ctx.interact('foodTip', foodNpc.n.group, new T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.warn('饿了', '一天至少要吃两顿饭', 'foodTip');
        VR.engine.sendHome(foodNpc);
      });
      VR.TIPS.foodTip = {
        title: '吃饭的提醒',
        body: '人一天至少要吃两顿饭。街上到处都有餐馆、面馆和水果店，' +
              '别饿过头了才想起来找吃的 —— ' +
              '饿得发晕的时候，判断力会变差，更容易上当。'
      };

      VR.TIPS.communityTip = {
        title: '街区公告栏',
        body: '街上的店都在这儿：银行、珠宝店、古玩店、面馆、旅店、公寓、公司……' +
              '缺钱可以问店里的人能不能打工；有东西可以卖给店家；' +
              '银行还能买房。' +
              '出门在外，先看清周围有没有穿制服的人。'
      };
      VR.TIPS.busStop = {
        title: '公交站台',
        body: '等车要站在站台上、有灯有人的地方，不要站在车道边。' +
              '上车前看清车上的路线牌，坐过站比走错门还麻烦。'
      };
      VR.TIPS.taxiStand = {
        title: '出租车候客区',
        body: '正规出租车停靠区有明显的划线和站牌。' +
              '上车前看清车牌和计价器，陌生人主动说"我送你"的时候，' +
              '先看是不是正规的车。'
      };

      /* 边界 */
      ctx.setBounds({ minX: -18.0, maxX: 18.0, minZ: -52.0, maxZ: 28.0 });

      VR.game.shoppers = shoppers;
    },

    update: function (dt, now) {
      /* 会进店的人：走到门口就进去待一会儿 */
      var list = VR.game.shoppers;
      if (!list) return;
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        var g = s.rec.n.group;
        var d = Math.hypot(g.position.x - s.door.x, g.position.z - s.door.z);
        if (!s.inside && d < 1.4) {
          s.inside = true; s.until = now + s.wait * 1000;
          g.visible = false;
        } else if (s.inside && now > s.until) {
          s.inside = false;
          g.visible = true;
        }
      }
    }
  };

})(window.VR = window.VR || {});
