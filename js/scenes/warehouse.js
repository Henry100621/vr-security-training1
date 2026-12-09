/* ================================================================
   场景：废弃仓库
   —— 是一个能走动的 place：地面、货架、货箱、通风、侧门
   —— 但玩家被骗子带进来时，是**被绑着**的状态
   —— 仓库里有被绑的人质，警察来了才能救出去
   ================================================================ */
(function (VR) {
  'use strict';

  VR.scenes = VR.scenes || {};

  VR.scenes.warehouse = {
    title: '废弃仓库',
    subtitle: '你到了一个不该来的地方',
    /* 被绑在左侧，面朝侧门（警察进来的方向） */
    spawn: { x: -4.0, z: 6.5, yaw: -1.9 },
    look: { bg: 0x3d3a35, fog: 0x3d3a35, fogNear: 6, fogFar: 30,
            amb: 0.52, hemi: 0.30, key: 0.16, fill: 0.12 },

    build: function (ctx) {
      var T = ctx.T;
      var M = ctx.M;

      /* ============================================================
         空间：18 x 20 的仓库，有高窗透光
         ============================================================ */
      ctx.box(18, 0.4, 20, M.concrete, 0, -0.2, 0);
      ctx.box(0.5, 6.0, 20, M.dust, -9.0, 3.0, 0);
      ctx.box(0.5, 6.0, 20, M.dust,  9.0, 3.0, 0);
      ctx.box(18, 6.0, 0.5, M.dust, 0, 3.0, -10.0);
      ctx.box(18, 6.0, 0.5, M.dust, 0, 3.0, 10.0);
      ctx.box(18, 0.4, 20, M.roof, 0, 6.0, 0);

      /* 高窗 —— 光从窗户斜射进来 */
      [-5.5, 0, 5.5].forEach(function (wz) {
        ctx.box(0.16, 1.3, 3.2, M.glass, -8.8, 4.4, wz);
        ctx.box(0.16, 1.3, 3.2, M.glass,  8.8, 4.4, wz);
        ctx.box(0.22, 0.16, 3.6, M.metal, -8.8, 4.4, wz);
        /* 窗下的光斑 */
        ctx.box(3.0, 0.02, 3.4, ctx.mat(0xb9b3a2), -6.6, 0.02, wz);
        ctx.box(3.0, 0.02, 3.4, ctx.mat(0xb9b3a2),  6.6, 0.02, wz);
      });
      /* 房顶吊灯 —— 仓库本来就该有灯，太暗玩家看不清东西 */
      [-5.0, 4.0].forEach(function (lz) {
        ctx.box(1.8, 0.14, 0.5, M.dark, 0, 5.5, lz);
        ctx.box(1.5, 0.06, 0.34, M.lamp, 0, 5.42, lz);
        ctx.box(0.05, 0.8, 0.05, M.metal, -0.7, 5.9, lz);
        ctx.box(0.05, 0.8, 0.05, M.metal, 0.7, 5.9, lz);
      });

      /* ============================================================
         货架 / 货箱 / 杂物
         ============================================================ */
      function shelf(x, z, ry) {
        var g = ctx.group(x, 0, z, ry);
        for (var i = 0; i < 4; i++) {
          ctx.part(g, 4.0, 0.10, 1.0, M.rust, 0, 0.6 + i * 1.3, 0);
        }
        for (var p = 0; p < 5; p++) {
          ctx.part(g, 0.10, 5.2, 0.10, M.rust, -1.9 + p * 0.95, 2.6, -0.45);
          ctx.part(g, 0.10, 5.2, 0.10, M.rust, -1.9 + p * 0.95, 2.6, 0.45);
        }
        ctx.blockGroup(g);
      }
      shelf(-6.0, -4.0, 0);
      shelf(-6.0, 4.0, 0);
      shelf(6.0, -4.0, 0);
      shelf(6.0, 4.0, 0);

      function crates(x, z, n) {
        for (var i = 0; i < n; i++) {
          var g = ctx.group(x + (i % 2) * 1.1, 0, z + Math.floor(i / 2) * 1.1, (i * 0.4) % 1);
          ctx.part(g, 1.0, 0.9, 1.0, M.crate, 0, 0.45, 0);
          ctx.part(g, 1.05, 0.09, 1.05, M.wood, 0, 0.92, 0);
          ctx.blockGroup(g);
        }
      }
      crates(-3.0, -1.0, 4);
      crates(3.0, 1.0, 3);
      crates(-7.5, 7.5, 2);

      function barrel(x, z) {
        var g = ctx.group(x, 0, z, 0);
        ctx.partCyl(g, 0.34, 0.34, 0.9, M.rust, 0, 0.45, 0, 16);
        ctx.partCyl(g, 0.36, 0.36, 0.06, M.dark, 0, 0.68, 0, 16);
        ctx.partCyl(g, 0.36, 0.36, 0.06, M.dark, 0, 0.24, 0, 16);
        ctx.blockGroup(g);
      }
      barrel(-1.5, 3.0); barrel(-0.7, 3.6); barrel(1.2, -6.5); barrel(2.0, -6.0);

      /* 角落里的办公桌 */
      var desk = ctx.group(7.4, 0, -8.0, 0.4);
      ctx.part(desk, 2.2, 0.08, 1.0, M.wood, 0, 0.78, 0);
      ctx.part(desk, 0.08, 0.76, 0.08, M.metal, -1.0, 0.38, -0.4);
      ctx.part(desk, 0.08, 0.76, 0.08, M.metal, 1.0, 0.38, -0.4);
      ctx.part(desk, 0.08, 0.76, 0.08, M.metal, -1.0, 0.38, 0.4);
      ctx.part(desk, 0.08, 0.76, 0.08, M.metal, 1.0, 0.38, 0.4);
      ctx.part(desk, 0.5, 0.36, 0.04, M.paper, -0.4, 0.85, 0.1);
      ctx.part(desk, 0.7, 0.05, 0.5, M.dark, 0.5, 0.84, -0.1);
      ctx.blockGroup(desk);

      /* ============================================================
         人质 —— 被绑着的人（警察来了才能救）
         ============================================================ */
      function hostage(x, z, shirt, hair, skin) {
        var n = ctx.makeNpc({ shirt: shirt, pants: M.cloth2, hair: hair, skin: skin });
        n.group.position.set(x, 0, z);
        n.group.rotation.y = Math.PI * 0.15;
        /* 坐姿 + 绑住 */
        n.legL.rotation.x = -1.45; n.legR.rotation.x = -1.45;
        n.kneeL.rotation.x = 1.50; n.kneeR.rotation.x = 1.50;
        n.armL.rotation.x = -0.7; n.armR.rotation.x = -0.7;
        n.group.position.y = -0.29;
        ctx.scene.add(n.group);
        /* 绳子 */
        var rope = ctx.group(x, 0, z, 0);
        ctx.part(rope, 0.62, 0.09, 0.09, M.caution, 0, 0.95, 0.30);
        ctx.part(rope, 0.09, 0.55, 0.09, M.caution, -0.26, 0.75, 0.30);
        ctx.part(rope, 0.09, 0.55, 0.09, M.caution, 0.26, 0.75, 0.30);
        ctx.scene.add(rope);
        VR.game.hostages = VR.game.hostages || [];
        VR.game.hostages.push({ x: x, z: z, npc: n });
        return n;
      }
      /* 人质分散在两侧，别挡住玩家正前方的路 */
      hostage(-5.6, 4.2, M.slate, M.hair3, M.skin);
      hostage(5.6, 3.6, M.terracotta, M.hair2, M.skin);
      hostage(-7.0, 8.0, M.caution, M.hair, M.skin);

      /* 绑住玩家的绳子（玩家被绑时显示） */
      var bindRope = ctx.group(-4.0, 0, 6.5, 0);
      ctx.part(bindRope, 0.66, 0.10, 0.10, M.caution, 0, 1.0, 0.32);
      ctx.part(bindRope, 0.10, 0.58, 0.10, M.caution, -0.28, 0.78, 0.32);
      ctx.part(bindRope, 0.10, 0.58, 0.10, M.caution, 0.28, 0.78, 0.32);
      ctx.part(bindRope, 0.08, 1.4, 0.08, M.metal, 0, 0.7, 0.42);
      ctx.scene.add(bindRope);
      VR.game.bindRope = bindRope;
      /* 有工具的话，绳子是能割断的 —— 这也是一条出路 */
      ctx.registerBreakable('cutRope', bindRope, new ctx.T.Vector3(0, 0.9, 0.3), 2, function () {
        VR.game.bound = false;
        VR.game.boundBy = null;
        VR.engine.showBanner('绳子断了', '你自由了 —— 快跑！');
      });

      /* ============================================================
         出口：侧面的小门 —— 警察从这儿进来
         ============================================================ */
      var sideDoor = ctx.group(8.7, 0, -6.0, -Math.PI / 2);
      ctx.part(sideDoor, 2.0, 3.0, 0.16, M.metal, 0, 1.5, 0);
      ctx.part(sideDoor, 1.3, 2.2, 0.06, M.glass, 0, 1.6, -0.10);
      ctx.part(sideDoor, 0.24, 0.07, 0.07, M.paper, 0.5, 1.3, -0.12);
      ctx.scene.add(sideDoor);
      /* 门外的光 —— 警察来的方向 */
      ctx.box(2.6, 3.2, 0.1, M.lamp, 9.3, 1.6, -6.0);

      /* 门内的提示牌 */
      var exitG = ctx.group(8.6, 0, -3.4, -Math.PI / 2);
      ctx.part(exitG, 1.6, 0.5, 0.06, M.signGreen, 0, 2.4, 0);
      ctx.part(exitG, 1.1, 0.12, 0.03, M.paper, -0.1, 2.44, 0.04);
      ctx.hotspot(8.2, -3.4, 0.55);
      ctx.interact('warehouseExit', exitG, new ctx.T.Vector3(0, 2.4, 0.08), function () {
        VR.engine.loadScene('town', { spawn: { x: 0, z: 24.0, yaw: 0 } });
        VR.engine.showBanner('你逃出来了', '回到小镇 —— 以后别跟陌生人走');
      });
      VR.TIPS.warehouseExit = {
        title: '侧门',
        body: '门没锁严，外面有光。出去以后先站在能看到人的地方，' +
              '再想办法联系大人或报警。'
      };

      /* 仓库里的提示牌 */
      var warn = ctx.group(-8.6, 0, -8.0, Math.PI / 2);
      ctx.part(warn, 0.07, 1.6, 0.07, M.metal, -0.6, 0.8, 0);
      ctx.part(warn, 0.07, 1.6, 0.07, M.metal, 0.6, 0.8, 0);
      ctx.part(warn, 1.4, 0.9, 0.05, M.caution, 0, 1.5, 0);
      ctx.part(warn, 1.0, 0.11, 0.02, M.dark, 0, 1.65, 0.04);
      ctx.part(warn, 0.8, 0.09, 0.02, M.dark, 0, 1.48, 0.04);
      ctx.hotspot(-8.2, -8.0, 0.55);
      ctx.interact('warehouseNote', warn, new ctx.T.Vector3(0, 1.5, 0.08));

      /* 骗子留在仓库里（站在玩家侧前方，不要贴脸） */
      var trickster = ctx.makeStatic({
        x: 2.6, z: 4.4, yaw: Math.PI,
        shirt: M.plum, pants: M.cloth2, hair: M.hair2
      });
      ctx.hotspot(2.6, 4.4, 0.55);
      ctx.interact('trickster', trickster.n.group, new ctx.T.Vector3(0, 1.35, 0.2));
      VR.game.tricksterNpc = trickster;

      ctx.setBounds({ minX: -8.2, maxX: 8.2, minZ: -9.2, maxZ: 9.2 });
    },

    update: function (dt, now) {
      /* 被绑状态：玩家不能动，绳子跟着 */
      if (VR.game.bound) {
        VR.engine.player.pos.x = -4.0;
        VR.engine.player.pos.z = 6.5;
      }
      /* 人质的绳子轻微晃动 */
      if (VR.game.hostages) {
        for (var i = 0; i < VR.game.hostages.length; i++) {
          VR.game.hostages[i].npc.head.rotation.y = Math.sin(now * 0.0006 + i) * 0.4;
        }
      }
    }
  };

})(window.VR = window.VR || {});
