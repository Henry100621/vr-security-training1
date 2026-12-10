/* ================================================================
   共享引擎 —— 渲染器 / 玩家 / 碰撞 / NPC / 交互 / 场景切换
   各个场景（js/scenes/*.js）只负责"摆东西"，共用这里的运行时。

   零构建：普通 <script src> 引入，不用 ES module ——
   file:// 下 ESM 会被 CORS 拦掉（origin 'null'）。
   ================================================================ */
(function (VR) {
  'use strict';

  var T = null;
  var renderer, scene, camera, raycaster, controls, avatar;
  var hungerPips3D = [];
  var interactRoots = {};      // tipKey -> { group, focus(Vector3 局部), onInteract? }
  var blockers = [];           // Box3 碰撞体
  var occluders = [];          // Mesh，用于遮挡射线
  var npcs = [];               // 场景里的 NPC
  var rings = [];              // 头顶脉冲光环
  var mode = 'first';          // 'first' | 'third'
  var currentTarget = null;
  var stage, tipBox, tipTitle, tipBody, statusEl, statusTx, modeBtn, reticle, hintEl;
  var css3d, cssRoom, fadeEl;

  var CEIL_H = 6.4;
  var EYE_H  = 1.60;           // 成人眼高
  var WALK = 3.0, RUN = 6.4;
  var PLAYER_R = 0.34, PLAYER_H = 1.75;
  var STEP_UP = 0.55;          // 可跨上的高度
  var INTERACT_DIST = 2.5;     // 交互距离
  var INTERACT_DOT = 0.50;     // 视线锥角余弦（约 60°）
  var BOUNDS = { minX: -12.4, maxX: 12.4, minZ: -12.4, maxZ: 10.4 };

  var player = { pos: null, vy: 0 };
  var keys = {};
  var locked = false;          // 对话中：锁住移动
  var onFrame = null;          // 场景每帧回调
  var onUpdate = null;         // 全局每帧回调（app.js 的剧情逻辑）

  /* ---------- 舞台元素 ---------- */
  function grabDom() {
    stage    = document.getElementById('stage');
    tipBox   = document.getElementById('tip');
    tipTitle = document.getElementById('tipTitle');
    tipBody  = document.getElementById('tipBody');
    statusEl = document.getElementById('status');
    statusTx = document.getElementById('statusText');
    modeBtn  = document.getElementById('modeBtn');
    reticle  = document.getElementById('reticle');
    hintEl   = document.getElementById('hint');
    css3d    = document.getElementById('css3d');
    cssRoom  = document.getElementById('cssRoom');
    fadeEl   = document.getElementById('fade');
  }

  /* ================================================================
     材质
     ================================================================ */
  function mat(color, opts) {
    opts = opts || {};
    return new T.MeshLambertMaterial(Object.assign({ color: color }, opts));
  }
  var M = {};

  function initMaterials() {
    M = {
      floor:  mat(0xcfcfc9),
      grid:   new T.LineBasicMaterial({ color: 0xb4b4ac, transparent: true, opacity: 0.8 }),
      wall:   mat(0xfbfaf7),
      wallIn: mat(0xd0d0c8),
      ceil:   mat(0xecece6),
      lamp:   mat(0xfdfdfa),
      trim:   mat(0xd9d9d2),
      desk:   mat(0xe8e8e2),
      metal:  mat(0xc9c9c2),
      belt:   mat(0xb4543f),
      leaf:   mat(0x94a48c),
      pot:    mat(0xd2d2cb),
      glass:  mat(0xeef4f6),
      screen: mat(0x454b52),
      skin:   mat(0x9aa0a8),
      cloth:  mat(0x59636f),
      cloth2: mat(0x6b7480),
      panel:  mat(0xfdfdfc),
      button: mat(0xb4543f),
      ring:   new T.MeshBasicMaterial({ color: 0xb4543f, transparent: true, opacity: 0.55, side: T.DoubleSide }),
      hot:    new T.MeshBasicMaterial({ color: 0xb4543f, transparent: true, opacity: 0.32, side: T.DoubleSide }),

      /* ---------- 装饰与角色用色（低饱和，保持浅色克制的基调） ---------- */
      signGreen:  mat(0x4f9d6a),
      signGlow:   new T.MeshBasicMaterial({ color: 0x9fe0bd }),
      caution:    mat(0xd7a648),
      fire:       mat(0xbf4a3c),
      navy:       mat(0x33475b),
      navyLt:     mat(0x4d6a80),
      teal:       mat(0x5b8a7c),
      sand:       mat(0xbda886),
      olive:      mat(0x87905f),
      slate:      mat(0x6a7b92),
      plum:       mat(0x8a7286),
      terracotta: mat(0xb2745f),
      wood:       mat(0x9c815f),
      leafDeep:   mat(0x6f8659),
      leafWarm:   mat(0x9aa877),
      binBlue:    mat(0x4f7fa3),
      binGreen:   mat(0x6b8f5c),
      binGray:    mat(0x9a9a92),
      led:        new T.MeshBasicMaterial({ color: 0x6fa8d0 }),
      paper:      mat(0xf6f4ec),
      hair:       mat(0x4a423b),
      hair2:      mat(0x6b5c4c),
      hair3:      mat(0x2f2a26),
      shoe:       mat(0x3a3a38),

      /* ---------- 户外 / 仓库 ---------- */
      sky:        mat(0xd7e3ea),
      grass:      mat(0x9fae8c),
      soil:       mat(0x6b5c4a),
      asphalt:    mat(0x8d8d88),
      ballast:    mat(0x9c948a),
      steel:      mat(0xb8bcc0),
      rust:       mat(0x8a6a52),
      concrete:   mat(0xb0aea6),
      brick:      mat(0x9c7f6c),
      roof:       mat(0x6d6a63),
      window2:    mat(0x9fb4bd),
      water:      mat(0x7d9aa6),
      dust:       mat(0x6e6459),
      crate:      mat(0x9b8358),
      dark:       mat(0x2b2a28)
    };
    /* 这些材质是全局共用的 —— 切场景的时候不能释放它们。
       释放了下个场景要重新编译着色器、重新上传贴图 —— 进店会卡一下 */
    for (var mk in M) {
      if (M[mk] && M[mk].userData) M[mk].userData.shared = true;
    }
  }

  /* ================================================================
     几何工具
     ================================================================ */
  function box(w, h, d, m, x, y, z) {
    var o = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    scene.add(o);
    return o;
  }
  /* 既是实体又登记为碰撞体 */
  function solid(w, h, d, m, x, y, z, noBlock) {
    var o = box(w, h, d, m, x, y, z);
    if (!noBlock) {
      o.updateMatrixWorld(true);
      var b = new T.Box3().setFromObject(o);
      blockers.push(b);
      occluders.push(o);
    }
    return o;
  }
  function cyl(rt, rb, h, m, x, y, z, seg) {
    var o = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 20), m);
    o.position.set(x, y, z); scene.add(o); return o;
  }
  function sphere(r, m, x, y, z, seg) {
    var o = new T.Mesh(new T.SphereGeometry(r, seg || 18, seg || 14), m);
    o.position.set(x, y, z); scene.add(o); return o;
  }
  /* 地面上的可交互提示圈。y 要高于当地面（马路 0.05 / 人行道 0.09），否则会被埋掉 */
  function hotspot(x, z, r, y) {
    var o = new T.Mesh(new T.RingGeometry(r, r + 0.14, 56), M.hot);
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, (y === undefined ? 0.02 : y), z);
    scene.add(o); return o;
  }
  /* 成组摆放：把局部坐标的部件挂到一个 Group 上 */
  function group(x, y, z, ry) {
    var g = new T.Group();
    g.position.set(x, y, z);
    if (ry) g.rotation.y = ry;
    scene.add(g);
    return g;
  }
  function part(parent, w, h, d, m, x, y, z) {
    var o = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z); parent.add(o); return o;
  }
  function partCyl(parent, rt, rb, h, m, x, y, z, seg) {
    var o = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 16), m);
    o.position.set(x, y, z); parent.add(o); return o;
  }
  function partSph(parent, r, m, x, y, z) {
    var o = new T.Mesh(new T.SphereGeometry(r, 14, 10), m);
    o.position.set(x, y, z); parent.add(o); return o;
  }
  /* 让整个 Group 参与碰撞（家具挡住玩家），但不进 occluders —— */
  /* 否则家具会挡住射线，导致交互目标点不到 */
  function blockGroup(g) {
    g.updateMatrixWorld(true);
    blockers.push(new T.Box3().setFromObject(g));
    return g;
  }
  /* 只挡人、不画东西 —— 用在"门里是外面的街景，但人走不出去"这种地方 */
  function invisibleBlocker(w, h, d, x, y, z) {
    var o = new T.Mesh(new T.BoxGeometry(w, h, d), M.dark);
    o.position.set(x, y, z);
    o.visible = false;
    scene.add(o);
    o.updateMatrixWorld(true);
    blockers.push(new T.Box3().setFromObject(o));
    return o;
  }

  /* ================================================================
     贴图平面 —— 用 canvas 画出来再贴上去
     地面上的"出口指引"、墙上的指示牌，都是这样画的
     flat = true 时平铺在地面上，否则竖着挂
     ================================================================ */
  /* mirror = true：贴图左右翻转。
     竖着的牌子转到 180 度朝外时，贴图会被镜像 —— 打开这个开关字才正 */
  var decalCache = {};
  function decal(draw, w, h, x, y, z, ry, flat, parent, mirror, cacheKey) {
    var tex = null;
    if (cacheKey && decalCache[cacheKey]) {
      tex = decalCache[cacheKey];          /* 同样的字不必每次重画 —— 画中文很慢 */
    } else {
      var c = document.createElement('canvas');
      /* 画布比例跟着平面走 —— 不然字会被拉长 */
      /* 分辨率给足 1024 —— 牌子上的中文才清楚 */
      c.width = 1024;
      c.height = Math.max(96, Math.round(1024 * h / w));
      var g2 = c.getContext('2d');
      draw(g2, c.width, c.height);
      tex = new T.CanvasTexture(c);
      tex.userData.owned = true;
      if (cacheKey) decalCache[cacheKey] = tex;
    }
    if (mirror) {
      tex.wrapS = T.RepeatWrapping;
      tex.repeat.x = -1;
      tex.offset.x = 1;
    }
    var mm = new T.MeshBasicMaterial({
      map: tex, transparent: true, depthWrite: false, side: T.DoubleSide
    });
    if (cacheKey) mm.userData.shared = true;   /* 缓存的材质不释放 */
    var mesh = new T.Mesh(new T.PlaneGeometry(w, h), mm);
    var grp = new T.Group();
    grp.position.set(x, y, z);
    if (ry) grp.rotation.y = ry;
    grp.add(mesh);
    if (flat) mesh.rotation.x = -Math.PI / 2;
    if (parent) parent.add(grp); else scene.add(grp);
    return grp;
  }
  /* 平铺在地面上的一小块贴图。y 默认高于街面，免得被马路和人行道盖住 */
  function floorDecal(draw, w, d, x, z, ry, y, cacheKey) {
    return decal(draw, w, d, x, (y === undefined ? 0.12 : y), z, ry, true, null, false, cacheKey);
  }

  /* ================================================================
     注册可交互对象
     ================================================================ */
  /* 材质在这里克隆，而不是集中在一个固定的循环里， */
  /* 这样后面新增的可交互对象也能正常高亮 */
  function registerInteract(key, g, focusLocal, onInteract) {
    interactRoots[key] = { group: g, focus: focusLocal, onInteract: onInteract };
    g.traverse(function (o) {
      if (o.isMesh) { o.material = o.material.clone(); o.userData.tipKey = key; }
    });
    /* 如果这是一个 NPC，把"焦点在哪"告诉它 —— */
    /* 接近型 NPC 要站在玩家看得见的位置，而不是走过玩家身边 */
    for (var i = 0; i < npcs.length; i++) {
      if (npcs[i].n && npcs[i].n.group === g) {
        npcs[i].focusWorld = function () {
          return worldFocus(key);
        };
        break;
      }
    }
  }

  /* 可破坏的物件 —— 钥匙是登记名，值是 { hp, onBreak } */
  var breakables = {};

  /* 登记一个"能被工具砸坏"的东西。
     手里有工具就直接砸坏，没工具就提示一下 */
  function registerBreakable(key, g, focusLocal, hp, onBreak, tipKey) {
    breakables[key] = { hp: hp, onBreak: onBreak };
    registerInteract(key, g, focusLocal, function () {
      var tool = VR.engine.bestTool ? VR.engine.bestTool() : null;
      if (tool) { doBreak(key, tool); return; }
      VR.engine.showTip(tipKey || key);
    });
    VR.TIPS[key] = {
      title: '砸不开',
      body: '光用手弄不动 —— 得有一件趁手的工具。' +
            '五金工具店有斧头、小刀、锤子、撬棍。'
    };
  }

  function doBreak(key, tool) {
    var b = breakables[key];
    if (!b) return;
    b.hp -= (tool.tool && tool.tool.power) || 1;
    if (b.hp <= 0) {
      delete breakables[key];
      if (b.onBreak) b.onBreak();
      VR.engine.showBanner('砸坏了', '这下能过去了');
    } else {
      VR.engine.showBanner('砸了一下', '还不够 —— 再来几下');
    }
  }

  /* ================================================================
     碰撞 / 重力 / 移动
     ================================================================ */
  function playerBox(x, y, z) {
    var b = new T.Box3();
    b.min.set(x - PLAYER_R, y + 0.06, z - PLAYER_R);
    b.max.set(x + PLAYER_R, y + PLAYER_H, z + PLAYER_R);
    return b;
  }
  /* 脚下的支撑面高度（0 = 地面，或某个可跨越的台面顶面） */
  function supportAt(x, z, feetY) {
    var g = 0;
    for (var i = 0; i < blockers.length; i++) {
      var b = blockers[i];
      if (b.max.y <= feetY + 0.05) continue;
      if (b.max.y > feetY + STEP_UP) continue;          // 太高，跨不上去
      if (x > b.min.x - PLAYER_R && x < b.max.x + PLAYER_R &&
          z > b.min.z - PLAYER_R && z < b.max.z + PLAYER_R) {
        if (b.max.y > g) g = b.max.y;
      }
    }
    return g;
  }
  /* 单轴移动 + 碰撞（分轴处理，撞墙时沿墙滑动） */
  function moveAxis(dx, dz) {
    var nx = player.pos.x + dx, nz = player.pos.z + dz;
    if (nx < BOUNDS.minX) nx = BOUNDS.minX;
    if (nx > BOUNDS.maxX) nx = BOUNDS.maxX;
    if (nz < BOUNDS.minZ) nz = BOUNDS.minZ;
    if (nz > BOUNDS.maxZ) nz = BOUNDS.maxZ;
    var cand = playerBox(nx, player.pos.y, nz);
    for (var i = 0; i < blockers.length; i++) {
      if (cand.intersectsBox(blockers[i])) return;      // 撞上了，这一步不走
    }
    player.pos.x = nx; player.pos.z = nz;
  }
  /* NPC 也用同一套碰撞，免得走进墙里 */
  /* 顺序很重要：先试斜向整体位移，撞到就退化成单轴 —— */
  /* 这样 NPC 会沿着墙滑行，而不是一头撞在墙上不动 */
  function npcMove(g, dx, dz, radius) {
    var r = radius || 0.34;
    var cand = new T.Box3();
    function free(mx, mz) {
      cand.min.set(g.position.x + mx - r, 0.06, g.position.z + mz - r);
      cand.max.set(g.position.x + mx + r, 1.7, g.position.z + mz + r);
      for (var i = 0; i < blockers.length; i++) {
        if (cand.intersectsBox(blockers[i])) return false;
      }
      return true;
    }
    if (free(dx, dz)) { g.position.x += dx; g.position.z += dz; return; }
    if (free(dx, 0)) { g.position.x += dx; return; }
    if (free(0, dz)) { g.position.z += dz; return; }
  }
  /* 视线是否被墙挡住 —— 用来判断 NPC 能不能直接走到玩家身边 */
  function hasLineOfSight(ax, az, bx, bz) {
    var dir = new T.Vector3(bx - ax, 0, bz - az);
    var len = dir.length();
    if (len < 0.01) return true;
    dir.normalize();
    raycaster.set(new T.Vector3(ax, 1.2, az), dir);
    raycaster.far = len - 0.4;
    var hits = raycaster.intersectObjects(occluders, false);
    return hits.length === 0;
  }
  /* 站在墙里没有？往四周找一个空位挪出来 —— */
  function inWall(x, z) {
    var b = playerBox(x, player.pos.y, z);
    for (var i = 0; i < blockers.length; i++) {
      if (b.intersectsBox(blockers[i])) return true;
    }
    return false;
  }
  function unstick() {
    var p = player.pos;
    if (!inWall(p.x, p.z)) return false;
    for (var r = 0.35; r <= 5; r += 0.35) {
      for (var a = 0; a < 16; a++) {
        var ang = a / 16 * Math.PI * 2;
        var x = p.x + Math.cos(ang) * r;
        var z = p.z + Math.sin(ang) * r;
        if (!inWall(x, z)) { p.x = x; p.z = z; return true; }
      }
    }
    return false;
  }

  function updatePlayer(dt) {
    if (locked) { player.vy -= 24 * dt; player.pos.y += player.vy * dt;
      if (player.pos.y < 0) { player.pos.y = 0; player.vy = 0; } return; }
    /* 被绑住：站着不动 */
    if (VR.game && VR.game.bound) { player.vy -= 24 * dt; player.pos.y += player.vy * dt;
      if (player.pos.y < 0) { player.pos.y = 0; player.vy = 0; } return; }
    var f = 0, s = 0;
    if (keys.KeyW || keys.ArrowUp) f += 1;
    if (keys.KeyS || keys.ArrowDown) f -= 1;
    if (keys.KeyD || keys.ArrowRight) s += 1;
    if (keys.KeyA || keys.ArrowLeft) s -= 1;
    var yaw = controls.yaw;
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    var rx =  Math.cos(yaw), rz = -Math.sin(yaw);
    var sp = (keys.ShiftLeft || keys.ShiftRight) ? RUN : WALK;
    var len = Math.hypot(f, s);
    if (len > 0) {
      f /= len; s /= len;
      var dx = (fx * f + rx * s) * sp * dt;
      var dz = (fz * f + rz * s) * sp * dt;
      /* 分步移动：单步不超过 0.12m，低帧率下也不会穿墙 */
      var steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
      for (var i = 0; i < steps; i++) {
        moveAxis(dx / steps, 0);
        moveAxis(0, dz / steps);
      }
    }
    /* 重力 */
    player.vy -= 24 * dt;
    player.pos.y += player.vy * dt;
    var g = supportAt(player.pos.x, player.pos.z, player.pos.y);
    if (player.pos.y <= g) { player.pos.y = g; player.vy = 0; }
  }

  /* ================================================================
     交互（距离 + 视线 + E）
     ================================================================ */
  function worldFocus(key) {
    var e = interactRoots[key];
    e.group.updateMatrixWorld(true);
    return e.group.localToWorld(e.focus.clone());
  }
  function findTarget() {
    var camPos = camera.position;
    var dir = new T.Vector3();
    camera.getWorldDirection(dir);
    var best = null, bestD = INTERACT_DIST;
    Object.keys(interactRoots).forEach(function (k) {
      var e = interactRoots[k];
      var c = worldFocus(k);
      var d = c.distanceTo(camPos);
      var maxD = e.dist || INTERACT_DIST;
      if (d > maxD) return;
      var to = c.clone().sub(camPos).normalize();
      if (dir.dot(to) < INTERACT_DOT) return;            // 视线没对着
      /* 遮挡检查：射线打到的东西如果比目标更近且不是目标本身，被挡住 */
      var dist = c.clone().sub(camPos);
      var len = dist.length();
      raycaster.set(camPos, dist.clone().normalize());
      raycaster.far = len - 0.15;
      var hits = raycaster.intersectObjects(occluders, false);
      if (hits.length) return;
      best = k; bestD = d;
    });
    return best;
  }
  function setHighlight(key) {
    Object.keys(interactRoots).forEach(function (k) {
      interactRoots[k].group.traverse(function (o) {
        if (o.isMesh && o.material && o.material.emissive) {
          o.material.emissive.setHex(k === key ? 0x33383f : 0x000000);
        }
      });
    });
  }
  function showTip(key) {
    var t = VR.TIPS[key]; if (!t) return;
    tipTitle.textContent = t.title;
    tipBody.textContent = t.body;
    tipBox.classList.add('show');
  }
  function hideTip() { tipBox.classList.remove('show'); }

  /* ================================================================
     相机 / 视角
     ================================================================ */
  function updateCamera() {
    var yaw = controls.yaw;
    /* 天空穹顶跟着摄像机走 —— 不然走远了穹顶会被裁掉一块 */
    if (skyDome) skyDome.position.copy(camera.position);
    if (mode === 'first') {
      camera.position.set(player.pos.x, player.pos.y + EYE_H, player.pos.z);
      controls.apply();
      if (avatar) avatar.visible = false;
    } else {
      if (avatar) avatar.visible = true;
      avatar.position.set(player.pos.x, player.pos.y, player.pos.z);
      /* 模型正面朝 +Z，而玩家面朝 (-sin yaw, -cos yaw) —— 转半圈才对得上，
         不然第三人称看到的是自己的脸，人是倒着走的 */
      avatar.rotation.y = yaw + Math.PI;
      var focus = new T.Vector3(player.pos.x, player.pos.y + 1.30, player.pos.z);
      var back = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(3.6);
      var want = focus.clone().add(back);
      want.y = player.pos.y + 2.30 + controls.pitch * 0.7;
      /* 相机不要穿墙：从焦点往目标位置采样，撞到障碍就停在最近的安全点 */
      var dir = want.clone().sub(focus), steps = 10;
      for (var i = 1; i <= steps; i++) {
        var p = focus.clone().add(dir.clone().multiplyScalar(i / steps));
        var hit = false;
        for (var j = 0; j < blockers.length; j++) {
          if (playerBox(p.x, p.y - 1.2, p.z).intersectsBox(blockers[j])) { hit = true; break; }
        }
        if (hit) { want = focus.clone().add(dir.clone().multiplyScalar((i - 1) / steps)); break; }
      }
      /* 摄像机慢慢挪过去，而不是一下子跳 —— 贴着墙看别处时最难受的就是这个 */
      if (!camSmooth) camSmooth = want.clone();
      camSmooth.lerp(want, Math.min(1, frameDt * 9));
      camera.position.copy(camSmooth);
      camera.lookAt(focus);
    }
  }
  /* 状态文案随「视角 + 是否锁定指针」一起变，两处都要用同一份 */
  function refreshStatus() {
    if (controls.isLocked) {
      statusTx.textContent = (mode === 'first')
        ? '第一人称 · WASD 移动 · 鼠标转头 · E 交互 · Esc 解锁'
        : '第三人称 · WASD 移动 · 鼠标转头 · V 切第一人称';
    } else {
      statusTx.textContent = (mode === 'first')
        ? '第一人称 · 点击画面锁定鼠标，WASD 移动，E 交互，V 切换视角'
        : '第三人称 · 点击画面锁定鼠标，WASD 移动，V 切第一人称';
    }
  }
  function setMode(m) {
    mode = m;
    modeBtn.textContent = (mode === 'first') ? '切换为第三人称' : '切换为第一人称';
    if (reticle) reticle.style.display = (mode === 'first') ? 'block' : 'none';
    if (mode === 'first') {
      if (avatar) avatar.visible = false;
      controls.pitch = Math.max(controls.minPitch, Math.min(controls.maxPitch, controls.pitch));
    } else {
      if (avatar) avatar.visible = true;
      hideTip();
    }
    updateCamera();
    refreshStatus();
  }

  /* ================================================================
     PointerLockControls（内联实现，API 与 three.js 官方一致）
     ================================================================ */
  function makePointerLockControls(camera, dom) {
    var self = {
      camera: camera,
      domElement: dom,
      isLocked: false,
      yaw: 0,
      pitch: 0,
      sensitivity: 0.0022,
      minPitch: -1.30,
      maxPitch: 1.30,
      onLockChange: null
    };
    self._onMouseMove = function (e) {
      if (!self.isLocked) return;
      self.yaw   -= (e.movementX || 0) * self.sensitivity;
      self.pitch -= (e.movementY || 0) * self.sensitivity;
      if (self.pitch < self.minPitch) self.pitch = self.minPitch;
      if (self.pitch > self.maxPitch) self.pitch = self.maxPitch;
      /* 手动看的时候，取消"慢慢转过去"的补间 */
      self.targetYaw = null;
    };
    /* 慢慢转过去 —— 进店的时候不至于"啪"一下被掰过头 */
    self.turnTo = function (yaw, pitch, seconds) {
      self.targetYaw = yaw;
      self.targetPitch = pitch || 0;
      self.turnTime = seconds || 0.45;
      self.turnT = 0;
      self.turnFromYaw = self.yaw;
      self.turnFromPitch = self.pitch;
    };
    self._stepTurn = function (dt) {
      if (self.targetYaw === null || self.targetYaw === undefined) return;
      self.turnT += dt;
      var k = Math.min(1, self.turnT / self.turnTime);
      /* 缓入缓出，转起来不生硬 */
      k = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      /* 走最短的那一边 */
      var diff = ((self.targetYaw - self.turnFromYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      self.yaw = self.turnFromYaw + diff * k;
      self.pitch = self.turnFromPitch + ((self.targetPitch || 0) - self.turnFromPitch) * k;
      if (k >= 1) { self.targetYaw = null; self.turnFromYaw = self.yaw; }
    };
    self._onChange = function () {
      self.isLocked = (document.pointerLockElement === self.domElement);
      if (self.onLockChange) self.onLockChange(self.isLocked);
    };
    document.addEventListener('mousemove', self._onMouseMove);
    document.addEventListener('pointerlockchange', self._onChange);
    self.lock = function () {
      try {
        var p = self.domElement.requestPointerLock();
        if (p && p.catch) p.catch(function () { /* 浏览器拒绝时忽略 */ });
      } catch (e) { /* 刚按过 Esc 时浏览器会拒绝，忽略即可 */ }
    };
    self.unlock = function () { if (document.pointerLockElement) document.exitPointerLock(); };
    self.apply = function () {
      self.camera.rotation.order = 'YXZ';
      self.camera.rotation.set(self.pitch, self.yaw, 0);
    };
    return self;
  }

  /* ================================================================
     NPC
     ================================================================ */
  /* 造一个人：返回 group 和各部件引用，便于做动画
     上半身（躯干 / 头 / 手臂）挂在 body 子组上，
     这样坐姿时整体下移上半身、只弯腿，不用改每个部件的坐标 */
  function makeNpc(opt) {
    var g = new T.Group();
    var body = new T.Group();
    g.add(body);
    var shirt = opt.shirt, pants = opt.pants || M.cloth2, skin = opt.skin || M.skin;

    var torso = new T.Mesh(new T.CapsuleGeometry(0.30, 0.80, 6, 16), shirt);
    torso.position.y = 1.12; body.add(torso);

    var head = new T.Mesh(new T.SphereGeometry(0.195, 16, 12), skin);
    head.position.y = 1.86; body.add(head);

    /* 头发：半顶球，压在头顶 */
    var hair = new T.Mesh(new T.SphereGeometry(0.202, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
                          opt.hair || M.hair);
    hair.position.y = 1.88; body.add(hair);

    /* 手臂：pivot 放在肩部，才能绕肩摆动 */
    var armL = new T.Group(); armL.position.set(-0.37, 1.44, 0); body.add(armL);
    var armR = new T.Group(); armR.position.set( 0.37, 1.44, 0); body.add(armR);
    var foreL = new T.Mesh(new T.CapsuleGeometry(0.093, 0.52, 4, 10), shirt);
    foreL.position.y = -0.30; armL.add(foreL);
    var foreR = new T.Mesh(new T.CapsuleGeometry(0.093, 0.52, 4, 10), shirt);
    foreR.position.y = -0.30; armR.add(foreR);
    var handL = new T.Mesh(new T.SphereGeometry(0.082, 10, 8), skin);
    handL.position.y = -0.60; armL.add(handL);
    var handR = new T.Mesh(new T.SphereGeometry(0.082, 10, 8), skin);
    handR.position.y = -0.60; armR.add(handR);

    /* 腿：胯 → 膝 → 小腿 → 脚，两段式，坐姿才能真的弯膝 */
    var legL = new T.Group(); legL.position.set(-0.145, 0.80, 0); g.add(legL);
    var legR = new T.Group(); legR.position.set( 0.145, 0.80, 0); g.add(legR);
    var kneeL = new T.Group(); kneeL.position.y = -0.40; legL.add(kneeL);
    var kneeR = new T.Group(); kneeR.position.y = -0.40; legR.add(kneeR);
    var thighL = new T.Mesh(new T.CapsuleGeometry(0.112, 0.34, 4, 10), pants);
    thighL.position.y = -0.20; legL.add(thighL);
    var thighR = new T.Mesh(new T.CapsuleGeometry(0.112, 0.34, 4, 10), pants);
    thighR.position.y = -0.20; legR.add(thighR);
    var shinL = new T.Mesh(new T.CapsuleGeometry(0.098, 0.26, 4, 10), pants);
    shinL.position.y = -0.18; kneeL.add(shinL);
    var shinR = new T.Mesh(new T.CapsuleGeometry(0.098, 0.26, 4, 10), pants);
    shinR.position.y = -0.18; kneeR.add(shinR);
    var footL = new T.Mesh(new T.BoxGeometry(0.13, 0.09, 0.26), M.shoe);
    footL.position.set(0, -0.36, 0.05); kneeL.add(footL);
    var footR = new T.Mesh(new T.BoxGeometry(0.13, 0.09, 0.26), M.shoe);
    footR.position.set(0, -0.36, 0.05); kneeR.add(footR);

    /* 配件 */
    if (opt.cap) {
      var cap = new T.Mesh(new T.CylinderGeometry(0.205, 0.215, 0.10, 16), opt.cap);
      cap.position.y = 2.02; body.add(cap);
      var brim = new T.Mesh(new T.BoxGeometry(0.30, 0.026, 0.17), opt.cap);
      brim.position.set(0, 1.975, 0.16); body.add(brim);
    }
    if (opt.badge) {
      var bg = new T.Mesh(new T.BoxGeometry(0.075, 0.10, 0.02), M.paper);
      bg.position.set(-0.13, 1.34, 0.29); body.add(bg);
    }
    if (opt.belt) {
      var belt = new T.Mesh(new T.CylinderGeometry(0.315, 0.315, 0.09, 16), opt.belt);
      belt.position.y = 0.80; body.add(belt);
    }
    if (opt.bag) {
      var bag = new T.Mesh(new T.BoxGeometry(0.26, 0.32, 0.14), opt.bag);
      bag.position.set(0, 1.06, -0.30); body.add(bag);
    }
    if (opt.apron) {
      var ap = new T.Mesh(new T.BoxGeometry(0.40, 0.62, 0.05), opt.apron);
      ap.position.set(0, 0.98, 0.28); body.add(ap);
    }
    if (opt.carry) {
      /* 手里拎个袋子 */
      var bagG = new T.Group(); bagG.position.set(0.40, 0.82, 0.12); body.add(bagG);
      var bb = new T.Mesh(new T.BoxGeometry(0.22, 0.30, 0.16), opt.carry);
      bb.position.y = -0.16; bagG.add(bb);
    }
    /* 手持物：刀 / 对讲机等，挂在右手 */
    if (opt.hold) {
      var holdG = new T.Group(); holdG.position.set(0.40, 0.80, 0.10); body.add(holdG);
      var hb = new T.Mesh(new T.BoxGeometry(opt.hold.w || 0.06, opt.hold.h || 0.34, opt.hold.d || 0.02), opt.hold.m || M.steel);
      hb.position.y = -(opt.hold.h || 0.34) / 2; holdG.add(hb);
      opt.hold.group = holdG;
    }
    if (opt.scale) g.scale.setScalar(opt.scale);

    return { group: g, body: body, head: head, armL: armL, armR: armR,
             legL: legL, legR: legR, kneeL: kneeL, kneeR: kneeR,
             foreL: foreL, foreR: foreR };
  }

  /* ---- 路点巡逻：沿一条折线来回走 ---- */
  function makePatrol(opt) {
    var npc = makeNpc(opt);
    var path = opt.path;
    npc.group.position.set(path[0][0], 0, path[0][1]);
    scene.add(npc.group);
    var o = {
      n: npc, path: path, idx: 1, dir: 1,
      speed: opt.speed || 0.9, phase: 0,
      wait: 0, baseY: 0, kind: 'patrol'
    };
    npcs.push(o);
    return o;
  }

  /* ---- 站桩 NPC ---- */
  function makeStatic(opt) {
    var npc = makeNpc(opt);
    npc.group.position.set(opt.x, opt.y || 0, opt.z);
    npc.group.rotation.y = opt.yaw || 0;
    scene.add(npc.group);
    var o = { n: npc, path: null, baseY: opt.y || 0, kind: 'static',
              phase: Math.random() * 6.28, sway: Math.random() * 6.28,
              hp: opt.hp || 3, maxHp: opt.hp || 3, down: false };
    npcs.push(o);
    return o;
  }

  /* ---- 接近型 NPC：主动朝玩家走来，到近处停下 ---- */
  /* 嫌疑人搭话、骗子引诱都用这个：他会自己凑过来，而不是等你走过去 */
  /* route: 绕过隔断的路线（先走完路线，再直接走向玩家） */
  function makeApproach(opt) {
    var npc = makeNpc(opt);
    npc.group.position.set(opt.x, opt.y || 0, opt.z);
    npc.group.rotation.y = opt.yaw || 0;
    scene.add(npc.group);
    var o = { n: npc, path: null, baseY: opt.y || 0, kind: 'approach',
              hp: opt.hp || 3, maxHp: opt.hp || 3, down: false,
              autoTalk: opt.autoTalk || false, onTalk: opt.onTalk || null,
              talked: false,
              speed: opt.speed || 0.75, stopAt: opt.stopAt || 1.7,
              phase: Math.random() * 6.28, radius: opt.radius,
              route: opt.route ? opt.route.slice() : null, ri: 0,
              home: { x: opt.x, z: opt.z }, arrivedFor: 0,
              /* 最多跟多久（秒）—— 跟完就回自己的位置，不一直黏着玩家 */
              followFor: 0, maxFollow: opt.maxFollow || 22 };
    npcs.push(o);
    return o;
  }

  /* ---- 猫狗之类的：自己溜达，人一靠近就躲 ---- */
  function makeAnimal(opt) {
    var g = opt.group;
    g.position.set(opt.x, 0, opt.z);
    scene.add(g);
    var o = {
      n: { group: g }, kind: 'animal',
      speed: opt.speed || 1.1, radius: opt.radius || 0.25,
      phase: Math.random() * 6.28, baseY: 0,
      homeZ: opt.z, tx: null, tz: null, waitT: 0, bob: 0
    };
    npcs.push(o);
    return o;
  }

  function updateAnimal(o, dt) {
    var g = o.n.group;
    var p = player.pos;
    var dx = g.position.x - p.x, dz = g.position.z - p.z;
    var d = Math.hypot(dx, dz);
    o.phase += dt;

    if (d < (o.fearDist || 4.5)) {
      /* 怕人：往反方向窜（贴太近也要跑，只有被堵住才停下） */
      var step = (d < 0.9) ? 0 : o.speed * 2.1 * dt;
      var n = norm2(dx, dz);
      npcMove(g, n.x * step, n.z * step, o.radius);
      faceToward(g, dx, dz, dt, 6);
      o.bob = Math.abs(Math.sin(o.phase * 15)) * 0.05;
      o.hide = 0;
    } else {
      /* 没人管它，就在街上溜达 */
      o.waitT += dt;
      if (!o.tx || o.waitT > 2.6 || Math.hypot(g.position.x - o.tx, g.position.z - o.tz) < 0.7) {
        o.waitT = 0;
        o.tx = (Math.random() - 0.5) * 13;          /* 街上 x[-6.5,6.5] */
        o.tz = o.homeZ + (Math.random() - 0.5) * 16;
      }
      var ax = o.tx - g.position.x, az = o.tz - g.position.z;
      var ad = Math.hypot(ax, az);
      if (ad > 0.25) {
        var st = Math.min(o.speed * 0.55 * dt, ad);
        var n2 = norm2(ax, az);
        npcMove(g, n2.x * st, n2.z * st, o.radius);
        faceToward(g, ax, az, dt, 4);
      }
      o.bob = Math.abs(Math.sin(o.phase * 5)) * 0.02;
    }
    /* 贴墙躲起来的时候压低身子 */
    g.position.y = o.baseY + o.bob - (d < 1.9 ? 0.10 : 0);
  }

  /* ---- 每帧更新 NPC ---- */
  function updateNpcs(dt, now) {
    for (var i = 0; i < npcs.length; i++) {
      var o = npcs[i], n = o.n, g = n.group;

      if (o.kind === 'chase') { updateChaser(o, dt); continue; }
      if (o.kind === 'flee')  { updateFleer(o, dt); continue; }
      if (o.kind === 'approach') { updateApproacher(o, dt); continue; }
      if (o.kind === 'returnHome') { updateReturnHome(o, dt); continue; }
      if (o.kind === 'animal') { updateAnimal(o, dt); continue; }

      /* 你穿得越贵，旁边的人越可能多看你一眼（最多三成） */
      if (o.kind === 'static' || o.kind === 'patrol') {
        o.glanceT = (o.glanceT || 0) + dt;
        if (o.glanceT > 4 + Math.random() * 4) {
          o.glanceT = 0;
          var wearVal = (VR.game && VR.game.outfitValue) || 0;
          /* 穿戴总价越高越容易被注意到，最高三成 */
          if (wearVal > 0 && Math.random() < Math.min(0.30, wearVal / 4000)) {
            var gp = player.pos;
            var gx = gp.x - g.position.x, gz = gp.z - g.position.z;
            if (Math.hypot(gx, gz) < 7) o.glancing = 1.6;   /* 盯着看一小会儿 */
          }
        }
      }

      if (o.path) {
        /* 巡逻：朝下一个路点走 */
        if (o.wait > 0) {
          o.wait -= dt;
          n.armL.rotation.x *= 0.85; n.armR.rotation.x *= 0.85;
          n.legL.rotation.x *= 0.85; n.legR.rotation.x *= 0.85;
        } else {
          var tgt = o.path[o.idx];
          var dx = tgt[0] - g.position.x, dz = tgt[1] - g.position.z;
          var dist = Math.hypot(dx, dz);
          if (dist < 0.28) {
            o.idx += o.dir;
            if (o.idx >= o.path.length) { o.idx = o.path.length - 2; o.dir = -1; }
            if (o.idx < 0) { o.idx = 1; o.dir = 1; }
            o.wait = 0.9 + Math.random() * 1.4;   /* 到点停一下，像在张望 */
          } else {
            var step = Math.min(o.speed * dt, dist);
            var n1 = norm2(dx, dz);
            npcMove(g, n1.x * step, n1.z * step, o.radius);

            /* 朝向：平滑转向移动方向（模型正面朝 +Z） */
            var want = Math.atan2(dx, dz);
            var cur = g.rotation.y;
            var diff = ((want - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
            g.rotation.y = cur + diff * Math.min(1, dt * 4);

            /* 走路摆动 */
            o.phase += dt * o.speed * 5.2;
            var sw = Math.sin(o.phase) * 0.55;
            n.legL.rotation.x = sw;
            n.legR.rotation.x = -sw;
            /* 走路时膝盖保持伸直，只有摆到前面时才略微弯 */
            n.kneeL.rotation.x = Math.max(0, sw) * 0.35;
            n.kneeR.rotation.x = Math.max(0, -sw) * 0.35;
            n.armL.rotation.x = -sw * 0.72;
            n.armR.rotation.x = sw * 0.72;
            g.position.y = o.baseY + Math.abs(Math.sin(o.phase)) * 0.022;   /* 轻微起伏 */
          }
        }
      } else {
        /* 站桩：呼吸 + 偶尔转头 */
        o.phase += dt;
        var br = Math.sin(o.phase * 1.5) * 0.012;
        n.head.position.y = 1.86 + br;
        g.position.y = o.baseY + br * 0.6;
        o.sway += dt * 0.35;
        var look = Math.sin(o.sway) * 0.30;
        n.head.rotation.y = look;
        n.armL.rotation.x = Math.sin(o.phase * 1.2) * 0.04;
        n.armR.rotation.x = -Math.sin(o.phase * 1.2) * 0.04;
      }

      /* ---- 转头看你 —— 只是一眼，不是一直盯着 ---- */
      if (o.glancing > 0) {
        o.glancing -= dt;
        var gp2 = player.pos;
        var hx = gp2.x - g.position.x, hz = gp2.z - g.position.z;
        var bodyYaw = g.rotation.y;
        /* 头先转过来（脖子最多转 66 度） */
        var wantHead = Math.atan2(hx, hz) - bodyYaw;
        var dHead = ((wantHead + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        dHead = Math.max(-1.15, Math.min(1.15, dHead));
        n.head.rotation.y += (dHead - n.head.rotation.y) * Math.min(1, dt * 4.5);
        /* 站着不动的干脆把身子也转过来一点 */
        if (o.kind === 'static' && !o.path) {
          var wantBody = Math.atan2(hx, hz);
          var dBody = ((wantBody - bodyYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          g.rotation.y = bodyYaw + dBody * Math.min(1, dt * 1.8);
        }
      }
    }
  }

  /* 回原位型 NPC：走回自己的岗位，然后变成站桩 */
  function updateReturnHome(o, dt) {
    var n = o.n, g = n.group;
    if (!o.home) { o.kind = 'static'; return; }
    var dx = o.home.x - g.position.x, dz = o.home.z - g.position.z;
    var d = Math.hypot(dx, dz);
    if (d < 0.35) {
      o.kind = 'static';
      g.position.x = o.home.x; g.position.z = o.home.z;
      return;
    }
    var step = Math.min(o.speed * dt, d);
    var nh = norm2(dx, dz);
    npcMove(g, nh.x * step, nh.z * step, o.radius || 0.34);
    faceToward(g, dx, dz, dt, 3);
    walkCycle(o, n, dt);
  }

  /* 追击型 NPC：朝目标追（不绕障，撞墙就贴着走） */
  function updateChaser(o, dt) {
    var n = o.n, g = n.group;
    if (o.wait > 0) { o.wait -= dt; return; }
    var tgt = o.target;
    if (!tgt) return;
    var dx = tgt.x - g.position.x, dz = tgt.z - g.position.z;
    var dist = Math.hypot(dx, dz);
    if (dist < 0.05) { faceToward(g, dx, dz, dt, 5); return; }   /* 已经贴上了，别除以 0 */
    var step = Math.min(o.speed * dt, dist);
    var nf = norm2(dx, dz);
    npcMove(g, nf.x * step, nf.z * step, o.radius || 0.34);
    faceToward(g, dx, dz, dt, 5);
    o.phase += dt * o.speed * 5.6;
    var sw = Math.sin(o.phase) * 0.6;
    n.legL.rotation.x = sw; n.legR.rotation.x = -sw;
    n.kneeL.rotation.x = Math.max(0, sw) * 0.45;
    n.kneeR.rotation.x = Math.max(0, -sw) * 0.45;
    n.armL.rotation.x = -sw * 0.5; n.armR.rotation.x = sw * 0.5;
  }

  /* 归一化的方向向量 —— 长度为 0 时返回 0，避免除以 0 产生 NaN */
  function norm2(dx, dz) {
    var l = Math.hypot(dx, dz);
    if (l < 1e-6) return { x: 0, z: 0, len: 0 };
    return { x: dx / l, z: dz / l, len: l };
  }

  /* 朝某个方向转身（平滑） */
  function faceToward(g, dx, dz, dt, rate) {
    var want = Math.atan2(dx, dz);
    var cur = g.rotation.y;
    var diff = ((want - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    g.rotation.y = cur + diff * Math.min(1, dt * (rate || 4));
  }

  /* 接近型 NPC：朝玩家走过来，靠近到一定距离就停下并看着玩家 */
  function updateApproacher(o, dt) {
    var n = o.n, g = n.group;
    var p = player.pos;

    /* 跟够时间了就回去 —— 不管玩家是站着还是一直走， */
    /* 陌生人跟一会儿就该自己回岗位 */
    o.followFor = (o.followFor || 0) + dt;
    if (o.followFor > (o.maxFollow || 22)) {
      o.followFor = 0;
      if (o.home) { o.kind = 'returnHome'; o.homeIdx = 0; }
      else dismissNpc(o);
      return;
    }
    var dx = p.x - g.position.x, dz = p.z - g.position.z;
    var d = Math.hypot(dx, dz);
    var stopAt = o.stopAt || 2.2;

    /* 到了：站定，转身看着玩家 */
    /* 注意用"焦点"而不是身体来量距离 —— 交互判定看的是焦点，
       站位太靠前的话玩家会看不到他（他已经走过玩家身边了） */
    var focus = o.focusWorld ? o.focusWorld() : null;
    var fd = focus ? Math.hypot(focus.x - p.x, focus.z - p.z) : d;

    if (fd < stopAt) {
      faceToward(g, dx, dz, dt, 3);
      /* 有些人是自己开口的 —— 走到你跟前就开始搭话 */
      if (o.autoTalk && !o.talked && fd < 2.3) {
        o.talked = true;
        if (o.onTalk) o.onTalk();
      }
      o.phase += dt;
      var br = Math.sin(o.phase * 1.6) * 0.012;
      n.head.position.y = 1.86 + br;
      n.armL.rotation.x = Math.sin(o.phase * 1.2) * 0.05;
      n.armR.rotation.x = -Math.sin(o.phase * 1.2) * 0.05;
      /* 站太久了就回原位 —— 别一直黏着玩家 */
      o.arrivedFor = (o.arrivedFor || 0) + dt;
      if (o.arrivedFor > 12) {
        o.arrivedFor = 0;
        if (o.home) { o.kind = 'returnHome'; o.homeIdx = 0; }
        else dismissNpc(o);
      }
      return;
    }
    o.arrivedFor = 0;

    /* 中间隔着墙就直着走不过去 —— 先沿路点绕过来 */
    if (o.route && o.route.length) {
      var rp = o.route[o.ri];
      var rdx = rp[0] - g.position.x, rdz = rp[1] - g.position.z;
      var rd = Math.hypot(rdx, rdz);
      if (rd < 0.7) {
        o.ri++;
        if (o.ri >= o.route.length) {
          o.route = null;          /* 绕过来了，开始直接走向玩家 */
          o.ri = 0;
        }
      } else {
        var rstep = Math.min(o.speed * dt, rd);
        var nr = norm2(rdx, rdz);
        npcMove(g, nr.x * rstep, nr.z * rstep, o.radius || 0.34);
        faceToward(g, rdx, rdz, dt, 3.5);
        walkCycle(o, n, dt);
        return;
      }
    }

    /* 还是看不见玩家 —— 站着等他过来，别顶着墙 */
    if (!hasLineOfSight(g.position.x, g.position.z, p.x, p.z)) {
      /* 但也别干等：如果离得不远，就朝玩家那边挪一点，贴着墙等 */
      var nudge = Math.min(o.speed * 0.4 * dt, d - stopAt * 0.9);
      if (nudge > 0) {
        var nn = norm2(dx, dz);
        npcMove(g, nn.x * nudge, nn.z * nudge, o.radius || 0.34);
      }
      faceToward(g, dx, dz, dt, 2);
      o.phase += dt;
      n.armL.rotation.x = Math.sin(o.phase * 1.2) * 0.04;
      n.armR.rotation.x = -Math.sin(o.phase * 1.2) * 0.04;
      return;
    }

    var step = Math.min(o.speed * dt, d - stopAt * 0.85);
    var n2 = norm2(dx, dz);
    npcMove(g, n2.x * step, n2.z * step, o.radius || 0.34);
    faceToward(g, dx, dz, dt, 3.5);
    walkCycle(o, n, dt);
  }

  /* 走路摆腿摆臂 */
  function walkCycle(o, n, dt) {
    o.phase += dt * o.speed * 5.0;
    var sw = Math.sin(o.phase) * 0.42;
    n.legL.rotation.x = sw; n.legR.rotation.x = -sw;
    n.kneeL.rotation.x = Math.max(0, sw) * 0.3;
    n.kneeR.rotation.x = Math.max(0, -sw) * 0.3;
    n.armL.rotation.x = -sw * 0.6; n.armR.rotation.x = sw * 0.6;
  }

  /* 逃跑型 NPC：远离目标 */
  function updateFleer(o, dt) {
    var n = o.n, g = n.group;
    if (o.wait > 0) { o.wait -= dt; return; }
    var src = o.target;
    if (!src) return;
    var dx = g.position.x - src.x, dz = g.position.z - src.z;
    var dist = Math.hypot(dx, dz);
    if (dist < 0.05) { faceToward(g, -dx, -dz, dt, 5); return; }
    var step = Math.min(o.speed * dt, dist);
    var nfl = norm2(dx, dz);
    npcMove(g, nfl.x * step, nfl.z * step, o.radius || 0.34);
    var want = Math.atan2(-dx, -dz);
    var cur = g.rotation.y;
    var diff = ((want - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    g.rotation.y = cur + diff * Math.min(1, dt * 5);
    o.phase += dt * o.speed * 6.0;
    var sw = Math.sin(o.phase) * 0.7;
    n.legL.rotation.x = sw; n.legR.rotation.x = -sw;
    n.armL.rotation.x = -sw * 0.6; n.armR.rotation.x = sw * 0.6;
  }

  /* ================================================================
     场景管理
     ================================================================ */
  function disposeScene() {
    /* 把旧场景的网格和材质释放掉，避免切场景时显存越涨越快 */
    var kill = [];
    scene.traverse(function (o) {
      if (o.isMesh || o.isLine) kill.push(o);
    });
    kill.forEach(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(function (m) {
          if (!m) return;
          /* 共享材质（M.*）不能释放 —— 释放了下个场景要重新编译着色器 */
          if (m.userData && m.userData.shared) return;
          /* 玩家替身上的挂件要留着（换装时会重新造） */
          if (m.userData && m.userData.keep) return;
          /* 这一场景自己画的贴图要释放，不然会一直涨 */
          if (m.map && m.map.userData && m.map.userData.owned) m.map.dispose();
          if (m.dispose) m.dispose();
        });
      }
    });
    while (scene.children.length) scene.remove(scene.children[0]);
    /* 手电筒是跟着玩家的 —— 切场景别把它弄丢了 */
    if (flashlight) { scene.add(flashlight); scene.add(flashlight.target); }
    blockers.length = 0;
    occluders.length = 0;
    npcs.length = 0;
    rings.length = 0;
    interactRoots = {};
    currentTarget = null;
  }

  /* 切场景：淡出 → 重建 → 淡入 */
  function loadScene(name, opts) {
    opts = opts || {};
    var def = VR.scenes[name];
    if (!def) { console.warn('未知场景：' + name); return; }
    VR.game.scene = name;

    var build = function () {
      disposeScene();
      /* 换一套灯光参数 —— 室内 / 户外 / 仓库各不相同 */
      applyLook(def.look);
      /* 对话/被带走时锁住的人，换场景后要解锁 —— */
      /* 否则从仓库逃出来以后会一直站着走不动 */
      locked = false;
      /* 重置危险事件的状态，否则第二次进站会直接被抓 */
      VR.game.chased = false;
      VR.game.caught = false;
      VR.game.knifeTriggered = false;
      VR.game.luring = false;
      VR.game.incident = null;
      VR.game.bound = false;
      /* 警察是每个场景各有一个 —— 换场景就清掉上一个的 */
      VR.game.police = null;
      /* 站厅值守的穿制服的人（和"报警叫来的警察"不是一回事） */
      VR.game.guard = null;
      /* 本场景里可以求助的穿制服的人 */
      VR.game.uniformed = [];
      VR.game.hostages = null;
      VR.game.bindRope = null;
      VR.game.warehouseDone = false;
      VR.game.hostageDone = false;
      VR.game.boundBy = null;
      VR.scenes[name].build(ctx);
      /* 出生点 —— opts.spawn 可以覆盖默认出生点（从隔壁场景进来时用） */
      var sp = opts.spawn || def.spawn || { x: 0, z: 6, yaw: 0 };
      player.pos.set(sp.x, 0, sp.z);
      player.vy = 0;
      /* 别"啪"一下把玩家掰过去 —— 用一小段补间慢慢转 */
      if (typeof controls.turnTo === 'function') controls.turnTo(sp.yaw || 0, 0, 0.5);
      else { controls.yaw = sp.yaw || 0; controls.pitch = 0; }
      /* 出生点要是正好落在墙里/家具里，先把人挪出来 */
      unstick();
      camSmooth = null;
      if (avatar) { avatar.position.set(sp.x, 0, sp.z); scene.add(avatar); }
      /* 切场景以后把装扮重新套一遍 */
      if (VR.inventory && VR.inventory.applyOutfit) VR.inventory.applyOutfit();
      onFrame = def.update || null;
      setMode('first');
      statusEl.classList.add('live');
      if (def.title) showBanner(def.title, def.subtitle);
    };

    if (opts.instant) { build(); return; }
    fadeOut(opts.blackMs || 260, function () {
      build();
      fadeIn(opts.inMs || 320);
    });
  }

  /* 灯光预设：室内 / 户外黄昏 / 仓库 */
  /* 灯光参数 —— 昼夜变化时按这个在白天/夜晚之间插值 */
  var lightRefs = null;
  var camSmooth = null;          /* 第三人称摄像机的平滑位置 */
  var frameDt = 0.016;           /* 最近一帧的间隔（updateCamera 也要用） */
  var skyDome = null;
  var flashlight = null;
  /* 画一张天空的渐变贴图：上面深、下面浅，地平线附近最亮 */
  function makeSkyTexture(top, mid, bottom) {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var g2 = c.getContext('2d');
    var grd = g2.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, top);
    grd.addColorStop(0.46, mid);
    grd.addColorStop(0.74, bottom);
    grd.addColorStop(1, bottom);
    g2.fillStyle = grd;
    g2.fillRect(0, 0, 256, 256);
    /* 地平线附近的一团亮光 —— 太阳的方向 */
    var sun = g2.createRadialGradient(190, 178, 4, 190, 178, 120);
    sun.addColorStop(0, 'rgba(255,250,225,0.85)');
    sun.addColorStop(0.35, 'rgba(255,246,214,0.28)');
    sun.addColorStop(1, 'rgba(255,246,214,0)');
    g2.fillStyle = sun;
    g2.fillRect(0, 0, 256, 256);
    var t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  function applyLook(look) {
    look = look || {};
    var bg = new T.Color(look.bg != null ? look.bg : 0xeef0f1);
    scene.background = bg.clone();
    scene.fog = new T.Fog(look.fog != null ? look.fog : 0xeef0f1, look.fogNear || 30, look.fogFar || 72);
    var amb = new T.AmbientLight(0xffffff, look.amb != null ? look.amb : 0.70);
    var hemi = new T.HemisphereLight(0xffffff, 0xdadad4, look.hemi != null ? look.hemi : 0.26);
    var key = new T.DirectionalLight(0xffffff, look.key != null ? look.key : 0.20);
    key.position.set(8, 16, 10);
    var fill = new T.DirectionalLight(0xffffff, look.fill != null ? look.fill : 0.12);
    fill.position.set(-10, 8, -8);
    scene.add(amb); scene.add(hemi); scene.add(key); scene.add(fill);

    /* 天空穹顶 —— 让远处的背景有层次，看得清方向 */
    if (skyDome) {
      if (skyDome.parent) skyDome.parent.remove(skyDome);
      if (skyDome.material) {
        if (skyDome.material.map) skyDome.material.map.dispose();
        skyDome.material.dispose();
      }
      skyDome = null;
    }
    if (look.sky) {
      var skyTex = makeSkyTexture(look.sky[0], look.sky[1], look.sky[2]);
      var sky = new T.Mesh(
        new T.SphereGeometry(170, 28, 18),
        new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false, depthWrite: false })
      );
      sky.renderOrder = -1;
      scene.add(sky);
      skyDome = sky;
    }
    lightRefs = {
      amb: amb, hemi: hemi, key: key, fill: fill,
      dayBg: bg,
      nightBg: new T.Color(look.nightBg != null ? look.nightBg : 0x111a26),
      dayFog: new T.Color(look.fog != null ? look.fog : 0xeef0f1),
      nightFog: new T.Color(look.nightFog != null ? look.nightFog : 0x141d28),
      ambI: amb.intensity, hemiI: hemi.intensity,
      keyI: key.intensity, fillI: fill.intensity
    };
    setDaylight(VR.game ? (VR.game.darkness || 0) : 0);
  }

  /* 昼夜：t = 0 白天，1 深夜。颜色和亮度都要慢慢变，不能一下子切换 */
  function setDaylight(t) {
    if (!lightRefs) return;
    t = Math.max(0, Math.min(1, t));
    scene.background.copy(lightRefs.dayBg).lerp(lightRefs.nightBg, t);
    scene.fog.color.copy(lightRefs.dayFog).lerp(lightRefs.nightFog, t);
    lightRefs.amb.intensity = lightRefs.ambI * (1 - t * 0.78);
    lightRefs.hemi.intensity = lightRefs.hemiI * (1 - t * 0.72);
    lightRefs.key.intensity = lightRefs.keyI * (1 - t * 0.92);
    lightRefs.fill.intensity = lightRefs.fillI * (1 - t * 0.80);
    /* 夜里给一点冷月光，别什么都看不见 */
    lightRefs.hemi.color.setHex(t > 0.5 ? 0x6a7c96 : 0xffffff);
    lightRefs.hemi.groundColor.setHex(t > 0.5 ? 0x2a3340 : 0xdadad4);
    /* 天空也跟着暗下去 */
    if (skyDome && skyDome.material) {
      skyDome.material.color.setRGB(1 - t * 0.88, 1 - t * 0.84, 1 - t * 0.72);
    }
  }

  /* ---------- 淡入淡出 ---------- */
  function fadeOut(ms, cb) {
    if (!fadeEl) { if (cb) cb(); return; }
    fadeEl.style.transitionDuration = ms + 'ms';
    fadeEl.style.opacity = '1';
    setTimeout(function () { if (cb) cb(); }, ms + 30);
  }
  function fadeIn(ms) {
    if (!fadeEl) return;
    fadeEl.style.transitionDuration = (ms || 320) + 'ms';
    fadeEl.style.opacity = '0';
  }

  /* ---------- 挥工具：判定打到了什么 ---------- */
  /* 返回 { kind:'npc'|'break'|'none', npc, key } */
  function swingHit(power) {
    var camPos = camera.position;
    var fwd = new T.Vector3();
    camera.getWorldDirection(fwd);
    var f = new T.Vector3(fwd.x, 0, fwd.z);
    if (f.lengthSq() < 1e-6) f.set(0, 0, -1);
    f.normalize();

    /* 先看人 —— 比可交互范围大，扇形也更宽 */
    var hitNpc = null, hitD = 1e9;
    for (var i = 0; i < npcs.length; i++) {
      var o = npcs[i];
      if (o.down) continue;
      var p = o.n.group.position;
      var dx = p.x - camPos.x, dz = p.z - camPos.z;
      var d = Math.hypot(dx, dz);
      if (d > 2.3) continue;
      var dir = new T.Vector3(dx, 0, dz);
      if (dir.lengthSq() < 1e-6) continue;
      dir.normalize();
      if (dir.dot(f) < 0.30) continue;          /* 大约 70 度的扇形 */
      if (d < hitD) { hitD = d; hitNpc = o; }
    }

    /* 再看能不能砸坏东西 */
    var hitKey = null, hitBD = 1e9;
    for (var k in breakables) {
      var e = interactRoots[k];
      if (!e) continue;
      var w = worldFocus(k);
      var bdx = w.x - camPos.x, bdz = w.z - camPos.z;
      var bd = Math.hypot(bdx, bdz);
      if (bd > 2.3) continue;
      var bdir = new T.Vector3(bdx, 0, bdz);
      if (bdir.lengthSq() < 1e-6) continue;
      bdir.normalize();
      if (bdir.dot(f) < 0.30) continue;
      if (bd < hitBD) { hitBD = bd; hitKey = k; }
    }

    /* 人比东西近就先打人 */
    if (hitNpc && hitD <= hitBD) {
      hitNpc.hp = (hitNpc.hp || 3) - (power || 1);
      var res = hitNpc.hp <= 0 ? 'down' : 'hurt';
      if (res === 'down') {
        hitNpc.down = true;
        hitNpc.kind = 'static';
        hitNpc.n.group.rotation.x = -Math.PI / 2;
        hitNpc.n.group.position.y = -0.35;
      }
      if (VR.onNpcHurt) VR.onNpcHurt(hitNpc, res);
      return { kind: 'npc', npc: hitNpc, result: res };
    }
    if (hitKey) {
      doBreak(hitKey, { tool: { power: power || 1 } });
      return { kind: 'break', key: hitKey };
    }
    return { kind: 'none' };
  }

  /* ---------- 换装：头饰 / 上衣 / 裤子 / 鞋 / 首饰 ---------- */
  var avatarParts = null;

  function clearAccessory(key) {
    if (!avatarParts || !avatarParts[key]) return;
    var old = avatarParts[key];
    if (old.parent) old.parent.remove(old);
    /* 挂件是每次换装现造的，材质得自己扔掉，不然换十次衣服就漏十个材质 */
    old.traverse(function (o) {
      if (o.isMesh && o.material) o.material.dispose();
    });
    avatarParts[key] = null;
  }

  /* 按 shape 造一个小挂件 */
  function makeAccessory(shape, color) {
    var g = new T.Group();
    var m = new T.MeshLambertMaterial({ color: color });
    /* 替身上的挂件 —— 切场景时别被 disposeScene 释放掉 */
    m.userData.keep = true;
    if (shape === 'cap') {
      var dome = new T.Mesh(new T.SphereGeometry(0.205, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), m);
      dome.position.y = 2.02; g.add(dome);
      var brim = new T.Mesh(new T.BoxGeometry(0.30, 0.03, 0.26), m);
      brim.position.set(0, 2.03, 0.20); g.add(brim);
    } else if (shape === 'helmet') {
      var helm = new T.Mesh(new T.SphereGeometry(0.235, 16, 12), m);
      helm.position.y = 1.95; g.add(helm);
      var peak = new T.Mesh(new T.BoxGeometry(0.26, 0.03, 0.18), m);
      peak.position.set(0, 1.90, 0.19); g.add(peak);
    } else if (shape === 'beanie') {
      var bn = new T.Mesh(new T.SphereGeometry(0.215, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), m);
      bn.position.y = 1.98; g.add(bn);
      var cuff = new T.Mesh(new T.CylinderGeometry(0.215, 0.215, 0.09, 16), m);
      cuff.position.y = 1.90; g.add(cuff);
    } else if (shape === 'necklace') {
      var ring = new T.Mesh(new T.TorusGeometry(0.33, 0.024, 8, 22), m);
      ring.rotation.x = Math.PI / 2; ring.position.y = 1.52; g.add(ring);
      var pend = new T.Mesh(new T.OctahedronGeometry(0.06), m);
      pend.position.set(0, 1.42, 0.30); g.add(pend);
    } else if (shape === 'earring') {
      [-0.20, 0.20].forEach(function (ex) {
        var ear = new T.Mesh(new T.SphereGeometry(0.04, 8, 6), m);
        ear.position.set(ex * 1.08, 1.86, 0.02); g.add(ear);
      });
    } else if (shape === 'watch') {
      var w = new T.Mesh(new T.BoxGeometry(0.13, 0.10, 0.05), m);
      w.position.set(0.40, 1.02, 0.05); g.add(w);
    } else if (shape === 'scarf') {
      var sc = new T.Mesh(new T.TorusGeometry(0.16, 0.055, 8, 16), m);
      sc.rotation.x = Math.PI / 2; sc.position.y = 1.44; g.add(sc);
    } else if (shape === 'ring') {
      var rg = new T.Mesh(new T.TorusGeometry(0.05, 0.016, 8, 14), m);
      rg.rotation.x = Math.PI / 2; rg.position.set(0.40, 1.00, 0.06); g.add(rg);
    } else if (shape === 'gem') {
      var gm = new T.Mesh(new T.OctahedronGeometry(0.075), m);
      gm.position.set(0, 1.40, 0.31); g.add(gm);
      var gmCh = new T.Mesh(new T.TorusGeometry(0.30, 0.016, 8, 20), m);
      gmCh.rotation.x = Math.PI / 2; gmCh.position.y = 1.50; g.add(gmCh);
    } else if (shape === 'bag' || shape === 'backpack') {
      /* 背在身后的包 —— 第三人称一眼就能看见 */
      var bw = (shape === 'backpack') ? 0.40 : 0.34;
      var bh = (shape === 'backpack') ? 0.46 : 0.34;
      var bd = (shape === 'backpack') ? 0.22 : 0.16;
      var by = (shape === 'backpack') ? 1.14 : 1.18;
      var bz = -0.40;
      var body = new T.Mesh(new T.BoxGeometry(bw, bh, bd), m);
      body.position.set(0, by, bz); g.add(body);
      var flap = new T.Mesh(new T.BoxGeometry(bw * 0.88, 0.09, bd * 1.08), m);
      flap.position.set(0, by + bh / 2, bz); g.add(flap);
      /* 背带：从包顶斜搭到肩膀前面 */
      [-0.15, 0.15].forEach(function (sx) {
        var strap = new T.Mesh(new T.BoxGeometry(0.055, 0.42, 0.05), m);
        strap.position.set(sx, by + bh / 2 - 0.06, bz + 0.16);
        strap.rotation.x = -0.30;
        g.add(strap);
      });
    }
    return g;
  }

  /* outfit = { head, top, bottom, shoes, jewel } —— 存的是物品 id */
  function setOutfit(outfit) {
    if (!avatarParts) return;
    outfit = outfit || {};
    function spec(id) {
      if (!id || !VR.ITEMS || !VR.ITEMS[id]) return null;
      return VR.ITEMS[id];
    }
    var topS = spec(outfit.top);
    var botS = spec(outfit.bottom);
    var shS = spec(outfit.shoes);
    var headS = spec(outfit.head);
    var jwS = spec(outfit.jewel);

    for (var i = 0; i < avatarParts.top.length; i++) {
      avatarParts.top[i].material.color.setHex(topS ? topS.color : 0x6b7480);
    }
    for (var j = 0; j < avatarParts.bottom.length; j++) {
      avatarParts.bottom[j].material.color.setHex(botS ? botS.color : 0x59636f);
    }
    for (var k = 0; k < avatarParts.shoes.length; k++) {
      avatarParts.shoes[k].material.color.setHex(shS ? shS.color : 0x3a3a38);
      avatarParts.shoes[k].scale.y = shS && shS.tall ? 1.9 : 1;
    }
    clearAccessory('hat');
    if (headS && headS.shape) {
      avatarParts.hat = makeAccessory(headS.shape, headS.color || 0x444444);
      avatar.add(avatarParts.hat);
    }
    clearAccessory('jewel');
    if (jwS && jwS.shape) {
      avatarParts.jewel = makeAccessory(jwS.shape, jwS.color || 0xd8a13c);
      avatar.add(avatarParts.jewel);
    }
    clearAccessory('bag');
    var bagS = spec(outfit.bag);
    if (bagS && bagS.shape) {
      avatarParts.bag = makeAccessory(bagS.shape, bagS.color || 0x8a6a4a);
      avatar.add(avatarParts.bag);
    }
  }

  /* ---------- 手电筒 ---------- */
  function toggleFlashlight(on) {
    if (flashlight) {
      if (flashlight.parent) flashlight.parent.remove(flashlight);
      if (flashlight.target && flashlight.target.parent) flashlight.target.parent.remove(flashlight.target);
      flashlight = null;
      return false;
    }
    /* 灯挂在场景里（摄像机本身不在场景树上，挂在它身上不会亮），
       每帧再把位置和朝向对到摄像机上 */
    var light = new T.SpotLight(0xfff2d8, 3.4, 55, 0.46, 0.5, 0.75);
    light.position.set(0, 1.6, 0);
    scene.add(light);
    scene.add(light.target);
    light.target.position.set(0, 1.4, -12);
    flashlight = light;
    return true;
  }
  function isFlashlightOn() { return !!flashlight; }

  /* 每帧把手电筒对准视线 */
  var torchDir = null;
  function updateFlashlight() {
    if (!flashlight) return;
    if (!torchDir) torchDir = new T.Vector3();
    camera.getWorldDirection(torchDir);
    flashlight.position.copy(camera.position);
    flashlight.position.y -= 0.10;
    flashlight.target.position.copy(camera.position).addScaledVector(torchDir, 14);
    flashlight.target.position.y -= 0.55;
    flashlight.target.updateMatrixWorld();
  }

  /* ---------- 挥工具的动画 ---------- */
  var swingMesh = null;
  function showSwing(icon) {
    if (swingMesh) { scene.remove(swingMesh); swingMesh = null; }
    var c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    var g2 = c.getContext('2d');
    g2.font = '96px serif';
    g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.fillText(icon || '🔨', 64, 68);
    var tex = new T.CanvasTexture(c);
    var mm = new T.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false });
    var mesh = new T.Mesh(new T.PlaneGeometry(0.45, 0.45), mm);
    /* 放在玩家正前方，跟着视线走 */
    var fwd = new T.Vector3();
    camera.getWorldDirection(fwd);
    var right = new T.Vector3().crossVectors(fwd, camera.up).normalize();
    var pos = camera.position.clone().add(fwd.multiplyScalar(1.0)).add(right.multiplyScalar(0.45));
    pos.y -= 0.25;
    mesh.position.copy(pos);
    mesh.renderOrder = 999;
    scene.add(mesh);
    swingMesh = mesh;
    var t0 = performance.now();
    function step() {
      if (!swingMesh) return;
      var t = (performance.now() - t0) / 320;
      if (t >= 1) { scene.remove(swingMesh); swingMesh = null; return; }
      mesh.rotation.z = -1.1 + t * 2.4;
      mesh.position.y = pos.y + Math.sin(t * Math.PI) * 0.12;
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- 场景标题横幅 ---------- */
  function showBanner(title, sub) {
    var el = document.getElementById('banner');
    if (!el) return;
    el.innerHTML = '<b>' + title + '</b>' + (sub ? '<span>' + sub + '</span>' : '');
    el.classList.add('show');
    clearTimeout(showBanner._t);
    showBanner._t = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  /* ================================================================
     上下文：场景构建时拿到的工具集
     ================================================================ */
  var ctx = {
    T: T, M: M,
    ceilH: CEIL_H,
    mat: mat,
    makeNpc: makeNpc,
    box: box, solid: solid, cyl: cyl, sphere: sphere, hotspot: hotspot,
    invisibleBlocker: invisibleBlocker,
    decal: decal, floorDecal: floorDecal,
    registerBreakable: registerBreakable,
    group: group, part: part, partCyl: partCyl, partSph: partSph,
    blockGroup: blockGroup,
    interact: registerInteract,
    makeNpc: makeNpc, makePatrol: makePatrol, makeStatic: makeStatic,
    makeApproach: makeApproach,
    makeAnimal: makeAnimal,
    get player() { return player; },
    get npcs() { return npcs; },
    get blockers() { return blockers; },
    get camera() { return camera; },
    get scene() { return scene; },
    setBounds: function (b) { BOUNDS = b; },
    ring: function (mesh) { rings.push(mesh); return mesh; }
  };

  /* ================================================================
     初始化
     ================================================================ */
  function init() {
    grabDom();
    T = window.THREE;
    ctx.T = T;
    initMaterials();
    ctx.M = M;

    renderer = new T.WebGLRenderer({ ant: true, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xeef0f1, 1);
    renderer.domElement.setAttribute('aria-label', '安保 VR 实训场景');
    stage.insertBefore(renderer.domElement, stage.firstChild);
    var canvas = renderer.domElement;

    scene = new T.Scene();
    camera = new T.PerspectiveCamera(58, 1, 0.05, 220);
    raycaster = new T.Raycaster();
    controls = makePointerLockControls(camera, canvas);

    player.pos = new T.Vector3(0, 0, 8.4);

    /* 玩家替身（第三人称显示）
       分成上衣 / 裤子 / 鞋 / 头饰 / 首饰几块，好让玩家换装 */
    avatar = new T.Group();
    var matTop = new T.MeshLambertMaterial({ color: 0x6b7480 });
    var matBot = new T.MeshLambertMaterial({ color: 0x59636f });
    var matShoe = new T.MeshLambertMaterial({ color: 0x3a3a38 });
    var aBody = new T.Mesh(new T.CapsuleGeometry(0.30, 0.82, 6, 16), matTop);
    aBody.position.y = 1.16; avatar.add(aBody);
    var aHead = new T.Mesh(new T.SphereGeometry(0.20, 18, 14), M.skin);
    aHead.position.y = 1.92; avatar.add(aHead);
    var aArmL = new T.Mesh(new T.CapsuleGeometry(0.10, 0.56, 4, 10), matTop);
    aArmL.position.set(-0.40, 1.16, 0); avatar.add(aArmL);
    var aArmR = new T.Mesh(new T.CapsuleGeometry(0.10, 0.56, 4, 10), matTop);
    aArmR.position.set(0.40, 1.16, 0); avatar.add(aArmR);
    var aLegL = new T.Mesh(new T.CapsuleGeometry(0.125, 0.78, 4, 10), matBot);
    aLegL.position.set(-0.16, 0.46, 0); avatar.add(aLegL);
    var aLegR = new T.Mesh(new T.CapsuleGeometry(0.125, 0.78, 4, 10), matBot);
    aLegR.position.set(0.16, 0.46, 0); avatar.add(aLegR);
    /* 鞋 */
    var aShoeL = new T.Mesh(new T.BoxGeometry(0.24, 0.17, 0.38), matShoe);
    aShoeL.position.set(-0.17, 0.09, 0.07); avatar.add(aShoeL);
    var aShoeR = new T.Mesh(new T.BoxGeometry(0.24, 0.17, 0.38), matShoe);
    aShoeR.position.set(0.17, 0.09, 0.07); avatar.add(aShoeR);
    avatarParts = {
      top: [aBody, aArmL, aArmR], bottom: [aLegL, aLegR],
      shoes: [aShoeL, aShoeR], head: aHead,
      hat: null, jewel: null, bag: null
    };
    /* 替身的材质也是常驻的，别在切场景时释放 */
    [matTop, matBot, matShoe].forEach(function (mm) { mm.userData.shared = true; });
    /* 头顶的饥饿度条 —— 第三人称时能直接看见自己饿不饿 */
    hungerPips3D = [];
    var hungerBar = new T.Group();
    hungerBar.position.set(0, 2.32, 0);
    avatar.add(hungerBar);
    for (var hp = 0; hp < 10; hp++) {
      var pip = new T.Mesh(new T.BoxGeometry(0.075, 0.075, 0.02),
        new T.MeshBasicMaterial({ color: 0xd8a13c }));
      pip.position.set(-0.40 + hp * 0.09, 0, 0);
      hungerBar.add(pip);
      hungerPips3D.push(pip);
    }
    avatar.visible = false;
    scene.add(avatar);

    /* ---------- 输入 ---------- */
    canvas.addEventListener('click', function () {
      if (!locked && !controls.isLocked) controls.lock();
    });
    controls.onLockChange = function (lockedNow) {
      canvas.classList.toggle('locked', lockedNow);
      refreshStatus();
    };
    document.addEventListener('keydown', function (e) {
      keys[e.code] = true;
      if (e.code === 'KeyE') {
        var t = currentTarget;
        if (t) {
          var e2 = interactRoots[t];
          if (e2.onInteract) e2.onInteract(t);
          else showTip(t);
        } else hideTip();
      }
      if (e.code === 'KeyV') {
        setMode(mode === 'first' ? 'third' : 'first');
        if (mode === 'first' && !controls.isLocked) controls.lock();
      }
      if (e.code === 'Escape') hideTip();
      if (['KeyW','KeyA','KeyS','KeyD','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(e.code) >= 0) {
        e.preventDefault();
      }
    });
    document.addEventListener('keyup', function (e) { keys[e.code] = false; });
    window.addEventListener('blur', function () { keys = {}; });

    /* ---------- 自适应 ---------- */
    function resize() {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
    window.addEventListener('resize', resize);
    resize();

    /* ---------- 渲染循环 ---------- */
    var last = performance.now();
    function animate(now) {
      requestAnimationFrame(animate);
      var dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      frameDt = dt;

      updatePlayer(dt);
      updateNpcs(dt, now);
      if (onFrame) onFrame(dt, now);
      if (onUpdate) onUpdate(dt, now);
      if (controls._stepTurn) controls._stepTurn(dt);
      updateCamera();
      updateFlashlight();

      /* 当前可交互目标 */
      currentTarget = findTarget();
      setHighlight(currentTarget);
      reticle.classList.toggle('active', !!currentTarget);
      if (currentTarget) {
        var tn = VR.TIPS[currentTarget];
        hintEl.innerHTML = '按 <b>E</b> 查看「' + (tn ? tn.title : currentTarget) + '」';
        hintEl.classList.add('show');
      } else {
        hintEl.classList.remove('show');
      }

      for (var ri = 0; ri < rings.length; ri++) {
        var r = rings[ri];
        var s = 1 + Math.sin(now * 0.0022) * 0.07;
        r.scale.set(s, s, s);
        r.material.opacity = 0.42 + Math.sin(now * 0.0022) * 0.16;
      }
      renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);
  }

  /* ---------- 让 NPC 走到某个点（骗你走的时候用） ---------- */
  /* route: 途经点，用来绕过隔断墙；不传就直着走 */
  function walkNpcTo(npc, tx, tz) {
    return new Promise(function (resolve) {
      var g = npc.n ? npc.n.group : npc.group;
      var route = (npc.route || []).slice();
      var step = function () {
        /* 先走途经点 */
        var gx = tx, gz = tz;
        if (route.length) {
          gx = route[0][0]; gz = route[0][1];
          if (Math.hypot(gx - g.position.x, gz - g.position.z) < 0.7) route.shift();
        }
        var dx = gx - g.position.x, dz = gz - g.position.z;
        var d = Math.hypot(dx, dz);
        if (d < 0.4 && !route.length) {
          npc.kind = 'static';
          npc.route = null;
          resolve();
          return;
        }
        if (d > 0.001) {
          var s = Math.min(1.15 * 0.016, d);
          var nw = norm2(dx, dz);
          npcMove(g, nw.x * s, nw.z * s, 0.34);
          var want = Math.atan2(dx, dz);
          var cur = g.rotation.y;
          var diff = ((want - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          g.rotation.y = cur + diff * 0.12;
        }
        setTimeout(step, 16);
      };
      step();
    });
  }

  /* ---------- 等待 ---------- */
  function sleep(ms) {
    return new Promise(function (r) { setTimeout(r, ms); });
  }

  /* ---------- 游戏结束 ---------- */
  function endGame(title, body) {
    var el = document.getElementById('gameover');
    if (!el) return;
    el.querySelector('.go-title').textContent = title;
    el.querySelector('.go-body').textContent = body;
    el.classList.add('show');
    locked = true;
    if (VR.onGameOver) VR.onGameOver();
  }

  /* ---------- 危险提示：横幅 + 提示面板 ---------- */
  function warn(title, sub, tipKey) {
    showBanner(title, sub);
    if (tipKey) showTip(tipKey);
  }

  /* ---------- 让某个 NPC 走开（不想一直跟着玩家） ---------- */
  /* 让 NPC 走回自己的位置（而不是原地罚站） */
  function sendHome(npc) {
    if (!npc) return;
    var rec = npcs.filter(function (o) { return o.n === npc.n || o === npc; })[0];
    if (!rec) return;
    rec.followFor = 0;
    rec.arrivedFor = 0;
    rec.route = null;
    if (rec.home) { rec.kind = 'returnHome'; rec.homeIdx = 0; }
    else dismissNpc(rec);
  }

  function dismissNpc(npc) {
    if (!npc) return;
    var rec = npcs.filter(function (o) { return o.n === npc.n || o === npc; })[0];
    if (!rec) return;
    /* 站到别处去，不再跟随 */
    rec.kind = 'static';
    rec.path = null;
    rec.route = null;
    rec.wait = 999;                  /* 别再动了 */
  }

  /* ---------- 对外接口 ---------- */
  VR.engine = {
    init: init,
    ctx: ctx,
    loadScene: loadScene,
    fadeOut: fadeOut,
    fadeIn: fadeIn,
    showBanner: showBanner,
    warn: warn,
    walkNpcTo: walkNpcTo,
    sleep: sleep,
    endGame: endGame,
    dismissNpc: dismissNpc,
    sendHome: sendHome,
    onUpdate: function (fn) { onUpdate = fn; },
    get T() { return T; },
    get M() { return M; },
    get player() { return player; },
    get npcs() { return npcs; },
    get blockers() { return blockers; },
    get interactRoots() { return interactRoots; },
    get currentTarget() { return currentTarget; },
    get camera() { return camera; },
    get scene() { return scene; },
    get controls() { return controls; },
    get mode() { return mode; },
    setMode: setMode,
    setDaylight: setDaylight,
    showSwing: showSwing,
    toggleFlashlight: toggleFlashlight,
    isFlashlightOn: isFlashlightOn,
    setOutfit: setOutfit,
    swingHit: swingHit,
    registerBreakable: registerBreakable,
    breakables: function () { return breakables; },
    bestTool: function () {
      var slots = VR.inventory ? VR.inventory.slots() : [];
      var best = null;
      for (var i = 0; i < slots.length; i++) {
        var it = slots[i];
        if (!it || !it.tool) continue;
        if (!best || it.tool.power > best.tool.power) best = it;
      }
      return best;
    },
    setHunger: function (n) {
      for (var i = 0; i < hungerPips3D.length; i++) {
        var on = i < n;
        hungerPips3D[i].material.color.setHex(on ? (n <= 3 ? 0xc0392b : 0xd8a13c) : 0x4a4a46);
        hungerPips3D[i].scale.setScalar(on ? 1 : 0.75);
      }
    },
    setLocked: function (v) { locked = v; },
    get locked() { return locked; },
    hideTip: hideTip,
    showTip: showTip,
    npcMove: npcMove,
    makeNpc: makeNpc,
    makePatrol: makePatrol,
    makeStatic: makeStatic,
    makeApproach: makeApproach,
    makeAnimal: makeAnimal,
    registerInteract: registerInteract
  };

})(window.VR = window.VR || {});
