import {
  CapsuleGeometry,
  ConeGeometry,
  LatheGeometry,
  Mesh,
  MeshLambertMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
} from 'three'
import { Builder, puck, type Triple } from '@/components/three/builder'
import { ROOM_D, ROOM_W } from '@/lib/room3d'
import type { Kit } from './furniture'

/*
 * 3D 花園：花圃、6 種植物、魚池、4 種魚、籬笆（平面版在 components/pet/garden）。
 * look 是現在的樣子，見 lib/garden.ts 的 gardenSpots。
 */
/** 泥土表面的高度 */
const SOIL = 0.2

export function soil(k: Kit): void {
  k.box(1.18, 0.24, 0.92, 0.1, '#d8a878', [0, 0.12, 0])
  k.orb('#8a5a48', [0, SOIL, 0], [0.5, 0.07, 0.37])
  for (const [x, z] of [
    [-0.24, 0.05],
    [0.02, 0.14],
    [0.25, -0.02],
  ] as const) {
    k.orb('#74483a', [x, SOIL + 0.055, z], [0.09, 0.022, 0.05])
  }
}

/** 一片葉子：從 at 往 turn 的方向伸出去，lean 越大越躺平 */
function leaf(k: Kit, color: string, at: Triple, len: number, lean: number, turn: number): void {
  const out = Math.sin(lean) * len
  k.orb(
    color,
    [at[0] + Math.sin(turn) * out, at[1] + Math.cos(lean) * len, at[2] + Math.cos(turn) * out],
    [len * 0.42, len, 0.025],
    [lean, turn, 0],
  )
}
const LEAF = ['#7cc46a', '#8fd47a', '#6ab45a'] as const
const HALF = Math.PI / 2

const GROWN: Record<string, (k: Kit) => void> = {
  tulip(k) {
    for (const [x, z, h, c, d] of [
      [-0.27, 0.1, 0.62, '#ffb7d2', '#ff9cc0'],
      [0.27, 0.08, 0.68, '#ffd95a', '#ffc53a'],
      [0, -0.06, 0.9, '#ff7fae', '#f0609a'],
    ] as const) {
      k.rod('#6ab45a', [x, SOIL + h / 2, z], 0.028, h)
      const y = SOIL + h
      k.orb(d, [x, y + 0.08, z], [0.13, 0.15, 0.13])
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2
        k.orb(
          i % 2 ? c : d,
          [x + Math.sin(a) * 0.085, y + 0.13, z + Math.cos(a) * 0.085],
          [0.075, 0.16, 0.04],
          [0.12, a, 0],
        )
      }
      leaf(k, LEAF[0], [x, SOIL, z], 0.2, 0.5, x < 0 ? -1.2 : 1.2)
    }
  },
  sunflower(k) {
    k.rod('#6ab45a', [0, SOIL + 0.4, -0.05], 0.04, 0.8)
    leaf(k, LEAF[0], [0, 0.4, 0], 0.2, 1.05, -1.2)
    leaf(k, LEAF[1], [0, 0.52, 0], 0.2, 1.05, 1.2)
    const y = 1.08
    for (let ring = 0; ring < 2; ring++) {
      for (let i = 0; i < 12; i++) {
        const a = ((i + ring / 2) / 12) * Math.PI * 2
        k.orb(
          ring ? '#ffd95a' : '#ffc02a',
          [Math.sin(a) * 0.25, y + Math.cos(a) * 0.25, 0.02 + ring * 0.025],
          [0.062, 0.13, 0.025],
          [0, 0, -a],
        )
      }
    }
    k.orb('#8a5a3c', [0, y, 0.06], [0.185, 0.185, 0.07])
    k.orb('#a8704a', [0, y, 0.09], [0.12, 0.12, 0.055])
    for (const s of [-1, 1]) k.orb('#3a2a4a', [s * 0.065, y + 0.025, 0.137], 0.02)
    k.shape(
      new TorusGeometry(0.04, 0.009, 6, 12, Math.PI),
      '#3a2a4a',
      [0, y - 0.025, 0.143],
      undefined,
      [0, 0, Math.PI],
    )
  },
  rose(k) {
    k.orb(LEAF[2], [-0.22, 0.42, 0], [0.24, 0.24, 0.22])
    k.orb(LEAF[2], [0.22, 0.42, 0], [0.24, 0.24, 0.22])
    k.orb(LEAF[0], [0, 0.6, -0.04], [0.3, 0.3, 0.26])
    k.orb(LEAF[1], [0, 0.38, 0.1], [0.24, 0.2, 0.2])
    for (const [x, y, z, r] of [
      [0, 0.88, 0.08, 0.14],
      [-0.28, 0.62, 0.16, 0.12],
      [0.28, 0.64, 0.16, 0.12],
      [0.02, 0.5, 0.3, 0.12],
    ] as const) {
      k.orb('#e0486c', [x, y, z], [r, r, r * 0.8])
      k.shape(new TorusGeometry(r * 0.62, r * 0.26, 8, 18), '#f2688a', [x, y, z + r * 0.5])
      k.shape(new TorusGeometry(r * 0.28, r * 0.17, 8, 14), '#ff8fa8', [x, y, z + r * 0.76])
    }
  },
  strawberry(k) {
    for (let i = 0; i < 9; i++) {
      leaf(k, LEAF[i % 3]!, [0, SOIL, -0.03], i % 2 ? 0.24 : 0.2, i % 2 ? 0.45 : 0.95, i * 0.7)
    }
    for (const [x, y, z] of [
      [-0.34, 0.36, 0.2],
      [0.34, 0.36, 0.2],
      [0, 0.34, 0.34],
      [-0.17, 0.6, 0.12],
      [0.19, 0.62, 0.1],
    ] as const) {
      const pts = [
        [0, -0.14],
        [0.05, -0.11],
        [0.1, -0.02],
        [0.115, 0.05],
        [0.08, 0.1],
        [0, 0.115],
      ].map(([a, b]) => new Vector2(a, b))
      k.shape(new LatheGeometry(pts, 18), '#f2485e', [x, y, z])
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2
        k.orb(
          '#5aa84c',
          [x + Math.sin(a) * 0.06, y + 0.11, z + Math.cos(a) * 0.06],
          [0.032, 0.014, 0.055],
          [0, a, 0],
        )
      }
      for (const [a, b] of [
        [-0.05, 0.03],
        [0.05, 0.03],
        [0, -0.04],
      ] as const) {
        k.orb('#ffe9a0', [x + a, y + b, z + 0.1], [0.012, 0.016, 0.01])
      }
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      k.orb('#ffffff', [Math.sin(a) * 0.07, 0.8 + Math.cos(a) * 0.07, 0.03], [0.05, 0.05, 0.022])
    }
    k.orb('#ffd95a', [0, 0.8, 0.05], [0.04, 0.04, 0.025])
  },
  tomato(k) {
    k.rod('#c99b72', [0, SOIL + 0.5, -0.06], 0.03, 1)
    k.orb(LEAF[0], [0, 0.95, -0.02], [0.22, 0.2, 0.2])
    k.orb(LEAF[2], [-0.2, 0.66, -0.02], [0.22, 0.2, 0.2])
    k.orb(LEAF[2], [0.2, 0.66, -0.02], [0.22, 0.2, 0.2])
    k.orb(LEAF[1], [0, 0.44, 0], [0.3, 0.24, 0.25])
    for (const [x, y, z, r] of [
      [-0.05, 0.92, 0.18, 0.12],
      [-0.28, 0.58, 0.18, 0.13],
      [0.27, 0.62, 0.18, 0.13],
      [0.02, 0.42, 0.26, 0.14],
    ] as const) {
      k.orb('#f0503c', [x, y, z], [r, r * 0.9, r])
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2
        k.orb(
          '#4f9c44',
          [x + Math.sin(a) * r * 0.4, y + r * 0.84, z + Math.cos(a) * r * 0.4],
          [0.02, 0.012, r * 0.36],
          [0, a, 0],
        )
      }
    }
  },
  pumpkin(k) {
    const y = SOIL + 0.29
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2
      k.orb(
        i % 2 ? '#f8963a' : '#ffae56',
        [Math.sin(a) * 0.2, y, Math.cos(a) * 0.17],
        [0.16, 0.3, 0.2],
        [0, a, 0],
      )
    }
    k.rod('#5aa84c', [0.02, y + 0.33, 0], 0.055, 0.2, [0, 0, -0.25], 0.035)
    leaf(k, LEAF[0], [-0.28, SOIL, -0.1], 0.22, 0.6, -1.1)
    leaf(k, LEAF[2], [0.28, SOIL, -0.1], 0.22, 0.6, 1.1)
    for (const s of [-1, 1]) k.orb('#3a2a4a', [s * 0.09, y + 0.05, 0.365], [0.028, 0.034, 0.02])
    k.shape(
      new TorusGeometry(0.055, 0.012, 6, 14, Math.PI),
      '#3a2a4a',
      [0, y - 0.03, 0.375],
      undefined,
      [0, 0, Math.PI],
    )
  },
}
const BUD: Record<string, string> = {
  tulip: '#ff8fb8',
  sunflower: '#ffcf3a',
  rose: '#f0587a',
  strawberry: '#ffffff',
  tomato: '#ffe070',
  pumpkin: '#ffb04a',
}

const paint = (color: string): MeshLambertMaterial => new MeshLambertMaterial({ color })
/** 水滴：上面尖、下面圓 */
function dropShape(r: number): BufferGeometry {
  const pts = [new Vector2(0, -r)]
  for (let i = 1; i <= 8; i++) {
    const a = -HALF + (i / 8) * (Math.PI * 0.72)
    pts.push(new Vector2(Math.cos(a) * r, Math.sin(a) * r))
  }
  pts.push(new Vector2(0, r * 2))
  return new LatheGeometry(pts, 18)
}

export function plot(k: Kit, look: string): void {
  soil(k)
  const [seed = '', water = '0', dry] = look.split(' ')
  const stage = Number(water)
  if (stage <= 0) {
    for (const [x, z] of [
      [-0.2, 0.02],
      [0.03, 0.1],
      [0.24, -0.02],
    ] as const) {
      k.orb('#fbe8c0', [x, SOIL + 0.1, z], [0.055, 0.045, 0.045])
    }
  } else if (stage === 1) {
    k.rod('#6ab45a', [0, SOIL + 0.14, 0], 0.03, 0.24)
    leaf(k, LEAF[1], [0, SOIL + 0.22, 0], 0.15, 0.85, -HALF)
    leaf(k, LEAF[0], [0, SOIL + 0.22, 0], 0.15, 0.85, HALF)
  } else if (stage === 2 || !GROWN[seed]) {
    k.rod('#6ab45a', [0, SOIL + 0.28, 0], 0.035, 0.56)
    for (const [y, len, turn, i] of [
      [0.04, 0.22, -HALF, 0],
      [0.04, 0.22, HALF, 1],
      [0.26, 0.17, -1.1, 1],
      [0.26, 0.17, 1.1, 2],
    ] as const) {
      leaf(k, LEAF[i], [0, SOIL + y, 0], len, 0.9, turn)
    }
    k.orb(BUD[seed] ?? '#ff8fb8', [0, 0.86, 0], [0.11, 0.15, 0.11])
    k.orb('#6ab45a', [0, 0.78, 0], [0.118, 0.09, 0.118])
  } else GROWN[seed](k)
  // 今天還沒澆水：旁邊飄一顆水滴
  if (dry) k.free(dropShape(0.13), paint('#5ab8f0'), [0.42, stage < 2 ? 0.7 : 1.02, 0.2], 'bob')
  for (let i = 0; i < 9; i++) {
    const at: Triple = [-0.36 + (i % 5) * 0.18, 1.35, -0.12 + (i % 3) * 0.14]
    k.free(dropShape(0.032), paint('#5ab8f0'), at, 'drop', (i * 0.37) % 1)
  }
}

/** 一條魚，頭朝 +x */
function fish(id: string): Mesh<BufferGeometry, MeshLambertMaterial> {
  const b = new Builder()
  const ball = new SphereGeometry(1, 18, 12)
  const orb = (c: string, pos: Triple, r: Triple, rot?: Triple) => b.add(ball, c, pos, r, rot)
  let tail = '#ffb04a'
  /** 眼睛的位置：往前、往上、往旁邊 */
  let eye: Triple = [0.2, 0.07, 0.115]
  if (id === 'goldfish') {
    orb('#ff8a3c', [0, 0, 0], [0.29, 0.2, 0.17])
    orb('#ffd9a0', [0.03, -0.07, 0], [0.2, 0.13, 0.145])
    orb(tail, [0.02, 0.19, 0], [0.13, 0.1, 0.025], [0, 0, 0.3])
  } else if (id === 'koi') {
    tail = '#ff7a5a'
    orb('#fffaf4', [0, 0, 0], [0.36, 0.17, 0.17])
    orb('#f4583c', [-0.12, 0.05, 0], [0.13, 0.135, 0.165])
    orb('#f4583c', [0.18, 0.08, 0], [0.09, 0.09, 0.12])
    orb('#ffe4dc', [-0.02, 0.18, 0], [0.13, 0.06, 0.022])
    eye = [0.27, 0.05, 0.1]
  } else if (id === 'catfish') {
    tail = '#6f86b8'
    orb('#88a0d0', [-0.05, 0, 0], [0.34, 0.15, 0.16])
    orb('#88a0d0', [0.18, 0, 0], [0.18, 0.165, 0.2])
    orb('#dfe8fa', [0.12, -0.07, 0], [0.22, 0.1, 0.16])
    orb(tail, [-0.02, 0.17, 0], [0.09, 0.09, 0.022])
    const hair = new CapsuleGeometry(0.012, 0.2, 3, 6)
    for (const s of [-1, 1]) {
      b.add(hair, '#5a6fa0', [0.36, 0.06, s * 0.15], undefined, [s * 0.7, 0, -0.7])
      b.add(hair, '#5a6fa0', [0.34, -0.05, s * 0.18], undefined, [s * 1.2, 0, -1.2])
    }
    hair.dispose()
    eye = [0.26, 0.08, 0.14]
  } else {
    tail = '#ffc53a'
    orb('#ffe27a', [0, 0.03, 0], [0.26, 0.25, 0.11])
    orb(tail, [-0.08, 0.28, 0], [0.09, 0.17, 0.022], [0, 0, 0.6])
    orb(tail, [-0.08, -0.2, 0], [0.09, 0.15, 0.022], [0, 0, -0.6])
    orb('#7a6ad0', [-0.08, 0.03, 0], [0.035, 0.243, 0.112])
    orb('#7a6ad0', [0.07, 0.03, 0], [0.03, 0.246, 0.113])
    eye = [0.17, 0.08, 0.075]
  }
  for (const s of [-1, 1]) orb(tail, [-0.36, s * 0.07, 0], [0.14, 0.075, 0.025], [0, 0, -s * 0.55])
  for (const s of [-1, 1]) {
    orb('#3a2a4a', [eye[0], eye[1], s * eye[2]], [0.034, 0.038, 0.026])
    orb('#ffffff', [eye[0] + 0.012, eye[1] + 0.014, s * (eye[2] + 0.02)], [0.011, 0.012, 0.009])
  }
  const mesh = b.build(new MeshLambertMaterial({ vertexColors: true }))
  ball.dispose()
  mesh.geometry.scale(1.15, 1.15, 1.15)
  return mesh as Mesh<BufferGeometry, MeshLambertMaterial>
}

export function pond(k: Kit, look: string): void {
  // 池子是橢圓的：左右長、前後短
  const flat: Triple = [1.5, 1, 1]
  k.shape(puck(1.1, 0, 0.12, 0.05, 48), '#e9dccb', [0, 0, 0], flat)
  k.shape(puck(0.97, 0.1, 0.135, 0.01, 48), '#4fb8dc', [0, 0, 0], flat)
  k.shape(puck(0.92, 0.12, 0.145, 0.01, 48), '#7fd4f0', [0, 0, 0.02], flat)
  const stones = ['#c8bcd8', '#d8cee4', '#e4dcec'] as const
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2
    const r = 0.13 + ((i * 7) % 5) * 0.012
    k.orb(
      stones[i % 3]!,
      [Math.sin(a) * 1.53, 0.12, Math.cos(a) * 1.02],
      [r * 1.25, r * 0.85, r],
      [0, a, 0],
    )
  }
  // 荷葉、荷花、水草
  for (const [x, z, r, c] of [
    [-0.75, -0.42, 0.24, LEAF[0]],
    [-0.38, -0.62, 0.17, LEAF[1]],
    [0.95, 0.36, 0.22, LEAF[2]],
  ] as const) {
    k.shape(puck(r, 0.14, 0.17, 0.012, 24), c, [x, 0, z])
  }
  for (let i = 0; i < 12; i++) {
    const inner = i >= 7
    const a = (i / (inner ? 5 : 7)) * Math.PI * 2
    const lean = inner ? 0.35 : 0.95
    const len = inner ? 0.12 : 0.13
    const out = Math.sin(lean) * len
    k.orb(
      inner ? '#ff9cc0' : '#ffc4da',
      [-0.75 + Math.sin(a) * out, 0.2 + Math.cos(lean) * len, -0.42 + Math.cos(a) * out],
      [0.055, len, 0.025],
      [lean, a, 0],
    )
  }
  k.orb('#ffd95a', [-0.75, 0.27, -0.42], 0.04)
  for (const [x, z, h] of [
    [1.2, -0.45, 0.62],
    [1.32, -0.34, 0.46],
    [1.06, -0.56, 0.5],
  ] as const) {
    k.rod('#6ab45a', [x, 0.12 + h / 2, z], 0.018, h)
    k.shape(new CapsuleGeometry(0.045, 0.14, 4, 10), '#a8704a', [x, 0.12 + h, z])
  }
  // 魚：平均分在同一圈上慢慢游，才不會疊在一起；有人餵就跳起來
  look
    .split(' ')
    .filter(Boolean)
    .forEach((id, i) => {
      const m = fish(id)
      k.loose.push({ mesh: m, kind: 'swim', home: [0.96, 0.24, 0.52], phase: 0.6 + i * HALF })
    })
  for (let i = 0; i < 12; i++) {
    const at: Triple = [-0.8 + (i % 6) * 0.32, 1.25, -0.35 + ((i * 5) % 4) * 0.22]
    k.free(new SphereGeometry(0.035, 8, 6), paint('#c98a4a'), at, 'drop', (i * 0.29) % 1)
  }
}

/** 花園三面的白籬笆 */
export function fence(): Mesh {
  const b = new Builder()
  const post = new CapsuleGeometry(0.075, 0.72, 4, 8)
  const tip = new ConeGeometry(0.09, 0.16, 8)
  const rail = new CapsuleGeometry(0.04, 1, 4, 8)
  const white = '#fffaf0'
  const gap = 0.4
  const deep = ROOM_D + 4
  const line = (len: number, at: (t: number) => Triple, turn: number) => {
    for (let i = 0; i <= Math.floor(len / gap); i++) {
      const [x, , z] = at(i * gap - len / 2)
      b.add(post, white, [x, 0.43, z], [1, 1, 0.55], [0, turn, 0])
      b.add(tip, white, [x, 0.9, z], [1, 1, 0.55], [0, turn, 0])
    }
    const [x, , z] = at(0)
    for (const y of [0.3, 0.64]) b.add(rail, '#f0e6da', [x, y, z], [1, len, 1], [0, turn, HALF])
  }
  line(ROOM_W - 0.1, (t) => [t, 0, -ROOM_D / 2 + 0.1], 0)
  for (const s of [-1, 1]) {
    line(deep, (t) => [s * (ROOM_W / 2 - 0.08), 0, t + 2], HALF)
  }
  for (const g of [post, tip, rail]) g.dispose()
  const m = b.build(new MeshLambertMaterial({ vertexColors: true }))
  m.castShadow = m.receiveShadow = true
  return m
}
