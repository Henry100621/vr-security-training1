/* ================================================================
   面向青少年的安保 VR 实训交互系统
   零构建：双击 index.html 即可打开，无依赖安装。

   · 3D 使用 Three.js UMD（three.min.js）从 CDN 引入，
     不用 ES module —— file:// 下 ESM 会被 CORS 拦掉。
     同理，本文件用普通 <script src> 引入而非 type="module"，
     保证 file:// 下双击打开仍然能跑。
   · 第一人称用 PointerLockControls（r148+ 已移除非模块版
     examples/js，故在此内联一份等价实现，API 一致）。
   · 第三人称是独立的跟随相机，不复用指针锁相机的旋转。
   · 位移用 requestAnimationFrame 的 delta time 计算，帧率无关。
   · 碰撞用 Box3 包围盒判定，不引入物理引擎。
   ================================================================ */
(function () {
  'use strict';

  /* ---------- 提示文案 ---------- */
  var TIPS = {
    person: {
      title: '可疑人员',
      body: '陌生人主动搭话、要求带路或代为看管物品时，不要单独跟随。' +
            '先走到有监控、人多的开阔地带，再向老师、家长或保安报告。'
    },
    alarm: {
      title: '报警按钮',
      body: '遇到威胁时，先按报警按钮并大声呼救，记住对方特征与逃跑方向。' +
            '不要独自追赶或试图制服对方，应立刻找老师，或拨打 110。'
    },
    guard: {
      title: '保安员',
      body: '穿制服的保安员是可以求助的人。遇到自己处理不了的事，先找他，' +
            '并记住他胸牌上的编号和值班位置，需要时能准确说出你所在的区域。'
    },
    staff: {
      title: '服务台工作人员',
      body: '不确定该怎么做时，先找穿制服的工作人员确认。尤其是有人带你"走捷径"、' +
            '说自己是"你爸妈的朋友"的时候，一定先问过工作人员再决定。'
    },
    board: {
      title: '安全须知公告栏',
      body: '进出的第一件事：看清安全出口在哪、报警按钮在哪、值班室在哪。' +
            '心里有数，遇到事就不慌。'
    },
    exit: {
      title: '疏散指示牌',
      body: '记住离你最近的安全出口方向。被困时不要乘电梯，贴着疏散指示走楼梯，' +
            '到室外空旷处再报警。'
    }
  };

  var stage    = document.getElementById('stage');
  var tipBox   = document.getElementById('tip');
  var tipTitle = document.getElementById('tipTitle');
  var tipBody  = document.getElementById('tipBody');
  var statusEl = document.getElementById('status');
  var statusTx = document.getElementById('statusText');
  var modeBtn  = document.getElementById('modeBtn');
  var reticle  = document.getElementById('reticle');
  var hintEl   = document.getElementById('hint');
  var css3d    = document.getElementById('css3d');
  var cssRoom  = document.getElementById('cssRoom');

  /* ---------- Three.js CDN 加载（UMD，依次回退） ---------- */
  var CDNS = [
    'https://registry.npmmirror.com/three/0.149.0/files/build/three.min.js',
    'https://unpkg.com/three@0.149.0/build/three.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.149.0/three.min.js'
  ];
  var TIMEOUT = 7000;

  function loadThree(i) {
    if (i >= CDNS.length) { startFallback('CDN 不可达'); return; }
    var s = document.createElement('script');
    var settled = false;
    s.src = CDNS[i];
    s.onload = function () {
      if (settled) return; settled = true;
      if (window.THREE) startThree(); else loadThree(i + 1);
    };
    s.onerror = function () { if (settled) return; settled = true; loadThree(i + 1); };
    document.head.appendChild(s);
    setTimeout(function () {
      if (settled) return; settled = true;
      if (window.THREE) { startThree(); return; }
      s.parentNode && s.parentNode.removeChild(s);
      loadThree(i + 1);
    }, TIMEOUT);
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
     一、Three.js 场景
     ================================================================ */
  function startThree() {
    var T = window.THREE;
    var renderer, scene, camera, raycaster;
    var controls, avatar;
    var interactRoots = {};      // tipKey -> { group, focus(Vector3 局部) }
    var blockers = [];           // Box3 碰撞体
    var occluders = [];          // Mesh，用于遮挡射线
    var npcs = [];               // 场景里的 NPC（站桩 + 巡逻）
    var mode = 'first';          // 'first' | 'third'
    var currentTarget = null;

    var CEIL_H = 6.4;
    var EYE_H  = 1.60;           // 成人眼高
    var WALK = 3.0, RUN = 6.4;
    var PLAYER_R = 0.34, PLAYER_H = 1.75;
    var STEP_UP = 0.55;          // 可跨上的高度
    var INTERACT_DIST = 2.0;     // 交互距离
    var INTERACT_DOT = 0.62;     // 视线锥角余弦（约 52°）
    var BOUNDS = { minX: -12.4, maxX: 12.4, minZ: -12.4, maxZ: 10.4 };

    var player = { pos: new T.Vector3(0, 0, 8.4), vy: 0 };
    var keys = {};

    /* ---------- 舞台 ---------- */
    var sceneRoot = document.createElement('div');
    sceneRoot.style.cssText = 'position:absolute;inset:0';
    stage.insertBefore(sceneRoot, stage.firstChild);

    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
    } catch (e) { startFallback('WebGL 不可用'); return; }
    if (!renderer || !renderer.getContext()) { startFallback('WebGL 不可用'); return; }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xeef0f1, 1);
    renderer.domElement.setAttribute('aria-label', '安保 VR 实训场景：点击进入，WASD 移动，鼠标转头，E 交互');
    sceneRoot.appendChild(renderer.domElement);
    var canvas = renderer.domElement;

    scene = new T.Scene();
    scene.background = new T.Color(0xeef0f1);
    scene.fog = new T.Fog(0xeef0f1, 30, 72);

    camera = new T.PerspectiveCamera(58, 1, 0.05, 150);
    raycaster = new T.Raycaster();
    controls = makePointerLockControls(camera, canvas);

    /* ---------- 灯光（总辐照度 ≈1.0，否则浅色 Lambert 会被乘爆成纯白） ---------- */
    scene.add(new T.AmbientLight(0xffffff, 0.70));
    scene.add(new T.HemisphereLight(0xffffff, 0xdadad4, 0.26));
    var key = new T.DirectionalLight(0xffffff, 0.20);
    key.position.set(8, 16, 10); scene.add(key);
    var fill = new T.DirectionalLight(0xffffff, 0.12);
    fill.position.set(-10, 8, -8); scene.add(fill);

    /* ---------- 材质 ---------- */
    function mat(color, opts) {
      opts = opts || {};
      return new T.MeshLambertMaterial(Object.assign({ color: color }, opts));
    }
    var M = {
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
      signGreen:  mat(0x4f9d6a),          // 安全出口标识
      signGlow:   new T.MeshBasicMaterial({ color: 0x9fe0bd }),
      caution:    mat(0xd7a648),          // 警示黄
      fire:       mat(0xbf4a3c),          // 消防红
      navy:       mat(0x33475b),          // 保安制服
      navyLt:     mat(0x4d6a80),
      teal:       mat(0x5b8a7c),          // 服务台工作服
      sand:       mat(0xbda886),          // 保洁围裙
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
      shoe:       mat(0x3a3a38)
    };

    /* ---------- 几何工具 ---------- */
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
    function hotspot(x, z, r) {
      var o = new T.Mesh(new T.RingGeometry(r, r + 0.14, 56), M.hot);
      o.rotation.x = -Math.PI / 2; o.position.set(x, 0.015, z); scene.add(o); return o;
    }

    /* ---------- 成组摆放：把局部坐标的部件挂到一个 Group 上 ---------- */
    /* 用于家具 / NPC 这类需要整体旋转、移动的物件 */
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

    /* ---------- 注册可交互对象 ---------- */
    /* 材质在这里克隆，而不是集中在一个固定的循环里， */
    /* 这样后面新增的可交互对象也能正常高亮 */
    function registerInteract(key, g, focusLocal) {
      interactRoots[key] = { group: g, focus: focusLocal };
      g.traverse(function (o) {
        if (o.isMesh) { o.material = o.material.clone(); o.userData.tipKey = key; }
      });
    }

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
    var ground = new T.Mesh(new T.PlaneGeometry(70, 70), M.floor);
    ground.rotation.x = -Math.PI / 2; scene.add(ground);
    var grid = new T.GridHelper(38, 38, 0xc0c0b8, 0xdadad2);
    grid.position.y = 0.004; grid.material.transparent = true; grid.material.opacity = 0.6;
    scene.add(grid);

    /* 天花板 + 灯带 */
    var ceil = new T.Mesh(new T.PlaneGeometry(27, 25), M.ceil);
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, CEIL_H, -1); scene.add(ceil);
    for (var li = 0; li < 5; li++) box(0.30, 0.07, 20, M.lamp, -8 + li * 4, CEIL_H - 0.10, -2);

    /* 外墙：后墙留主入口门洞，前墙、左右墙封闭 */
    solid(6.3,  CEIL_H, 0.3, M.wall,  -9.85, CEIL_H / 2, -13);   // 后墙左段
    solid(15.1, CEIL_H, 0.3, M.wall,   5.45, CEIL_H / 2, -13);   // 后墙右段
    solid(4.6,  3.0,    0.3, M.wall,  -4.40, 4.90,     -13);     // 门上方
    solid(0.3,  CEIL_H, 26, M.wall, -13,  CEIL_H / 2, -1);      // 左墙
    solid(0.3,  CEIL_H, 26, M.wall,  13,  CEIL_H / 2, -1);      // 右墙
    solid(26.3, CEIL_H, 0.3, M.wall,  0,  CEIL_H / 2, 11);       // 前墙
    solid(4.6,  3.4,    0.3, M.wallIn, -4.40, 1.70, -14.6);      // 门内暗部（挡人）
    /* 门框 */
    solid(0.30, 3.60, 0.50, M.trim, -6.70, 1.80, -12.60);
    solid(0.30, 3.60, 0.50, M.trim, -2.10, 1.80, -12.60);
    solid(5.00, 0.30, 0.50, M.trim, -4.40, 3.55, -12.60);

    /* 内隔断 A（x -13 ~ -4，带门洞 x -8.5 ~ -6.3） */
    solid(4.5, CEIL_H, 0.3, M.wall, -10.75, CEIL_H / 2, -3.6);
    solid(2.3, CEIL_H, 0.3, M.wall,  -5.15, CEIL_H / 2, -3.6);
    solid(2.2, 3.0,    0.3, M.wall,  -7.40, 4.90,     -3.6);
    solid(0.25, 3.60, 0.45, M.trim,  -8.50, 1.80, -3.35);
    solid(0.25, 3.60, 0.45, M.trim,  -6.30, 1.80, -3.35);
    solid(2.50, 0.25, 0.45, M.trim,  -7.40, 3.55, -3.35);

    /* 内隔断 B（x 0.5 ~ 13，带门洞 x 4.0 ~ 6.2） */
    solid(3.5, CEIL_H, 0.3, M.wall, 2.25, CEIL_H / 2, -3.6);
    solid(6.8, CEIL_H, 0.3, M.wall, 9.60, CEIL_H / 2, -3.6);
    solid(2.2, 3.0,    0.3, M.wall, 5.10, 4.90,     -3.6);
    solid(0.25, 3.60, 0.45, M.trim,  4.00, 1.80, -3.35);
    solid(0.25, 3.60, 0.45, M.trim,  6.20, 1.80, -3.35);
    solid(2.50, 0.25, 0.45, M.trim,  5.10, 3.55, -3.35);

    /* 墙裙线 */
    solid(6.3,  0.12, 0.42, M.trim, -9.85, 0.06, -12.80, true);
    solid(15.1, 0.12, 0.42, M.trim,  5.45, 0.06, -12.80, true);
    solid(4.5,  0.12, 0.42, M.trim, -10.75, 0.06, -3.45, true);
    solid(2.3,  0.12, 0.42, M.trim, -5.15, 0.06, -3.45, true);
    solid(3.5,  0.12, 0.42, M.trim, 2.25, 0.06, -3.45, true);
    solid(6.8,  0.12, 0.42, M.trim, 9.60, 0.06, -3.45, true);
    solid(0.42, 0.12, 26,  M.trim, -12.80, 0.06, -1, true);

    /* 后墙横窗 */
    box(7.2, 2.4, 0.08, M.glass, 7.4, 4.0, -12.82);
    box(7.6, 0.16, 0.22, M.trim, 7.4, 2.72, -12.82);
    box(7.6, 0.16, 0.22, M.trim, 7.4, 5.28, -12.82);
    box(0.16, 2.7, 0.22, M.trim, 3.60, 4.0, -12.82);
    box(0.16, 2.7, 0.22, M.trim, 11.20, 4.0, -12.82);
    box(0.12, 2.4, 0.20, M.trim, 7.40, 4.0, -12.82);

    /* 墙面消防箱 */
    box(1.1, 1.4, 0.28, mat(0xc25a48), -12.70, 1.9, -6.0);
    box(0.86, 1.16, 0.06, mat(0xd8d8d2), -12.54, 1.9, -6.0);

    /* 吊装监控摄像头 ×2 */
    function cctv(x, z) {
      cyl(0.05, 0.05, 0.55, M.metal, x, CEIL_H - 0.28, z, 10);
      sphere(0.30, mat(0xdadad3), x, CEIL_H - 0.72, z);
      var lens = new T.Mesh(new T.CylinderGeometry(0.13, 0.15, 0.20, 18), mat(0x4a5058));
      lens.rotation.x = Math.PI / 2.6; lens.position.set(x, CEIL_H - 0.82, z + 0.16); scene.add(lens);
    }
    cctv(-3.0, -6.5);
    cctv(3.0, -1.0);

    /* 服务台（沿 x 方向）+ 显示器 */
    solid(5.0, 1.05, 1.2, M.desk, 8.9, 0.52, -1.6);
    solid(5.2, 0.10, 1.35, M.trim, 8.9, 1.08, -1.6);
    box(1.1, 0.62, 0.06, M.screen, 8.4, 1.46, -1.9);
    box(1.3, 0.08, 0.24, M.trim, 8.4, 1.14, -1.9);

    /* 排队围栏（服务台前，蛇形） */
    var beltPts = [[7.0, 0.4], [10.6, 0.4], [10.6, 2.0], [7.0, 2.0], [7.0, 3.6], [10.6, 3.6]];
    for (var bi = 0; bi < beltPts.length; bi++) {
      solid(0.32, 1.0, 0.32, M.metal, beltPts[bi][0], 0.5, beltPts[bi][1]);
      cyl(0.21, 0.21, 0.07, M.trim, beltPts[bi][0], 1.02, beltPts[bi][1], 14);
    }
    for (var bj = 0; bj < beltPts.length - 1; bj++) {
      var a = beltPts[bj], b = beltPts[bj + 1];
      var horiz = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]);
      var len = horiz ? Math.abs(a[0] - b[0]) : Math.abs(a[1] - b[1]);
      var belt = box(horiz ? len : 0.05, 0.09, horiz ? 0.05 : len, M.belt,
                    (a[0] + b[0]) / 2, 0.92, (a[1] + b[1]) / 2);
      if (!horiz) belt.rotation.y = Math.PI / 2;
    }

    /* 候车长椅 ×2 + 垃圾桶 */
    function bench(x, z, ry) {
      var g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry || 0;
      var seat = new T.Mesh(new T.BoxGeometry(3.4, 0.14, 0.8), M.trim); seat.position.y = 0.44; g.add(seat);
      var back = new T.Mesh(new T.BoxGeometry(3.4, 0.44, 0.12), M.trim); back.position.set(0, 0.68, -0.34); g.add(back);
      var l1 = new T.Mesh(new T.BoxGeometry(0.14, 0.44, 0.7), M.trim); l1.position.set(-1.5, 0.22, 0); g.add(l1);
      var l2 = new T.Mesh(new T.BoxGeometry(0.14, 0.44, 0.7), M.trim); l2.position.set(1.5, 0.22, 0); g.add(l2);
      g.updateMatrixWorld(true);
      blockers.push(new T.Box3().setFromObject(g));
      scene.add(g);
    }
    bench(-10.4, 0.8, Math.PI / 2);
    bench(-10.4, -1.6, Math.PI / 2);
    solid(0.52, 0.8, 0.52, M.metal, -7.4, 0.4, 4.2);

    /* 绿植 ×2（高的那个不可跨越，低的可跨越） */
    function plant(x, z, h) {
      solid(0.68, 0.56, 0.68, M.pot, x, 0.28, z);
      cyl(0.30, 0.30, 0.05, mat(0x6f6f68), x, 0.56, z, 16);
      cyl(0.05, 0.06, 1.1, mat(0x7d8a74), x, 1.1, z, 8);
      sphere(0.46, M.leaf, x, 1.65, z);
      sphere(0.34, M.leaf, x + 0.28, 1.35, z - 0.16);
      sphere(0.30, M.leaf, x - 0.24, 1.45, z + 0.14);
    }
    plant(-11.6, -8.0);
    plant(11.8, 6.5);

    /* 导视立牌 */
    solid(0.14, 1.9, 0.14, M.metal, -6.6, 0.95, -6.2);
    box(1.1, 0.72, 0.06, M.panel, -6.6, 2.05, -6.2);
    box(0.9, 0.08, 0.03, M.trim, -6.6, 2.22, -6.16);
    box(0.7, 0.06, 0.03, M.trim, -6.6, 2.02, -6.16);

    /* 地面安全警戒线 + 门口地垫 */
    box(7.0, 0.02, 0.10, mat(0xd2d2ca), 6.2, 0.012, 0.9);
    box(3.6, 0.02, 1.6, mat(0xdadad3), -4.4, 0.012, -10.8);

    /* ================= 装饰物 =================
       原则：贴墙 / 挂墙的东西不进 blockers 也不进 occluders，
       否则会挡住玩家、也会挡住交互射线。只有落地家具才挡人。
       ================================================ */

    /* --- 墙面：海报 / 公告栏 / 指示牌 --- */
    function wallPanel(x, y, z, ry, w, h, face, accent) {
      var g = group(x, 0, z, ry);
      part(g, w, h, 0.04, M.trim, 0, y, 0);              /* 画框 */
      part(g, w - 0.10, h - 0.10, 0.03, face, 0, y, 0.03); /* 画面 */
      part(g, w - 0.34, 0.10, 0.02, accent, 0, y + h * 0.26, 0.05);
      part(g, w - 0.60, 0.05, 0.02, M.paper, -0.10, y - h * 0.02, 0.05);
      part(g, w - 0.44, 0.05, 0.02, M.paper, -0.10, y - h * 0.14, 0.05);
      return g;
    }
    /* 公告栏 —— 可交互（贴左墙，进门后右手边） */
    var board = group(-12.78, 0, -10.2, Math.PI / 2);
    part(board, 2.30, 1.60, 0.10, M.wood, 0, 1.85, 0);
    part(board, 2.10, 1.40, 0.04, M.paper, 0, 1.85, 0.07);
    part(board, 1.30, 0.24, 0.03, M.navy, -0.30, 2.30, 0.10);      /* 标题条 */
    part(board, 0.72, 0.56, 0.02, M.led, 0.42, 1.62, 0.10);         /* 通知小图 */
    part(board, 0.90, 0.08, 0.02, M.paper, -0.42, 1.86, 0.10);
    part(board, 0.72, 0.06, 0.02, M.paper, -0.42, 1.66, 0.10);
    part(board, 0.72, 0.06, 0.02, M.paper, -0.42, 1.52, 0.10);
    part(board, 0.46, 0.06, 0.02, M.caution, 0.42, 1.20, 0.10);
    hotspot(-12.3, -10.2, 0.55);
    registerInteract('board', board, new T.Vector3(0, 1.85, 0.12));

    /* 疏散指示牌（立柱式），可交互 */
    var exitG = group(-2.6, 0, 5.6, 0);
    part(exitG, 0.10, 1.30, 0.10, M.metal, 0, 0.65, 0);
    part(exitG, 0.78, 0.34, 0.06, M.signGreen, 0, 1.42, 0);
    part(exitG, 0.66, 0.22, 0.03, M.signGlow, 0, 1.42, 0.04);
    part(exitG, 0.26, 0.05, 0.02, M.signGreen, -0.12, 1.42, 0.06);
    hotspot(-2.6, 5.6, 0.5);
    registerInteract('exit', exitG, new T.Vector3(0, 1.42, 0.08));

    /* 墙面海报若干（纯装饰，不挡人） */
    wallPanel(-12.78, 2.05, 1.6, Math.PI / 2, 1.20, 1.60, M.led, M.navy);
    wallPanel(-12.78, 2.05, 5.6, Math.PI / 2, 1.20, 1.60, M.caution, M.terracotta);
    wallPanel(12.78, 2.05, 2.4, -Math.PI / 2, 1.20, 1.60, M.terracotta, M.paper);
    wallPanel(12.78, 2.05, 6.6, -Math.PI / 2, 1.20, 1.60, M.teal, M.paper);
    wallPanel(7.4, 2.20, -12.78, 0, 1.30, 1.70, M.sage, M.navy);
    wallPanel(-11.0, 2.20, -12.78, 0, 1.30, 1.70, M.plum, M.paper);
    wallPanel(0, 2.20, 10.78, Math.PI, 1.60, 1.90, M.navy, M.caution);
    wallPanel(-7.0, 2.20, 10.78, Math.PI, 1.60, 1.90, M.wood, M.paper);

    /* --- 落地家具：自动售货机 / 储物柜 / 垃圾桶 / 座椅 --- */
    function vending(x, z, ry) {
      var g = group(x, 0, z, ry);
      part(g, 1.05, 1.95, 0.62, M.trim, 0, 0.975, 0);
      part(g, 0.86, 1.34, 0.06, M.screen, 0, 1.16, 0.32);     /* 货道玻璃 */
      for (var r = 0; r < 4; r++) {
        for (var c = 0; c < 4; c++) {
          part(g, 0.15, 0.20, 0.04,
               [M.caution, M.terracotta, M.teal, M.plum][(r + c) % 4],
               -0.30 + c * 0.20, 1.68 - r * 0.31, 0.33);
        }
      }
      part(g, 0.94, 0.42, 0.08, M.panel, 0, 0.30, 0.31);       /* 取货口 */
      part(g, 0.34, 0.24, 0.04, M.led, 0.30, 0.86, 0.33);      /* 显示屏 */
      part(g, 0.24, 0.10, 0.03, M.caution, -0.30, 0.86, 0.33);
      return blockGroup(g);
    }
    vending(11.6, -10.4, -Math.PI / 2);

    function lockers(x, z, ry) {
      var g = group(x, 0, z, ry);
      part(g, 1.90, 1.80, 0.50, M.trim, 0, 0.90, 0);
      var cols = [M.navy, M.teal, M.wood, M.terracotta];
      for (var i = 0; i < 4; i++) {
        var cx = -0.71 + i * 0.47;
        part(g, 0.44, 1.66, 0.04, cols[i], cx, 0.90, 0.26);
        part(g, 0.10, 0.04, 0.03, M.paper, cx + 0.14, 1.44, 0.29);
        part(g, 0.05, 0.14, 0.04, M.metal, cx + 0.16, 0.86, 0.28);
      }
      return blockGroup(g);
    }
    lockers(-10.9, -12.4, 0);

    /* 分类垃圾桶：三色，呼应"可回收/厨余/其他" */
    function bins(x, z, ry) {
      var g = group(x, 0, z, ry);
      var cs = [M.binBlue, M.binGreen, M.binGray];
      for (var i = 0; i < 3; i++) {
        var bx = -0.62 + i * 0.62;
        part(g, 0.52, 0.78, 0.46, cs[i], bx, 0.39, 0);
        part(g, 0.56, 0.08, 0.50, M.trim, bx, 0.82, 0);
        part(g, 0.34, 0.16, 0.02, M.paper, bx, 0.58, 0.24);
      }
      return blockGroup(g);
    }
    bins(9.9, 5.2, -0.35);
    bins(-6.6, 2.2, 0.2);

    /* 服务台旁的高脚凳 */
    function stool(x, z) {
      var g = group(x, 0, z, 0);
      partCyl(g, 0.17, 0.17, 0.07, M.wood, 0, 0.66, 0, 14);
      partCyl(g, 0.04, 0.04, 0.64, M.metal, 0, 0.32, 0, 10);
      partCyl(g, 0.20, 0.20, 0.04, M.metal, 0, 0.02, 0, 14);
      return blockGroup(g);
    }
    stool(7.9, 0.6); stool(9.5, 0.6);

    /* 报刊架 / 资料架 */
    function rack(x, z, ry) {
      var g = group(x, 0, z, ry);
      part(g, 0.80, 0.06, 0.46, M.wood, 0, 1.05, 0);
      part(g, 0.80, 0.06, 0.46, M.wood, 0, 0.62, 0);
      part(g, 0.06, 0.62, 0.44, M.wood, -0.37, 0.84, 0);
      part(g, 0.06, 0.62, 0.44, M.wood, 0.37, 0.84, 0);
      part(g, 0.30, 0.38, 0.03, M.caution, -0.14, 1.26, -0.10);
      part(g, 0.30, 0.38, 0.03, M.terracotta, 0.16, 1.26, -0.06);
      part(g, 0.30, 0.38, 0.03, M.teal, -0.12, 0.86, -0.08);
      return blockGroup(g);
    }
    rack(-11.2, 6.4, 0.4);

    /* --- 吊挂指示牌（悬在天花板下，标示各区域） --- */
    function hangingSign(x, z, ry, w, face) {
      var g = group(x, 0, z, ry);
      part(g, w, 0.46, 0.06, M.trim, 0, 3.30, 0);
      part(g, w - 0.08, 0.34, 0.03, face, 0, 3.30, 0.04);
      /* 吊杆：从牌顶一直拉到天花板 */
      var rodH = CEIL_H - 3.53;
      part(g, 0.06, rodH, 0.06, M.metal, -w * 0.35, 3.53 + rodH / 2, 0);
      part(g, 0.06, rodH, 0.06, M.metal,  w * 0.35, 3.53 + rodH / 2, 0);
      /* 箭头 + 文字块 */
      part(g, 0.34, 0.07, 0.02, M.paper, -w * 0.22, 3.30, 0.06);
      part(g, 0.22, 0.05, 0.02, M.paper, -w * 0.22, 3.16, 0.06);
      part(g, 0.16, 0.10, 0.02, M.paper, w * 0.26, 3.30, 0.06);
      return g;
    }
    hangingSign(-7.4, 0.4, 0, 2.10, M.navy);
    hangingSign(2.2, -5.4, 0, 2.10, M.teal);
    hangingSign(-4.4, -8.0, 0, 2.10, M.caution);

    /* --- 天花板：筒灯 + 空调出风口 --- */
    for (var dl = 0; dl < 6; dl++) {
      var dx = -11 + dl * 4.4;
      cyl(0.16, 0.20, 0.12, M.lamp, dx, CEIL_H - 0.09, -10.2, 14);
      cyl(0.16, 0.20, 0.12, M.lamp, dx, CEIL_H - 0.09, 7.0, 14);
    }
    for (var av = 0; av < 5; av++) {
      box(0.90, 0.10, 0.60, M.trim, -10 + av * 5, CEIL_H - 0.06, -1.6);
      box(0.78, 0.04, 0.48, M.screen, -10 + av * 5, CEIL_H - 0.11, -1.6);
    }

    /* --- 消防栓 / 灭火器箱（贴墙，带红色） --- */
    function fireCab(x, y, z, ry) {
      var g = group(x, 0, z, ry);
      part(g, 0.62, 0.92, 0.24, M.fire, 0, y, 0);
      part(g, 0.48, 0.74, 0.04, M.paper, 0, y, 0.13);
      part(g, 0.30, 0.08, 0.02, M.fire, 0, y + 0.22, 0.16);
      return g;
    }
    fireCab(-12.68, 1.55, 0.2, Math.PI / 2);
    fireCab(12.68, 1.55, 8.4, -Math.PI / 2);

    /* --- 立式广告灯箱（贴墙摆，不挡通道，给空处加颜色） --- */
    function lightBox(x, z, ry) {
      var g = group(x, 0, z, ry);
      part(g, 0.86, 2.10, 0.26, M.trim, 0, 1.05, 0);
      part(g, 0.70, 1.86, 0.05, M.led, 0, 1.05, 0.15);
      part(g, 0.52, 0.11, 0.02, M.paper, 0, 1.54, 0.18);
      part(g, 0.40, 0.08, 0.02, M.paper, 0, 1.34, 0.18);
      part(g, 0.50, 0.46, 0.02, M.navy, 0, 0.74, 0.18);
      part(g, 0.26, 0.26, 0.02, M.caution, -0.10, 0.82, 0.19);
      part(g, 0.34, 0.05, 0.02, M.led, 0, 0.20, 0.14);
      return blockGroup(g);
    }
    lightBox(-12.30, 3.4, Math.PI / 2);
    lightBox(12.30, 4.4, -Math.PI / 2);

    /* --- 更多绿植：填充角落 --- */
    function plant2(x, z, s, leafM) {
      var g = group(x, 0, z, 0);
      part(g, 0.60 * s, 0.52 * s, 0.60 * s, M.pot, 0, 0.26 * s, 0);
      partCyl(g, 0.26 * s, 0.26 * s, 0.05, M.trim, 0, 0.54 * s, 0, 14);
      partCyl(g, 0.045, 0.055, 1.05 * s, M.wood, 0, 1.05 * s, 0, 8);
      partSph(g, 0.42 * s, leafM, 0, 1.58 * s, 0);
      partSph(g, 0.30 * s, M.leafDeep, 0.26 * s, 1.30 * s, -0.14 * s);
      partSph(g, 0.26 * s, M.leafWarm, -0.22 * s, 1.40 * s, 0.12 * s);
      return blockGroup(g);
    }
    plant2(12.2, 3.0, 1.0, M.leaf);
    plant2(-12.0, -6.0, 0.85, M.leafDeep);
    plant2(4.6, 9.4, 1.1, M.leafWarm);
    plant2(-1.6, -11.4, 0.9, M.leaf);
    plant2(-6.2, 8.6, 1.15, M.leafDeep);

    /* --- 地面色块：给功能区铺一层淡色，暗示分区 --- */
    box(5.4, 0.015, 3.0, mat(0xdfe3e6), -9.0, 0.008, 4.6);   /* 候车区 */
    box(4.2, 0.015, 3.4, mat(0xe6e2da), 8.8, 0.008, 2.0);   /* 服务区 */
    box(4.6, 0.015, 2.6, mat(0xe8e4dd), -4.4, 0.008, -10.4); /* 入口区 */

    /* --- 地面导向线（黄），从入口指向服务台 --- */
    for (var gl = 0; gl < 9; gl++) {
      var gx = -2.6 + gl * 1.15;
      box(0.62, 0.016, 0.09, M.caution, gx, 0.009, -3.0);
    }
    box(0.09, 0.016, 3.4, M.caution, 6.9, 0.009, -1.4);


    /* ================= 可交互对象 ================= */
    /* 1) 可疑人员 —— 站在主入口门口 */
    var person = new T.Group();
    person.position.set(-4.6, 0, -9.4);
    person.rotation.y = 0.34;
    person.scale.setScalar(1.08);
    var torso = new T.Mesh(new T.CapsuleGeometry(0.33, 0.95, 6, 16), M.cloth);
    torso.position.y = 1.28; person.add(torso);
    var head = new T.Mesh(new T.SphereGeometry(0.21, 18, 14), M.skin);
    head.position.y = 2.06; person.add(head);
    var armL = new T.Mesh(new T.CapsuleGeometry(0.11, 0.62, 4, 10), M.cloth2);
    armL.position.set(-0.42, 1.3, 0.05); armL.rotation.z = 0.22; person.add(armL);
    var armR = new T.Mesh(new T.CapsuleGeometry(0.11, 0.62, 4, 10), M.cloth2);
    armR.position.set(0.42, 1.3, 0.05); armR.rotation.z = -0.22; person.add(armR);
    var legL = new T.Mesh(new T.CapsuleGeometry(0.135, 0.82, 4, 10), mat(0x474f59));
    legL.position.set(-0.17, 0.5, 0); person.add(legL);
    var legR = new T.Mesh(new T.CapsuleGeometry(0.135, 0.82, 4, 10), mat(0x474f59));
    legR.position.set(0.17, 0.5, 0); person.add(legR);
    var ring = new T.Mesh(new T.TorusGeometry(0.34, 0.022, 8, 40), M.ring);
    ring.position.set(0, 2.72, 0.06); person.add(ring);
    scene.add(person);
    hotspot(-4.6, -9.4, 0.80);
    registerInteract('person', person, new T.Vector3(0, 1.30, 0.30));

    /* 2) 报警按钮 —— 服务台旁的立柱面板 */
    var alarm = new T.Group();
    alarm.position.set(5.9, 0, -1.9);
    alarm.rotation.y = -0.70;
    var post = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 1.35, 14), M.trim);
    post.position.y = 0.675; alarm.add(post);
    var panel = new T.Mesh(new T.BoxGeometry(0.86, 0.62, 0.13), M.panel);
    panel.position.y = 1.58; alarm.add(panel);
    var btn = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 0.12, 24), M.button);
    btn.rotation.x = Math.PI / 2; btn.position.set(0, 1.58, 0.09); alarm.add(btn);
    var plate = new T.Mesh(new T.BoxGeometry(0.6, 0.1, 0.04), M.trim);
    plate.position.set(0, 1.87, 0.06); alarm.add(plate);
    scene.add(alarm);
    hotspot(5.9, -1.9, 0.70);
    registerInteract('alarm', alarm, new T.Vector3(0, 1.58, 0.10));

    /* 3) 保安员 —— 站在隔断墙边值守，可交互 */
    var guardN = makeNpc({
      shirt: M.navy, pants: M.navyLt, skin: M.skin, hair: M.hair3,
      cap: M.navy, badge: true, belt: M.screen
    });
    guardN.group.position.set(3.2, 0, -2.55);
    guardN.group.rotation.y = 0.9;
    scene.add(guardN.group);
    hotspot(3.2, -2.55, 0.6);
    registerInteract('guard', guardN.group, new T.Vector3(0, 1.40, 0.18));

    /* 4) 服务台工作人员 —— 可交互 */
    var staffN = makeNpc({
      shirt: M.teal, pants: M.cloth2, skin: M.skin, hair: M.hair2, badge: true
    });
    staffN.group.position.set(8.4, 0, -2.5);
    staffN.group.rotation.y = Math.PI;
    scene.add(staffN.group);
    hotspot(8.4, -2.5, 0.6);
    registerInteract('staff', staffN.group, new T.Vector3(0, 1.40, 0.18));

    /* ================= 其他 NPC =================
       大部分 NPC 不可交互 —— 它们只负责"有人在场"，
       这正是安全训练想传达的日常感：陌生环境里，先看周围有没有穿制服的人。
       ================================================ */

    /* 保洁阿姨 —— 推着清洁车在候车区来回巡逻 */
    makePatrol({
      shirt: M.olive, pants: M.cloth2, skin: M.skin, hair: M.hair2,
      apron: M.sand, carry: M.binGray, speed: 0.72,
      path: [[-8.2, 3.4], [-11.6, 3.4], [-11.6, 7.6], [-8.2, 7.6]]
    });

    /* 巡逻保安 —— 沿中庭长廊来回走（避开玩家出生点 0,8.4） */
    makePatrol({
      shirt: M.navy, pants: M.navyLt, skin: M.skin, hair: M.hair3,
      cap: M.navy, badge: true, speed: 0.95,
      path: [[-1.2, -1.0], [-1.2, 5.6], [2.4, 5.6], [2.4, -1.0]]
    });

    /* 拎行李的旅客 —— 在入口大厅慢慢走 */
    makePatrol({
      shirt: M.plum, pants: M.cloth2, skin: M.skin, hair: M.hair,
      carry: M.terracotta, bag: M.navy, speed: 0.62,
      path: [[-8.4, -6.4], [-2.6, -6.4], [-2.6, -11.2], [-8.4, -11.2]]
    });

    /* 学生 —— 背书包在服务区晃 */
    makePatrol({
      shirt: M.terracotta, pants: M.cloth2, skin: M.skin, hair: M.hair3,
      bag: M.caution, scale: 0.88, speed: 0.85,
      path: [[6.2, 1.0], [11.4, 1.0], [11.4, 5.0], [6.2, 5.0]]
    });

    /* 穿浅色外套的家长 —— 在候车区踱步 */
    makePatrol({
      shirt: M.sand, pants: M.cloth2, skin: M.skin, hair: M.hair2,
      speed: 0.55,
      path: [[-11.0, -4.6], [-7.0, -4.6], [-7.0, -8.4], [-11.0, -8.4]]
    });

    /* 站着的 NPC（不移动，只呼吸转头）—— 服务台排队的人 */
    makeStatic({ x: 7.4, z: 1.6, yaw: Math.PI, shirt: M.navyLt, pants: M.cloth2, hair: M.hair, carry: M.binBlue });
    makeStatic({ x: 9.2, z: 3.0, yaw: Math.PI * 0.9, shirt: M.olive, pants: M.cloth2, hair: M.hair2, bag: M.teal });
    makeStatic({ x: 10.6, z: 1.4, yaw: Math.PI * 1.1, shirt: M.plum, pants: M.cloth2, hair: M.hair3, scale: 0.92 });

    /* 候车长椅上坐着的人 —— 用静态 NPC 摆成坐姿 */
    /* 坐姿要点：上半身下沉到座面高度，胯部前移，大腿水平伸向前 */
    function seated(x, z, ry, opt) {
      var n = makeNpc(opt);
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
      scene.add(n.group);
      npcs.push({ n: n, path: null, baseY: -0.29,
                  phase: Math.random() * 6.28, sway: Math.random() * 6.28 });
      return n;
    }
    seated(-10.4, 1.9, Math.PI / 2, { shirt: M.slate, pants: M.cloth2, skin: M.skin, hair: M.hair2 });
    seated(-10.4, -1.5, Math.PI / 2, { shirt: M.caution, pants: M.cloth2, skin: M.skin, hair: M.hair3, scale: 0.9 });
    seated(-10.4, -2.9, Math.PI / 2, { shirt: M.leafDeep, pants: M.cloth2, skin: M.skin, hair: M.hair });

    /* 靠墙站着的人 / 服务台前的人 */
    makeStatic({ x: 11.9, z: -6.4, yaw: -1.4, shirt: M.leafWarm, pants: M.cloth2, hair: M.hair2, scale: 0.94 });
    makeStatic({ x: -2.2, z: -11.6, yaw: 0.6, shirt: M.sand, pants: M.cloth2, hair: M.hair, carry: M.binGreen });


    /* ================= 玩家替身（第三人称显示） ================= */
    avatar = new T.Group();
    var aBody = new T.Mesh(new T.CapsuleGeometry(0.30, 0.82, 6, 16), M.cloth2);
    aBody.position.y = 1.16; avatar.add(aBody);
    var aHead = new T.Mesh(new T.SphereGeometry(0.20, 18, 14), M.skin);
    aHead.position.y = 1.92; avatar.add(aHead);
    var aArmL = new T.Mesh(new T.CapsuleGeometry(0.10, 0.56, 4, 10), M.cloth);
    aArmL.position.set(-0.40, 1.16, 0); avatar.add(aArmL);
    var aArmR = new T.Mesh(new T.CapsuleGeometry(0.10, 0.56, 4, 10), M.cloth);
    aArmR.position.set(0.40, 1.16, 0); avatar.add(aArmR);
    var aLegL = new T.Mesh(new T.CapsuleGeometry(0.125, 0.78, 4, 10), mat(0x474f59));
    aLegL.position.set(-0.16, 0.46, 0); avatar.add(aLegL);
    var aLegR = new T.Mesh(new T.CapsuleGeometry(0.125, 0.78, 4, 10), mat(0x474f59));
    aLegR.position.set(0.16, 0.46, 0); avatar.add(aLegR);
    avatar.visible = false;
    scene.add(avatar);

    /* ================= NPC =================
       两种 NPC：
         · 站桩型 —— 固定位置，朝向固定，可呼吸 / 偶尔转头
         · 巡逻型 —— 沿路点循环行走，四肢摆动
       两类都用同一套人形几何，只换颜色和配件。
       ================================================ */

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
        wait: 0, baseY: 0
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
      var o = { n: npc, path: null, baseY: opt.y || 0,
                phase: Math.random() * 6.28, sway: Math.random() * 6.28 };
      npcs.push(o);
      return o;
    }

    /* ---- 每帧更新 NPC ---- */
    function updateNpcs(dt, now) {
      for (var i = 0; i < npcs.length; i++) {
        var o = npcs[i], n = o.n, g = n.group;

        if (o.path) {
          /* 巡逻：朝下一个路点走 */
          if (o.wait > 0) {
            o.wait -= dt;
            n.armL.rotation.x *= 0.85; n.armR.rotation.x *= 0.85;
            n.legL.rotation.x *= 0.85; n.legR.rotation.x *= 0.85;
            n.kneeL.rotation.x *= 0.85; n.kneeR.rotation.x *= 0.85;
            continue;
          }
          var tgt = o.path[o.idx];
          var dx = tgt[0] - g.position.x, dz = tgt[1] - g.position.z;
          var dist = Math.hypot(dx, dz);
          if (dist < 0.28) {
            o.idx += o.dir;
            if (o.idx >= o.path.length) { o.idx = o.path.length - 2; o.dir = -1; }
            if (o.idx < 0) { o.idx = 1; o.dir = 1; }
            o.wait = 0.9 + Math.random() * 1.4;   /* 到点停一下，像在张望 */
            continue;
          }
          var step = Math.min(o.speed * dt, dist);
          g.position.x += dx / dist * step;
          g.position.z += dz / dist * step;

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
      }
    }

    /* ================= 碰撞 / 重力 / 移动 ================= */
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
    function updatePlayer(dt) {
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

    /* ================= 交互（距离 + 视线 + E） ================= */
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
        var c = worldFocus(k);
        var d = c.distanceTo(camPos);
        if (d > bestD) return;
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
      var t = TIPS[key]; if (!t) return;
      tipTitle.textContent = t.title;
      tipBody.textContent = t.body;
      tipBox.classList.add('show');
    }
    function hideTip() { tipBox.classList.remove('show'); }

    /* ================= 相机 ================= */
    function updateCamera() {
      var yaw = controls.yaw;
      if (mode === 'first') {
        camera.position.set(player.pos.x, player.pos.y + EYE_H, player.pos.z);
        controls.apply();
        avatar.visible = false;
      } else {
        avatar.visible = true;
        avatar.position.set(player.pos.x, player.pos.y, player.pos.z);
        avatar.rotation.y = yaw;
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
        camera.position.copy(want);
        camera.lookAt(focus);
      }
    }

    /* ================= 视角切换 ================= */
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
      reticle.style.display = (mode === 'first') ? 'block' : 'none';
      if (mode === 'first') {
        avatar.visible = false;
        controls.pitch = Math.max(controls.minPitch, Math.min(controls.maxPitch, controls.pitch));
      } else {
        avatar.visible = true;
        hideTip();
      }
      updateCamera();
      refreshStatus();
    }
    modeBtn.addEventListener('click', function () {
      setMode(mode === 'first' ? 'third' : 'first');
      /* 若切到第一人称且还没锁指针，顺手请求锁定：点一次按钮就能直接开始走 */
      if (mode === 'first' && !controls.isLocked) controls.lock();
    });

    /* ================= 输入 ================= */
    canvas.addEventListener('click', function () {
      if (!controls.isLocked) controls.lock();
    });
    controls.onLockChange = function (locked) {
      canvas.classList.toggle('locked', locked);
      refreshStatus();
    };
    document.addEventListener('keydown', function (e) {
      keys[e.code] = true;
      if (e.code === 'KeyE') {
        var t = currentTarget;
        if (t) showTip(t);
        else hideTip();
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

    /* ================= 自适应 ================= */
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

    /* ================= 渲染循环 ================= */
    var last = performance.now();
    function animate(now) {
      requestAnimationFrame(animate);
      var dt = Math.min((now - last) / 1000, 0.1);
      last = now;

      updatePlayer(dt);
      updateNpcs(dt, now);
      updateCamera();

      /* 当前可交互目标 */
      currentTarget = findTarget();
      setHighlight(currentTarget);
      reticle.classList.toggle('active', !!currentTarget);
      if (currentTarget) {
        hintEl.innerHTML = '按 <b>E</b> 查看「' + TIPS[currentTarget].title + '」';
        hintEl.classList.add('show');
      } else {
        hintEl.classList.remove('show');
      }

      if (ring) {
        var s = 1 + Math.sin(now * 0.0022) * 0.07;
        ring.scale.set(s, s, s);
        ring.material.opacity = 0.42 + Math.sin(now * 0.0022) * 0.16;
      }
      renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);

    setMode('first');
    statusEl.classList.add('live');
  }

  /* ================================================================
     二、CSS 3D 降级版本
     ================================================================ */
  function startFallback(reason) {
    css3d.hidden = false;
    modeBtn.textContent = 'CSS 3D 降级版本';
    modeBtn.disabled = true;
    modeBtn.style.opacity = '.55';
    modeBtn.style.cursor = 'default';
    statusTx.textContent = '3D 引擎不可用（' + reason + '）· 已切换到 CSS 3D 降级版本';

    var rotX = -22, rotY = 24, zoom = 1;
    function apply() {
      rotY = Math.min(Math.max(rotY, -80), 80);
      rotX = Math.min(Math.max(rotX, -70), 20);
      zoom  = Math.min(Math.max(zoom, 0.55), 2.1);
      cssRoom.style.transform =
        'translate(-50%,-50%) rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg) scale(' + zoom + ')';
    }
    apply();

    var dragging = false, lastX = 0, lastY = 0, moved = 0, downTarget = null;

    cssRoom.addEventListener('pointerdown', function (e) {
      dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
      downTarget = e.target;
      cssRoom.setPointerCapture && cssRoom.setPointerCapture(e.pointerId);
    });
    cssRoom.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      rotY += dx * 0.4; rotX -= dy * 0.3; apply();
    });
    cssRoom.addEventListener('pointerup', function () {
      if (!dragging) return;
      dragging = false;
      if (moved < 6) {
        var obj = downTarget && downTarget.closest ? downTarget.closest('.css-obj') : null;
        if (obj) {
          var t = TIPS[obj.getAttribute('data-tip')];
          tipTitle.textContent = t.title; tipBody.textContent = t.body;
          tipBox.classList.add('show');
        } else { hideTip(); }
      }
    });
    cssRoom.addEventListener('pointercancel', function () { dragging = false; });
    cssRoom.addEventListener('wheel', function (e) {
      e.preventDefault(); zoom *= (1 - Math.sign(e.deltaY) * 0.1); apply();
    }, { passive: false });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') hideTip();
    });
    function hideTip() { tipBox.classList.remove('show'); }
  }

  /* ---------- 启动 ---------- */
  loadThree(0);
})();
