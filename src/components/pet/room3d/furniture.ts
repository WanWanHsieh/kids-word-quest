import {
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
  type Object3D,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Builder, puck, starGeometry, type Triple } from '@/components/three/builder'
import type { FurnitureArtId } from '@/types/pet'
import { bossDoll } from './bossDoll'
import { plot, pond, soil } from './garden'
import { PLAYGROUND } from './playground'

/*
 * 3D 家具（原創，全部用程式捏出來）：配色照平面版 FurnitureArt.vue，圓角、沒有輪廓線。
 * 原點在底部中央；牆上的東西原點在底部中央、貼著牆（z = 0），往外長。
 * 新家具：在 ART 加一個同名的函式就好。大小照 lib/room3d.ts 的 sizeOf（寬 × 高）。
 */

/** 會發光的零件：不受燈光影響，亮度由場景控制 */
export interface Glow {
  material: MeshBasicMaterial
  base: Color
  /** bulb：聖誕樹燈泡（輪流閃）；shade：落地燈燈罩；sky：窗外 */
  kind: 'bulb' | 'star' | 'shade' | 'sky'
  phase: number
}
/** 寵物在用、或剛被點時會動的零件 */
export interface Loose {
  mesh: Mesh<BufferGeometry, MeshBasicMaterial | MeshLambertMaterial>
  /** sway：鞦韆，繞著原點前後盪；dip：彈跳床的床面；flame：火一直跳；turn：斜斜地自轉；shoot：籃球；still：不動（半透明的罩子）；
   *  door：繞著門軸（原點）打開，phase 是轉幾度（弧度）；lid：往後掀；ball：跳出來的球；drop：往下掉的水；spin：轉圈；beat：跟著音樂一大一小；
   *  bob：一直輕輕上下飄；swim：一直繞圈游（home 是左右半徑、高度、前後半徑） */
  kind:
    | 'steam'
    | 'pen'
    | 'cloud'
    | 'door'
    | 'lid'
    | 'ball'
    | 'drop'
    | 'spin'
    | 'beat'
    | 'bob'
    | 'swim'
    | 'sway'
    | 'dip'
    | 'flame'
    | 'turn'
    | 'shoot'
    | 'still'
  home: Triple
  phase: number
}
export interface Piece {
  group: Group
  glows: Glow[]
  loose: Loose[]
  dispose: () => void
}

const HALF = Math.PI / 2

export class Kit extends Builder {
  glows: { geo: BufferGeometry; color: string; pos: Triple; scale: Triple; glow: Glow }[] = []
  loose: Loose[] = []
  private ball = new SphereGeometry(1, 18, 12)
  /** 小珠子用，面數少一點 */
  private bead = new SphereGeometry(1, 9, 6)

  box(w: number, h: number, d: number, r: number, color: string, pos: Triple, rot?: Triple): void {
    const g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2))
    this.add(g, color, pos, undefined, rot)
    g.dispose()
  }
  orb(color: string, pos: Triple, r: number | Triple, rot?: Triple): void {
    const size: Triple = typeof r === 'number' ? [r, r, r] : r
    this.add(Math.max(...size) < 0.04 ? this.bead : this.ball, color, pos, size, rot)
  }
  rod(color: string, pos: Triple, r: number, h: number, rot?: Triple, r2 = r): void {
    const g = new CylinderGeometry(r2, r, h, 14)
    this.add(g, color, pos, undefined, rot)
    g.dispose()
  }
  shape(geo: BufferGeometry, color: string, pos: Triple, scale?: Triple, rot?: Triple): void {
    this.add(geo, color, pos, scale, rot)
    geo.dispose()
  }
  shine(geo: BufferGeometry, color: string, pos: Triple, kind: Glow['kind'], phase = 0): void {
    const material = new MeshBasicMaterial({ color })
    this.glows.push({
      geo,
      color,
      pos,
      scale: [1, 1, 1],
      glow: { material, base: new Color(color), kind, phase },
    })
  }
  /** 會動的零件：不能合併，要自己一個模型 */
  free(
    geo: BufferGeometry,
    material: MeshBasicMaterial | MeshLambertMaterial,
    home: Triple,
    kind: Loose['kind'],
    phase = 0,
  ): void {
    const mesh = new Mesh(geo, material)
    mesh.position.set(...home)
    this.loose.push({ mesh, kind, home, phase })
  }
  /** 會開的門：w 往右是正、往左是負，門軸在 hinge；knob 是把手離門軸多遠 */
  door(
    w: number,
    h: number,
    color: string,
    hinge: Triple,
    open: number,
    knob: number,
    panel?: string,
  ): void {
    const leaf = new RoundedBoxGeometry(Math.abs(w), h, 0.07, 3, 0.03).translate(w / 2, 0, 0)
    const handle = new CapsuleGeometry(0.022, h * 0.16, 4, 8).translate(knob, 0, 0.06)
    this.free(leaf, new MeshLambertMaterial({ color }), hinge, 'door', open)
    if (panel) {
      // 門板上兩塊淺色的裝飾
      for (const [y, tall] of [
        [h * 0.24, h * 0.4],
        [-h * 0.23, h * 0.42],
      ] as const) {
        const g = new RoundedBoxGeometry(Math.abs(w) * 0.66, tall, 0.03, 3, 0.014)
        g.translate(w * 0.48, y, 0.035)
        this.free(g, new MeshLambertMaterial({ color: panel }), hinge, 'door', open)
      }
    }
    this.free(handle, new MeshLambertMaterial({ color: '#fff4d8' }), hinge, 'door', open)
  }
  /** 寵物在用時才出現、往上飄的白色泡泡或熱氣 */
  puffs(n: number, r: number, at: (i: number) => Triple): void {
    for (let i = 0; i < n; i++) {
      this.free(
        new SphereGeometry(r, 12, 8),
        new MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }),
        at(i),
        'steam',
        i / n,
      )
    }
  }
  close(): void {
    this.ball.dispose()
    this.bead.dispose()
  }
}

/** 往外凸一點點的平面圖形（旗子、星星、山） */
export function slab(points: readonly [number, number][], depth: number): BufferGeometry {
  const s = new Shape()
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  s.closePath()
  return new ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  })
}

/** 圓圓的裙襬形樹葉 */
function skirt(r: number, h: number): BufferGeometry {
  const pts = [new Vector2(0, 0.04), new Vector2(r - 0.1, 0)]
  for (let i = 0; i <= 5; i++) {
    const a = -HALF + (i / 5) * Math.PI * 0.7
    pts.push(new Vector2(r - 0.08 + 0.08 * Math.cos(a), 0.08 + 0.08 * Math.sin(a)))
  }
  pts.push(new Vector2(0.05, h), new Vector2(0, h + 0.02))
  return new LatheGeometry(pts, 30)
}

const ART: Record<FurnitureArtId, (k: Kit, look: string) => void> = {
  soil,
  plot,
  pond,
  ...PLAYGROUND,
  'boss-meadow': bossDoll('meadow'),
  'boss-ocean': bossDoll('ocean'),
  'boss-snow': bossDoll('snow'),
  'boss-candy': bossDoll('candy'),
  'boss-space': bossDoll('space'),
  plant(k) {
    k.rod('#f0a070', [0, 0.24, 0], 0.19, 0.48, undefined, 0.26)
    k.shape(puck(0.31, 0.42, 0.56, 0.05, 24), '#f8b888', [0, 0, 0])
    k.shape(puck(0.24, 0.5, 0.58, 0.02, 20), '#8a5a48', [0, 0, 0])
    // 三圈葉子：越外圈越往外彎
    const leaf = ['#7cc46a', '#9ade84', '#6ab45a']
    const rings: [number, number, number][] = [
      [5, 1.15, 0.22],
      [5, 0.72, 0.27],
      [3, 0.3, 0.29],
    ]
    rings.forEach(([n, lean, len], r) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r * 0.6
        const out = Math.sin(lean) * len
        k.orb(
          leaf[(i + r) % leaf.length]!,
          [Math.sin(a) * out, 0.6 + Math.cos(lean) * len, Math.cos(a) * out],
          [0.1, len, 0.025],
          [lean, a, 0],
        )
      }
    })
  },
  bear(k) {
    const fur = '#d89868'
    k.orb('#d09060', [0, 0.25, 0], [0.24, 0.25, 0.21])
    k.orb('#f0c8a0', [0, 0.25, 0.12], [0.15, 0.17, 0.12])
    k.orb(fur, [0, 0.58, 0.02], [0.25, 0.22, 0.21])
    for (const s of [-1, 1]) {
      k.orb('#d09060', [s * 0.19, 0.76, 0], [0.09, 0.09, 0.06])
      k.orb('#f0c8a0', [s * 0.19, 0.76, 0.04], [0.05, 0.05, 0.035])
      k.orb('#c08050', [s * 0.19, 0.09, 0.18], [0.1, 0.1, 0.12])
      k.orb('#f0c8a0', [s * 0.19, 0.1, 0.28], [0.055, 0.055, 0.025])
      k.orb('#c08050', [s * 0.25, 0.32, 0.08], [0.08, 0.14, 0.08], [0, 0, s * 0.5])
      k.orb('#3a2a4a', [s * 0.09, 0.62, 0.205], 0.028)
      k.shape(new ConeGeometry(0.07, 0.13, 12), '#d06050', [s * 0.07, 0.41, 0.2], undefined, [
        0,
        0,
        s * HALF,
      ])
    }
    k.orb('#f0c8a0', [0, 0.53, 0.19], [0.1, 0.075, 0.06])
    k.orb('#3a2a4a', [0, 0.56, 0.245], [0.035, 0.026, 0.02])
    k.orb('#d06050', [0, 0.41, 0.22], 0.035)
  },
  clock(k) {
    k.box(0.6, 0.72, 0.2, 0.1, '#a8705a', [0, 0.42, 0.1])
    k.rod('#a8705a', [0, 0.6, 0.1], 0.3, 0.2, [HALF, 0, 0])
    k.box(0.72, 0.1, 0.26, 0.04, '#8a5a48', [0, 0.05, 0.13])
    k.rod('#f8c890', [0, 0.57, 0.2], 0.25, 0.04, [HALF, 0, 0])
    k.rod('#fff8ec', [0, 0.57, 0.22], 0.21, 0.03, [HALF, 0, 0])
    for (let i = 0; i < 4; i++) {
      k.orb('#c8a8f8', [Math.sin(i * HALF) * 0.16, 0.57 + Math.cos(i * HALF) * 0.16, 0.235], 0.02)
    }
    k.box(0.03, 0.14, 0.02, 0.01, '#585858', [0, 0.63, 0.245])
    k.box(0.03, 0.11, 0.02, 0.01, '#585858', [0.045, 0.545, 0.245], [0, 0, 1.1])
    k.orb('#d06050', [0, 0.57, 0.25], 0.028)
    k.orb('#f8e028', [0, 0.2, 0.2], [0.07, 0.07, 0.03])
  },
  picture(k) {
    k.box(1.22, 0.94, 0.1, 0.05, '#f8c890', [0, 0.47, 0.06])
    k.box(1, 0.72, 0.05, 0.02, '#b8eefc', [0, 0.47, 0.1])
    k.rod('#f8e028', [0.27, 0.64, 0.13], 0.1, 0.02, [HALF, 0, 0])
    const hill = (c: string, z: number, top: number, shift: number) => {
      const pts: [number, number][] = [
        [0.48, 0],
        [-0.48, 0],
      ]
      for (let i = 0; i <= 12; i++) {
        pts.push([-0.48 + i * 0.08, top + Math.sin(i * 0.55 + shift) * 0.07])
      }
      k.shape(slab(pts, 0.01), c, [0, 0.13, z])
    }
    hill('#9ccc58', 0.125, 0.26, 0.4)
    hill('#b8d858', 0.145, 0.15, 2.6)
  },
  window(k) {
    k.shine(new RoundedBoxGeometry(1.06, 1.16, 0.04, 2, 0.02), '#a8e4f8', [0, 0.76, 0.03], 'sky')
    for (const s of [-1, 1]) {
      k.box(0.12, 1.32, 0.14, 0.05, '#fffaf4', [s * 0.56, 0.76, 0.07])
      k.box(1.24, 0.12, 0.14, 0.05, '#fffaf4', [0, 0.76 + s * 0.6, 0.07])
      // 窗簾
      for (let i = 0; i < 3; i++) {
        k.shape(new CapsuleGeometry(0.055, 1.2, 4, 10), i % 2 ? '#ffc8e0' : '#f8b8d8', [
          s * (0.53 + (i - 1) * 0.085),
          0.8,
          0.17,
        ])
      }
    }
    k.box(0.06, 1.16, 0.08, 0.02, '#fffaf4', [0, 0.76, 0.07])
    k.box(1.06, 0.06, 0.08, 0.02, '#fffaf4', [0, 0.76, 0.07])
    k.box(1.36, 0.1, 0.26, 0.04, '#f0e6da', [0, 0.1, 0.13])
    k.rod('#c99b72', [0, 1.5, 0.17], 0.03, 1.42, [0, 0, HALF])
    for (const [x, y, w] of [
      [-0.2, 0.98, 0.13],
      [0.22, 0.56, 0.11],
    ] as const) {
      const cloud = new SphereGeometry(1, 16, 10).scale(w, w * 0.45, 0.012)
      k.free(cloud, new MeshBasicMaterial({ color: '#ffffff' }), [x, y, 0.055], 'cloud', x)
    }
  },
  sofa(k) {
    k.box(1.96, 0.86, 0.36, 0.16, '#88b8f0', [0, 0.72, -0.36])
    k.box(2.04, 0.4, 1, 0.14, '#78a8e8', [0, 0.3, 0])
    for (const s of [-1, 1]) {
      k.box(0.86, 0.24, 0.74, 0.11, '#a4cdf8', [s * 0.44, 0.52, 0.12])
      k.box(0.34, 0.68, 1.06, 0.16, '#6898e0', [s * 0.96, 0.44, 0])
      for (const z of [-0.38, 0.38]) k.rod('#a8705a', [s * 0.86, 0.06, z], 0.05, 0.12)
    }
    k.box(0.44, 0.44, 0.17, 0.08, '#ffe07a', [-0.62, 0.8, -0.02], [-0.25, 0, 0.2])
  },
  bed(k) {
    k.box(0.24, 1.22, 1.5, 0.12, '#c8a0e8', [-1.17, 0.61, 0])
    k.box(0.22, 0.76, 1.5, 0.1, '#c8a0e8', [1.18, 0.38, 0])
    k.box(2.32, 0.3, 1.38, 0.1, '#b98fdc', [0, 0.25, 0])
    k.box(2.24, 0.28, 1.32, 0.12, '#fff8f0', [0, 0.46, 0])
    k.box(0.5, 0.2, 0.96, 0.1, '#ffffff', [-0.76, 0.64, 0], [0, 0, 0.12])
    k.box(1.5, 0.32, 1.44, 0.13, '#f8b8d8', [0.36, 0.49, 0])
    k.box(0.24, 0.22, 1.46, 0.1, '#ffe3f0', [-0.36, 0.57, 0])
    const dots: [number, number][] = [
      [0.05, 0.3],
      [0.45, -0.25],
      [0.8, 0.3],
      [0.1, -0.4],
      [0.5, 0.45],
      [0.85, -0.45],
    ]
    dots.forEach(([x, z]) => k.orb('#ffe3f0', [x, 0.648, z], [0.06, 0.012, 0.06]))
  },
  rug(k) {
    const rings: [string, number, number][] = [
      ['#f8c890', 1.23, 0.03],
      ['#fbe0b8', 1, 0.04],
      ['#f8c890', 0.72, 0.05],
      ['#fff4e0', 0.42, 0.06],
    ]
    rings.forEach(([c, r, y]) => {
      k.shape(puck(r, 0, y, 0.015, 48), c, [0, 0, 0], [1, 1, 0.68])
    })
  },
  table(k) {
    k.shape(puck(0.6, 0.5, 0.62, 0.05, 36), '#d0987a', [0, 0, 0], [1, 1, 0.8])
    for (const [x, z] of [
      [-0.36, -0.26],
      [0.36, -0.26],
      [-0.36, 0.26],
      [0.36, 0.26],
    ] as const) {
      k.rod('#b07860', [x, 0.26, z], 0.04, 0.52, undefined, 0.055)
    }
    // 一壺茶、一盤餅乾
    k.orb('#fff8ec', [0.12, 0.75, -0.08], [0.17, 0.14, 0.17])
    k.orb('#88e0f8', [0.12, 0.89, -0.08], [0.08, 0.03, 0.08])
    k.orb('#ff8fb8', [0.12, 0.93, -0.08], 0.03)
    k.rod('#fff8ec', [0.31, 0.79, -0.08], 0.03, 0.16, [0, 0, -0.8], 0.02)
    k.shape(new TorusGeometry(0.07, 0.02, 8, 16), '#fff8ec', [-0.06, 0.76, -0.08])
    k.shape(puck(0.18, 0.62, 0.65, 0.01, 24), '#fff4e0', [-0.24, 0, 0.12])
    for (const [x, z] of [
      [-0.3, 0.1],
      [-0.19, 0.08],
      [-0.24, 0.18],
    ] as const) {
      k.orb('#d9955a', [x, 0.67, z], [0.065, 0.025, 0.065])
      k.orb('#7a4a34', [x + 0.02, 0.69, z + 0.01], 0.014)
    }
  },
  bookshelf(k) {
    const wood = '#c08a6c'
    k.box(1.22, 2.1, 0.08, 0.03, '#9a6a52', [0, 1.05, -0.2])
    for (const s of [-1, 1]) k.box(0.12, 2.1, 0.48, 0.05, wood, [s * 0.55, 1.05, 0])
    for (const y of [0.08, 0.72, 1.36, 2.04]) k.box(1.2, 0.12, 0.48, 0.05, wood, [0, y, 0])
    const books: [number, number, string, number, number?][] = [
      [-0.4, 1.42, '#d06050', 0.42],
      [-0.27, 1.42, '#88e0f8', 0.48],
      [-0.14, 1.42, '#f8e028', 0.38],
      [-0.4, 0.78, '#c8a8f8', 0.46],
      [-0.27, 0.78, '#f8c890', 0.4],
      [-0.14, 0.78, '#8fd47a', 0.44],
      [0.04, 0.78, '#88b8f0', 0.44, -0.22],
      [0.4, 0.78, '#ff8fb8', 0.4],
    ]
    books.forEach(([x, y, c, h, lean]) => {
      k.box(0.11, h, 0.32, 0.02, c, [x, y + h / 2, 0.02], [0, 0, lean ?? 0])
      k.box(0.112, 0.03, 0.325, 0.01, '#fff8ec', [x, y + h * 0.75, 0.02], [0, 0, lean ?? 0])
    })
    k.orb('#b8d858', [0.24, 1.58, 0.02], 0.16)
    k.rod('#a8705a', [0.24, 1.44, 0.02], 0.1, 0.05)
    k.box(0.86, 0.42, 0.36, 0.08, '#f8b8d8', [0, 0.36, 0.03])
    k.box(0.26, 0.08, 0.03, 0.015, '#fff4e0', [0, 0.4, 0.22])
  },
  bunting(k) {
    const y = (x: number) => 0.34 + x * x * 0.17
    const n = 14
    for (let i = 0; i < n; i++) {
      const a = -1 + (i * 2) / n
      const b = a + 2 / n
      const len = Math.hypot(b - a, y(b) - y(a))
      k.rod('#a8705a', [(a + b) / 2, (y(a) + y(b)) / 2, 0.06], 0.016, len + 0.01, [
        0,
        0,
        -HALF + Math.atan2(y(b) - y(a), b - a),
      ])
    }
    const colors = ['#d06050', '#f8e028', '#88e0f8', '#b8d858', '#c8a8f8', '#ff8fb8']
    colors.forEach((c, i) => {
      const x = -0.8 + i * 0.32
      const flag = slab(
        [
          [-0.11, 0],
          [0.11, 0],
          [0, -0.27],
        ],
        0.02,
      )
      k.shape(flag, c, [x, y(x) - 0.02, 0.06], undefined, [-0.08, 0, x * 0.3])
    })
    for (const s of [-1, 1]) k.orb('#f8c890', [s, y(1), 0.06], 0.045)
  },
  lamp(k) {
    k.shape(puck(0.24, 0, 0.09, 0.05, 28), '#b8a4e0', [0, 0, 0])
    k.rod('#cbbbe8', [0, 0.8, 0], 0.03, 1.5)
    k.shine(new CylinderGeometry(0.17, 0.32, 0.46, 28), '#f8e028', [0, 1.72, 0], 'shade')
    k.rod('#fff4b0', [0, 1.5, 0], 0.325, 0.035)
    k.rod('#fff4b0', [0, 1.95, 0], 0.175, 0.035)
    k.orb('#fff4b0', [0, 2, 0], 0.035)
  },
  chair(k) {
    k.box(0.72, 0.13, 0.66, 0.06, '#f0a848', [0, 0.45, 0])
    k.box(0.6, 0.09, 0.54, 0.045, '#fbe0a0', [0, 0.53, 0.02])
    k.box(0.68, 0.62, 0.12, 0.06, '#f8c860', [0, 0.86, -0.27], [-0.08, 0, 0])
    k.box(0.42, 0.36, 0.06, 0.03, '#fbe0a0', [0, 0.87, -0.2], [-0.08, 0, 0])
    for (const [x, z] of [
      [-0.27, -0.24],
      [0.27, -0.24],
      [-0.27, 0.24],
      [0.27, 0.24],
    ] as const) {
      k.rod('#b07860', [x, 0.21, z], 0.035, 0.42, undefined, 0.045)
    }
  },
  desk(k) {
    k.box(1.34, 0.12, 0.76, 0.05, '#e0a888', [0, 0.72, 0])
    k.box(0.52, 0.66, 0.66, 0.06, '#c88a6a', [0.36, 0.34, 0])
    for (const y of [0.2, 0.48]) {
      k.box(0.42, 0.22, 0.05, 0.03, '#d89c7c', [0.36, y, 0.33])
      k.orb('#fff4e0', [0.36, y, 0.37], 0.03)
    }
    for (const z of [-0.28, 0.28]) k.rod('#9a6a50', [-0.56, 0.34, z], 0.045, 0.68)
    // 打開的筆記本、筆筒、鉛筆
    k.box(0.24, 0.03, 0.34, 0.012, '#ffffff', [-0.4, 0.8, 0.08], [0, 0, 0.06])
    k.box(0.24, 0.03, 0.34, 0.012, '#ffffff', [-0.17, 0.8, 0.08], [0, 0, -0.06])
    for (let i = 0; i < 4; i++) {
      k.box(0.17, 0.006, 0.014, 0.003, '#a8d0f0', [-0.4, 0.818, -0.02 + i * 0.065], [0, 0, 0.06])
      k.box(0.17, 0.006, 0.014, 0.003, '#a8d0f0', [-0.17, 0.818, -0.02 + i * 0.065], [0, 0, -0.06])
    }
    const pen = new CylinderGeometry(0.018, 0.012, 0.26, 10).translate(0, 0.13, 0)
    pen.rotateZ(-0.7)
    k.free(pen, new MeshLambertMaterial({ color: '#f8a030' }), [-0.18, 0.815, 0.1], 'pen')
    k.rod('#88b8f0', [0.42, 0.88, -0.14], 0.085, 0.2)
    k.rod('#f8c860', [0.39, 1.02, -0.14], 0.018, 0.24, [0, 0, 0.12])
    k.rod('#f08aa8', [0.45, 1, -0.12], 0.018, 0.22, [0, 0, -0.15])
    k.rod('#8fd47a', [0.42, 1.01, -0.17], 0.018, 0.22, [0.12, 0, 0])
  },
  kitchen(k) {
    k.box(1.18, 0.86, 0.7, 0.08, '#f4f2fa', [0, 0.45, -0.02])
    k.box(1.24, 0.1, 0.78, 0.04, '#c8c4dc', [0, 0.92, 0])
    k.box(1.18, 0.4, 0.08, 0.04, '#e6e1f4', [0, 1.12, -0.33])
    k.box(0.86, 0.46, 0.06, 0.03, '#d8d4e8', [0, 0.34, 0.34])
    k.box(0.62, 0.26, 0.04, 0.02, '#6a6488', [0, 0.34, 0.37])
    k.rod('#a8a4c0', [0, 0.53, 0.41], 0.022, 0.56, [0, 0, HALF])
    ;['#f08aa8', '#f8c860', '#88e0f8'].forEach((c, i) => {
      k.rod(c, [-0.4 + i * 0.18, 0.74, 0.35], 0.05, 0.06, [HALF, 0, 0])
    })
    for (const x of [-0.3, 0.3]) k.shape(puck(0.2, 0.95, 0.99, 0.01, 28), '#505068', [x, 0, 0.04])
    k.rod('#f87878', [0.3, 1.11, 0.04], 0.19, 0.24, undefined, 0.21)
    k.shape(puck(0.225, 1.22, 1.27, 0.02, 28), '#f8a0a0', [0.3, 0, 0.04])
    k.orb('#d85858', [0.3, 1.3, 0.04], 0.04)
    for (const s of [-1, 1]) k.orb('#d85858', [0.3 + s * 0.23, 1.14, 0.04], [0.05, 0.025, 0.04])
    k.shape(puck(0.18, 0.99, 1.04, 0.02, 28), '#7ab8e8', [-0.3, 0, 0.04])
    k.puffs(4, 0.075, (i) => [i % 2 ? 0.36 : 0.24, 1.36, 0.04])
    k.rod('#a8705a', [-0.3, 1.03, 0.32], 0.025, 0.24, [HALF, 0, 0])
    k.orb('#ffffff', [-0.3, 1.05, 0.04], [0.11, 0.015, 0.1])
    k.orb('#f8c830', [-0.28, 1.065, 0.05], [0.045, 0.025, 0.045])
  },
  vacuum(k) {
    k.box(0.54, 0.16, 0.36, 0.07, '#6a4ad0', [0, 0.09, 0.08])
    k.box(0.4, 0.035, 0.02, 0.01, '#e9dcff', [0, 0.09, 0.265])
    k.shape(
      new CapsuleGeometry(0.17, 0.26, 6, 18),
      '#a87bff',
      [0, 0.46, 0],
      undefined,
      [-0.12, 0, 0],
    )
    k.rod('#e9dcff', [0, 0.5, 0.16], 0.08, 0.03, [HALF - 0.12, 0, 0])
    k.rod('#c4bede', [0, 0.96, -0.09], 0.03, 0.62, [-0.12, 0, 0])
    k.box(0.28, 0.09, 0.1, 0.045, '#505068', [0, 1.27, -0.13], [-0.12, 0, 0])
  },
  'xmas-tree'(k) {
    k.rod('#a8705a', [0, 0.17, 0], 0.12, 0.34)
    const tiers: [number, number, number, string][] = [
      [0.72, 0.86, 0.3, '#459a5c'],
      [0.58, 0.8, 0.82, '#52ab68'],
      [0.43, 0.76, 1.3, '#62bd78'],
    ]
    const bulbs = ['#ff8fa8', '#ffe066', '#8fd8ff', '#ff9fd0', '#c8a8f8']
    const bulb = new SphereGeometry(0.065, 12, 10)
    tiers.forEach(([r, h, y, c], t) => {
      k.shape(skirt(r, h), c, [0, y, 0])
      k.shape(
        new TorusGeometry(r * 0.775, 0.024, 8, 40),
        '#f8d048',
        [0, y + h * 0.33, 0],
        undefined,
        [HALF + 0.08, 0, 0],
      )
      const n = 8 - t * 2
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + t * 0.5
        k.shine(
          bulb.clone(),
          bulbs[(i + t) % bulbs.length]!,
          [Math.sin(a) * r * 0.93, y + 0.14, Math.cos(a) * r * 0.93],
          'bulb',
          i + t,
        )
      }
    })
    bulb.dispose()
    const star = starGeometry()
    star.scale(0.2, 0.2, 0.2)
    k.shine(star, '#ffd84a', [0, 2.2, 0], 'star')
    const gifts: [string, string, number, number, number][] = [
      ['#e85a68', '#f8d048', 0.52, 0.5, 0.34],
      ['#7ab8f0', '#ffffff', -0.5, 0.55, 0.28],
    ]
    gifts.forEach(([c, ribbon, x, z, s]) => {
      k.box(s, s * 0.85, s, 0.03, c, [x, s * 0.42, z])
      k.box(s * 0.2, s * 0.87, s * 1.03, 0.01, ribbon, [x, s * 0.42, z])
      k.box(s * 1.03, s * 0.87, s * 0.2, 0.01, ribbon, [x, s * 0.42, z])
      for (const q of [-1, 1]) {
        k.shape(new TorusGeometry(s * 0.15, s * 0.05, 8, 18), ribbon, [
          x + q * s * 0.13,
          s * 0.97,
          z,
        ])
      }
    })
  },
  wardrobe(k) {
    const wood = '#c8a0e8'
    k.box(1.16, 1.86, 0.06, 0.03, '#6f558f', [0, 1.06, -0.28])
    for (const s of [-1, 1]) {
      k.box(0.08, 1.92, 0.6, 0.04, wood, [s * 0.56, 1.06, 0])
      for (const z of [-0.2, 0.2]) k.rod('#a07cc8', [s * 0.48, 0.06, z], 0.05, 0.14)
    }
    k.box(1.2, 0.1, 0.6, 0.04, wood, [0, 0.15, 0])
    k.box(1.24, 0.12, 0.68, 0.05, '#b98fdc', [0, 2.05, 0.01])
    // 橫桿和掛著的衣服
    k.rod('#f8c890', [0, 1.8, -0.02], 0.02, 1.04, [0, 0, HALF])
    const clothes: [number, string, number][] = [
      [-0.34, '#ff8fb8', 0.62],
      [-0.02, '#f8e028', 0.8],
      [0.32, '#88e0f8', 0.56],
    ]
    clothes.forEach(([x, c, h]) => {
      k.rod(c, [x, 1.68 - h / 2, -0.02], 0.15, h, undefined, 0.09)
      for (const s of [-1, 1]) {
        k.orb(c, [x + s * 0.11, 1.56, -0.02], [0.06, 0.12, 0.07], [0, 0, s * 0.6])
      }
    })
    k.box(0.4, 0.26, 0.36, 0.05, '#f8c890', [-0.27, 0.34, 0])
    k.box(0.4, 0.18, 0.36, 0.05, '#8fd47a', [0.27, 0.3, 0])
    for (const s of [-1, 1]) {
      k.door(-s * 0.578, 1.8, '#dcc0f4', [s * 0.58, 1.09, 0.32], s * 1.75, -s * 0.5, '#ecdafb')
    }
  },
  mirror(k) {
    for (const s of [-1, 1]) {
      k.rod('#e58fb0', [s * 0.2, 0.26, 0.08], 0.035, 0.56, [-0.2, 0, s * 0.18])
    }
    k.rod('#e58fb0', [0, 0.3, -0.14], 0.035, 0.66, [0.35, 0, 0])
    const oval = (c: string, rx: number, ry: number, z: number, d: number) =>
      k.shape(
        new CylinderGeometry(1, 1, d, 40).rotateX(HALF),
        c,
        [0, 0.95, z],
        [rx, ry, 1],
        [-0.06, 0, 0],
      )
    oval('#f8b0cc', 0.36, 0.7, 0, 0.09)
    oval('#d8f0fc', 0.285, 0.615, 0.05, 0.02)
    k.box(0.05, 0.36, 0.01, 0.005, '#ffffff', [-0.05, 1.12, 0.055], [-0.06, 0, -0.6])
    k.box(0.03, 0.42, 0.01, 0.005, '#ffffff', [0.02, 0.98, 0.063], [-0.06, 0, -0.6])
    k.orb('#f8c860', [0, 1.63, -0.03], 0.07)
  },
  toybox(k) {
    const green = '#8fd0a6'
    k.box(1.02, 0.08, 0.64, 0.03, '#5fa57a', [0, 0.05, 0])
    for (const s of [-1, 1]) {
      k.box(1.04, 0.5, 0.07, 0.035, green, [0, 0.27, s * 0.3])
      k.box(0.07, 0.5, 0.64, 0.035, green, [s * 0.485, 0.27, 0])
    }
    const star = starGeometry()
    star.scale(0.15, 0.15, 0.06)
    k.shape(star, '#fff4c8', [0, 0.27, 0.33])
    k.orb('#88b8f0', [0.08, 0.36, -0.04], 0.15)
    k.box(0.2, 0.26, 0.2, 0.04, '#f8c860', [0.32, 0.34, 0], [0, 0.4, 0.2])
    k.orb('#c8a8f8', [-0.12, 0.32, 0.1], 0.13)
    k.free(
      new SphereGeometry(0.15, 18, 12),
      new MeshLambertMaterial({ color: '#f0776c' }),
      [-0.28, 0.34, 0],
      'ball',
    )
    // 蓋子：軸在後面
    k.free(
      new RoundedBoxGeometry(1.1, 0.12, 0.7, 3, 0.05).translate(0, 0, 0.34),
      new MeshLambertMaterial({ color: '#6fba8b' }),
      [0, 0.58, -0.32],
      'lid',
    )
  },
  fridge(k) {
    const blue = '#8fcbee'
    k.box(0.98, 1.88, 0.08, 0.04, blue, [0, 1.02, -0.3])
    for (const s of [-1, 1]) {
      k.box(0.09, 1.88, 0.62, 0.04, blue, [s * 0.46, 1.02, -0.02])
      k.rod('#6fa6c8', [s * 0.36, 0.05, 0.1], 0.05, 0.1)
    }
    k.box(1, 0.1, 0.64, 0.05, blue, [0, 1.95, -0.02])
    k.box(0.98, 0.1, 0.62, 0.04, blue, [0, 0.12, -0.02])
    k.box(0.92, 0.07, 0.58, 0.02, blue, [0, 1.36, -0.02])
    // 裡面：白色內裡、層板、吃的
    k.box(0.84, 1.16, 0.04, 0.02, '#fdfaf0', [0, 0.75, -0.24])
    for (const y of [0.52, 0.92]) k.box(0.84, 0.03, 0.46, 0.01, '#c4dcec', [0, y, -0.02])
    k.rod('#ffffff', [-0.27, 1.08, 0], 0.08, 0.28)
    k.rod('#88b8f0', [-0.27, 1.24, 0], 0.05, 0.05)
    k.orb('#f0605c', [0.02, 1.03, 0.04], 0.1)
    k.orb('#f8a840', [0.25, 1.03, 0.04], 0.1)
    k.box(0.28, 0.16, 0.2, 0.03, '#f8d048', [-0.22, 0.62, 0.02])
    k.rod('#f8a8c8', [0.18, 0.65, 0.02], 0.11, 0.22)
    k.orb('#8fd47a', [-0.2, 0.3, 0.02], [0.17, 0.13, 0.15])
    k.shape(new ConeGeometry(0.07, 0.36, 12), '#f89848', [0.2, 0.25, 0.04], undefined, [0, 0, HALF])
    k.box(0.92, 0.5, 0.08, 0.04, '#bfe3f8', [0, 1.65, 0.3])
    k.shape(new CapsuleGeometry(0.022, 0.18, 4, 8), '#fff4d8', [-0.36, 1.62, 0.36])
    k.door(-0.92, 1.18, '#bfe3f8', [0.46, 0.76, 0.3], 1.8, -0.82)
  },
  sink(k) {
    const face = '#f6c79a'
    k.box(1.16, 0.84, 0.66, 0.07, face, [0, 0.44, -0.02])
    for (const s of [-1, 1]) {
      k.box(0.48, 0.62, 0.05, 0.03, '#fce2c6', [s * 0.27, 0.42, 0.32])
      k.orb('#d89058', [s * 0.09, 0.48, 0.37], 0.03)
    }
    // 檯面圍一圈，中間凹下去放水
    k.box(1.24, 0.1, 0.16, 0.04, '#fffaf4', [0, 0.9, 0.29])
    k.box(1.24, 0.1, 0.2, 0.04, '#fffaf4', [0, 0.9, -0.27])
    for (const s of [-1, 1]) k.box(0.22, 0.1, 0.7, 0.04, '#fffaf4', [s * 0.51, 0.9, 0])
    k.box(0.84, 0.02, 0.42, 0.01, '#a8dcf4', [0, 0.89, 0.01])
    const metal = '#a9b6c6'
    k.rod(metal, [0, 1.1, -0.28], 0.04, 0.34)
    k.shape(new TorusGeometry(0.13, 0.036, 10, 20, Math.PI), metal, [0, 1.26, -0.15], undefined, [
      0,
      HALF,
      0,
    ])
    k.rod(metal, [0, 1.22, -0.02], 0.036, 0.09)
    k.orb('#f08aa8', [-0.17, 0.98, -0.28], 0.05)
    k.orb('#88b8f0', [0.17, 0.98, -0.28], 0.05)
    k.box(0.16, 0.06, 0.1, 0.03, '#ff8fb8', [0.5, 0.98, 0.06])
    k.puffs(6, 0.07, (i) => [-0.3 + i * 0.12, 0.95, i % 2 ? 0.1 : -0.02])
  },
  dining(k) {
    k.shape(puck(0.6, 0.56, 0.67, 0.045, 40), '#f3c794', [0, 0, 0], [1.4, 1, 0.8])
    for (const [x, z] of [
      [-0.52, -0.24],
      [0.52, -0.24],
      [-0.52, 0.24],
      [0.52, 0.24],
    ] as const) {
      k.rod('#c08a5c', [x, 0.28, z], 0.045, 0.56, undefined, 0.06)
    }
    k.shape(puck(0.27, 0.67, 0.695, 0.01, 30), '#ffffff', [0, 0, 0])
    k.shape(puck(0.2, 0.69, 0.84, 0.03, 30), '#f8c0d4', [0, 0, 0])
    k.shape(puck(0.21, 0.82, 0.88, 0.025, 30), '#fff8f0', [0, 0, 0])
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      k.orb('#ffffff', [Math.sin(a) * 0.15, 0.885, Math.cos(a) * 0.15], 0.035)
    }
    k.orb('#e8505b', [0, 0.92, 0], 0.06)
    for (const s of [-1, 1]) {
      k.shape(puck(0.14, 0.67, 0.69, 0.008, 24), '#ffffff', [s * 0.55, 0, 0.06])
      k.rod('#a9b6c6', [s * 0.36, 0.68, 0.12], 0.01, 0.2, [HALF, 0, 0])
    }
    k.rod('#88e0f8', [-0.4, 0.74, -0.2], 0.055, 0.14, undefined, 0.065)
    k.rod('#ffb0d0', [0.4, 0.74, -0.2], 0.055, 0.14, undefined, 0.065)
  },
  tv(k) {
    // 電視櫃
    k.box(1.3, 0.36, 0.56, 0.07, '#e0b088', [0, 0.2, 0])
    for (const s of [-1, 1]) {
      k.box(0.54, 0.22, 0.04, 0.02, '#f3d0ac', [s * 0.3, 0.2, 0.28])
      k.orb('#b07850', [s * 0.3, 0.2, 0.31], 0.028)
    }
    // 電視
    k.box(0.5, 0.07, 0.24, 0.03, '#4a4468', [0, 0.41, -0.02])
    k.box(1.28, 0.78, 0.14, 0.06, '#5a5478', [0, 0.83, -0.02])
    k.shine(new RoundedBoxGeometry(1.12, 0.62, 0.02, 2, 0.008), '#a8e4f8', [0, 0.83, 0.05], 'sky')
    const hill = (c: string, z: number, up: number, shift: number): void => {
      const pts: [number, number][] = [
        [0.53, 0.02],
        [-0.53, 0.02],
      ]
      for (let i = 0; i <= 14; i++) {
        pts.push([-0.53 + (i * 1.06) / 14, up + Math.sin(i * 0.5 + shift) * 0.055])
      }
      k.shape(slab(pts, 0.004), c, [0, 0.52, z])
    }
    hill('#8fd47a', 0.062, 0.22, 0.6)
    hill('#6cbf5c', 0.07, 0.11, 2.8)
    k.free(
      new CylinderGeometry(0.08, 0.08, 0.02, 22).rotateX(HALF),
      new MeshBasicMaterial({ color: '#f8e06a' }),
      [-0.28, 1, 0.07],
      'cloud',
      0.2,
    )
    k.orb('#ffffff', [0.24, 1, 0.07], [0.13, 0.05, 0.012])
    for (const s of [-1, 1]) {
      k.rod('#8a84a8', [s * 0.09, 1.3, -0.03], 0.012, 0.22, [0, 0, -s * 0.6])
      k.orb('#f088a8', [s * 0.15, 1.39, -0.03], 0.028)
    }
  },
  piano(k) {
    const wood = '#c07a5a'
    k.box(1.32, 1.24, 0.34, 0.06, wood, [0, 0.68, -0.18])
    k.box(1.44, 0.09, 0.44, 0.04, '#d8946e', [0, 1.33, -0.16])
    k.box(1.12, 0.34, 0.03, 0.015, '#d8946e', [0, 1.08, 0])
    // 琴鍵
    k.box(1.42, 0.12, 0.4, 0.04, '#a8644a', [0, 0.72, 0.16])
    const keys = 11
    const kw = 1.24 / keys
    for (let i = 0; i < keys; i++) {
      const x = -0.62 + kw * (i + 0.5)
      k.box(kw * 0.92, 0.04, 0.27, 0.012, '#fffdf8', [x, 0.79, 0.19])
      if (i < keys - 1 && ![2, 6, 9].includes(i)) {
        k.box(kw * 0.5, 0.05, 0.16, 0.012, '#4a3a4a', [x + kw / 2, 0.82, 0.13])
      }
    }
    for (const s of [-1, 1]) {
      k.box(0.09, 0.2, 0.42, 0.04, '#d8946e', [s * 0.69, 0.77, 0.16])
      k.rod('#a8644a', [s * 0.62, 0.34, 0.3], 0.05, 0.68, undefined, 0.06)
      k.orb('#f8c860', [s * 0.09, 0.08, 0.06], [0.05, 0.02, 0.09])
    }
    // 樂譜
    k.box(0.5, 0.34, 0.02, 0.01, '#fffaf0', [0, 1.06, 0.05], [-0.15, 0, 0])
    for (let i = 0; i < 3; i++) {
      k.box(0.38, 0.012, 0.01, 0.004, '#c8b8d8', [0, 1.13 - i * 0.075, 0.056 + i * 0.011])
    }
    for (const [x, y] of [
      [-0.1, 1.09],
      [0.03, 1.13],
      [0.13, 1.03],
    ] as const) {
      k.orb('#5a4a6a', [x, y, 0.066], [0.026, 0.02, 0.01])
    }
    k.shape(puck(0.1, 1.37, 1.39, 0.008, 20), '#fff4e0', [0.44, 0, -0.16])
    k.orb('#f088a8', [0.44, 1.46, -0.16], 0.08)
    for (const [i, c] of ['#a87bff', '#f070a0', '#58a8f0'].entries()) {
      const note = new SphereGeometry(0.06, 12, 8)
      note.scale(1.15, 0.85, 0.6)
      const at: Triple = [-0.4 + i * 0.4, 1.4, 0.1]
      const paint = () => new MeshBasicMaterial({ color: c, transparent: true, depthWrite: false })
      k.free(note, paint(), at, 'steam', i / 3)
      k.free(
        new CylinderGeometry(0.013, 0.013, 0.24, 8).translate(0.055, 0.12, 0),
        paint(),
        at,
        'steam',
        i / 3,
      )
      k.free(
        new RoundedBoxGeometry(0.1, 0.05, 0.02, 2, 0.01).translate(0.1, 0.22, 0),
        paint(),
        at,
        'steam',
        i / 3,
      )
    }
  },
  fishtank(k) {
    k.box(1.06, 0.44, 0.56, 0.07, '#e0b088', [0, 0.23, 0])
    for (const s of [-1, 1]) {
      k.box(0.43, 0.3, 0.04, 0.02, '#f3d0ac', [s * 0.24, 0.23, 0.28])
      k.orb('#b07850', [s * 0.07, 0.25, 0.31], 0.026)
    }
    // 水當背景，魚和水草貼在前面（不用半透明，舊平板比較順）
    k.box(1.06, 0.66, 0.44, 0.06, '#8fd4f4', [0, 0.79, -0.03])
    k.box(1.07, 0.08, 0.46, 0.03, '#d4f0fc', [0, 1.09, -0.03])
    k.box(1.07, 0.13, 0.48, 0.05, '#f4dca8', [0, 0.52, -0.02])
    k.box(1.14, 0.08, 0.54, 0.035, '#7a9ae0', [0, 1.16, -0.02])
    k.box(1.14, 0.06, 0.54, 0.025, '#7a9ae0', [0, 0.46, -0.02])
    for (const s of [-1, 1]) k.box(0.035, 0.66, 0.035, 0.015, '#e8f8ff', [s * 0.53, 0.8, 0.19])
    const z = 0.2
    for (const [x, h, c] of [
      [-0.4, 0.34, '#5cb86a'],
      [-0.3, 0.22, '#7ccc7a'],
      [0.42, 0.24, '#5cb86a'],
    ] as const) {
      for (let i = 0; i < 4; i++) {
        k.orb(
          c,
          [x + (i % 2 ? 0.022 : -0.022), 0.56 + (h * (i + 0.5)) / 4, z],
          [0.03, h / 6, 0.016],
          [0, 0, i % 2 ? -0.4 : 0.4],
        )
      }
    }
    k.orb('#f08aa8', [0.28, 0.59, z], [0.06, 0.05, 0.03])
    const fish = (c: string, x: number, y: number, r: number, dir: number): void => {
      k.orb(c, [x, y, z + 0.01], [r, r * 0.68, r * 0.35])
      k.shape(
        new ConeGeometry(r * 0.62, r * 0.85, 12),
        c,
        [x - dir * r * 1.15, y, z + 0.01],
        [1, 1, 0.35],
        [0, 0, -dir * HALF],
      )
      k.orb('#3a2a4a', [x + dir * r * 0.5, y + r * 0.14, z + r * 0.34], r * 0.15)
    }
    fish('#f88848', -0.03, 0.92, 0.13, -1)
    k.orb('#ffffff', [-0.02, 0.92, z + 0.02], [0.022, 0.085, 0.045])
    fish('#f8d048', 0.2, 0.74, 0.09, 1)
    k.puffs(5, 0.028, (i) => [i % 2 ? 0.34 : -0.2, 0.72, z + 0.03])
  },
  tent(k) {
    const H = 1.62
    const R = 0.92
    // 八片布圍成圓錐，前面留一個門
    const open = 0.62
    const wall = (color: string, r: number, flip: number): void =>
      k.shape(
        new ConeGeometry(r, H, 40, 1, true, open, Math.PI * 2 - open * 2),
        color,
        [0, H / 2 + 0.02, 0],
        [flip, 1, 0.8],
      )
    wall('#f8b8d8', R, 1)
    wall('#8a62a8', R - 0.03, -1)
    k.shape(puck(0.86, 0.01, 0.06, 0.02, 40), '#f8d8a0', [0, 0, 0], [1, 1, 0.8])
    // 門上面那片、門簾
    const onCone = (a: number, t: number, out = 0): Triple => {
      const r = R * (1 - t) + out
      return [Math.sin(a) * r, 0.02 + t * H, Math.cos(a) * r * 0.8]
    }
    k.shape(
      new ConeGeometry(R * 0.4, H * 0.4, 24, 1, true, -open, open * 2),
      '#f8b8d8',
      [0, 0.02 + H * 0.8, 0],
      [1, 1, 0.8],
    )
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const t = 0.03 + (i / 8) * 0.56
        k.orb(
          '#ffe3f0',
          onCone(s * (open + 0.02), t, 0.02),
          [0.075 - t * 0.06, 0.09, 0.05],
          [0, 0, s * 0.45],
        )
      }
      k.orb('#f8c830', onCone(s * (open + 0.02), 0.26, 0.07), 0.04)
    }
    // 紫色尖頂和木棍
    k.shape(
      new ConeGeometry(R * 0.27, H * 0.24, 28),
      '#a080f8',
      [0, 0.05 + H * 0.88, 0],
      [1, 1, 0.82],
    )
    for (const s of [-1, 1]) {
      k.rod('#c08a5c', [s * 0.07, H + 0.1, 0], 0.025, 0.34, [s * 0.2, 0, -s * 0.36])
    }
    for (const [a, t] of [
      [1.1, 0.2],
      [1.5, 0.42],
      [1.0, 0.56],
      [2.1, 0.22],
      [2.7, 0.4],
    ] as const) {
      for (const s of [-1, 1]) k.orb('#ffffff', onCone(s * a, t), [0.05, 0.05, 0.03], [0, s * a, 0])
    }
    k.box(0.36, 0.26, 0.16, 0.08, '#88c8f0', [-0.16, 0.22, 0.12], [-0.3, 0.2, 0.12])
    k.box(0.32, 0.24, 0.15, 0.07, '#f8e06a', [0.18, 0.2, 0.18], [-0.3, -0.2, -0.1])
  },
  horse(k) {
    const coat = '#f4cc98'
    const mane = '#f08ab0'
    for (const s of [-1, 1]) {
      // 弧形的搖板
      k.shape(new TorusGeometry(1.3, 0.04, 8, 30, 1.16), '#c08a5c', [0, 1.34, s * 0.2], undefined, [
        0,
        0,
        -HALF - 0.58,
      ])
      for (const q of [-1, 1]) {
        k.rod('#e0b078', [q * 0.33, 0.26, s * 0.17], 0.06, 0.44, [s * -0.12, 0, q * 0.2], 0.075)
      }
    }
    for (const q of [-1, 1]) k.rod('#c08a5c', [q * 0.42, 0.13, 0], 0.028, 0.42, [HALF, 0, 0])
    k.orb(coat, [-0.04, 0.56, 0], [0.5, 0.22, 0.22])
    // 脖子、頭
    for (let i = 0; i < 14; i++) {
      const t = i / 13
      k.orb(coat, [0.32 + t * 0.2, 0.66 + t * 0.42, 0], [0.18 - t * 0.03, 0.17, 0.14 - t * 0.02])
    }
    k.orb(coat, [0.62, 1.08, 0], [0.2, 0.15, 0.13], [0, 0, -0.35])
    k.orb('#fbe4c4', [0.75, 1.02, 0], [0.1, 0.095, 0.105])
    for (const s of [-1, 1]) {
      k.orb('#3a2a4a', [0.65, 1.13, s * 0.118], [0.026, 0.032, 0.02])
      k.orb('#c08a70', [0.82, 1.04, s * 0.05], 0.014)
      k.shape(new ConeGeometry(0.05, 0.13, 10), coat, [0.49, 1.27, s * 0.07], undefined, [
        s * 0.2,
        0,
        0.1,
      ])
      k.rod('#c08a5c', [0.46, 0.88, s * 0.2], 0.03, 0.16, [HALF, 0, 0])
    }
    for (let i = 0; i < 7; i++) {
      const t = i / 6
      k.orb(mane, [0.17 + t * 0.32, 0.76 + t * 0.44, 0], [0.085, 0.09, 0.07])
    }
    k.orb(mane, [0.56, 1.24, 0], [0.09, 0.06, 0.06])
    // 尾巴、坐墊
    for (let i = 0; i < 6; i++) {
      const t = i / 5
      k.orb(mane, [-0.53 - Math.sin(t * 2.4) * 0.13, 0.62 - t * 0.32, 0], [0.075, 0.09, 0.07])
    }
    k.orb('#9a78f0', [-0.1, 0.65, 0], [0.27, 0.15, 0.23])
    k.shape(
      new TorusGeometry(0.21, 0.025, 8, 24),
      '#f8d048',
      [-0.32, 0.6, 0],
      [1, 0.9, 1],
      [0, HALF, 0],
    )
  },
  oven(k) {
    const red = '#f2907c'
    k.box(1, 1.12, 0.66, 0.07, red, [0, 0.64, -0.02])
    for (const [x, z] of [
      [-0.4, -0.22],
      [0.4, -0.22],
      [-0.4, 0.2],
      [0.4, 0.2],
    ] as const) {
      k.rod('#c86a5c', [x, 0.05, z], 0.05, 0.1)
    }
    k.box(1.06, 0.09, 0.74, 0.04, '#fffaf4', [0, 1.24, 0])
    k.box(0.88, 0.18, 0.04, 0.02, '#fff0e4', [0, 1.08, 0.32])
    for (const [x, c] of [
      [-0.32, '#88b8f0'],
      [-0.17, '#f8c860'],
      [0.32, '#8fd47a'],
    ] as const) {
      k.rod(c, [x, 1.08, 0.36], 0.05, 0.05, [HALF, 0, 0])
    }
    k.box(0.24, 0.1, 0.03, 0.012, '#5a4a6a', [0.07, 1.08, 0.34])
    k.box(0.12, 0.024, 0.02, 0.008, '#8ff0c0', [0.07, 1.08, 0.355])
    // 烤箱門和窗戶：窗戶裡亮亮的，看得到麵包
    k.box(0.86, 0.74, 0.06, 0.05, '#f8b0a0', [0, 0.56, 0.31])
    k.box(0.68, 0.46, 0.03, 0.05, '#7a4a48', [0, 0.5, 0.34])
    k.rod('#fffaf4', [0, 0.82, 0.4], 0.028, 0.62, [0, 0, HALF])
    for (const s of [-1, 1]) k.rod('#fffaf4', [s * 0.27, 0.82, 0.37], 0.02, 0.08, [HALF, 0, 0])
    k.box(0.6, 0.02, 0.02, 0.008, '#d8c8d0', [0, 0.38, 0.365])
    for (const x of [-0.13, 0, 0.13]) k.orb('#f0b868', [x, 0.49, 0.36], [0.115, 0.115, 0.045])
    k.box(0.42, 0.12, 0.05, 0.02, '#f0b868', [0, 0.44, 0.365])
    for (const x of [-0.13, 0, 0.13]) {
      k.box(0.024, 0.09, 0.02, 0.008, '#d08a40', [x, 0.51, 0.4], [0, 0, -0.4])
    }
    // 上面放一盤杯子蛋糕
    k.shape(puck(0.26, 1.285, 1.31, 0.01, 28), '#ffffff', [0, 0, 0])
    for (const [x, z, c] of [
      [-0.12, 0.02, '#f8b0cc'],
      [0.12, 0.02, '#fff3c0'],
      [0, -0.12, '#c8a8f8'],
    ] as const) {
      k.rod('#d89868', [x, 1.35, z], 0.05, 0.08, undefined, 0.07)
      k.orb(c, [x, 1.41, z], [0.08, 0.06, 0.08])
      k.orb('#e8505b', [x, 1.475, z], 0.022)
    }
    k.puffs(4, 0.075, (i) => [-0.18 + i * 0.12, 1.5, 0.06])
  },
  bathtub(k) {
    const white = '#ffffff'
    // 橢圓的浴缸：外壁往上，翻過圓邊，再往下到裡面的底
    const wall = new LatheGeometry(
      [
        [0, 0.1],
        [0.78, 0.1],
        [0.9, 0.22],
        [0.98, 0.7],
        [1.04, 0.76],
        [1.04, 0.82],
        [0.98, 0.86],
        [0.9, 0.82],
        [0.84, 0.66],
        [0.74, 0.26],
        [0, 0.24],
      ].map(([x, y]) => new Vector2(x, y)),
      48,
    )
    k.shape(wall, '#ffd3e2', [0, 0, 0], [1, 1, 0.64])
    for (const [x, z] of [
      [-0.6, -0.26],
      [0.6, -0.26],
      [-0.6, 0.3],
      [0.6, 0.3],
    ] as const) {
      k.orb('#f8c860', [x, 0.08, z], [0.11, 0.09, 0.11])
    }
    k.shape(new CylinderGeometry(0.84, 0.84, 0.02, 40), '#a8dcf4', [0, 0.68, 0], [1, 1, 0.64])
    // 靠邊的泡泡，中間留給寵物
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2
      const r = 0.1 + ((i * 7) % 5) * 0.014
      k.orb(i % 4 ? white : '#e6f6ff', [Math.sin(a) * 0.8, 0.72, Math.cos(a) * 0.46], r)
    }
    const metal = '#a9b6c6'
    k.rod(metal, [0.88, 0.96, 0], 0.045, 0.3)
    k.rod(metal, [0.78, 1.1, 0], 0.04, 0.26, [0, 0, HALF])
    k.rod(metal, [0.66, 1.05, 0], 0.036, 0.1)
    k.orb('#f08aa8', [0.88, 1.14, 0.1], 0.05)
    k.orb('#88b8f0', [0.88, 1.14, -0.1], 0.05)
    // 黃色小鳥玩具
    k.orb('#ffd93d', [-0.72, 0.86, 0.2], [0.13, 0.09, 0.1])
    k.orb('#ffd93d', [-0.66, 0.98, 0.22], 0.075)
    k.orb('#ff9a3d', [-0.59, 0.97, 0.25], [0.04, 0.02, 0.03])
    k.orb('#3a2a4a', [-0.63, 1, 0.285], 0.012)
    k.puffs(8, 0.08, (i) => [-0.7 + i * 0.2, 0.86, i % 2 ? 0.34 : -0.3])
  },
  toilet(k) {
    const white = '#fbfdff'
    k.shape(puck(0.3, 0, 0.36, 0.08, 28), '#e8f0f8', [0, 0, 0.02], [1, 1, 1.15])
    const bowl = new LatheGeometry(
      [
        [0, 0.26],
        [0.2, 0.28],
        [0.36, 0.42],
        [0.4, 0.56],
        [0.36, 0.6],
        [0.27, 0.58],
        [0.2, 0.44],
        [0, 0.4],
      ].map(([x, y]) => new Vector2(x, y)),
      32,
    )
    k.shape(bowl, white, [0, 0, 0.1], [1, 1, 1.1])
    k.shape(new CylinderGeometry(0.22, 0.22, 0.02, 24), '#a8dcf4', [0, 0.47, 0.1])
    k.shape(
      new TorusGeometry(0.32, 0.055, 10, 32),
      '#a5e0dc',
      [0, 0.62, 0.1],
      [1, 1.1, 0.7],
      [HALF, 0, 0],
    )
    // 水箱、按鈕、掀起來的蓋子
    k.box(0.82, 0.66, 0.28, 0.09, white, [0, 0.98, -0.3])
    k.box(0.9, 0.1, 0.34, 0.05, '#a5e0dc', [0, 1.34, -0.3])
    k.rod('#a9b6c6', [0, 1.41, -0.3], 0.07, 0.04)
    k.shape(
      new CylinderGeometry(1, 1, 0.05, 32).rotateX(HALF),
      '#c4efec',
      [0, 0.96, -0.12],
      [0.33, 0.36, 1],
      [-0.1, 0, 0],
    )
    k.orb('#ff8fb8', [0, 0.98, -0.085], [0.06, 0.055, 0.015])
  },
  washstand(k) {
    const white = '#fbfdff'
    k.shape(puck(0.3, 0, 0.1, 0.04, 28), '#e4edf6', [0, 0, -0.04])
    k.rod(white, [0, 0.42, -0.04], 0.2, 0.7, undefined, 0.15)
    const basin = new LatheGeometry(
      [
        [0, 0.68],
        [0.24, 0.7],
        [0.5, 0.84],
        [0.6, 0.98],
        [0.6, 1.04],
        [0.55, 1.06],
        [0.48, 1.02],
        [0.36, 0.9],
        [0, 0.86],
      ].map(([x, y]) => new Vector2(x, y)),
      36,
    )
    k.shape(basin, white, [0, 0, 0], [1, 1, 0.62])
    k.shape(new CylinderGeometry(0.46, 0.46, 0.02, 32), '#a8dcf4', [0, 0.97, 0], [1, 1, 0.6])
    const metal = '#a9b6c6'
    k.rod(metal, [0, 1.2, -0.29], 0.04, 0.34)
    k.shape(new TorusGeometry(0.12, 0.036, 10, 20, Math.PI), metal, [0, 1.36, -0.17], undefined, [
      0,
      HALF,
      0,
    ])
    k.rod(metal, [0, 1.32, -0.05], 0.036, 0.09)
    k.orb('#f08aa8', [-0.16, 1.1, -0.28], 0.05)
    k.orb('#88b8f0', [0.16, 1.1, -0.28], 0.05)
    // 洗手的瓶子
    k.rod('#ffb3d1', [0.42, 1.13, -0.12], 0.07, 0.16)
    k.rod('#ffffff', [0.42, 1.25, -0.12], 0.025, 0.09)
    k.box(0.1, 0.03, 0.04, 0.014, '#ffffff', [0.39, 1.3, -0.12])
    k.puffs(6, 0.07, (i) => [-0.28 + i * 0.11, 1.05, i % 2 ? 0.1 : -0.02])
  },
  shower(k) {
    // 後面的格子牆、底盤
    k.box(1.44, 2.72, 0.09, 0.04, '#fbfdff', [0, 1.42, -0.52])
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 3; c++) {
        k.box(0.42, 0.4, 0.03, 0.03, (r + c) % 2 ? '#a5dfe4' : '#c9eef0', [
          (c - 1) * 0.45,
          0.36 + r * 0.43,
          -0.47,
        ])
      }
    }
    k.box(1.44, 0.14, 1.16, 0.06, '#eef5fb', [0, 0.07, 0])
    k.box(1.2, 0.02, 0.9, 0.01, '#cfe6f2', [0, 0.145, 0.02])
    k.rod('#a9b6c6', [0, 0.16, 0.3], 0.07, 0.02)
    const metal = '#a9b6c6'
    k.rod(metal, [0.34, 1.7, -0.42], 0.035, 1.9)
    k.rod(metal, [0.17, 2.62, -0.22], 0.035, 0.54, [HALF, -0.75, 0])
    k.shape(new CylinderGeometry(0.09, 0.28, 0.14, 28), '#c4d0de', [0, 2.56, 0.02])
    k.orb('#f08aa8', [0.34, 1, -0.4], 0.075)
    k.orb('#88b8f0', [0.52, 1, -0.4], 0.075)
    // 左邊拉開的浴簾
    k.rod('#f8c860', [-0.66, 2.74, 0], 0.03, 1.12, [HALF, 0, 0])
    for (let i = 0; i < 5; i++) {
      k.shape(new CapsuleGeometry(0.06, 2.2, 4, 10), i % 2 ? '#ffd3e2' : '#ffb3d1', [
        -0.66,
        1.52,
        -0.42 + i * 0.1,
      ])
    }
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4
      const r = 0.06 + (i % 4) * 0.055
      k.free(
        new CapsuleGeometry(0.014, 0.09, 3, 6),
        new MeshBasicMaterial({ color: '#8fd4f4' }),
        [Math.sin(a) * r, 2.46, 0.02 + Math.cos(a) * r],
        'drop',
        (i * 0.37) % 1,
      )
    }
  },
  towels(k) {
    for (const s of [-1, 1]) {
      k.box(0.12, 0.2, 0.06, 0.03, '#d9a878', [s * 0.6, 1, 0.03])
      k.rod('#d9a878', [s * 0.6, 1, 0.12], 0.035, 0.18, [HALF, 0, 0])
    }
    k.rod('#f0c89a', [0, 1, 0.2], 0.04, 1.3, [0, 0, HALF])
    for (const [x, w, h, c, light] of [
      [-0.27, 0.46, 0.86, '#ff9fc4', '#ffd3e2'],
      [0.28, 0.4, 0.66, '#8fd8d2', '#d2f2ef'],
    ] as const) {
      k.box(w, h, 0.07, 0.035, c, [x, 1.04 - h / 2, 0.26])
      k.box(w, 0.36, 0.06, 0.03, c, [x, 0.88, 0.14])
      k.rod(c, [x, 1.02, 0.2], 0.075, w, [0, 0, HALF])
      k.box(w + 0.01, 0.07, 0.08, 0.02, light, [x, 1.04 - h + 0.16, 0.26])
    }
  },
  cabinet(k) {
    const wood = '#fffaf4'
    k.box(1.16, 1.2, 0.05, 0.02, '#e2f3f6', [0, 0.66, 0.03])
    for (const s of [-1, 1]) {
      k.box(0.06, 1.24, 0.28, 0.02, wood, [s * 0.57, 0.66, 0.14])
      k.box(1.2, 0.07, 0.28, 0.02, wood, [0, 0.66 + s * 0.6, 0.14])
    }
    k.box(1.1, 0.04, 0.22, 0.01, '#d5e8ee', [0, 0.66, 0.13])
    // 裡面：牙刷杯、小罐子、香皂、小瓶子
    k.rod('#88c8f0', [-0.3, 0.8, 0.14], 0.09, 0.22)
    k.rod('#ff8fb8', [-0.34, 0.98, 0.14], 0.018, 0.28, [0, 0, 0.18])
    k.rod('#8fd47a', [-0.25, 0.98, 0.14], 0.018, 0.28, [0, 0, -0.16])
    k.rod('#c8a8f8', [0.1, 0.84, 0.14], 0.07, 0.3)
    k.rod('#ffe07a', [0.33, 0.8, 0.14], 0.08, 0.22)
    k.box(0.28, 0.1, 0.16, 0.05, '#ffc2d9', [-0.24, 0.17, 0.14])
    k.rod('#8fd8d2', [0.24, 0.24, 0.14], 0.09, 0.24)
    // 門是鏡子
    for (const s of [-1, 1]) {
      k.door(s * 0.57, 1.16, '#f8c8a0', [s * -0.58, 0.66, 0.3], s * -1.9, s * 0.5, '#d8f0fc')
    }
  },
  washer(k) {
    const white = '#fbfdff'
    k.box(1.06, 1.3, 0.72, 0.09, white, [0, 0.7, -0.02])
    for (const s of [-1, 1]) k.rod('#a9b6c6', [s * 0.38, 0.04, 0.16], 0.06, 0.08)
    k.box(0.96, 0.24, 0.04, 0.02, '#c9e8f8', [0, 1.18, 0.35])
    k.rod('#ff8fb8', [0.32, 1.18, 0.39], 0.075, 0.06, [HALF, 0, 0])
    k.orb('#f8c860', [0.1, 1.18, 0.38], 0.03)
    k.orb('#8fd47a', [0, 1.18, 0.38], 0.03)
    k.box(0.3, 0.13, 0.03, 0.014, white, [-0.27, 1.18, 0.37])
    // 圓窗：衣服在裡面轉
    k.shape(new TorusGeometry(0.34, 0.06, 12, 40), '#88b8f0', [0, 0.62, 0.36])
    k.rod('#5a78b0', [0, 0.62, 0.34], 0.33, 0.03, [HALF, 0, 0])
    const cloth = ['#ff9fc4', '#ffe07a', '#8fd8d2', '#c8a8f8']
    cloth.forEach((c, i) => {
      const a = i * HALF + 0.5
      const g = new SphereGeometry(1, 14, 10).scale(0.13, 0.1, 0.035)
      g.rotateZ(a).translate(Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0)
      k.free(g, new MeshLambertMaterial({ color: c }), [0, 0.62, 0.38], 'spin')
    })
    k.box(0.05, 0.14, 0.04, 0.02, '#fff4d8', [0.36, 0.62, 0.43])
    // 上面放洗衣籃
    k.shape(new CylinderGeometry(0.3, 0.24, 0.2, 24), '#f0c89a', [-0.14, 1.45, -0.02])
    k.orb('#ff9fc4', [-0.24, 1.56, 0], [0.16, 0.09, 0.14])
    k.orb('#fff3c0', [-0.04, 1.56, -0.02], [0.16, 0.08, 0.15])
    k.puffs(5, 0.07, (i) => [-0.3 + i * 0.15, 1.1, 0.46])
  },
  stereo(k) {
    // 中間的主機
    k.box(0.56, 0.56, 0.44, 0.08, '#8fd8d2', [0, 0.34, 0])
    k.box(0.44, 0.17, 0.03, 0.02, '#3f3a5c', [0, 0.46, 0.22])
    for (let i = 0; i < 5; i++) {
      const h = [0.05, 0.1, 0.07, 0.11, 0.06][i]!
      k.box(0.045, h, 0.02, 0.008, ['#ffe07a', '#ff9fc4', '#8ff0c0'][i % 3]!, [
        -0.14 + i * 0.07,
        0.39 + h / 2,
        0.24,
      ])
    }
    k.rod('#ff8fb8', [-0.14, 0.24, 0.24], 0.06, 0.06, [HALF, 0, 0])
    k.rod('#ffe07a', [0.02, 0.24, 0.24], 0.04, 0.05, [HALF, 0, 0])
    k.rod('#ffffff', [0.14, 0.24, 0.24], 0.04, 0.05, [HALF, 0, 0])
    // 上面放唱盤
    k.box(0.52, 0.07, 0.42, 0.03, '#fffaf4', [0, 0.65, 0])
    k.rod('#4a4468', [0, 0.7, 0], 0.19, 0.03)
    k.rod('#ff9fc4', [0, 0.72, 0], 0.07, 0.02)
    // 左右兩個大喇叭
    for (const s of [-1, 1]) {
      k.box(0.44, 1.06, 0.48, 0.1, '#b99af0', [s * 0.5, 0.59, 0])
      k.box(0.36, 0.96, 0.03, 0.07, '#d9c6fa', [s * 0.5, 0.59, 0.235])
      for (const z of [-0.14, 0.14]) k.rod('#7a5fb8', [s * 0.5, 0.03, z], 0.05, 0.06)
      for (const [y, r] of [
        [0.4, 0.155],
        [0.85, 0.095],
      ] as const) {
        k.shape(new TorusGeometry(r, 0.022, 10, 32), '#fffaf4', [s * 0.5, y, 0.26])
        const cone = new CylinderGeometry(r * 0.9, r * 0.9, 0.04, 28).rotateX(HALF)
        k.free(cone, new MeshLambertMaterial({ color: '#4a4468' }), [s * 0.5, y, 0.255], 'beat', y)
        const cap = new SphereGeometry(r * 0.38, 16, 10).scale(1, 1, 0.5)
        k.free(cap, new MeshLambertMaterial({ color: '#ff9fc4' }), [s * 0.5, y, 0.28], 'beat', y)
      }
    }
    // 飄起來的音符
    const notes = ['#ff7fb0', '#ffb82e', '#4fc4bb', '#8f6fe0', '#ff8f5a', '#5aa8f0']
    notes.forEach((color, i) => {
      const home: Triple = [-0.6 + i * 0.24, 1.02, i % 2 ? 0.16 : 0]
      const ink = () => new MeshBasicMaterial({ color, transparent: true, depthWrite: false })
      const head = new SphereGeometry(0.06, 12, 8).scale(1.2, 0.85, 0.6)
      const stem = new RoundedBoxGeometry(0.022, 0.2, 0.022, 2, 0.01).translate(0.058, 0.1, 0)
      const flag = new RoundedBoxGeometry(0.09, 0.035, 0.022, 2, 0.01)
      flag.rotateZ(-0.5).translate(0.095, 0.185, 0)
      for (const g of [head, stem, flag]) k.free(g, ink(), home, 'steam', i / notes.length)
    })
  },
}

/** 做一件家具；用完要 dispose */
export function buildFurniture(art: FurnitureArtId, paint: MeshLambertMaterial, look = ''): Piece {
  const k = new Kit()
  ART[art](k, look)
  const group = new Group()
  const body = k.build(paint)
  // 魔王娃娃照大一點的尺寸捏，縮小成跟熊熊差不多
  if (art.startsWith('boss-')) body.scale.setScalar(0.78)
  body.castShadow = body.receiveShadow = true
  group.add(body)
  for (const g of k.glows) {
    const m = new Mesh(g.geo, g.glow.material)
    m.position.set(...g.pos)
    group.add(m)
  }
  for (const l of k.loose) group.add(l.mesh)
  k.close()
  return {
    group,
    glows: k.glows.map((g) => g.glow),
    loose: k.loose,
    dispose() {
      group.removeFromParent()
      group.traverse((o: Object3D) => {
        if (o instanceof Mesh) o.geometry.dispose()
      })
      k.glows.forEach((g) => g.glow.material.dispose())
      k.loose.forEach((l) => l.mesh.material.dispose())
    },
  }
}
