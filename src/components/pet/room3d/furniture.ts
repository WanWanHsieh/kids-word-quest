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
  /** door：繞著門軸（原點）打開，phase 是轉幾度（弧度）；lid：往後掀；ball：跳出來的球 */
  kind: 'steam' | 'pen' | 'cloud' | 'door' | 'lid' | 'ball'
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
function slab(points: readonly [number, number][], depth: number): BufferGeometry {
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

const ART: Record<FurnitureArtId, (k: Kit) => void> = {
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
}

/** 做一件家具；用完要 dispose */
export function buildFurniture(art: FurnitureArtId, paint: MeshLambertMaterial): Piece {
  const k = new Kit()
  ART[art](k)
  const group = new Group()
  const body = k.build(paint)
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
