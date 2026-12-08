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
      hot:    new T.MeshBasicMaterial({ color: 0xb4543f, transparent: true, opacity: 0.32, side: T.DoubleSide })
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
    solid(0.3,  CEIL_H, 0.3, M.wall, -13,  CEIL_H / 2, -1);      // 左墙
    solid(0.3,  CEIL_H, 0.3, M.wall,  13,  CEIL_H / 2, -1);      // 右墙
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
    interactRoots.person = { group: person, focus: new T.Vector3(0, 1.30, 0.30) };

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
    interactRoots.alarm = { group: alarm, focus: new T.Vector3(0, 1.58, 0.10) };

    /* 高亮用：把可交互对象的材质克隆一份，便于单独提亮 */
    Object.keys(interactRoots).forEach(function (k) {
      interactRoots[k].group.traverse(function (o) {
        if (o.isMesh) { o.material = o.material.clone(); o.userData.tipKey = k; }
      });
    });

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
