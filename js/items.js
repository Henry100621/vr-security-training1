/* ================================================================
   物品 · 店铺 · 房屋 —— 整个街区的经济数据
   ================================================================ */
(function (VR) {
  'use strict';

  /* ---------- 物品 ---------- */
  /* value  = 价格（也是"最贵的东西"被偷时的排序依据）
     food   = 吃一口能顶多少点饥饿度 */
  VR.ITEMS = {
    phone:  { name: '手机',       icon: '📱', value: 3000,
              desc: '一部旧手机，屏幕上只有一个号码 —— 报警电话 110。' },

    /* 吃的 */
    water:  { name: '矿泉水',     icon: '💧', value: 5,   food: 2,
              desc: '一瓶水。渴了先喝水，别等饿过头。' },
    baozi:  { name: '肉包子',     icon: '🥟', value: 8,   food: 5,
              desc: '刚出笼的肉包子，还是热的。' },
    noodle: { name: '牛肉面',     icon: '🍜', value: 28,  food: 8,
              desc: '一碗牛肉面，汤多，吃完很顶饿。' },
    fried:  { name: '炸鸡腿',     icon: '🍗', value: 35,  food: 10,
              desc: '油纸包着的炸鸡腿 —— 贵，但顶饱。' },

    /* 日用 */
    book:   { name: '旧书',       icon: '📖', value: 45,
              desc: '封面卷了边的旧书。' },
    lamp:   { name: '小台灯',     icon: '💡', value: 120,
              desc: '能调亮的小台灯，晚上看书用。' },
    bag:    { name: '帆布包',     icon: '🎒', value: 180,
              wear: 'bag', shape: 'bag', color: 0x8a6a4a,
              desc: '结实的大帆布包，装得多。背上身别人就看得见。' },
    backpack: { name: '双肩包',   icon: '🎒', value: 320,
              wear: 'bag', shape: 'backpack', color: 0x3f6b5a,
              desc: '出门办事背的双肩包。' },
    lock:   { name: '结实的门锁', icon: '🔒', value: 260,
              desc: '一把好锁。晚上把门锁上，小偷就进不来。' },
    torch:  { name: '手电筒',     icon: '🔦', value: 180, flashlight: true,
              desc: '按「使用」打开。晚上街上很黑，有它就看得清路。' },

    /* 古玩 */
    coin:   { name: '古铜钱',     icon: '🪙', value: 260,
              desc: '一枚磨得发亮的古铜钱。' },
    vase:   { name: '青花瓷瓶',   icon: '🏺', value: 1800,
              desc: '瓶身有细细的青花纹路。' },

    /* 珠宝 */
    ring:   { name: '素银戒指',   icon: '💍', value: 900,
              wear: 'jewel', shape: 'ring', color: 0xdcdcdc,
              desc: '一枚素银戒指。' },
    necklace: { name: '珍珠项链', icon: '📿', value: 5200,
              wear: 'jewel', shape: 'necklace', color: 0xf0e6d2,
              desc: '一串小珍珠，戴着很凉。' },
    gem:    { name: '翡翠吊坠',   icon: '💎', value: 12000,
              wear: 'jewel', shape: 'gem', color: 0x2e9e6b,
              desc: '一块水头很好的翡翠 —— 最值钱的东西，也是最容易被盯上的。' },

    /* 工具 —— 按"使用"会挥一下 */
    knife:  { name: '小刀',       icon: '🔪', value: 90,
              tool: { power: 2, name: '小刀' },
              desc: '一把锋利的小刀。挥到了什么就是什么。' },
    hammer: { name: '锤子',       icon: '🔨', value: 160,
              tool: { power: 3, name: '锤子' },
              desc: '沉甸甸的锤子，砸东西够劲。' },
    crowbar:{ name: '撬棍',       icon: '🪝', value: 180,
              tool: { power: 2, name: '撬棍' },
              desc: '撬门、撬柜子都使得上劲。' },
    axe:    { name: '斧头',       icon: '🪓', value: 220,
              tool: { power: 4, name: '斧头' },
              desc: '一把开过刃的斧头。威力大，别对着人挥。' },

    /* 贵重 */
    watch:  { name: '机械表',     icon: '⌚', value: 3400,
              wear: 'jewel', shape: 'watch', color: 0xd8a13c,
              desc: '走得准的老机械表，戴在手上。' },

    /* ---------- 装饰品（五个部位：头饰/衣服/裤子/鞋/首饰） ---------- */
    cap:    { name: '棒球帽',     icon: '🧢', value: 120,
              wear: 'head', shape: 'cap', color: 0xc0392b,
              desc: '压低的棒球帽。' },
    helmet: { name: '头盔',       icon: '⛑', value: 260,
              wear: 'head', shape: 'helmet', color: 0xe8e8e4,
              desc: '骑车戴的头盔 —— 戴上别摘。' },
    beanie: { name: '毛线帽',     icon: '🎿', value: 95,
              wear: 'head', shape: 'beanie', color: 0x87905f,
              desc: '冬天戴的毛线帽。' },
    tshirt: { name: '白 T 恤',    icon: '👕', value: 80,
              wear: 'top', color: 0x9fb4bd,
              desc: '一件普通的白 T 恤。' },
    jacket: { name: '夹克',       icon: '🧥', value: 340,
              wear: 'top', color: 0x4f7fa3,
              desc: '深蓝色夹克，挡风。' },
    jeans:  { name: '牛仔裤',     icon: '👖', value: 210,
              wear: 'bottom', color: 0x33475b,
              desc: '结实的牛仔裤。' },
    sweat:  { name: '运动裤',     icon: '👖', value: 150,
              wear: 'bottom', color: 0x59636f,
              desc: '宽松的运动裤。' },
    sneaker:{ name: '球鞋',       icon: '👟', value: 280,
              wear: 'shoes', color: 0xf0f0ea,
              desc: '跑起来很轻的球鞋。' },
    boots:  { name: '短靴',       icon: '🥾', value: 420,
              wear: 'shoes', color: 0x5a4632, tall: true,
              desc: '厚底的短靴。' },
    earring:{ name: '小耳环',     icon: '💎', value: 880,
              wear: 'jewel', shape: 'earring', color: 0xd8a13c,
              desc: '一对小耳环。' },
    scarf:  { name: '围巾',       icon: '🧣', value: 140,
              wear: 'jewel', shape: 'scarf', color: 0xb2745f,
              desc: '一条厚围巾。' }
  };

  /* ---------- 店铺 ---------- */
  /* kind: shop(买东西) / bank(银行) / hotel(酒店) / office(公司) / flat(公寓) / house(房子)
     sign: 0xb2745f, items: 卖什么      wages: [说好的价, 老板开价]
     hire:  能不能雇你干活 */
  VR.SHOPS = {
    jewel: {
      name: '珠宝店', kind: 'shop', owner: '周老板娘',
      sign: 0xd8b34a, items: ['ring', 'necklace', 'gem', 'watch'],
      wages: [90, 130], hire: true, shift: 8, wall: 0xd8cfc0, accent: 'jewel'
    },
    antique: {
      name: '古玩店', kind: 'shop', owner: '老陈',
      sign: 0x9c7f6c, items: ['coin', 'vase', 'book', 'lamp'],
      wages: [60, 90], hire: true, shift: 8, wall: 0xbfae90, accent: 'antique'
    },
    noodle: {
      name: '面馆',   kind: 'shop', owner: '老板娘',
      items: ['noodle', 'baozi', 'water', 'fried'],
      wages: [40, 60], hire: true, shift: 6, wall: 0xe0d2b8, accent: 'food'
    },
    fruit: {
      name: '水果店', kind: 'shop', owner: '水果摊主',
      sign: 0x6b8f5c, items: ['water', 'baozi', 'bag'],
      wages: [35, 55], hire: true, shift: 6, wall: 0xd6c9a8, accent: 'food'
    },
    store: {
      name: '便利店', kind: 'shop', owner: '店员',
      sign: 0x4f9d6a, items: ['water', 'baozi', 'torch', 'lock', 'bag'],
      wages: [40, 60], hire: true, shift: 7, wall: 0xdfe4e6, accent: 'store'
    },
    pharmacy: {
      name: '药店',   kind: 'shop', owner: '药剂师',
      sign: 0x9fb4bd, items: ['water', 'lock', 'torch'],
      wages: [50, 75], hire: true, shift: 7, wall: 0xd2e2dd, accent: 'store'
    },
    bookshop: {
      name: '书店',   kind: 'shop', owner: '书店老板',
      sign: 0x87905f, items: ['book', 'lamp', 'torch'],
      wages: [45, 70], hire: true, shift: 7, wall: 0xdcd2c0, accent: 'antique'
    },
    bank: {
      name: '银行',   kind: 'bank', owner: '柜员',
      sign: 0x33475b, items: [], wages: [], hire: false, wall: 0xcfd6dd, accent: 'bank'
    },
    hotel: {
      name: '旅店',   kind: 'hall', owner: '前台',
      sign: 0x87905f, items: ['water', 'baozi'], wages: [30, 45], hire: true, shift: 6, wall: 0xd9cfc0, accent: 'hotel'
    },
    flat: {
      name: '公寓',   kind: 'hall', owner: '管理员',
      sign: 0x5b8a7c, items: ['water'], wages: [35, 25], hire: false, wall: 0xd0d4d8, accent: 'flat'
    },
    office: {
      name: '公司',   kind: 'office', owner: '前台',
      sign: 0x6a7b92, items: [], wages: [260, 340], hire: true, shift: 10, wall: 0xc9d2da, accent: 'office'
    },
    pawn: {
      name: '典当行', kind: 'shop', owner: '柜台先生',
      sign: 0xd7a648, items: ['lock', 'torch', 'book'], wages: [55, 85], hire: true, shift: 9, wall: 0xd3cbb8, accent: 'bank'
    },
    tool: {
      name: '五金工具店', kind: 'shop', owner: '老师傅',
      items: ['knife', 'hammer', 'crowbar', 'axe', 'lock'],
      wages: [70, 105], hire: true, shift: 8, sign: 0x8a6a4a,
      shift: 7, desc: '斧头、小刀、锤子、撬棍 —— 都能在"使用"里挥一下。'
    },
    cloth: {
      name: '服装店', kind: 'shop', owner: '老板娘',
      items: ['cap', 'beanie', 'tshirt', 'jacket', 'jeans', 'sweat',
              'sneaker', 'boots', 'scarf', 'earring', 'necklace',
              'bag', 'backpack'],
      wages: [55, 85], hire: true, shift: 7, sign: 0xb08fc0,
      desc: '帽子、衣服、裤子、鞋、首饰、包 —— 买回去可以穿在身上。'
    },
    home: {
      name: '自己家', kind: 'house', owner: '',
      sign: 0x8a7286, items: [], wages: [], hire: false, wall: 0xd8d0c0, accent: 'house'
    }
  };

  /* ---------- 房间 ----------
     一把钥匙对应一间房。公寓的房是买房子时给的，旅店的房按晚租。 */
  VR.ROOMS = {
    '101': { name: '101', building: 'flat',  floor: 1, slots: 5,  desc: '最小的一间，勉强够住。' },
    '102': { name: '102', building: 'flat',  floor: 1, slots: 12, desc: '两居室，箱子也够用。' },
    '103': { name: '103', building: 'flat',  floor: 2, slots: 8, rent: 60, desc: '朝街的一间，按晚租。' },
    '104': { name: '104', building: 'flat',  floor: 2, slots: 20, desc: '最好的那间，箱子最多。' },
    '201': { name: '201', building: 'hotel', floor: 1, slots: 4, rent: 120, desc: '旅店的一间钟点房。' },
    '202': { name: '202', building: 'hotel', floor: 1, slots: 4, rent: 120, desc: '旅店的一间钟点房。' },
    '203': { name: '203', building: 'hotel', floor: 2, slots: 4, rent: 140, desc: '旅店楼上，安静一点。' },
    '204': { name: '204', building: 'hotel', floor: 2, slots: 6, rent: 160, desc: '旅店最好的那间。' }
  };

  /* 买房子 = 拿到公寓里某间房的使用权 */
  VR.HOUSE_ROOM = { small: '101', mid: '102', villa: '104' };

  /* 每把钥匙一件物品 */
  (function () {
    for (var id in VR.ROOMS) {
      VR.ITEMS['key' + id] = {
        name: id + ' 房间钥匙', icon: '🔑', value: 0, room: id,
        desc: '能开 ' + id + ' 这间房 —— 一把钥匙只对应一间房。'
      };
    }
  })();

  /* ---------- 房子 ---------- */
  /* 买下来就永远归你；家里有箱子，多余的东西可以存起来 */
  VR.HOUSES = [
    { id: 'small', name: '城中村小户型', price: 18000, slots: 5, room: '101',
      desc: '公寓 101 —— 一间半，窗户对着别人家的墙。便宜，但东西也少。' },
    { id: 'mid',   name: '街边两居室',   price: 42000, slots: 12, room: '102',
      desc: '公寓 102 —— 楼下是店，楼上是自己家。够住，箱子也够用。' },
    { id: 'villa', name: '带院子的房子', price: 90000, slots: 20, room: '104',
      desc: '公寓 104 —— 最好的那间，有门有锁，箱子最多。' }
  ];

  /* ---------- 一个钟 ---------- */
  /* 一整天 = 20 分钟：白天 10 分钟，晚上 10 分钟 */
  VR.CYCLE = {
    dayLen: 600,       /* 白天秒数 */
    nightLen: 600,     /* 晚上秒数 */
    hungerDrain: 60,   /* 每过 60 秒掉 1 点：满格 10 点 = 600 秒 = 半个白天，
                          正好一天要吃两顿 */
    hourSec: 50,       /* 一天 1200 秒 = 24 小时 → 1 小时 50 秒 */
    workRate: 0.10,    /* 上班时卖出东西，自己能拿 10% */
    bankRate: 0.02     /* 存款每天 2% 利息 */
  };

})(window.VR = window.VR || {});
