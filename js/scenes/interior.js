/* ================================================================
   场景：室内
   三种布局：
     · shop / bank —— 店的内部：柜台、货架、老板
     · hall        —— 公寓 / 旅店的楼层走廊：电梯 + 房门
     · room        —— 一间房：床（只有晚上能睡）+ 柜子（这个房间的储物箱）
     · house       —— 自己家：床、桌子、一排箱子
   ================================================================ */
(function (VR) {
  'use strict';

  VR.scenes = VR.scenes || {};

  VR.scenes.interior = {
    title: '室内',
    subtitle: '',
    spawn: { x: 0, z: 5.2, yaw: 0 },
    look: { bg: 0xdedbd2, fog: 0xdedbd2, fogNear: 26, fogFar: 52,
            amb: 0.46, hemi: 0.22, key: 0.38, fill: 0.12,
            nightBg: 0x1a1d22, nightFog: 0x1a1d22 },

    build: function (ctx) {
      var T = ctx.T;
      var M = ctx.M;
      var P = VR.props;

      var id = VR.game.interiorId || 'store';
      var def = VR.SHOPS[id] || { name: '小店', kind: 'shop', owner: '老板', items: [], wall: 0xd8d4c8 };
      var kind = def.kind || 'shop';

      VR.game.interior = id;
      VR.game.doorLocked = false;

      /* 门厅横幅用店铺名字 */
      VR.scenes.interior.title = def.name;
      VR.scenes.interior.subtitle =
        kind === 'room' ? '这是你的房间 —— 床、柜子，还有一扇能锁的门' :
        kind === 'hall' ? '电梯在两头，房间在两边 —— 门牌号对上才能开' :
        kind === 'house' ? '回家了 —— 东西可以放进箱子' :
        kind === 'bank' ? '银行不偷东西，但你自己要看好钱包' :
        '可以买东西，也可以问问能不能在这儿打工';

      /* 手里拿着某间房的钥匙时，进室内就是进那间房 */
      if (VR.game.roomId) { buildRoom(ctx); return; }
      if (kind === 'hall') { buildHall(ctx, id, def); return; }
      if (kind === 'room') { buildRoom(ctx); return; }
      if (kind === 'house') { buildHouse(ctx); return; }
      buildShop(ctx, id, def);
    },

    update: function (dt, now) {
      /* 店里老板偶尔动一动，别像木头人 */
      var o = VR.game.ownerNpc;
      if (o && o.n) o.n.head.rotation.y = Math.sin(now * 0.0007) * 0.35;
    }
  };

  /* ================================================================
     内饰零件
     ================================================================ */
  function vase(ctx, x, y, z, col) {
    ctx.partCyl(ctx.group(x, y, z, 0), 0.11, 0.15, 0.34, ctx.mat(col || 0xd8d0c0), 0, 0.17, 0, 12);
  }
  function flowers(ctx, x, y, z) {
    ctx.partCyl(ctx.group(x, y, z, 0), 0.035, 0.035, 0.42, ctx.M.leafDeep, 0, 0.21, 0, 6);
    [[0.09, 0.44, 0.02], [-0.07, 0.48, -0.03], [0.02, 0.40, 0.09]].forEach(function (f, i) {
      ctx.partSph(ctx.group(x, y, z, 0), 0.055, ctx.mat([0xc0567a, 0xd8a13c, 0xe8dccb][i]), f[0], f[1], f[2]);
    });
  }
  function plant(ctx, x, z, big) {
    var g = ctx.group(x, 0, z, 0);
    ctx.part(g, 0.44, 0.44, 0.44, ctx.M.terracotta, 0, 0.22, 0);
    ctx.partSph(g, 0.36, ctx.M.leafDeep, 0, 0.66, 0);
    ctx.partSph(g, 0.24, ctx.M.leafWarm, 0.16, 0.84, 0.08);
    ctx.partSph(g, 0.20, ctx.M.leafDeep, -0.16, 0.76, -0.06);
    if (big) ctx.partSph(g, 0.30, ctx.M.leafWarm, 0, 1.02, 0);
    ctx.blockGroup(g);
  }
  function painting(ctx, x, y, z, ry, w, h) {
    var g = ctx.group(x, 0, z, ry);
    ctx.part(g, w + 0.16, h + 0.16, 0.06, ctx.M.wood, 0, y, 0);
    ctx.part(g, w, h, 0.04, ctx.M.paper, 0, y, -0.05);
    /* 画面上几笔颜色 */
    ctx.part(g, w * 0.55, h * 0.4, 0.02, ctx.mat(0x8fa8bd), -w * 0.14, y + h * 0.1, -0.08);
    ctx.part(g, w * 0.3, h * 0.22, 0.02, ctx.mat(0xb0a47c), w * 0.22, y - h * 0.18, -0.08);
    ctx.part(g, w * 0.16, h * 0.16, 0.02, ctx.mat(0xc0705c), -w * 0.3, y - h * 0.2, -0.08);
  }
  function chandelier(ctx, x, y, z, arms) {
    var g = ctx.group(x, y, z, 0);
    ctx.partCyl(g, 0.03, 0.03, 0.7, ctx.M.metal, 0, 0.35, 0, 6);       /* 吊杆 */
    ctx.partCyl(g, 0.16, 0.22, 0.12, ctx.M.metal, 0, -0.04, 0, 12);       /* 底盘 */
    for (var i = 0; i < (arms || 6); i++) {
      var a = i / (arms || 6) * Math.PI * 2;
      var ax = Math.cos(a) * 0.55, az = Math.sin(a) * 0.55;
      ctx.part(g, 0.05, 0.05, 0.55, ctx.M.metal, ax * 0.55, 0.1, az * 0.55);
      ctx.partCyl(g, 0.09, 0.13, 0.22, ctx.M.lamp, ax, 0.0, az, 10);
      ctx.partSph(g, 0.07, ctx.M.lamp, ax, 0.15, az);
    }
    ctx.scene.add(g);
    return g;
  }
  function rug(ctx, x, z, w, d, col) {
    ctx.box(w, 0.03, d, ctx.mat(col || 0x8a5a4a), x, 0.02, z);
    ctx.box(w - 0.5, 0.01, d - 0.5, ctx.mat(col || 0x8a5a4a), x, 0.04, z);
  }

  /* ================================================================
     走廊（公寓 / 旅店）
     ================================================================ */
  function buildHall(ctx, id, def) {
    var T = ctx.T;
    var M = ctx.M;
    var P = VR.props;
    var H = 4.0;
    var floor = VR.game.interiorFloor || 1;

    /* 走廊 */
    ctx.box(9, 0.3, 32, ctx.mat(0xb9b3a4), 0, -0.15, 2);
    ctx.box(0.3, 4.0, 32, M.wallIn, -4.5, 2.0, 2);
    ctx.box(0.3, 4.0, 32, M.wallIn, 4.5, 2.0, 2);
    ctx.box(9, 4.0, 0.3, M.wallIn, 0, 2.0, 17.8);
    ctx.box(9, 4.0, 0.3, M.wallIn, 0, 2.0, -13.8);
    ctx.box(9, 0.3, 32, M.ceil, 0, 4.0, 2);
    ctx.box(0.06, 0.20, 32, M.trim, -4.3, 0.10, 2);
    ctx.box(0.06, 0.20, 32, M.trim, 4.3, 0.10, 2);
    ctx.box(4.0, 0.03, 30, ctx.mat(0x8a6a4a), 0, 0.02, 2);
    for (var cl = 0; cl < 5; cl++) {
      ctx.box(1.4, 0.10, 0.5, M.lamp, 0, 3.80, -9 + cl * 6);
    }
    /* 墙上的楼层号 */
    ctx.box(1.1, 0.4, 0.08, M.navy, 0, 3.2, 17.6);
    ctx.decal(function (g2, W2, H2) {
      g2.clearRect(0, 0, W2, H2);
      g2.fillStyle = '#ffffff';
      g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.font = 'bold ' + Math.round(H2 * 0.6) + 'px Arial,sans-serif';
      g2.fillText(floor + 'F', W2 / 2, H2 / 2);
    }, 1.0, 0.36, 0, 3.2, 17.52, Math.PI, false);

    /* 电梯（走廊尽头） */
    var lift = ctx.group(0, 0, 17.4, 0);
    ctx.part(lift, 3.4, 2.9, 0.20, M.metal, 0, 1.45, 0);
    ctx.part(lift, 0.12, 2.9, 0.24, M.dark, 0, 1.45, -0.08);
    ctx.part(lift, 3.0, 0.16, 0.26, M.trim, 0, 2.95, -0.06);
    ctx.part(lift, 1.4, 0.5, 0.10, M.screen, 0, 3.35, 0.02);
    ctx.scene.add(lift);

    /* 呼叫按钮（侧墙上，一进门就能看见） */
    var panel = ctx.group(4.25, 0, 12.0, -Math.PI / 2);
    ctx.part(panel, 0.42, 0.60, 0.14, M.trim, 0, 1.35, 0);
    ctx.part(panel, 0.26, 0.22, 0.06, M.dark, 0, 1.48, -0.08);
    ctx.part(panel, 0.14, 0.14, 0.06, M.led, 0, 1.22, -0.08);
    ctx.part(panel, 0.34, 0.10, 0.05, M.paper, 0, 1.02, -0.08);
    ctx.scene.add(panel);
    ctx.hotspot(3.6, 12.0, 0.6, 0.13);
    ctx.interact('lift', panel, new T.Vector3(0, 1.35, -0.10), function () {
      VR.chooseFloor(id);
    });
    VR.TIPS.lift = {
      title: '电梯',
      body: '按楼层按钮上楼下楼。' +
            '你的房间在某一层 —— 到了那层，走廊上按门牌号找门，' +
            '用钥匙开门。'
    };
    /* 地面上的电梯指引 */
    P.floorDecal(ctx, function (g2, W2, H2) {
      g2.clearRect(0, 0, W2, H2);
      g2.fillStyle = 'rgba(30,120,74,0.85)';
      g2.fillRect(0, 0, W2, H2);
      g2.fillStyle = '#ffffff';
      g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.font = 'bold ' + Math.round(H2 * 0.34) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
      g2.fillText('电梯', W2 / 2, H2 * 0.40);
      g2.font = 'bold ' + Math.round(H2 * 0.20) + 'px Arial,sans-serif';
      g2.fillText('LIFT', W2 / 2, H2 * 0.70);
    }, 2.2, 2.2, 2.6, 12.0, Math.PI);

    /* 出街的门 —— 没有这扇门，进公寓就出不来了 */
    var exitG = ctx.group(4.32, 0, 10.5, -Math.PI / 2);
    ctx.part(exitG, 1.6, 2.6, 0.16, M.wood, 0, 1.3, 0);
    ctx.part(exitG, 1.8, 0.18, 0.26, M.trim, 0, 2.68, 0);
    ctx.part(exitG, 0.14, 0.14, 0.10, M.metal, -0.58, 1.20, -0.10);
    ctx.part(exitG, 1.1, 0.42, 0.10, M.signGreen, 0, 2.95, -0.10);
    ctx.part(exitG, 0.75, 0.12, 0.03, M.paper, -0.05, 2.98, -0.16);
    ctx.scene.add(exitG);
    ctx.hotspot(3.7, 10.5, 0.6, 0.13);
    ctx.interact('leaveHall', exitG, new T.Vector3(0, 1.30, -0.12), function () {
      VR.leaveInterior();
    });
    VR.TIPS.leaveHall = {
      title: '出口',
      body: '这扇门通到街上。' +
            '出门之前记一下自己从哪家店进来的 —— 免得找不着回去的路。'
    };

    /* 墙上的出口指示牌 —— 一眼就看得见 */
    ctx.box(1.9, 0.8, 0.08, M.signGreen, 4.28, 2.55, 8.6);
    ctx.decal(function (g2, W2, H2) {
      g2.clearRect(0, 0, W2, H2);
      g2.fillStyle = '#ffffff';
      g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.font = 'bold ' + Math.round(H2 * 0.46) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
      g2.fillText('出口', W2 * 0.40, H2 * 0.5);
      g2.font = 'bold ' + Math.round(H2 * 0.24) + 'px Arial,sans-serif';
      g2.fillText('EXIT', W2 * 0.40, H2 * 0.82);
      /* 箭头 */
      g2.beginPath();
      g2.moveTo(W2 * 0.88, H2 * 0.5);
      g2.lineTo(W2 * 0.66, H2 * 0.18);
      g2.lineTo(W2 * 0.66, H2 * 0.36);
      g2.lineTo(W2 * 0.52, H2 * 0.36);
      g2.lineTo(W2 * 0.52, H2 * 0.64);
      g2.lineTo(W2 * 0.66, H2 * 0.64);
      g2.lineTo(W2 * 0.66, H2 * 0.82);
      g2.closePath();
      g2.fill();
    }, 1.8, 0.74, 4.26, 2.55, 8.6, -Math.PI / 2, false, null, true);
    /* 地上也画一路箭头指着出口 */
    P.floorArrow(ctx, 3.0, 8.0, 1.0, 0.55, { size: 1.4 });
    P.floorArrow(ctx, 3.0, 5.2, 1.0, 0.55, { size: 1.4 });
    P.floorArrow(ctx, 3.0, 2.4, 1.0, 0.55, { size: 1.4 });

    /* 走廊的吊灯 + 装饰 */
    chandelier(ctx, 0, H - 0.05, 6.0, 6);
    chandelier(ctx, 0, H - 0.05, -6.0, 6);
    rug(ctx, 0, 6.0, 4.0, 8.0, 0x7a5a46);
    plant(ctx, -3.4, 13.0, true);
    plant(ctx, 3.4, -10.0, true);
    /* 墙上的钟 */
    var clockG = ctx.group(-4.28, 0, 3.0, Math.PI / 2);
    ctx.part(clockG, 0.62, 0.62, 0.08, M.wood, 0, 2.7, 0);
    ctx.part(clockG, 0.5, 0.5, 0.05, M.paper, 0, 2.7, -0.05);
    ctx.part(clockG, 0.05, 0.3, 0.04, M.dark, 0, 2.78, -0.09);
    ctx.part(clockG, 0.24, 0.05, 0.04, M.dark, 0.1, 2.7, -0.09);
    /* 消防栓 + 公告栏 */
    ctx.box(0.34, 0.7, 0.26, M.fire, -4.22, 1.1, -2.0);
    var bbG = ctx.group(-4.24, 0, -6.0, Math.PI / 2);
    ctx.part(bbG, 1.6, 1.1, 0.08, M.wood, 0, 2.0, 0);
    ctx.part(bbG, 1.4, 0.9, 0.04, M.paper, 0, 2.0, -0.06);
    ctx.part(bbG, 1.0, 0.16, 0.03, M.navy, -0.1, 2.3, -0.09);
    /* 走廊尽头的沙发 */
    var sofa = ctx.group(3.4, 0, 13.2, -Math.PI / 2);
    ctx.part(sofa, 2.2, 0.42, 0.9, M.cloth2, 0, 0.21, 0);
    ctx.part(sofa, 2.2, 0.7, 0.22, M.cloth2, 0, 0.55, 0.36);
    ctx.part(sofa, 0.2, 0.5, 0.9, M.cloth2, -1.0, 0.45, 0);
    ctx.part(sofa, 0.2, 0.5, 0.9, M.cloth2, 1.0, 0.45, 0);
    ctx.blockGroup(sofa);

    /* 这一层的房间：左右各一间 */
    var ids = Object.keys(VR.ROOMS).filter(function (rid) {
      var rm = VR.ROOMS[rid];
      return rm.building === id && rm.floor === floor;
    });
    for (var ri = 0; ri < ids.length; ri++) {
      (function (rid) {
        var rm = VR.ROOMS[rid];
        var left = (ri % 2 === 0);
        var dx = left ? -4.32 : 4.32;
        var dz = left ? 6.0 : -3.0;
        var dg = ctx.group(dx, 0, dz, left ? Math.PI / 2 : -Math.PI / 2);
        ctx.part(dg, 1.5, 2.5, 0.16, M.wood, 0, 1.25, 0);
        ctx.part(dg, 1.7, 0.16, 0.24, M.trim, 0, 2.58, 0);
        ctx.part(dg, 0.62, 0.28, 0.05, M.metal, 0, 1.90, -0.09);
        ctx.part(dg, 0.14, 0.14, 0.10, M.metal, -0.55, 1.15, -0.11);
        ctx.scene.add(dg);
        /* 门牌号 */
        ctx.decal(function (g2, W2, H2) {
          g2.clearRect(0, 0, W2, H2);
          g2.fillStyle = '#333333';
          g2.textAlign = 'center'; g2.textBaseline = 'middle';
          g2.font = 'bold ' + Math.round(H2 * 0.62) + 'px Arial,sans-serif';
          g2.fillText(rid, W2 / 2, H2 / 2);
        }, 0.56, 0.24, 0, 1.90, -0.12, Math.PI, false, dg);
        ctx.hotspot(dx + (left ? 0.75 : -0.75), dz, 0.6, 0.13);
        ctx.interact('room_' + rid, dg, new T.Vector3(0, 1.35, -0.13), function () {
          VR.tryEnterRoom(rid);
        });
        VR.TIPS['room_' + rid] = {
          title: rm.name + ' 房间',
          body: '一把钥匙对应一间房。' +
                '用 ' + rm.name + ' 的钥匙开门，屋里有床和柜子。'
        };
      })(ids[ri]);
    }

    /* 前台 / 管理员 */
    if (id === 'hotel' || id === 'flat') {
      ctx.box(3.4, 1.05, 1.0, M.desk, 0, 0.52, 14.0);
      ctx.box(3.6, 0.10, 1.15, M.trim, 0, 1.08, 14.0);
      var clerk = ctx.makeStatic({
        x: 0, z: 15.4, yaw: Math.PI,
        shirt: id === 'hotel' ? M.navyLt : M.olive,
        pants: M.cloth2, hair: M.hair
      });
      ctx.hotspot(0, 15.4, 0.6, 0.13);
      ctx.interact('shopOwner', clerk.n.group, new T.Vector3(0, 1.35, 0.2), function () {
        VR.talkToOwner(id);
      });
    }

    ctx.setBounds({ minX: -4.2, maxX: 4.2, minZ: -13.0, maxZ: 17.2 });
    VR.scenes.interior.spawn = { x: 0, z: 11.0, yaw: 0 };
  }

  /* ================================================================
     一间房：床（只有晚上能睡）+ 柜子（这个房间的储物箱）
     ================================================================ */
  function buildRoom(ctx) {
    var T = ctx.T;
    var M = ctx.M;
    var P = VR.props;
    var room = VR.game.roomId ? VR.ROOMS[VR.game.roomId] : null;
    if (!room) { VR.scenes.interior.spawn = { x: 0, z: 5.2, yaw: 0 }; return; }
    VR.game.roomId = room.name;
    VR.inventory.setStoreCap(room.slots);

    ctx.box(9, 0.3, 9, ctx.mat(0xb9b3a4), 0, -0.15, 0);
    ctx.box(0.3, 4.0, 9, M.wallIn, -4.5, 2.0, 0);
    ctx.box(0.3, 4.0, 9, M.wallIn, 4.5, 2.0, 0);
    ctx.box(9, 4.0, 0.3, M.wallIn, 0, 2.0, 4.5);
    ctx.box(9, 4.0, 0.3, M.wallIn, 0, 2.0, -4.5);
    ctx.box(9, 0.3, 9, M.ceil, 0, 4.0, 0);
    ctx.box(0.06, 0.20, 9, M.trim, -4.3, 0.10, 0);
    ctx.box(0.06, 0.20, 9, M.trim, 4.3, 0.10, 0);
    ctx.box(1.6, 0.10, 0.5, M.lamp, 0, 3.80, 0);
    /* 窗 */
    ctx.box(2.4, 1.4, 0.10, M.window2, 0, 2.3, -4.35);
    ctx.box(2.6, 0.14, 0.24, M.trim, 0, 1.55, -4.3);

    /* 门（回走廊） */
    var rdoor = ctx.group(0, 0, 4.3, 0);
    ctx.part(rdoor, 1.5, 2.5, 0.16, M.wood, 0, 1.25, 0);
    ctx.part(rdoor, 1.7, 0.16, 0.24, M.trim, 0, 2.58, 0);
    ctx.part(rdoor, 0.14, 0.14, 0.10, M.metal, -0.55, 1.15, -0.11);
    ctx.scene.add(rdoor);
    ctx.hotspot(0, 3.8, 0.6, 0.13);
    ctx.interact('leaveRoom', rdoor, new T.Vector3(0, 1.35, -0.13), function () {
      VR.leaveRoom();
    });

    /* 门锁 —— 晚上小偷进不来 */
    var rlock = ctx.group(1.2, 0, 4.3, 0);
    ctx.part(rlock, 0.36, 0.44, 0.12, M.trim, 0, 1.35, -0.06);
    ctx.part(rlock, 0.20, 0.10, 0.05, M.dark, 0, 1.35, -0.13);
    ctx.scene.add(rlock);
    ctx.hotspot(1.2, 3.8, 0.5, 0.13);
    ctx.interact('doorLock', rlock, new T.Vector3(0, 1.35, -0.13), function () {
      VR.game.doorLocked = !VR.game.doorLocked;
      VR.engine.showBanner(VR.game.doorLocked ? '门锁上了' : '门开了',
        VR.game.doorLocked ? '晚上小偷进不来' : '门开着，小偷能进来');
    });

    /* 床 —— 只有晚上才能躺下睡 */
    var rbed = P.bed(ctx, { x: -2.7, z: -2.2, ry: Math.PI / 2 });
    ctx.hotspot(-2.7, -2.2, 0.8, 0.13);
    ctx.interact('bed', rbed, new T.Vector3(0, 0.6, 0), function () { VR.sleepHere('room'); });
    ctx.box(0.9, 0.10, 0.5, M.lamp, -2.7, 3.2, -2.2);

    /* 柜子 —— 这个房间的储物箱 */
    var ward = ctx.group(3.0, 0, -2.2, 0);
    ctx.part(ward, 1.5, 2.3, 0.75, M.wood, 0, 1.15, 0);
    ctx.part(ward, 0.72, 2.1, 0.06, M.trim, -0.36, 1.15, -0.40);
    ctx.part(ward, 0.72, 2.1, 0.06, M.trim, 0.36, 1.15, -0.40);
    ctx.part(ward, 0.06, 0.06, 0.08, M.metal, 0, 1.15, -0.45);
    ctx.blockGroup(ward);
    ctx.hotspot(3.0, -2.9, 0.6, 0.13);
    ctx.interact('wardrobe', ward, new T.Vector3(0, 1.15, -0.45), function () {
      VR.economy.openStore();
    });
    VR.TIPS.wardrobe = {
      title: room.name + ' 的柜子',
      body: '这个房间的储物箱，有 ' + room.slots + ' 个格子。' +
            '东西放进去，小偷偷不走。'
    };

    /* 地毯、床头柜和台灯、窗帘、墙上的画 */
    rug(ctx, 0, 0.6, 4.6, 3.4, 0x8a6a52);
    var night = ctx.group(-1.0, 0, -3.4, 0);
    ctx.part(night, 0.7, 0.55, 0.6, M.wood, 0, 0.28, 0);
    ctx.part(night, 0.12, 0.34, 0.12, M.metal, 0, 0.7, 0);
    ctx.partCyl(night, 0.22, 0.16, 0.26, M.lamp, 0, 0.92, 0, 12);
    ctx.blockGroup(night);
    ctx.box(2.7, 1.7, 0.12, ctx.mat(0xb08fc0), 0, 2.2, -4.4);
    ctx.box(2.4, 1.5, 0.08, ctx.mat(0xd8c8b8), -1.35, 2.2, -4.32);
    ctx.box(2.4, 1.5, 0.08, ctx.mat(0xd8c8b8), 1.35, 2.2, -4.32);
    painting(ctx, 4.3, 2.3, -1.0, -Math.PI / 2, 1.0, 0.8);
    plant(ctx, 3.6, 3.2, false);

    /* 门牌 */
    ctx.box(0.66, 0.30, 0.05, M.metal, -1.5, 2.5, 4.32);
    ctx.decal(function (g2, W2, H2) {
      g2.clearRect(0, 0, W2, H2);
      g2.fillStyle = '#333333';
      g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.font = 'bold ' + Math.round(H2 * 0.62) + 'px Arial,sans-serif';
      g2.fillText(room.name, W2 / 2, H2 / 2);
    }, 0.60, 0.26, -1.5, 2.5, 4.28, Math.PI, false);

    ctx.setBounds({ minX: -4.2, maxX: 4.2, minZ: -4.2, maxZ: 4.2 });
    VR.scenes.interior.spawn = { x: 0, z: 2.6, yaw: 0 };
  }

  /* ================================================================
     自己的家：床、桌子、一排箱子
     ================================================================ */
  function buildHouse(ctx) {
    var T = ctx.T;
    var M = ctx.M;
    var P = VR.props;
    var caps = VR.inventory.storeCap() || 5;

    ctx.box(22, 0.3, 18, ctx.mat(0xb9b3a4), 0, -0.15, 0);
    ctx.box(0.3, 4.0, 18, M.wallIn, -11, 2.0, 0);
    ctx.box(0.3, 4.0, 18, M.wallIn, 11, 2.0, 0);
    ctx.box(22, 4.0, 0.3, M.wallIn, 0, 2.0, 9);
    ctx.box(22, 4.0, 0.3, M.wallIn, 0, 2.0, -9);
    ctx.box(22, 0.3, 18, M.ceil, 0, 4.0, 0);
    ctx.box(3.4, 0.03, 2.2, ctx.mat(0x8a7286), 0, 0.02, 6.5);
    for (var cl = 0; cl < 3; cl++) ctx.box(2.4, 0.10, 0.5, M.lamp, 0, 3.80, -5 + cl * 5);

    /* 箱子靠北墙两排 */
    for (var c = 0; c < caps; c++) {
      var cx = -9.0 + (c % 10) * 2.0;
      var cz = -7.4 + Math.floor(c / 10) * 1.9;
      var chest = ctx.group(cx, 0, cz, 0);
      ctx.part(chest, 1.7, 0.85, 0.95, M.wood, 0, 0.42, 0);
      ctx.part(chest, 1.8, 0.12, 1.05, M.trim, 0, 0.90, 0);
      ctx.part(chest, 0.26, 0.20, 0.08, M.metal, 0, 0.70, -0.50);
      ctx.part(chest, 1.2, 0.06, 0.04, M.paper, 0, 0.62, -0.49);
      ctx.blockGroup(chest);
      ctx.hotspot(cx, cz - 0.9, 0.55, 0.13);
      var ck = 'chest_' + c;
      ctx.interact(ck, chest, new T.Vector3(0, 0.70, -0.52), function () {
        VR.economy.openStore();
      });
      VR.TIPS[ck] = {
        title: '箱子',
        body: '家里的箱子。放进去的东西不会被偷 —— 越贵的首饰越该锁起来。'
      };
    }

    /* 床 + 桌子 */
    var bed = P.bed(ctx, { x: -8.0, z: 2.0, ry: Math.PI / 2 });
    ctx.hotspot(-8.0, 2.0, 0.8, 0.13);
    ctx.interact('bed', bed, new T.Vector3(0, 0.6, 0), function () { VR.sleepHere('home'); });
    var table = ctx.group(4.0, 0, 1.0, 0);
    ctx.part(table, 2.4, 0.10, 1.2, M.wood, 0, 0.78, 0);
    ctx.part(table, 0.10, 0.78, 0.10, M.metal, -1.0, 0.39, -0.45);
    ctx.part(table, 0.10, 0.78, 0.10, M.metal, 1.0, 0.39, -0.45);
    ctx.blockGroup(table);
    ctx.box(0.6, 0.35, 0.4, M.leafWarm, 4.0, 1.0, 1.0);
    /* 墙上的相框 */
    ctx.box(1.6, 0.9, 0.06, M.paper, -8.0, 2.2, -8.85);
    ctx.box(1.3, 0.6, 0.04, M.leafWarm, -8.0, 2.2, -8.81);

    ctx.setBounds({ minX: -10.4, maxX: 10.4, minZ: -8.4, maxZ: 8.4 });
    VR.scenes.interior.spawn = { x: 0, z: 6.0, yaw: 0 };
  }

  /* ================================================================
     店 / 银行
     ================================================================ */
  function buildShop(ctx, id, def) {
    var T = ctx.T;
    var M = ctx.M;
    var P = VR.props;
    var W = 16, D = 14, H = 4.2;
    var accent = ctx.mat(def.sign != null ? def.sign : 0x9c7f6c);

    ctx.box(W, 0.3, D, ctx.mat(0xb9b3a4), 0, -0.15, 0);
    ctx.box(W + 0.6, H, 0.3, M.wallIn, 0, H / 2, -D / 2);
    ctx.box(0.3, H, D, M.wallIn, -W / 2, H / 2, 0);
    ctx.box(0.3, H, D, M.wallIn, W / 2, H / 2, 0);
    ctx.box(W + 0.6, H, 0.3, M.wallIn, 0, H / 2, D / 2);
    ctx.box(W + 0.6, 0.3, D, M.ceil, 0, H, 0);
    /* 后墙的招牌色带 —— 一眼看出这是哪家店 */
    ctx.box(W, 1.5, 0.08, accent, 0, 2.4, -D / 2 + 0.19);
    ctx.box(W, 0.12, 0.12, M.trim, 0, 3.18, -D / 2 + 0.22);
    ctx.box(W, 0.12, 0.12, M.trim, 0, 1.62, -D / 2 + 0.22);
    ctx.box(W, 0.18, 0.06, M.trim, 0, 0.09, -D / 2 + 0.2);
    ctx.box(0.06, 0.18, D, M.trim, -W / 2 + 0.2, 0.09, 0);
    ctx.box(0.06, 0.18, D, M.trim, W / 2 - 0.2, 0.09, 0);
    ctx.box(3.4, 0.03, 2.2, accent, 0, 0.02, 4.4);
    for (var li = 0; li < 3; li++) {
      ctx.box(2.2, 0.10, 0.5, M.lamp, 0, H - 0.18, -4 + li * 4);
      ctx.box(2.4, 0.14, 0.7, M.trim, 0, H - 0.08, -4 + li * 4);
    }

    /* 门（回街上） */
    var doorZ = D / 2 - 0.15;
    ctx.box(2.4, 2.9, 0.16, M.trim, 0, 1.45, doorZ);
    ctx.box(2.0, 2.5, 0.10, M.wood, 0, 1.25, doorZ - 0.10);
    ctx.box(0.7, 0.6, 0.06, M.glass, 0, 1.85, doorZ - 0.17);
    ctx.box(0.12, 0.12, 0.12, M.metal, 0.75, 1.20, doorZ - 0.18);
    VR.game.interiorDoor = { x: 0, z: doorZ - 2.6 };

    var backDoor = ctx.group(0, 0, doorZ - 0.20, 0);
    ctx.part(backDoor, 1.2, 0.55, 0.10, M.signGreen, 0, 2.30, 0);
    ctx.part(backDoor, 0.85, 0.12, 0.03, M.paper, -0.05, 2.34, 0.06);
    ctx.blockGroup(backDoor);
    ctx.hotspot(0, doorZ - 0.8, 0.6, 0.13);
    ctx.interact('leaveShop', backDoor, new T.Vector3(0, 2.30, 0.06), function () {
      VR.leaveInterior();
    });

    /* 门锁 */
    var lockG = ctx.group(1.6, 0, doorZ - 0.20, 0);
    ctx.part(lockG, 0.36, 0.44, 0.12, M.trim, 0, 1.35, 0);
    ctx.part(lockG, 0.20, 0.10, 0.05, M.dark, 0, 1.35, -0.09);
    ctx.blockGroup(lockG);
    ctx.hotspot(1.6, doorZ - 0.9, 0.5, 0.13);
    ctx.interact('doorLock', lockG, new T.Vector3(0, 1.35, -0.09), function () {
      VR.game.doorLocked = !VR.game.doorLocked;
      VR.engine.showBanner(VR.game.doorLocked ? '门锁上了' : '门开了',
        VR.game.doorLocked ? '晚上小偷进不来' : '门开着，小偷能进来');
    });

    /* 柜台 + 老板 */
    ctx.box(6.4, 1.05, 1.1, M.desk, 0, 0.52, -3.2);
    ctx.box(6.6, 0.10, 1.25, M.trim, 0, 1.08, -3.2);
    ctx.box(6.4, 0.80, 0.06, M.wood, 0, 0.50, -2.66);
    ctx.box(6.4, 0.10, 0.08, accent, 0, 0.94, -2.64);
    ctx.box(0.5, 0.36, 0.04, M.screen, -1.8, 1.42, -3.5);
    ctx.box(0.5, 0.08, 0.24, M.trim, -1.8, 1.12, -3.5);
    ctx.box(0.6, 0.10, 0.4, M.paper, 1.6, 1.14, -3.3);

    /* 货架：把店里卖的东西摆出来 */
    var shelfItems = def.items || [];
    for (var s = 0; s < shelfItems.length; s++) {
      var it = VR.ITEMS[shelfItems[s]];
      if (!it) continue;
      var sx = -5.4 + (s % 4) * 3.4;
      var sz = s < 4 ? -6.2 : -6.2;
      var shelf = ctx.group(sx, 0, sz, 0);
      ctx.part(shelf, 2.4, 0.10, 0.9, M.wood, 0, 1.0, 0);
      ctx.part(shelf, 2.4, 0.10, 0.9, M.wood, 0, 1.75, 0);
      ctx.part(shelf, 2.4, 1.6, 0.12, M.wood, 0, 1.6, 0.4);
      ctx.part(shelf, 0.09, 1.6, 0.85, M.wood, -1.15, 1.6, 0);
      ctx.part(shelf, 0.09, 1.6, 0.85, M.wood, 1.15, 1.6, 0);
      var goods = [ctx.mat(0xd8b34a), ctx.mat(0xc0705c), ctx.mat(0x6f9ab0),
                   ctx.mat(0x7f9e6a), ctx.mat(0xb08fc0), ctx.mat(0xd0955c)];
      ctx.part(shelf, 0.55, 0.44, 0.42, goods[s % goods.length], -0.6, 1.27, 0);
      ctx.part(shelf, 0.45, 0.36, 0.42, goods[(s + 2) % goods.length], 0.5, 1.98, 0);
      ctx.part(shelf, 0.8, 0.10, 0.28, M.paper, 0, 1.86, -0.38);
      ctx.blockGroup(shelf);
    }

    /* 墙上的画 */
    painting(ctx, -7.0, 2.4, -1.0, Math.PI / 2, 1.3, 1.0);
    painting(ctx, -7.0, 2.4, 3.2, Math.PI / 2, 1.0, 1.3);
    painting(ctx, 3.0, 2.4, -6.4, 0, 1.5, 1.0);
    /* 柜台上摆花瓶 */
    vase(ctx, 2.4, 1.13, -3.2, 0xd8d0c0);
    flowers(ctx, 2.4, 1.13, -3.2);
    /* 门口的地毯和盆栽 */
    rug(ctx, 0, 4.2, 4.2, 2.0, 0x8a6a4a);
    plant(ctx, -6.2, 4.2, false);
    plant(ctx, 6.2, -4.6, false);

    /* 侧墙的柜台（买东西的地方） */
    var counter = ctx.group(4.6, 0, 1.0, -Math.PI / 2);
    ctx.part(counter, 2.6, 1.0, 0.9, M.desk, 0, 0.5, 0);
    ctx.part(counter, 2.8, 0.10, 1.05, M.trim, 0, 1.03, 0);
    ctx.blockGroup(counter);
    ctx.hotspot(3.9, 1.0, 0.6, 0.13);
    ctx.interact('shopCounter', counter, new T.Vector3(0, 1.03, 0.20), function () {
      VR.economy.openShop(id);
    });

    /* 珠宝店：靠墙一排展示柜，射灯打在上面 */
    if (id === 'jewel') {
      for (var jc = 0; jc < 3; jc++) {
        var caseG = ctx.group(-5.6 + jc * 4.2, 0, -1.2, 0);
        ctx.part(caseG, 2.6, 0.9, 1.0, ctx.mat(0x3a3128), 0, 0.45, 0);
        ctx.part(caseG, 2.4, 0.12, 0.9, ctx.mat(0x6b5a3a), 0, 0.94, 0);
        /* 天鹅绒 */
        ctx.part(caseG, 2.3, 0.06, 0.8, ctx.mat(0x7a2f3a), 0, 1.02, 0);
        /* 玻璃罩 */
        ctx.part(caseG, 2.4, 0.85, 0.9, ctx.mat(0xdff0f6, { transparent: true, opacity: 0.22 }), 0, 1.46, 0);
        ctx.part(caseG, 2.6, 0.1, 1.0, ctx.mat(0xc9a227), 0, 1.92, 0);
        /* 摆着的首饰 */
        ctx.part(caseG, 0.3, 0.1, 0.3, ctx.mat(0xd8b34a), -0.6, 1.09, 0);
        ctx.part(caseG, 0.22, 0.22, 0.22, ctx.mat(0x2f8f6a), 0.5, 1.13, 0.05);
        ctx.blockGroup(caseG);
        /* 射灯 */
        ctx.part(ctx.group(0, 0, 0, 0), 0.1, 0.1, 0.1, M.metal, 0, 0, 0);
      }
      /* 门口的金色地毯 */
      rug(ctx, 0, 4.2, 5.0, 2.4, 0x7a5a2a);
    }

    /* 珠宝店的展示柜 —— 砸开了里面值钱的东西就归你 */
    if (id === 'jewel') {
      var showcase = ctx.group(4.4, 0, -4.4, 0);
      ctx.part(showcase, 1.7, 1.05, 0.95, M.wood, 0, 0.52, 0);
      ctx.part(showcase, 1.6, 0.75, 0.85, ctx.mat(0xdff0f6, { transparent: true, opacity: 0.28 }), 0, 1.42, 0);
      ctx.part(showcase, 1.8, 0.10, 1.05, M.metal, 0, 1.84, 0);
      ctx.part(showcase, 0.08, 0.80, 0.90, M.metal, -0.82, 1.40, 0);
      ctx.part(showcase, 0.08, 0.80, 0.90, M.metal, 0.82, 1.40, 0);
      ctx.part(showcase, 0.22, 0.22, 0.22, ctx.mat(0x2f8f6a), 0, 1.18, 0);
      ctx.blockGroup(showcase);
      ctx.hotspot(4.4, -3.9, 0.6, 0.13);
      ctx.registerBreakable('displayCase', showcase, new T.Vector3(0, 1.42, 0), 3, function () {
        if (VR.inventory.freeSlot() >= 0) {
          VR.inventory.give('gem');
          VR.engine.showBanner('展示柜被砸开了', '里面那枚翡翠吊坠归你了');
        } else {
          VR.game.money += 12000;
          VR.engine.showBanner('展示柜被砸开了', '装不下 —— 你把翡翠折了价，值 12000');
        }
        VR.economy.updateHud();
      });
    }

    /* 银行：取款机、排队栏、保险柜、画 */
    if (id === 'bank') {
      /* 取款机 */
      var atm = ctx.group(-6.2, 0, 2.6, 0.35);
      ctx.part(atm, 1.0, 1.9, 0.7, M.trim, 0, 0.95, 0);
      ctx.part(atm, 0.8, 0.6, 0.08, M.screen, 0, 1.35, -0.36);
      ctx.part(atm, 0.6, 0.2, 0.1, M.dark, 0, 0.95, -0.36);
      ctx.part(atm, 0.7, 0.08, 0.16, M.dark, 0, 0.65, -0.36);
      ctx.part(atm, 0.5, 0.24, 0.04, M.led, 0, 1.75, -0.38);
      ctx.blockGroup(atm);
      ctx.hotspot(-6.2, 2.2, 0.6, 0.13);
      ctx.interact('atm', atm, new T.Vector3(0, 1.35, -0.38), function () {
        VR.useAtm();
      });
      VR.TIPS.atm = {
        title: '取款机',
        body: '可以取钱，也可以查余额。' +
              '银行里的钱还有利息 —— 存着比揣在兜里划算。'
      };
      /* 排队栏 */
      [[-3.6, 0.4], [-3.6, 1.8], [-1.2, 0.4], [-1.2, 1.8]].forEach(function (b) {
        ctx.partCyl(ctx.group(b[0], 0, b[1], 0), 0.06, 0.06, 1.0, M.metal, 0, 0.5, 0, 8);
      });
      ctx.part(ctx.group(-2.4, 0, 0.4, 0), 2.4, 0.05, 0.05, M.metal, 0, 0.95, 0);
      ctx.part(ctx.group(-2.4, 0, 1.8, 0), 2.4, 0.05, 0.05, M.metal, 0, 0.95, 0);
      /* 保险柜 */
      var vault = ctx.group(6.6, 0, -5.6, 0);
      ctx.part(vault, 2.4, 2.6, 0.9, ctx.mat(0x8f9498), 0, 1.3, 0);
      ctx.part(vault, 0.9, 0.9, 0.14, ctx.mat(0x5c6165), 0, 1.3, -0.5);
      ctx.part(vault, 0.7, 0.06, 0.06, ctx.mat(0xc9a227), 0, 1.3, -0.58);
      ctx.part(vault, 0.9, 0.3, 0.04, M.paper, 0, 2.2, -0.48);
      ctx.blockGroup(vault);
      /* 等候的椅子 */
      for (var bk = 0; bk < 3; bk++) {
        var seat = ctx.group(4.2, 0, 1.2 + bk * 1.2, Math.PI);
        ctx.part(seat, 0.8, 0.12, 0.8, M.wood, 0, 0.45, 0);
        ctx.part(seat, 0.8, 0.7, 0.12, M.wood, 0, 0.8, 0.34);
        ctx.part(seat, 0.1, 0.45, 0.1, M.metal, -0.3, 0.22, -0.3);
        ctx.part(seat, 0.1, 0.45, 0.1, M.metal, 0.3, 0.22, -0.3);
        ctx.blockGroup(seat);
      }
      /* 画 + 花 */
      painting(ctx, -7.0, 2.3, -3.0, Math.PI / 2, 1.4, 1.0);
      painting(ctx, -7.0, 2.3, 3.0, Math.PI / 2, 1.1, 1.4);
      painting(ctx, 3.0, 2.4, -6.4, 0, 1.6, 1.1);
      vase(ctx, -1.6, 1.13, -3.2, 0x9fb4bd);
      flowers(ctx, -1.6, 1.13, -3.2);
      plant(ctx, 6.8, 3.4, true);
      rug(ctx, 0, 3.0, 6.0, 3.0, 0x6a7a8a);
    }

    /* 老板 */
    var owner = ctx.makeStatic({
      x: 0, z: -4.4, yaw: 0,
      shirt: ctx.M.cloth2, pants: ctx.M.cloth2, hair: ctx.M.hair2
    });
    ctx.hotspot(0, -4.4, 0.6, 0.13);
    ctx.interact('shopOwner', owner.n.group, new T.Vector3(0, 1.35, 0.2), function () {
      VR.talkToOwner(id);
    });
    VR.game.ownerNpc = owner;

    /* 墙上的海报 + 窗 */
    ctx.box(1.2, 1.6, 0.05, accent, -6.4, 2.4, -D / 2 + 0.22);
    ctx.box(0.9, 1.2, 0.04, M.paper, -6.4, 2.5, -D / 2 + 0.26);
    ctx.box(0.9, 0.3, 0.03, M.dark, -6.4, 1.9, -D / 2 + 0.28);
    ctx.box(3.0, 1.4, 0.10, M.window2, 5.5, 2.4, -D / 2 + 0.2);
    ctx.box(3.2, 0.14, 0.22, M.trim, 5.5, 1.65, -D / 2 + 0.25);

    ctx.setBounds({ minX: -7.4, maxX: 7.4, minZ: -6.4, maxZ: 6.4 });
  }

})(window.VR = window.VR || {});
