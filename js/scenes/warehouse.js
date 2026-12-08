/* ================================================================
   场景：废弃仓库
   —— 被骗走之后的落点。这里没有出口灯，只有一扇虚掩的门。
   —— 重点是让玩家意识到"不对劲"，并找到逃出去的路。
   ================================================================ */
(function (VR) {
  'use strict';

  VR.scenes = VR.scenes || {};

  VR.scenes.warehouse = {
    title: '废弃仓库',
    subtitle: '这不是你该来的地方 —— 找到出口，快走',
    spawn: { x: 0, z: 8.0, yaw: Math.PI },
    look: { bg: 0x3a3833, fog: 0x3a3833, fogNear: 5, fogFar: 26,
            amb: 0.34, hemi: 0.22, key: 0.16, fill: 0.10 },

    build: function (ctx) {
      var T = ctx.T;
      var M = ctx.M;

      /* ---------- 地面 / 墙 / 顶 ---------- */
      ctx.box(22, 0.4, 26, M.concrete, 0, -0.2, 0);
      ctx.box(0.5, 7.0, 26, M.dust, -11.0, 3.5, 0);
      ctx.box(0.5, 7.0, 26, M.dust,  11.0, 3.5, 0);
      ctx.box(22, 7.0, 0.5, M.dust, 0, 3.5, -13.0);
      ctx.box(22, 0.4, 26, M.roof, 0, 7.0, 0);
      /* 屋顶的破洞漏光 */
      ctx.box(3.0, 0.3, 2.6, M.lamp, 5.0, 6.85, -4.0);
      ctx.box(2.0, 0.3, 1.8, M.lamp, -6.5, 6.85, 3.0);

      /* ---------- 出口（一扇虚掩的门，唯一的出路） ---------- */
      var exitDoor = ctx.group(0, 0, -12.6, 0);
      ctx.part(exitDoor, 2.4, 3.2, 0.16, M.wood, -0.35, 1.6, 0);
      ctx.part(exitDoor, 0.5, 0.08, 0.08, M.metal, 0.1, 1.5, -0.12);
      /* 门缝透进来的光 */
      ctx.part(exitDoor, 0.12, 3.0, 0.04, M.lamp, -0.62, 1.5, -0.02);
      ctx.hotspot(0, -11.6, 0.7);
      ctx.interact('warehouseExit', exitDoor, new ctx.T.Vector3(-0.35, 1.6, 0.1), function () {
        VR.engine.fadeOut(700, function () {
          VR.engine.loadScene('community', { instant: true });
          VR.engine.fadeIn(600);
          VR.engine.showBanner('你逃了出来', '回到火车站外的小区 —— 以后别跟陌生人走');
        });
      });
      VR.TIPS.warehouseExit = {
        title: '出口',
        body: '门是虚掩的，外面有光。出去以后先站在人多的地方，' +
              '再想办法联系大人或警察。'
      };

      /* ---------- 危险提示牌 ---------- */
      var warn = ctx.group(-8.0, 0, -9.0, 0.4);
      ctx.part(warn, 0.07, 1.6, 0.07, M.metal, -0.6, 0.8, 0);
      ctx.part(warn, 0.07, 1.6, 0.07, M.metal, 0.6, 0.8, 0);
      ctx.part(warn, 1.4, 0.9, 0.05, M.caution, 0, 1.5, 0);
      ctx.part(warn, 1.0, 0.11, 0.02, M.dark, 0, 1.65, 0.04);
      ctx.part(warn, 0.8, 0.09, 0.02, M.dark, 0, 1.48, 0.04);
      ctx.hotspot(-8.0, -8.6, 0.55);
      ctx.interact('warehouseNote', warn, new ctx.T.Vector3(0, 1.5, 0.08));

      /* ---------- 杂物：货架 / 木箱 / 油桶 ---------- */
      function shelf(x, z, ry) {
        var g = ctx.group(x, 0, z, ry);
        for (var i = 0; i < 4; i++) {
          ctx.part(g, 3.2, 0.08, 0.9, M.rust, 0, 0.5 + i * 0.72, 0);
        }
        for (var p = 0; p < 4; p++) {
          ctx.part(g, 0.09, 2.8, 0.09, M.rust, -1.5 + p * 1.0, 1.4, -0.4);
          ctx.part(g, 0.09, 2.8, 0.09, M.rust, -1.5 + p * 1.0, 1.4, 0.4);
        }
        ctx.blockGroup(g);
      }
      shelf(-7.5, 2.0, 0);
      shelf(-7.5, -3.0, 0);
      shelf(7.5, 3.5, 0);
      shelf(7.5, -2.0, 0);

      function crates(x, z, n) {
        for (var i = 0; i < n; i++) {
          var g = ctx.group(x + (i % 2) * 1.05, 0, z + Math.floor(i / 2) * 1.05, (i * 0.3) % 1);
          ctx.part(g, 1.0, 0.9, 1.0, M.crate, 0, 0.45, 0);
          ctx.part(g, 1.05, 0.08, 1.05, M.wood, 0, 0.9, 0);
          ctx.blockGroup(g);
        }
      }
      crates(-3.5, 6.5, 3);
      crates(3.0, -6.0, 2);
      crates(-4.0, -8.5, 2);

      function barrel(x, z) {
        var g = ctx.group(x, 0, z, 0);
        ctx.partCyl(g, 0.34, 0.34, 0.9, M.rust, 0, 0.45, 0, 16);
        ctx.partCyl(g, 0.36, 0.36, 0.06, M.dark, 0, 0.68, 0, 16);
        ctx.partCyl(g, 0.36, 0.36, 0.06, M.dark, 0, 0.24, 0, 16);
        ctx.blockGroup(g);
      }
      barrel(-1.8, 4.0); barrel(-1.1, 4.6); barrel(1.4, -3.2);

      /* ---------- 废灯 ---------- */
      var lamp = ctx.group(0, 0, 0, 0);
      ctx.part(lamp, 1.6, 0.08, 0.08, M.metal, 0, 5.6, 0);
      ctx.part(lamp, 0.9, 0.22, 0.5, M.dark, 0, 5.5, 0);
      ctx.part(lamp, 0.7, 0.06, 0.34, M.lamp, 0, 5.4, 0);

      /* ---------- 破窗户 ---------- */
      for (var w = 0; w < 4; w++) {
        var wz = -9 + w * 5.5;
        ctx.box(0.14, 1.2, 1.8, M.glass, 11.0, 4.2, wz);
        ctx.box(0.14, 1.4, 0.12, M.dark, 11.0, 4.2, wz - 0.95);
        ctx.box(0.14, 1.4, 0.12, M.dark, 11.0, 4.2, wz + 0.95);
      }

      /* ---------- 把玩家进来时的骗子留在原地 ---------- */
      var trickster = ctx.makeStatic({
        x: -1.4, z: 9.0, yaw: Math.PI,
        shirt: M.plum, pants: M.cloth2, hair: M.hair2
      });
      VR.game.tricksterNpc = trickster;
      /* 他现在不动了，也不再搭话 */
      ctx.interact('trickster', trickster.n.group, new ctx.T.Vector3(0, 1.35, 0.2));

      ctx.setBounds({ minX: -10.4, maxX: 10.4, minZ: -12.4, maxZ: 12.4 });
    }
  };

})(window.VR = window.VR || {});
