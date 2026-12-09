/* ================================================================
   场景：室内（店铺 / 银行 / 旅店 / 公寓 / 公司 / 自己的家）
   —— 一套通用室内，按 VR.game.interiorId 决定摆什么、谁是老板
   —— 进门以后可以买东西、问路、问能不能打工、谈工钱
   —— 旅店、公寓和自己的家可以睡觉，直接跳过晚上
   ================================================================ */
(function (VR) {
  'use strict';

  VR.scenes = VR.scenes || {};

  VR.scenes.interior = {
    title: '室内',
    subtitle: '',
    spawn: { x: 0, z: 5.2, yaw: 0 },
    look: { bg: 0xdedbd2, fog: 0xdedbd2, fogNear: 22, fogFar: 46,
            amb: 0.42, hemi: 0.20, key: 0.34, fill: 0.10,
            nightBg: 0x1a1d22, nightFog: 0x1a1d22 },

    build: function (ctx) {
      var T = ctx.T;
      var M = ctx.M;
      var P = VR.props;

      var id = VR.game.interiorId || 'store';
      var def = VR.SHOPS[id] || { name: '小店', kind: 'shop', owner: '老板', items: [], wall: 0xd8d4c8 };
      VR.game.interior = id;
      /* 门厅横幅用店铺名字 */
      VR.scenes.interior.title = def.name;
      VR.scenes.interior.subtitle = def.kind === 'house' ? '回家了 —— 东西可以放进箱子'
        : def.kind === 'bank' ? '银行不偷东西，但你自己要看好钱包'
        : def.kind === 'hotel' || def.kind === 'flat' ? '睡一觉就能跳过晚上'
        : '可以买东西，也可以问问能不能在这儿打工';
      VR.game.doorLocked = false;

      /* 房間 —— 自己家大一些，二十个箱子才摆得下 */
      var isHome = (kind === 'house');
      var W = isHome ? 22 : 16, D = isHome ? 18 : 14, H = isHome ? 4.0 : 4.2;
      var accent = ctx.mat(def.sign != null ? def.sign : 0x9c7f6c);
      var kind = def.kind || 'shop';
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
      /* 踢脚线 */
      ctx.box(W, 0.18, 0.06, M.trim, 0, 0.09, -D / 2 + 0.2);
      ctx.box(0.06, 0.18, D, M.trim, -W / 2 + 0.2, 0.09, 0);
      ctx.box(0.06, 0.18, D, M.trim, W / 2 - 0.2, 0.09, 0);
      /* 门口的地毯 */
      ctx.box(3.4, 0.03, 2.2, accent, 0, 0.02, 4.4);
      /* 吊灯 */
      for (var li = 0; li < 3; li++) {
        ctx.box(2.2, 0.10, 0.5, M.lamp, 0, H - 0.18, -4 + li * 4);
        ctx.box(2.4, 0.14, 0.7, M.trim, 0, H - 0.08, -4 + li * 4);
      }
      /* 地板色带 */
      ctx.box(W - 1.2, 0.02, 1.6, ctx.mat(0xc8c3b4), 0, 0.01, 1.5);

      /* ============================================================
         门 —— 回街区，也是小偷进来的地方
         ============================================================ */
      var doorZ = D / 2 - 0.15;
      ctx.box(2.4, 2.9, 0.16, M.trim, 0, 1.45, doorZ);
      ctx.box(2.0, 2.5, 0.10, M.wood, 0, 1.25, doorZ - 0.10);
      ctx.box(0.7, 0.6, 0.06, M.glass, 0, 1.85, doorZ - 0.17);
      ctx.box(0.12, 0.12, 0.12, M.metal, 0.75, 1.20, doorZ - 0.18);
      /* 小偷从这儿进来 —— 位置得在屋里，不然他进不来 */
      VR.game.interiorDoor = { x: 0, z: doorZ - 2.6 };

      var backDoor = ctx.group(0, 0, doorZ - 0.20, 0);
      ctx.part(backDoor, 1.2, 0.55, 0.10, M.signGreen, 0, 2.30, 0);
      ctx.part(backDoor, 0.85, 0.12, 0.03, M.paper, -0.05, 2.34, 0.06);
      ctx.blockGroup(backDoor);
      ctx.hotspot(0, doorZ - 0.8, 0.6, 0.13);
      ctx.interact('leaveShop', backDoor, new T.Vector3(0, 2.30, 0.06), function () {
        VR.leaveInterior();
      });

      /* 门锁 —— 晚上小偷就进不来了 */
      var lockG = ctx.group(1.6, 0, doorZ - 0.20, 0);
      ctx.part(lockG, 0.36, 0.44, 0.12, M.trim, 0, 1.35, 0);
      ctx.part(lockG, 0.20, 0.10, 0.05, M.dark, 0, 1.35, -0.09);
      ctx.blockGroup(lockG);
      ctx.hotspot(1.6, doorZ - 0.9, 0.5, 0.13);
      ctx.interact('doorLock', lockG, new T.Vector3(0, 1.35, -0.09), function () {
        VR.game.doorLocked = !VR.game.doorLocked;
        VR.engine.showBanner(VR.game.doorLocked ? '门锁上了' : '门开了',
          VR.game.doorLocked ? '晚上小偷进不来了' : '门开着，小偷能进来');
      });

      /* ============================================================
         按店铺类型摆东西
         ============================================================ */
      if (kind === 'shop' || kind === 'bank') {
        /* 柜台 + 老板 */
        ctx.box(6.4, 1.05, 1.1, M.desk, 0, 0.52, -3.2);
        ctx.box(6.6, 0.10, 1.25, M.trim, 0, 1.08, -3.2);
        ctx.box(6.4, 0.80, 0.06, M.wood, 0, 0.50, -2.66);      /* 木头前脸 */
        ctx.box(6.4, 0.10, 0.08, accent, 0, 0.94, -2.64);
        /* 柜台上的东西 */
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
          /* 摆货 —— 颜色要能看出来是"卖东西的店" */
          var goods = [ctx.mat(0xd8b34a), ctx.mat(0xc0705c), ctx.mat(0x6f9ab0),
                       ctx.mat(0x7f9e6a), ctx.mat(0xb08fc0), ctx.mat(0xd0955c)];
          ctx.part(shelf, 0.55, 0.44, 0.42, goods[s % goods.length], -0.6, 1.27, 0);
          ctx.part(shelf, 0.45, 0.36, 0.42, goods[(s + 2) % goods.length], 0.5, 1.98, 0);
          ctx.part(shelf, 0.8, 0.10, 0.28, M.paper, 0, 1.86, -0.38);
          ctx.blockGroup(shelf);
        }
        /* 侧墙的柜台（买东西的地方） */
        var counter = ctx.group(4.6, 0, 1.0, -Math.PI / 2);
        ctx.part(counter, 2.6, 1.0, 0.9, M.desk, 0, 0.5, 0);
        ctx.part(counter, 2.8, 0.10, 1.05, M.trim, 0, 1.03, 0);
        ctx.blockGroup(counter);
        ctx.hotspot(3.9, 1.0, 0.6);
        ctx.interact('shopCounter', counter, new T.Vector3(0, 1.03, 0.20), function () {
          VR.economy.openShop(id);
        });

        /* 珠宝店的展示柜 —— 砸开了里面值钱的东西就归你 */
        if (id === 'jewel') {
          var showcase = ctx.group(4.4, 0, -4.4, 0);
          ctx.part(showcase, 1.7, 1.05, 0.95, M.wood, 0, 0.52, 0);
          ctx.part(showcase, 1.6, 0.75, 0.85, ctx.mat(0xdff0f6, { transparent: true, opacity: 0.28 }), 0, 1.42, 0);
          ctx.part(showcase, 1.8, 0.10, 1.05, M.metal, 0, 1.84, 0);
          ctx.part(showcase, 0.08, 0.80, 0.90, M.metal, -0.82, 1.40, 0);
          ctx.part(showcase, 0.08, 0.80, 0.90, M.metal, 0.82, 1.40, 0);
          /* 柜子里那枚翡翠 */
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

        /* 老板 */
        var owner = ctx.makeStatic({
          x: 0, z: -4.4, yaw: 0,
          shirt: ctx.M.cloth2, pants: ctx.M.cloth2, hair: ctx.M.hair2
        });
        ctx.hotspot(0, -4.4, 0.6);
        ctx.interact('shopOwner', owner.n.group, new T.Vector3(0, 1.35, 0.2), function () {
          VR.talkToOwner(id);
        });
        VR.game.ownerNpc = owner;
      }

      if (kind === 'hotel' || kind === 'flat') {
        /* 前台 */
        ctx.box(4.0, 1.05, 1.0, M.desk, -4.0, 0.52, -1.0);
        ctx.box(4.2, 0.10, 1.15, M.trim, -4.0, 1.08, -1.0);
        var clerk = ctx.makeStatic({
          x: -4.0, z: -2.2, yaw: 0,
          shirt: ctx.M.navyLt, pants: ctx.M.cloth2, hair: ctx.M.hair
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
      }

      if (kind === 'office') {
        /* 工位 */
        for (var d = 0; d < 3; d++) {
          var desk = ctx.group(-4.5 + d * 4.5, 0, -2.5, 0);
          ctx.part(desk, 2.2, 0.08, 1.2, M.wood, 0, 0.76, 0);
          ctx.part(desk, 0.08, 0.76, 0.08, M.metal, -1.0, 0.38, -0.5);
          ctx.part(desk, 0.08, 0.76, 0.08, M.metal, 1.0, 0.38, -0.5);
          ctx.part(desk, 0.7, 0.45, 0.06, M.screen, -0.4, 1.02, -0.3);
          ctx.part(desk, 0.5, 0.06, 0.4, M.paper, 0.6, 0.82, 0.2);
          ctx.blockGroup(desk);
          ctx.makeStatic({
            x: -4.5 + d * 4.5, z: -4.2, yaw: 0,
            shirt: ctx.M.cloth, pants: ctx.M.cloth2, hair: ctx.M.hair
          });
        }
        var boss = ctx.makeStatic({
          x: 0, z: -5.6, yaw: 0,
          shirt: ctx.M.navy, pants: ctx.M.navyLt, hair: ctx.M.hair2, badge: true
        });
        ctx.hotspot(0, -5.6, 0.6);
        ctx.interact('shopOwner', boss.n.group, new T.Vector3(0, 1.35, 0.2), function () {
          VR.talkToOwner(id);
        });
        ctx.box(3.4, 1.4, 0.1, M.navy, 5.6, 2.4, -6.6);
        ctx.box(2.6, 0.8, 0.05, M.paper, 5.6, 2.5, -6.5);
      }

      if (kind === 'house') {
        /* 自己的家：床、桌子、二十个箱子 */
        var myBed = P.bed(ctx, { x: -8.0, z: 1.5 });
        ctx.hotspot(-8.0, 1.5, 0.8, 0.13);
        ctx.interact('bed', myBed, new T.Vector3(0, 0.6, 0), function () { VR.sleepHere('home'); });
        var table = ctx.group(4.0, 0, 1.0, 0);
        ctx.part(table, 2.4, 0.10, 1.2, M.wood, 0, 0.78, 0);
        ctx.part(table, 0.10, 0.78, 0.10, M.metal, -1.0, 0.39, -0.45);
        ctx.part(table, 0.10, 0.78, 0.10, M.metal, 1.0, 0.39, -0.45);
        ctx.blockGroup(table);
        ctx.box(0.6, 0.35, 0.4, M.leafWarm, 4.0, 1.0, 1.0);

        /* 箱子靠北墙摆两排 */
        var caps = VR.inventory.storeCap();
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
          /* 每个箱子都要有自己的 key —— 同名的话前一个会被覆盖掉 */
          var ck = 'chest_' + c;
          ctx.interact(ck, chest, new T.Vector3(0, 0.70, -0.52), function () {
            VR.economy.openStore();
          });
          VR.TIPS[ck] = {
            title: '箱子',
            body: '家里的箱子。放进去的东西不会被偷 —— ' +
                  '越贵的首饰越该锁起来。'
          };
        }
        /* 墙上的相框 */
        ctx.box(1.6, 0.9, 0.06, M.paper, -8.0, 2.2, -8.85);
        ctx.box(1.3, 0.6, 0.04, M.leafWarm, -8.0, 2.2, -8.81);
      }

      /* 门后的窗 —— 让室内不那么闷 */
      ctx.box(3.0, 1.4, 0.10, M.window2, 5.5, 2.4, -D / 2 + 0.2);
      ctx.box(3.2, 0.14, 0.22, M.trim, 5.5, 1.65, -D / 2 + 0.25);
      /* 墙上的海报 */
      ctx.box(1.2, 1.6, 0.05, accent, -6.4, 2.4, -D / 2 + 0.22);
      ctx.box(0.9, 1.2, 0.04, M.paper, -6.4, 2.5, -D / 2 + 0.26);
      ctx.box(0.9, 0.3, 0.03, M.dark, -6.4, 1.9, -D / 2 + 0.28);

      ctx.setBounds({
        minX: isHome ? -10.4 : -7.4, maxX: isHome ? 10.4 : 7.4,
        minZ: isHome ? -8.4 : -6.4, maxZ: isHome ? 8.4 : 6.4
      });
    },

    update: function (dt, now) {
      /* 店里老板偶尔动一动，别像木头人 */
      var o = VR.game.ownerNpc;
      if (o && o.n) {
        o.n.head.rotation.y = Math.sin(now * 0.0007) * 0.35;
      }
    }
  };

})(window.VR = window.VR || {});
