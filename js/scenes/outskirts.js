/* ================================================================
   场景：镇外
   —— 走出小镇之后的公路、农田、加油站
   —— 荒一点、安静一点 —— 也是"出事之后最危险"的地方
   ================================================================ */
(function (VR) {
  'use strict';

  VR.scenes = VR.scenes || {};

  VR.scenes.outskirts = {
    title: '镇外',
    subtitle: '出镇只有一条路 —— 天黑前最好回去',
    spawn: { x: 0, z: 2.0, yaw: Math.PI },
    look: { bg: 0xdce6ea, fog: 0xdce6ea, fogNear: 26, fogFar: 96,
            amb: 0.84, hemi: 0.30, key: 0.32, fill: 0.16 },

    build: function (ctx) {
      var T = ctx.T;
      var M = ctx.M;

      /* ---------- 地面 ---------- */
      ctx.box(90, 0.4, 90, M.grass, 0, -0.2, 0);
      ctx.box(10, 0.06, 70, M.asphalt, 0, 0.02, 0);
      for (var lm = 0; lm < 30; lm++) {
        ctx.box(0.16, 0.02, 1.6, M.paper, 0, 0.03, -34 + lm * 2.3);
      }
      [-5.6, 5.6].forEach(function (sx) {
        ctx.box(1.2, 0.08, 66, M.concrete, sx, 0.04, 0);
      });

      /* ---------- 农田 ---------- */
      [-16, 16].forEach(function (fx) {
        ctx.box(20, 0.10, 44, M.leafWarm, fx, 0.05, -6);
        for (var r = 0; r < 9; r++) {
          ctx.box(19, 0.10, 0.5, M.leafDeep, fx, 0.12, -26 + r * 5);
        }
      });

      /* ---------- 加油站 ---------- */
      var gas = ctx.group(13.0, 0, 12.0, 0);
      ctx.part(gas, 9.0, 0.9, 7.0, M.trim, 0, 5.4, 0);          /* 雨棚 */
      ctx.part(gas, 0.5, 5.0, 0.5, M.metal, -4.0, 2.5, 3.0);
      ctx.part(gas, 0.5, 5.0, 0.5, M.metal, 4.0, 2.5, 3.0);
      ctx.part(gas, 5.0, 3.6, 0.3, M.concrete, 0, 1.8, -3.4);    /* 便利店 */
      ctx.part(gas, 4.2, 1.5, 0.14, M.glass, 0, 2.2, -3.55);
      ctx.part(gas, 3.0, 0.7, 0.1, M.signGreen, 0, 3.9, -3.55);
      ctx.part(gas, 2.0, 0.14, 0.03, M.paper, -0.2, 3.95, -3.61);
      /* 加油机 */
      [[-2.2, 1.6], [2.2, 1.6]].forEach(function (pump) {
        ctx.part(gas, 0.7, 1.7, 0.6, M.trim, pump[0], 0.85, pump[1]);
        ctx.part(gas, 0.8, 0.6, 0.5, M.navy, pump[0], 1.7, pump[1]);
        ctx.part(gas, 0.3, 0.2, 0.05, M.paper, pump[0], 1.8, pump[1] - 0.28);
      });
      ctx.blockGroup(gas);

      /* ---------- 路灯 / 电线杆 ---------- */
      [-6.5, 6.5].forEach(function (sx) {
        for (var p = 0; p < 5; p++) {
          ctx.cyl(0.09, 0.11, 5.0, M.metal, sx, 2.5, -30 + p * 12, 10);
          ctx.partCyl(ctx.group(sx, 0, -30 + p * 12, 0), 0.24, 0.16, 0.32, M.lamp, 0, 5.1, 0, 12);
        }
      });

      /* ---------- 树 ---------- */
      function tree(x, z, s) {
        var g = ctx.group(x, 0, z, 0);
        ctx.partCyl(g, 0.16 * s, 0.20 * s, 2.2 * s, M.wood, 0, 1.1 * s, 0, 8);
        ctx.partSph(g, 1.0 * s, M.leafDeep, 0, 2.6 * s, 0);
        ctx.blockGroup(g);
      }
      tree(-11, 8, 1.1); tree(-11, -6, 0.9); tree(11, 4, 1.0); tree(11, -10, 1.05);
      tree(-8, 24, 1.0); tree(8, 26, 0.95);

      /* ---------- 回镇的路标 ---------- */
      var backSign = ctx.group(-6.0, 0, 2.0, 0);
      ctx.part(backSign, 0.16, 2.0, 0.16, M.metal, 0, 1.0, 0);
      ctx.part(backSign, 2.0, 0.55, 0.1, M.navy, 0, 2.1, 0);
      ctx.part(backSign, 1.4, 0.12, 0.03, M.paper, -0.1, 2.14, 0.06);
      ctx.hotspot(-6.0, 2.0, 0.55);
      ctx.interact('backToTown', backSign, new ctx.T.Vector3(0, 2.1, 0.1), function () {
        VR.engine.loadScene('town', { spawn: { x: 0, z: -48.0, yaw: 0 } });
      });

      /* ---------- 危险区提示：公路边 ---------- */
      var roadNpc = ctx.makeApproach({
        x: 7.5, z: 8.0, yaw: -1.4,
        shirt: M.slate, pants: M.cloth2, hair: M.hair3,
        speed: 0.7, stopAt: 1.7
      });
      ctx.interact('traffic', roadNpc.n.group, new ctx.T.Vector3(0, 1.35, 0.2), function () {
        VR.engine.warn('公路边', '这里没有路灯，车也开得快', 'traffic');
      });
      VR.TIPS.traffic = {
        title: '路口的警示',
        body: '小镇门口车多、视线被车挡住。过马路先看两边，' +
              '走人行横道，不要从车前面或车后面突然穿出来。' +
              '司机开车门时也看不见你 —— 离停在路边的车远一点。'
      };

      /* ---------- NPC ---------- */
      ctx.makePatrol({
        shirt: M.olive, pants: M.cloth2, hair: M.hair,
        speed: 0.6, path: [[-8.0, 16.0], [8.0, 16.0], [8.0, -10.0], [-8.0, -10.0]]
      });
      ctx.makeStatic({ x: 10.5, z: 12.0, yaw: Math.PI, shirt: M.sand, pants: M.cloth2, hair: M.hair2 });

      ctx.setBounds({ minX: -28.0, maxX: 28.0, minZ: -34.0, maxZ: 32.0 });
    }
  };

})(window.VR = window.VR || {});
