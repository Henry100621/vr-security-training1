import io

p = 'js/scenes/interior.js'
s = io.open(p, encoding='utf-8').read()

# ---- 房间大小：走廊和房间单独算 ----
old = """      /* 房間 —— 自己家大一些，二十个箱子才摆得下 */
      var isHome = (kind === 'house');
      var W = isHome ? 22 : 16, D = isHome ? 18 : 14, H = isHome ? 4.0 : 4.2;"""
new = """      /* 房間 —— 自己家大一些，二十个箱子才摆得下 */
      var isHome = (kind === 'house');
      var isHall = (kind === 'hall');
      var isRoom = (kind === 'room');
      var W = isHome ? 22 : 16, D = isHome ? 18 : 14, H = isHome ? 4.0 : 4.2;
      var room = VR.game.roomId ? VR.ROOMS[VR.game.roomId] : null;"""
assert old in s, 'room size'
s = s.replace(old, new)

# ---- 走廊：电梯 + 房门 ----
old = """      if (kind === 'hotel' || kind === 'flat') {
        /* 前台 */
        ctx.box(4.0, 1.05, 1.0, M.desk, -4.0, 0.52, -1.0);
        ctx.box(4.2, 0.10, 1.15, M.trim, -4.0, 1.08, -1.0);
        var clerk = ctx.makeStatic({
          x: -4.0, z: -2.2, yaw: 0,
          shirt: M.navyLt, pants: M.cloth2, hair: M.hair
        });
        ctx.hotspot(-4.0, -2.2, 0.6);
        ctx.interact('shopOwner', clerk.n.group, new T.Vector3(0, 1.35, 0.2), function () {
          VR.talkToOwner(id);
        });
        /* 床 */
        var bed = P.bed(ctx, { x: 3.6, z: -3.0 });
        ctx.hotspot(3.6, -3.0, 0.8);
        ctx.interact('bed', bed, new T.Vector3(0, 0.6, 0), function () { VR.sleepHere(id); });
        /* 房间里的灯 */
        ctx.box(0.9, 0.10, 0.5, M.lamp, 3.6, 3.6, -3.0);
      }"""

new = """      if (isHall) {
        /* ============================================================
           公寓 / 旅店的楼层走廊
           —— 一头是电梯，按楼层；两边是房门，用钥匙开
           ============================================================ */
        var bdef = VR.SHOPS[id] || { name: '公寓' };
        var floor = VR.game.interiorFloor || 1;

        /* 走廊（比普通店深） */
        ctx.box(9, 0.3, 30, ctx.mat(0xb9b3a4), 0, -0.15, 2);
        ctx.box(0.3, H, 30, M.wallIn, -4.5, H / 2, 2);
        ctx.box(0.3, H, 30, M.wallIn, 4.5, H / 2, 2);
        ctx.box(9, H, 0.3, M.wallIn, 0, H / 2, 17);
        ctx.box(9, H, 0.3, M.wallIn, 0, H / 2, -13);
        ctx.box(9, 0.3, 30, M.ceil, 0, H, 2);
        /* 走廊的踢脚线、灯、地毯 */
        ctx.box(0.06, 0.2, 30, M.trim, -4.3, 0.1, 2);
        ctx.box(0.06, 0.2, 30, M.trim, 4.3, 0.1, 2);
        ctx.box(4.0, 0.03, 28, ctx.mat(0x8a6a4a), 0, 0.02, 2);
        for (var cl = 0; cl < 5; cl++) {
          ctx.box(1.4, 0.10, 0.5, M.lamp, 0, H - 0.20, -9 + cl * 6);
        }

        /* 电梯（走廊尽头） */
        var lift = ctx.group(0, 0, 16.6, 0);
        ctx.part(lift, 3.4, 2.9, 0.18, M.metal, 0, 1.45, 0);
        ctx.part(lift, 0.10, 2.9, 0.22, M.dark, 0, 1.45, -0.06);
        ctx.part(lift, 3.0, 0.16, 0.24, M.trim, 0, 2.95, -0.04);
        ctx.part(lift, 1.2, 0.5, 0.10, M.screen, 0, 3.35, 0.02);
        ctx.part(lift, 0.30, 0.46, 0.12, M.trim, 2.1, 1.30, -0.06);   /* 呼叫按钮 */
        ctx.part(lift, 0.14, 0.14, 0.06, M.led, 2.1, 1.42, -0.13);
        ctx.scene.add(lift);
        ctx.hotspot(2.1, 16.2, 0.6, 0.13);
        ctx.interact('lift', lift, new T.Vector3(2.1, 1.30, -0.12), function () {
          VR.chooseFloor(id);
        });
        VR.TIPS.lift = {
          title: '电梯',
          body: '按楼层按钮，上楼下楼。' +
                '你的房间在某一层 —— 到了那层走廊上找门牌号，' +
                '用钥匙开门。'
        };
        /* 楼层指示 */
        ctx.box(0.9, 0.34, 0.08, M.screen, -2.2, 2.2, 16.7);
        ctx.decal(function (g2, W2, H2) {
          g2.clearRect(0, 0, W2, H2);
          g2.fillStyle = '#ffd479';
          g2.textAlign = 'center'; g2.textBaseline = 'middle';
          g2.font = 'bold ' + Math.round(H2 * 0.62) + 'px Arial,sans-serif';
          g2.fillText(floor + 'F', W2 / 2, H2 / 2);
        }, 0.8, 0.30, -2.2, 2.2, 16.62, 0, false);

        /* 这一层的房间：左边一间、右边一间 */
        var ids = Object.keys(VR.ROOMS).filter(function (rid) {
          var rm = VR.ROOMS[rid];
          return rm.building === id && rm.floor === floor;
        });
        for (var ri = 0; ri < ids.length; ri++) {
          (function (rid) {
            var rm = VR.ROOMS[rid];
            var left = (ri % 2 === 0);
            var dx = left ? -4.3 : 4.3;
            var dg = ctx.group(dx, 0, -2 + (ri % 2) * 9, left ? Math.PI / 2 : -Math.PI / 2);
            ctx.part(dg, 1.5, 2.5, 0.14, M.wood, 0, 1.25, 0);
            ctx.part(dg, 1.7, 0.16, 0.22, M.trim, 0, 2.58, 0);
            ctx.part(dg, 0.55, 0.24, 0.05, M.metal, 0.45, 1.85, -0.09);  /* 门牌 */
            ctx.part(dg, 0.14, 0.14, 0.10, M.metal, -0.55, 1.15, -0.10); /* 门把手 */
            ctx.scene.add(dg);
            ctx.hotspot(dx + (left ? 0.7 : -0.7), -2 + (ri % 2) * 9, 0.6, 0.13);
            ctx.interact('room_' + rid, dg, new T.Vector3(0, 1.35, -0.12), function () {
              VR.tryEnterRoom(rid);
            });
            VR.TIPS['room_' + rid] = {
              title: rm.name + ' 房间',
              body: '一把钥匙对应一间房。' +
                    '用' + rm.name + '的钥匙开门，屋里有床和柜子。'
            };
          })(ids[ri]);
        }

        /* 旅店：前台的租房子 */
        if (id === 'hotel') {
          ctx.box(3.4, 1.05, 1.0, M.desk, 0, 0.52, 12.0);
          ctx.box(3.6, 0.10, 1.15, M.trim, 0, 1.08, 12.0);
          var clerk = ctx.makeStatic({
            x: 0, z: 13.4, yaw: Math.PI,
            shirt: M.navyLt, pants: M.cloth2, hair: M.hair
          });
          ctx.hotspot(0, 13.4, 0.6, 0.13);
          ctx.interact('shopOwner', clerk.n.group, new T.Vector3(0, 1.35, 0.2), function () {
            VR.talkToOwner(id);
          });
        }
      }

      if (isRoom && room) {
        /* ============================================================
           一间房：床（只有晚上能睡）+ 柜子（这个房间的储物箱）
           ============================================================ */
        VR.game.roomId = room.name;
        VR.inventory.setStoreCap(room.slots);

        ctx.box(9, 0.3, 9, ctx.mat(0xb9b3a4), 0, -0.15, 0);
        ctx.box(0.3, H, 9, M.wallIn, -4.5, H / 2, 0);
        ctx.box(0.3, H, 9, M.wallIn, 4.5, H / 2, 0);
        ctx.box(9, H, 0.3, M.wallIn, 0, H / 2, 4.5);
        ctx.box(9, H, 0.3, M.wallIn, 0, H / 2, -4.5);
        ctx.box(9, 0.3, 9, M.ceil, 0, H, 0);
        ctx.box(1.6, 0.10, 0.5, M.lamp, 0, H - 0.18, 0);
        /* 窗 */
        ctx.box(2.4, 1.4, 0.10, M.window2, 0, 2.3, -4.35);
        ctx.box(2.6, 0.14, 0.24, M.trim, 0, 1.55, -4.3);

        /* 门（回走廊） */
        var rdoor = ctx.group(0, 0, 4.3, 0);
        ctx.part(rdoor, 1.5, 2.5, 0.14, M.wood, 0, 1.25, 0);
        ctx.part(rdoor, 1.7, 0.16, 0.22, M.trim, 0, 2.58, 0);
        ctx.part(rdoor, 0.55, 0.24, 0.05, M.metal, 0.45, 1.85, -0.09);
        ctx.part(rdoor, 0.14, 0.14, 0.10, M.metal, -0.55, 1.15, -0.10);
        ctx.scene.add(rdoor);
        ctx.hotspot(0, 3.8, 0.6, 0.13);
        ctx.interact('leaveRoom', rdoor, new T.Vector3(0, 1.35, -0.12), function () {
          VR.leaveRoom();
        });

        /* 门锁 —— 晚上小偷进不来 */
        var rlock = ctx.group(1.2, 0, 4.3, 0);
        ctx.part(rlock, 0.36, 0.44, 0.12, M.trim, 0, 1.35, -0.04);
        ctx.part(rlock, 0.20, 0.10, 0.05, M.dark, 0, 1.35, -0.11);
        ctx.scene.add(rlock);
        ctx.hotspot(1.2, 3.8, 0.5, 0.13);
        ctx.interact('doorLock', rlock, new T.Vector3(0, 1.35, -0.11), function () {
          VR.game.doorLocked = !VR.game.doorLocked;
          VR.engine.showBanner(VR.game.doorLocked ? '门锁上了' : '门开了',
            VR.game.doorLocked ? '晚上小偷进不来' : '门开着，小偷能进来');
        });

        /* 床 —— 只有晚上才能躺下睡 */
        var rbed = P.bed(ctx, { x: -2.6, z: -2.4, ry: Math.PI / 2 });
        ctx.hotspot(-2.6, -2.4, 0.8, 0.13);
        ctx.interact('bed', rbed, new T.Vector3(0, 0.6, 0), function () { VR.sleepHere('room'); });

        /* 柜子 —— 这个房间的储物箱 */
        var ward = ctx.group(2.9, 0, -2.4, 0);
        ctx.part(ward, 1.5, 2.3, 0.75, M.wood, 0, 1.15, 0);
        ctx.part(ward, 0.72, 2.1, 0.06, M.trim, -0.36, 1.15, -0.40);
        ctx.part(ward, 0.72, 2.1, 0.06, M.trim, 0.36, 1.15, -0.40);
        ctx.part(ward, 0.06, 0.06, 0.08, M.metal, 0, 1.15, -0.45);
        ctx.blockGroup(ward);
        ctx.hotspot(2.9, -3.0, 0.6, 0.13);
        ctx.interact('wardrobe', ward, new T.Vector3(0, 1.15, -0.45), function () {
          VR.economy.openStore();
        });
        VR.TIPS.wardrobe = {
          title: room.name + ' 的柜子',
          body: '这个房间的储物箱，有 ' + room.slots + ' 个格子。' +
                '东西放进去，小偷偷不走。'
        };
        /* 门牌 */
        ctx.box(0.6, 0.26, 0.05, M.metal, -1.4, 2.5, 4.32);
        ctx.decal(function (g2, W2, H2) {
          g2.clearRect(0, 0, W2, H2);
          g2.fillStyle = '#333333';
          g2.textAlign = 'center'; g2.textBaseline = 'middle';
          g2.font = 'bold ' + Math.round(H2 * 0.6) + 'px Arial,sans-serif';
          g2.fillText(room.name, W2 / 2, H2 / 2);
        }, 0.55, 0.24, -1.4, 2.5, 4.28, Math.PI, false);
      }"""
assert old in s, 'hotel branch'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('interior.js ok')
