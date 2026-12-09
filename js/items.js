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
              desc: '结实的大帆布包，装得多。' },
    lock:   { name: '结实的门锁', icon: '🔒', value: 260,
              desc: '一把好锁。晚上把门锁上，小偷就进不来。' },
    torch:  { name: '手电筒',     icon: '🔦', value: 90,
              desc: '光很亮，走夜路用。' },

    /* 古玩 */
    coin:   { name: '古铜钱',     icon: '🪙', value: 260,
              desc: '一枚磨得发亮的古铜钱。' },
    vase:   { name: '青花瓷瓶',   icon: '🏺', value: 1800,
              desc: '瓶身有细细的青花纹路。' },

    /* 珠宝 */
    ring:   { name: '素银戒指',   icon: '💍', value: 900,
              desc: '一枚素银戒指。' },
    necklace: { name: '珍珠项链', icon: '📿', value: 5200,
              desc: '一串小珍珠，戴着很凉。' },
    gem:    { name: '翡翠吊坠',   icon: '💎', value: 12000,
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
              desc: '走得准的老机械表。' }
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
      name: '旅店',   kind: 'hotel', owner: '前台',
      sign: 0x87905f, items: ['water', 'baozi'], wages: [30, 45], hire: true, shift: 6, wall: 0xd9cfc0, accent: 'hotel'
    },
    flat: {
      name: '公寓',   kind: 'flat', owner: '管理员',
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
    home: {
      name: '自己家', kind: 'house', owner: '',
      sign: 0x8a7286, items: [], wages: [], hire: false, wall: 0xd8d0c0, accent: 'house'
    }
  };

  /* ---------- 房子 ---------- */
  /* 买下来就永远归你；家里有箱子，多余的东西可以存起来 */
  VR.HOUSES = [
    { id: 'small', name: '城中村小户型', price: 18000, slots: 5,
      desc: '一间半，窗户对着别人家的墙。便宜，但东西也少。' },
    { id: 'mid',   name: '街边两居室',   price: 42000, slots: 12,
      desc: '楼下是店，楼上是自己家。够住，箱子也够用。' },
    { id: 'villa', name: '带院子的房子', price: 90000, slots: 20,
      desc: '独门独院，有门有锁，院子里能停车。东西多也不怕。' }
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
