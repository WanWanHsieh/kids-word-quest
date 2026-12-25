import {
  CatmullRomCurve3,
  LatheGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import { starGeometry } from '@/components/three/builder'
import type { OutfitItem, OutfitShape } from '@/types/pet'
import {
  facing,
  girth,
  heartGeometry,
  hemPoint,
  hemSpot,
  mix,
  neckSpot,
  onSkin,
  puffy,
  px,
  py,
  S,
  spotOn,
  type Hem,
  type PetKit,
  type Spot3,
} from './petBody'
import { flower } from './petHats'

/*
 * 3D 寵物的衣服：顏色和特徵照 PetOutfit.vue，位置用 PetAvatar 的座標。
 * 新衣服在 OUTFITS 加一個函式（少了會過不了型別檢查）。
 */
const GOLD = '#f8d048'
const INK = '#3a2a4a'
const WHITE = '#ffffff'
const TURN = Math.PI * 2
/** 上衣布料離身體的距離 */
const CLOTH = 2.5
const around = (n: number): number[] => Array.from({ length: n }, (_, i) => (i / n) * TURN)

/** 蝴蝶結 */
function bow(k: PetKit, f: Spot3, c: string, size: number, knot = c): void {
  for (const s of [-1, 1]) {
    k.orb(c, f.at(s * size, 0), [size, size * 0.72, size * 0.4], [f.rot[0], f.rot[1], s * 0.25])
  }
  k.orb(knot, f.at(0, 0, size * 0.2), [size * 0.4, size * 0.45, size * 0.4], f.rot)
}
const heart = (k: PetKit, f: Spot3, c: string, r: number): void =>
  k.shape(heartGeometry(r), c, f.at(0, 0), undefined, f.rot)
const star = (k: PetKit, f: Spot3, r: number): void =>
  k.shape(starGeometry(), GOLD, f.at(0, 0), [r, r, r], f.rot)
/** 上衣：布、下擺、領口 */
function top(k: PetKit, c: string, hem: string, neck: string, thick = 3): void {
  k.cloth(c, 110, 146, CLOTH)
  k.cloth(hem, 139, 146, CLOTH + 0.8)
  k.ring(neck, 110, thick, -0.5)
}
const belt = (k: PetKit, c: string, y = 123): void => k.ring(c, y, 3, 2)

/** 披風：背後半圈，有裡布 */
const CAPE: Hem = { top: 108, bottom: 153, flare: 20, waves: 7, wave: 1.6 }
const CAPE_ARC = { a0: Math.PI * 0.42, a1: Math.PI * 1.58 }
function cape(k: PetKit, c: string): Vector3[] {
  k.frill(c, CAPE, CAPE_ARC)
  k.frill(mix(c, '#ffffff', 0.35), CAPE, { ...CAPE_ARC, inside: true })
  return Array.from({ length: 33 }, (_, i) =>
    hemPoint(CAPE, 1, CAPE_ARC.a0 + ((CAPE_ARC.a1 - CAPE_ARC.a0) * i) / 32),
  )
}
/** 背包：背後的包包和前面兩條背帶 */
function pack(k: PetKit, c: string): void {
  k.box(1.24, 0.54, 0.34, 0.16, c, [0, py(118), -0.5])
  for (const s of [-1, 1]) {
    k.line(c, 8, 3.6, [
      [80 + s * 44, 104],
      [80 + s * 41, 118],
      [80 + s * 33, 135],
    ])
  }
}
type P = readonly [number, number]
/** 翅膀的輪廓：SVG 的 M、C 座標；s = 1 是右邊（鏡射） */
function wing(s: number, m: P, ...c: (readonly [P, P, P])[]): Shape {
  const x = (v: number): number => -s * px(v)
  const g = new Shape()
  g.moveTo(x(m[0]), py(m[1]))
  for (const [a, b, d] of c) {
    g.bezierCurveTo(x(a[0]), py(a[1]), x(b[0]), py(b[1]), x(d[0]), py(d[1]))
  }
  return g
}
const BACK = -0.42
/** 上衣布面上的一點：繞身體的角度 a（0 是正前方）、高度 y */
const clothSpot = (a: number, y: number): Spot3 => {
  const r = (girth(y) + CLOTH) * S
  return facing(
    new Vector3(Math.sin(a) * r, py(y), Math.cos(a) * r * 0.84),
    new Vector3(Math.sin(a), 0, Math.cos(a)),
  )
}

export const OUTFITS: Record<OutfitShape, (k: PetKit, color: string) => void> = {
  // ── 脖子 ──
  bowtie(k, c) {
    const f = spotOn(80, 118, 5)
    bow(k, f, c, 0.12, mix(c, WHITE, 0.25))
    for (const s of [-1, 1]) {
      for (const v of [-0.035, 0.035]) k.orb(WHITE, f.at(s * 0.14, v, 0.044), 0.014)
    }
  },
  scarf(k, c) {
    k.ring(c, 114, 7, 1)
    k.ring('#ffffff', 114, 2.2, 7)
    const at = onSkin(102, 126, 5)
    k.box(0.15, 0.26, 0.06, 0.03, c, [at.x, at.y, at.z], [0.1, 0.35, 0.12])
    k.box(0.152, 0.04, 0.065, 0.015, '#ffffff', [at.x + 0.01, at.y - 0.07, at.z], [0.1, 0.35, 0.12])
    const knot = onSkin(98, 114, 8)
    k.orb(c, [knot.x, knot.y, knot.z], 0.075)
  },
  pearls(k, c) {
    for (const a of around(34)) k.orb('#fbf6ee', neckSpot(a, 3).at(0, 0), 0.036)
    heart(k, spotOn(80, 130, 3), c, 0.065)
  },
  wreath(k, c) {
    k.chain('#7cbf6a', 1.8, 2)
    around(11).forEach((a, i) => {
      flower(k, neckSpot(a, 5), 5, 0.046, 0.04, i % 2 ? WHITE : c, GOLD, 0.028)
      const leaf = neckSpot(a + Math.PI / 11, 3)
      k.orb('#8ccf78', leaf.at(0, -0.02), [0.06, 0.032, 0.02], [leaf.rot[0], leaf.rot[1], 0.5])
    })
  },
  bell(k, c) {
    k.chain(c, 4, 2)
    for (const a of around(24)) k.orb(WHITE, neckSpot(a, 6).at(0, 0), 0.012)
    const f = spotOn(80, 130, 8)
    k.orb(GOLD, f.at(0, 0), 0.088)
    k.shape(new TorusGeometry(0.088, 0.012, 8, 28), '#d8a028', f.at(0, 0), undefined, [
      Math.PI / 2 + f.rot[0],
      0,
      0,
    ])
    k.orb('#a87820', f.at(0, -0.045, 0.074), 0.02)
    k.orb('#fff3c0', f.at(-0.035, 0.04, 0.066), [0.022, 0.016, 0.01])
  },
  heart(k, c) {
    k.chain(GOLD, 1.1, 2)
    for (const a of around(20)) k.orb(GOLD, neckSpot(a, 2.4).at(0, 0), 0.02)
    const f = spotOn(80, 131, 3)
    heart(k, f, c, 0.095)
    k.orb(mix(c, WHITE, 0.75), f.at(-0.04, 0.035, 0.05), [0.022, 0.016, 0.01])
  },
  medal(k, c) {
    for (const s of [-1, 1]) {
      const strap: [number, number][] = [
        [80 + s * 38, 108],
        [80 + s * 20, 120],
        [80 + s * 2, 131],
      ]
      k.line(c, 8, 3, strap)
      k.line(WHITE, 2, 7, strap)
    }
    const f = spotOn(80, 138, 6)
    k.rod('#e8a820', f.at(0, 0), 0.125, 0.04, [Math.PI / 2 + f.rot[0], 0, 0])
    k.rod(GOLD, f.at(0, 0, 0.012), 0.105, 0.04, [Math.PI / 2 + f.rot[0], 0, 0])
    k.shape(starGeometry(), '#fff6c8', f.at(0, 0, 0.036), [0.062, 0.062, 0.04], f.rot)
  },
  // ── 上衣 ──
  pajama(k, c) {
    top(k, c, mix(c, WHITE, 0.45), WHITE, 3.5)
    for (const [row, y] of [119, 128, 136].entries()) {
      for (const b of around(12)) {
        const a = b + (row % 2 ? 0 : Math.PI / 12)
        if (row % 2 && b === 0) continue
        star(k, clothSpot(a, y), row === 1 ? 0.044 : 0.036)
      }
    }
    for (const y of [122, 131, 139]) {
      const f = spotOn(80, y, CLOTH + 0.4)
      k.orb(WHITE, f.at(0, 0), [0.026, 0.026, 0.014], f.rot)
    }
  },
  jersey(k, c) {
    top(k, c, WHITE, WHITE, 3.5)
    for (const s of [-1, 1]) {
      k.line(WHITE, 4, CLOTH - 0.8, [
        [80 + s * 42, 113],
        [80 + s * 40, 124],
        [80 + s * 33, 137],
      ])
    }
    // 7 號
    k.line(WHITE, 5, CLOTH + 0.5, [
      [71, 120],
      [89, 120],
    ])
    k.line(WHITE, 5, CLOTH + 0.5, [
      [89, 120],
      [79, 136],
    ])
  },
  shirt(k, c) {
    const rows = 5
    for (let i = 0; i < rows; i++) {
      const y = 112 + (i * 34) / rows
      k.cloth(i % 2 ? '#ffffff' : c, y, y + 34 / rows + 0.2)
    }
    k.ring('#ffffff', 112, 2, 2)
  },
  sweater(k, c) {
    const knit = mix(c, WHITE, 0.4)
    top(k, c, mix(c, INK, 0.12), mix(c, WHITE, 0.2), 4.5)
    for (const x of [44, 60, 100, 116]) {
      for (const s of [-1, 1]) {
        k.line(
          knit,
          1.8,
          CLOTH + 0.4,
          Array.from({ length: 9 }, (_, i) => [x + s * Math.sin(i * 1.57) * 2.4, 114 + i * 2.7]),
        )
      }
    }
    heart(k, spotOn(80, 127, CLOTH), '#f8a0b8', 0.075)
  },
  sailor(k, c) {
    top(k, '#fbfaff', c, c, 3)
    k.cloth(c, 109, 115, CLOTH + 1)
    for (const s of [-1, 1]) {
      k.line(c, 9, CLOTH, [
        [80 + s * 40, 113],
        [80 + s * 20, 122],
        [80, 130],
      ])
      k.line(WHITE, 1.4, CLOTH + 4.4, [
        [80 + s * 38, 114.5],
        [80 + s * 20, 123],
        [80, 131.5],
      ])
    }
    const f = spotOn(80, 131, 8)
    for (const s of [-1, 1]) {
      k.orb('#e05a5a', f.at(s * 0.045, -0.085), [0.03, 0.075, 0.018], [f.rot[0], 0, s * 0.4])
    }
    bow(k, f, '#e05a5a', 0.07, '#f07878')
  },
  berry(k, c) {
    k.cloth(c, 110, 146, CLOTH)
    for (const [row, y] of [119, 126, 133, 140].entries()) {
      const r = (girth(y) + CLOTH) * S
      for (const b of around(16)) {
        const a = b + (row % 2) * (Math.PI / 16)
        k.orb('#fff3a0', [Math.sin(a) * r, py(y), Math.cos(a) * r * 0.84], [0.013, 0.021, 0.013])
      }
    }
    k.ring('#7cc46a', 110, 3, 1.5)
    around(16).forEach((a, i) => {
      const y = i % 2 ? 114 : 115.5
      const r = (girth(y) + CLOTH + 1) * S
      k.orb(
        i % 2 ? '#6cbf5c' : '#84d070',
        [Math.sin(a) * r, py(y), Math.cos(a) * r * 0.84],
        [0.042, 0.075, 0.018],
        [0.1, a, 0],
      )
    })
  },
  raincoat(k, c) {
    top(k, c, mix(c, INK, 0.08), mix(c, WHITE, 0.3), 4)
    // 帽兜：頭後面半圈
    const LIFT = 9
    const a0 = Math.PI * 0.56
    const ys = Array.from({ length: 23 }, (_, i) => 108 - (i * 72) / 22)
    const r = (y: number): number => (y < 37 ? 0 : girth(y) + LIFT)
    const up = (y: number): number => py(y) + Math.max(0, (70 - y) / 34) * LIFT * S
    // 外面一層、裡面一層（裡布顏色深一點，從前面看得到）
    for (const [pts, color] of [
      [ys, c],
      [[...ys].reverse(), mix(c, INK, 0.18)],
    ] as const) {
      k.shape(
        new LatheGeometry(
          pts.map((y) => new Vector2(r(y) * S, up(y))),
          28,
          a0,
          TURN - a0 * 2,
        ),
        color,
        [0, 0, 0],
        [1, 1, 0.84],
      )
    }
    const rim = ys.map(
      (y) => new Vector3(Math.sin(a0) * r(y) * S, up(y), Math.cos(a0) * r(y) * S * 0.84),
    )
    const other = rim.slice(0, -1).map((v) => new Vector3(-v.x, v.y, v.z))
    k.shape(
      new TubeGeometry(new CatmullRomCurve3([...rim, ...other.reverse()]), 80, 4.5 * S, 8),
      mix(c, WHITE, 0.3),
      [0, 0, 0],
    )
    k.line(mix(c, INK, 0.2), 1.2, CLOTH, [
      [80, 113],
      [80, 142],
    ])
    for (const y of [118, 126, 134]) {
      const f = spotOn(80, y, CLOTH + 1)
      k.orb(WHITE, f.at(0, 0), [0.05, 0.02, 0.022], f.rot)
    }
    for (const s of [-1, 1]) {
      k.line(WHITE, 2.6, CLOTH + 0.4, [
        [80 + s * 24, 130],
        [80 + s * 36, 128],
      ])
    }
  },
  snow(k, c) {
    top(k, c, WHITE, WHITE, 4.5)
    for (const [row, y] of [117, 135].entries()) {
      const r = (girth(y) + CLOTH) * S
      for (const a of around(26)) {
        if (!row && Math.abs(Math.sin(a)) < 0.3 && Math.cos(a) > 0) continue
        k.orb(WHITE, [Math.sin(a) * r, py(y), Math.cos(a) * r * 0.84], 0.016)
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TURN
      const at = (l: number, b: number): [number, number] => [
        80 + Math.sin(b) * l,
        125.5 + Math.cos(b) * l,
      ]
      k.line(WHITE, 1.8, CLOTH + 0.6, [[80, 125.5], at(8.5, a)])
      for (const d of [-0.42, 0.42]) k.line(WHITE, 1.4, CLOTH + 0.6, [at(4.5, a), at(7.6, a + d)])
    }
  },
  astronaut(k, c) {
    top(k, c, mix(c, INK, 0.12), '#aab4d0', 5)
    for (const s of [-1, 1]) {
      k.line('#ff9a5a', 4.5, CLOTH - 0.8, [
        [80 + s * 40, 113],
        [80 + s * 38, 124],
        [80 + s * 32, 136],
      ])
      // 氧氣瓶
      const x = s * 0.52
      k.rod('#c8cee0', [x, py(118), -0.4], 0.14, 0.36)
      k.orb('#dfe4f0', [x, py(118) + 0.18, -0.4], [0.14, 0.1, 0.14])
      k.orb('#c8cee0', [x, py(118) - 0.18, -0.4], [0.14, 0.08, 0.14])
      k.rod('#ff9a5a', [x, py(114), -0.4], 0.145, 0.06)
    }
    const f = spotOn(80, 126, CLOTH + 1)
    k.box(0.38, 0.16, 0.06, 0.03, '#5a6a9a', f.at(0, 0), f.rot)
    k.orb('#ff6a78', f.at(-0.12, 0, 0.032), 0.032)
    k.orb('#ffe066', f.at(-0.03, 0, 0.032), 0.032)
    k.box(0.1, 0.034, 0.03, 0.012, '#8ff0c0', f.at(0.1, 0.032, 0.03), f.rot)
    k.box(0.1, 0.034, 0.03, 0.012, '#8fd8ff', f.at(0.1, -0.032, 0.03), f.rot)
    // 透明頭盔
    k.clear(new SphereGeometry(0.66, 32, 20), '#cfe8ff', 0.24, [0, py(78), 0])
    k.orb(WHITE, [-0.36, py(78) + 0.4, 0.37], [0.085, 0.03, 0.02], [-0.5, -0.7, 0.7])
  },
  // ── 裙子、褲子 ──
  tutu(k, c) {
    k.frill('#fff0f8', { top: 126, bottom: 147, flare: 17, waves: 12, wave: 1.5 })
    k.frill(c, { top: 124, bottom: 141, flare: 20, waves: 12, wave: 1.5 })
    k.frill('#ffd6ea', { top: 122, bottom: 134, flare: 22, waves: 12, wave: 1.5 })
    belt(k, c, 122)
    bow(k, spotOn(80, 123, 11), '#f070a0', 0.075, WHITE)
  },
  tulle(k, c) {
    const layers: [string, Hem][] = [
      [mix(c, WHITE, 0.62), { top: 126, bottom: 150, flare: 18, waves: 9, wave: 1.4 }],
      [mix(c, WHITE, 0.32), { top: 124, bottom: 144, flare: 21, waves: 9, wave: 1.4 }],
      [c, { top: 122, bottom: 137, flare: 23, waves: 9, wave: 1.4 }],
    ]
    layers.forEach(([color, h], row) => {
      k.frill(color, h)
      for (const a of around(11)) star(k, hemSpot(h, 0.93 - row * 0.05, a + row * 0.2, 0.6), 0.036)
    })
    belt(k, WHITE, 122)
    star(k, spotOn(80, 123, 11), 0.085)
  },
  plaid(k, c) {
    const h: Hem = { top: 123, bottom: 147, flare: 16, waves: 16, wave: 1.1 }
    const pale = mix(c, WHITE, 0.55)
    k.frill(c, h)
    k.frill(mix(c, INK, 0.2), { ...h, flare: 15.4 }, { inside: true })
    for (const [t, w] of [
      [0.72, 2.4],
      [0.9, 1.2],
    ] as const) {
      k.seam(
        pale,
        w,
        around(96)
          .concat(TURN)
          .map((a) => hemPoint(h, t, a)),
      )
    }
    for (const a of around(16)) {
      k.seam(
        pale,
        1.2,
        [0.2, 0.5, 0.75, 1].map((t) => hemPoint(h, t, a)),
      )
    }
    belt(k, mix(c, INK, 0.15))
    k.orb(GOLD, spotOn(98, 123, 8).at(0, 0), 0.032)
  },
  princess(k, c) {
    const h: Hem = { top: 122, bottom: 154, flare: 27, waves: 8, wave: 1.6 }
    k.frill(mix(c, WHITE, 0.6), { ...h, bottom: 157, flare: 25 })
    k.frill(c, h)
    for (const a of around(40)) k.orb(WHITE, hemPoint(h, 1, a).toArray(), 0.036)
    around(8).forEach((a) => {
      const drape = Array.from({ length: 9 }, (_, i) =>
        hemPoint(h, 0.42 + Math.sin((i / 8) * Math.PI) * 0.24, a + (i / 8) * (TURN / 8), 0.6),
      )
      k.seam(mix(c, WHITE, 0.75), 2.4, drape)
      k.orb('#fbf6ee', hemPoint(h, 0.42, a, 1).toArray(), 0.034)
    })
    belt(k, WHITE, 122)
    bow(k, spotOn(80, 123, 11), mix(c, '#f04890', 0.45), 0.085, WHITE)
  },
  rainbow(k) {
    const h: Hem = { top: 122, bottom: 150, flare: 22, waves: 9, wave: 1.6 }
    const bands = ['#f48aa8', '#ffb878', '#ffe27a', '#9fe0a0', '#8fd0f8', '#b8a0f0']
    const at = [0.12, 0.42, 0.57, 0.7, 0.81, 0.91, 1]
    bands.forEach((color, i) => k.frill(color, h, { from: at[i]!, to: at[i + 1]! }))
    belt(k, WHITE, 122)
    const f = spotOn(80, 122, 10)
    for (const [u, v, r] of [
      [-0.075, -0.01, 0.055],
      [0.075, -0.01, 0.055],
      [0, 0.015, 0.078],
    ] as const) {
      k.orb(WHITE, f.at(u, v), [r, r, r * 0.6])
    }
    for (const s of [-1, 1]) k.orb(INK, f.at(s * 0.028, 0.01, 0.047), 0.011)
  },
  shorts(k, c) {
    const pale = mix(c, WHITE, 0.55)
    k.cloth(c, 122, 148, 3.6)
    for (const s of [-1, 1]) {
      const x = s * 22 * S
      k.rod(c, [x, py(147), 0.07], 0.185, 0.13, undefined, 0.2)
      k.shape(new TorusGeometry(0.183, 0.026, 8, 28), pale, [x, py(152), 0.07], undefined, [
        Math.PI / 2,
        0,
        0,
      ])
      k.line(pale, 1.2, 4, [
        [80 + s * 16, 129],
        [80 + s * 24, 132],
        [80 + s * 33, 128],
      ])
    }
    k.ring(mix(c, INK, 0.12), 123, 2.6, 3)
    k.line(pale, 1.2, 4, [
      [80, 128],
      [80, 138],
    ])
    k.orb(GOLD, spotOn(80, 123.5, 6).at(0, 0), 0.03)
  },
  apron(k, c) {
    const h: Hem = { top: 121, bottom: 149, flare: 8 }
    const arc = { a0: -0.95, a1: 0.95 }
    const cream = '#fffdf8'
    k.patch(c, 80, 117, 26, 9, 3.4)
    k.patch(cream, 80, 117, 23.5, 7, 4)
    k.frill(cream, h, arc)
    k.frill('#efe6e0', h, { ...arc, inside: true })
    const edge = [
      ...[0.1, 0.4, 0.7].map((t) => hemPoint(h, t, arc.a0)),
      ...Array.from({ length: 15 }, (_, i) => hemPoint(h, 1, arc.a0 + (i / 14) * 1.9)),
      ...[0.7, 0.4, 0.1].map((t) => hemPoint(h, t, arc.a1)),
    ]
    k.seam(c, 3, edge)
    k.ring(c, 122, 2.4, 2.4)
    k.chain(c, 1.6, 1.5)
    // 口袋、湯匙、打蛋器
    const f = hemSpot(h, 0.62, 0, 1.5)
    const tilt: [number, number, number] = [-0.1, 0, 0]
    const p = f.at(0, 0)
    const at = (u: number, v: number, w = 0): [number, number, number] => [
      p[0] + u,
      p[1] + v,
      p[2] + w,
    ]
    k.rod('#c89060', at(-0.08, 0.1), 0.014, 0.16)
    k.orb('#d8a070', at(-0.08, 0.19), [0.038, 0.05, 0.018])
    k.rod('#a8a4c0', at(0.08, 0.09), 0.013, 0.12)
    for (const r of [0, Math.PI / 2]) {
      k.shape(
        new TorusGeometry(0.042, 0.007, 6, 20),
        '#a8a4c0',
        at(0.08, 0.19),
        [0.8, 1.2, 1],
        [0, r, 0],
      )
    }
    k.box(0.34, 0.15, 0.05, 0.03, c, p, tilt)
    k.shape(heartGeometry(0.036), WHITE, at(0, -0.01, 0.024), undefined, tilt)
  },
  melon(k, c) {
    const h: Hem = { top: 123, bottom: 149, flare: 21 }
    k.frill(c, h, { to: 0.8 })
    k.frill('#e8f8d0', h, { from: 0.8, to: 0.88 })
    k.frill('#4e9e50', h, { from: 0.88 })
    for (const [row, t] of [0.38, 0.62].entries()) {
      for (const b of around(13)) {
        const f = hemSpot(h, t, b + row * 0.24, 0.3)
        k.orb('#4a2a3a', f.at(0, 0), [0.017, 0.032, 0.012], f.rot)
      }
    }
    belt(k, '#6cbc5c')
    const f = spotOn(80, 124, 8)
    for (const s of [-1, 1]) {
      k.orb('#8cd47a', f.at(s * 0.07, 0.01), [0.075, 0.04, 0.02], [f.rot[0], 0, s * 0.4])
    }
  },
  // ── 背後 ──
  wizard(k, c) {
    k.seam('#f8e06a', 2.4, cape(k, c))
    // 裡布朝前面，兩邊露出來的地方也有星星
    for (const s of [-1, 1]) {
      for (const [a, t, r] of [
        [1.62, 0.5, 0.05],
        [1.75, 0.82, 0.062],
        [2.05, 0.62, 0.045],
      ] as const) {
        const p = hemPoint(CAPE, t, s * a, -2)
        star(k, facing(p, new Vector3(-s * 0.35, 0.1, 0.93).normalize()), r)
      }
    }
    for (const a of [2.3, 2.75, 3.2, 3.65, 4.05]) {
      star(k, hemSpot(CAPE, a % 1 > 0.5 ? 0.72 : 0.45, a, 1), 0.062)
    }
    k.chain('#f8c830', 3.2, 2)
    const f = spotOn(80, 122, 6)
    k.orb(c, f.at(0, 0), [0.085, 0.085, 0.035], f.rot)
    star(k, { ...f, at: (u, v, w = 0) => f.at(u, v, w + 0.04) }, 0.06)
  },
  bee(k, c) {
    for (const s of [-1, 1]) {
      for (const [x, y, w, h, tilt] of [
        [0.72, 0.84, 0.36, 0.22, 0.55],
        [0.66, 0.42, 0.27, 0.16, -0.3],
      ] as const) {
        const pose = (g: BufferGeometry): BufferGeometry => g.scale(w, h, 1).rotateZ(s * tilt)
        k.clear(pose(new SphereGeometry(1, 26, 14).scale(1, 1, 0.02)), c, 0.72, [s * x, y, BACK])
        k.shape(pose(new TorusGeometry(1, 0.05, 8, 40).scale(1, 1, 0.25)), WHITE, [s * x, y, BACK])
        const dx = Math.cos(tilt) * w * 0.75
        const dy = Math.sin(tilt) * w * 0.75
        k.seam(WHITE, 1.3, [
          new Vector3(s * (x - dx), y - dy, BACK + 0.03),
          new Vector3(s * x, y + 0.02, BACK + 0.03),
          new Vector3(s * (x + dx), y + dy, BACK + 0.03),
        ])
      }
      // 一段黃一段黑的背帶
      const strap: [number, number][] = [
        [80 + s * 44, 106],
        [80 + s * 42.5, 112],
        [80 + s * 41, 118],
        [80 + s * 38.5, 124],
        [80 + s * 35.5, 130],
        [80 + s * 32, 136],
      ]
      for (let i = 0; i < 5; i++) {
        k.line(i % 2 ? INK : GOLD, 7, 3.6, [strap[i]!, strap[i + 1]!])
      }
    }
    // 背後的蜜蜂肚子
    const [y, z] = [0.5, -0.5]
    k.orb(GOLD, [0, y, z], [0.22, 0.32, 0.17])
    for (const [d, r] of [
      [0.15, 0.198],
      [0, 0.224],
      [-0.15, 0.198],
    ] as const) {
      k.shape(
        new TorusGeometry(r, 0.032, 8, 32),
        INK,
        [0, y + d, z],
        [1, 0.77, 1],
        [Math.PI / 2, 0, 0],
      )
    }
    k.orb(INK, [0, y - 0.33, z], [0.03, 0.06, 0.03])
  },
  cape(k, c) {
    k.seam(GOLD, 3.6, cape(k, c))
    k.chain(c, 2.6, 2)
    const f = spotOn(80, 121, 4)
    k.orb(WHITE, f.at(0, 0), [0.075, 0.075, 0.03], f.rot)
    k.orb(GOLD, f.at(0, 0, 0.015), [0.058, 0.058, 0.035], f.rot)
  },
  santa(k, c) {
    for (const [i, p] of cape(k, c).entries()) k.orb(WHITE, p.toArray(), i % 2 ? 0.075 : 0.066)
    around(26).forEach((a, i) => k.orb(WHITE, neckSpot(a, 3).at(0, 0), i % 2 ? 0.075 : 0.068))
    for (const [x, y] of [
      [70, 134],
      [91, 136],
    ] as const) {
      k.line(c, 2.4, 5, [
        [80, 124],
        [x, y],
      ])
      k.orb(WHITE, spotOn(x, y, 6).at(0, 0), 0.056)
    }
    k.orb(GOLD, spotOn(80, 122, 9).at(0, 0), 0.045)
  },
  angel(k, c) {
    for (const s of [-1, 1]) {
      const feathers: [number, number, number, number][] = [
        [0.62, 0.86, 0.3, 0.75],
        [0.66, 0.7, 0.28, 0.35],
        [0.6, 0.55, 0.23, -0.02],
        [0.52, 0.44, 0.17, -0.4],
      ]
      feathers.forEach(([x, y, len, up], i) => {
        k.orb(
          i % 2 ? '#eaf2ff' : c,
          [s * x, y, -0.36 - i * 0.02],
          [len, 0.105, 0.05],
          [0, s * 0.25, s * up],
        )
      })
      k.orb('#eaf2ff', [s * 0.36, 0.68, -0.36], [0.13, 0.2, 0.06])
    }
  },
  butterfly(k, c) {
    for (const s of [-1, 1]) {
      const upper = wing(
        s,
        [50, 100],
        [
          [36, 52],
          [-10, 44],
          [-6, 76],
        ],
        [
          [-4, 96],
          [24, 104],
          [50, 106],
        ],
      )
      const lower = wing(
        s,
        [50, 112],
        [
          [30, 112],
          [4, 122],
          [12, 142],
        ],
        [
          [20, 156],
          [42, 140],
          [52, 120],
        ],
      )
      const at = (x: number, y: number): [number, number, number] => [
        -s * px(x),
        py(y),
        BACK + 0.05,
      ]
      k.shape(puffy(upper, 0.03), c, [0, 0, BACK])
      k.shape(puffy(lower, 0.03), mix(c, '#7090f0', 0.3), [0, 0, BACK - 0.02])
      const pale = mix(c, WHITE, 0.6)
      k.orb(pale, at(20, 84), [0.17, 0.1, 0.014], [0, 0, -s * 0.5])
      k.orb(pale, at(29, 128), [0.1, 0.065, 0.014], [0, 0, s * 0.6])
      for (const [x, y, r] of [
        [4, 68, 0.052],
        [19, 63, 0.032],
        [17, 139, 0.036],
        [2, 85, 0.025],
      ] as const) {
        k.orb(WHITE, at(x, y), [r, r, 0.018])
      }
    }
  },
  fairy(k, c) {
    for (const s of [-1, 1]) {
      const parts = [
        wing(
          s,
          [52, 100],
          [
            [40, 62],
            [10, 18],
            [-4, 24],
          ],
          [
            [-12, 42],
            [10, 84],
            [50, 106],
          ],
        ),
        wing(
          s,
          [52, 112],
          [
            [36, 118],
            [8, 138],
            [14, 152],
          ],
          [
            [24, 160],
            [44, 138],
            [54, 120],
          ],
        ),
      ]
      for (const p of parts) {
        k.clear(puffy(p, 0.012), c, 0.6, [0, 0, BACK])
        const edge = p.getPoints(14).map((v) => new Vector3(v.x, v.y, BACK))
        k.seam(WHITE, 2, edge)
      }
      const vein = (...v: P[]): void =>
        k.seam(
          WHITE,
          1.1,
          v.map(([x, y]) => new Vector3(-s * px(x), py(y), BACK + 0.02)),
        )
      vein([50, 102], [28, 68], [4, 33])
      vein([34, 78], [20, 71], [8, 58])
      vein([52, 116], [36, 130], [20, 148])
      k.shape(starGeometry(), GOLD, [-s * px(13), py(48), BACK + 0.03], [0.045, 0.045, 0.045])
      k.orb(WHITE, [-s * px(26), py(62), BACK + 0.03], 0.02)
      k.orb(WHITE, [-s * px(28), py(136), BACK + 0.03], 0.02)
    }
  },
  backpack(k, c) {
    pack(k, c)
    for (const s of [-1, 1]) {
      k.box(0.14, 0.27, 0.26, 0.06, mix(c, INK, 0.14), [s * 0.64, py(127), -0.48])
      const f = spotOn(80 + s * 39, 122, 7.6)
      k.box(0.1, 0.06, 0.03, 0.014, GOLD, f.at(0, 0), f.rot)
    }
    k.box(1.26, 0.035, 0.36, 0.015, mix(c, WHITE, 0.45), [0, py(106), -0.5])
  },
  bearpack(k, c) {
    pack(k, c)
    for (const s of [-1, 1]) k.orb(GOLD, spotOn(80 + s * 39, 122, 7.6).at(0, 0), 0.04)
    // 熊熊從肩膀後面探頭
    const [x, y, z] = [0.64, py(84), -0.36] as const
    k.orb(c, [x, y, z], [0.215, 0.2, 0.18])
    for (const s of [-1, 1]) {
      k.orb(c, [x + s * 0.15, y + 0.15, z], [0.08, 0.08, 0.05])
      k.orb('#f4d0a8', [x + s * 0.15, y + 0.15, z + 0.035], [0.045, 0.045, 0.026])
      k.orb(INK, [x + s * 0.072, y + 0.025, z + 0.163], [0.022, 0.026, 0.016])
    }
    k.orb('#f8e0c0', [x, y - 0.055, z + 0.145], [0.09, 0.065, 0.055])
    k.orb(INK, [x, y - 0.03, z + 0.197], [0.028, 0.02, 0.014])
  },
}

/** 袖子的顏色；背心沒有袖子 */
export function sleeveOf(outfits: readonly OutfitItem[]): string | null {
  const o = outfits.find((i) => i.slot === 'top')
  if (!o || o.shape === 'berry') return null
  return o.shape === 'sailor' ? '#fbfaff' : o.color
}
