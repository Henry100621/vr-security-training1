import io

p = 'js/scenes/town.js'
s = io.open(p, encoding='utf-8').read()

# ---- 每家店一个风格 ----
old = """  var WEST = [
    { id: 'jewel',   z: 13,  sign: 0xd8b34a },
    { id: 'noodle',  z: 2,   sign: 0xb2745f },
    { id: 'tool',    z: -9,  sign: 0x8a6a4a },
    { id: 'flat',    z: -20, sign: 0x5b8a7c },
    { id: 'hotel',   z: -31, sign: 0x87905f },
    { id: 'office',  z: -42, sign: 0x6a7b92 }
  ];
  var EAST = [
    { id: 'antique', z: 13,  sign: 0x9c7f6c },
    { id: 'bookshop',z: 2,   sign: 0x87905f },
    { id: 'fruit',   z: -9,  sign: 0x6b8f5c },
    { id: 'store',   z: -20, sign: 0x4f9d6a },
    { id: 'pharmacy',z: -31, sign: 0x9fb4bd },
    { id: 'pawn',    z: -42, sign: 0xd7a648 }
  ];"""
new = """  var WEST = [
    { id: 'jewel',   z: 13,  sign: 0xd8b34a, style: 'luxury' },
    { id: 'noodle',  z: 2,   sign: 0xb2745f, style: 'food' },
    { id: 'tool',    z: -9,  sign: 0x8a6a4a, style: 'tool' },
    { id: 'flat',    z: -20, sign: 0x5b8a7c, style: 'hotel' },
    { id: 'hotel',   z: -31, sign: 0x87905f, style: 'hotel' },
    { id: 'office',  z: -42, sign: 0x6a7b92, style: 'office' }
  ];
  var EAST = [
    { id: 'antique', z: 13,  sign: 0x9c7f6c, style: 'antique' },
    { id: 'bookshop',z: 2,   sign: 0x87905f, style: 'plain' },
    { id: 'fruit',   z: -9,  sign: 0x6b8f5c, style: 'food' },
    { id: 'store',   z: -20, sign: 0x4f9d6a, style: 'store' },
    { id: 'pharmacy',z: -31, sign: 0x9fb4bd, style: 'pharmacy' },
    { id: 'pawn',    z: -42, sign: 0xd7a648, style: 'pawn' }
  ];"""
assert old in s, 'lists'
s = s.replace(old, new)

# ---- 把风格传给门面 ----
old = """              sign: ctx.mat(info.sign), wall: M.brick, label: def.name
            });"""
new = """              sign: ctx.mat(info.sign), wall: M.brick, label: def.name,
              style: info.style
            });"""
assert old in s, 'shopfront'
s = s.replace(old, new)

old = """      var bankB = P.shopfront(ctx, {
        x: 0, z: -54, ry: Math.PI, w: 18, d: 8, h: 8.5,
        sign: ctx.mat(0x33475b), wall: M.concrete, label: '银行'
      });"""
new = """      var bankB = P.shopfront(ctx, {
        x: 0, z: -54, ry: Math.PI, w: 18, d: 8, h: 8.5,
        sign: ctx.mat(0x33475b), wall: M.concrete, label: '银行', style: 'bank'
      });"""
assert old in s, 'bank'
s = s.replace(old, new)

old = """      var homeB = P.shopfront(ctx, {
        x: -13.0, z: 23.5, ry: -Math.PI / 2, w: 9, d: 8, h: 6.5,
        sign: ctx.mat(0x8a7286), wall: M.concrete
      });"""
new = """      var homeB = P.shopfront(ctx, {
        x: -13.0, z: 23.5, ry: -Math.PI / 2, w: 9, d: 8, h: 6.5,
        sign: ctx.mat(0x8a7286), wall: M.concrete, label: '自家', style: 'home'
      });"""
assert old in s, 'home'
s = s.replace(old, new)

# ---- 猫和狗 ----
old = """      /* 主动搭话的骗子 —— 走到你跟前就开口，不用你按 E */"""
new = """      /* ============================================================
         猫和狗 —— 自己在街上溜达，你一靠近就躲
         （它们进不了店 —— 店是实心的）
         ============================================================ */
      function animal(kind, x, z, color, speed) {
        var g = (kind === 'cat')
          ? P.cat(ctx, { x: x, z: z, color: color })
          : P.dog(ctx, { x: x, z: z, color: color });
        return VR.engine.makeAnimal({ group: g, x: x, z: z, speed: speed || 1.0 });
      }
      animal('cat', -4.2, 8.0, 0xc9a37a, 1.1);
      animal('cat', 3.6, -3.0, 0x6b6b70, 1.2);
      animal('cat', -2.8, -26.0, 0xe0d0b8, 1.0);
      animal('dog', 4.4, -12.0, 0xa98456, 1.0);
      animal('dog', -3.4, -36.0, 0xd8d0c4, 0.9);

      /* 主动搭话的骗子 —— 走到你跟前就开口，不用你按 E */"""
assert old in s, 'animals'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('town.js ok')
