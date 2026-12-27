import {
  ConeGeometry,
  CylinderGeometry,
  LatheGeometry,
  MeshBasicMaterial,
  MeshLambertMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { puck, starGeometry, type Triple } from '@/components/three/builder'
import { SWING_LEN } from '@/lib/room3d'
import { slab, type Kit } from './furniture'

/*
 * 遊樂場、睡覺和點心攤的立體家具（furniture.ts 的 ART 會用）：溜滑梯、鞦韆、彈跳床、壁爐、雙層床、
 * 月亮燈、畫架、地球儀、籃球架、爆米花機、冰淇淋攤、扭蛋機。
 */
const HALF = Math.PI / 2
type Draw = (k: Kit) => void

const slide: Draw = (k) => {
  for (const x of [-1.12, -0.42]) {
    for (const z of [-0.46, 0.3]) k.rod('#6898e0', [x, 0.95, z], 0.05, 1.9)
  }
  k.box(0.82, 0.1, 0.88, 0.04, '#88b8f0', [-0.77, 0.96, -0.08])
  for (let i = 0; i < 4; i++) {
    k.rod('#ffd45c', [-0.77, 0.18 + i * 0.22, 0.3], 0.042, 0.7, [0, 0, HALF])
  }
  k.shape(
    new ConeGeometry(0.66, 0.52, 4).rotateY(Math.PI / 4),
    '#7ccc7a',
    [-0.77, 2.12, -0.08],
    [1, 1, 1.1],
  )
  k.orb('#ffd45c', [-0.77, 2.4, -0.08], 0.07)
  // 斜斜的滑道和兩邊的扶手
  const lean = -0.546
  k.box(1.62, 0.08, 0.68, 0.035, '#ff9fc4', [0.33, 0.62, 0.02], [0, 0, lean])
  k.box(0.36, 0.08, 0.68, 0.035, '#ff9fc4', [1.1, 0.19, 0.02])
  for (const s of [-1, 1]) {
    k.box(1.66, 0.17, 0.08, 0.04, '#ff7fb0', [0.35, 0.67, 0.02 + s * 0.36], [0, 0, lean])
    k.box(0.38, 0.15, 0.08, 0.04, '#ff7fb0', [1.1, 0.24, 0.02 + s * 0.36])
    k.rod('#6898e0', [0.6, 0.22, 0.02 + s * 0.24], 0.04, 0.44)
    k.rod('#6898e0', [1.16, 0.08, 0.02 + s * 0.24], 0.04, 0.16)
  }
}

const swing: Draw = (k) => {
  const top = 2.45
  k.rod('#7ccc7a', [0, top, 0], 0.075, 2.05, [0, 0, HALF])
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) {
      k.rod('#6ab45a', [s * 0.98, top / 2, z * 0.27], 0.055, 2.5, [-z * 0.215, 0, 0])
    }
    k.rod('#8fd47a', [s * 0.98, 0.95, 0], 0.035, 0.66, [HALF, 0, 0])
    k.orb('#ffd45c', [s * 1.04, top, 0], 0.1)
  }
  // 繩子和座板：繞著上面的橫桿盪
  const hang = (g: BufferGeometry, color: string) =>
    k.free(g, new MeshLambertMaterial({ color }), [0, top, 0], 'sway')
  for (const s of [-1, 1]) {
    hang(
      new CylinderGeometry(0.022, 0.022, SWING_LEN, 8).translate(s * 0.6, -SWING_LEN / 2, 0),
      '#f0c89a',
    )
  }
  hang(new RoundedBoxGeometry(1.34, 0.09, 0.44, 3, 0.04).translate(0, -SWING_LEN, 0), '#f0a848')
}

const trampoline: Draw = (k) => {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5
    k.rod('#8a94b0', [Math.cos(a) * 0.86, 0.22, Math.sin(a) * 0.68], 0.04, 0.44)
  }
  k.shape(new CylinderGeometry(0.98, 0.98, 0.16, 44, 1, true), '#6898e0', [0, 0.38, 0], [1, 1, 0.8])
  k.shape(
    new TorusGeometry(0.88, 0.11, 12, 48),
    '#88b8f0',
    [0, 0.47, 0],
    [1, 0.8, 0.6],
    [HALF, 0, 0],
  )
  const mat = (g: BufferGeometry, color: string) =>
    k.free(g, new MeshLambertMaterial({ color }), [0, 0.47, 0], 'dip')
  mat(new CylinderGeometry(0.82, 0.82, 0.03, 40).scale(1, 1, 0.8), '#5a5488')
  mat(starGeometry().scale(0.34, 0.34, 0.03).rotateX(-HALF).translate(0, 0.02, 0.1), '#ffe07a')
}

const flame = (r: number, h: number): BufferGeometry =>
  new LatheGeometry(
    [
      [0, 0],
      [0.7, 0.06],
      [1, 0.26],
      [0.8, 0.5],
      [0.38, 0.76],
      [0, 1],
    ].map(([x, y]) => new Vector2(x! * r, y! * h)),
    16,
  )

const fireplace: Draw = (k) => {
  k.box(1.6, 1.5, 0.6, 0.06, '#d97f6c', [0, 0.77, -0.12])
  // 磚塊：開口上面兩排、左右兩邊
  for (let row = 0; row < 6; row++) {
    const y = 0.26 + row * 0.22
    const xs = row > 3 ? [-0.6, -0.2, 0.2, 0.6] : [-0.65, 0.65]
    xs.forEach((x, i) => {
      const shift = row > 3 && row % 2 ? 0.05 : 0
      k.box(row > 3 ? 0.32 : 0.2, 0.14, 0.04, 0.02, (row + i) % 2 ? '#ea9a88' : '#e58d7a', [
        x + shift * (x > 0 ? -1 : 1),
        y,
        0.185,
      ])
    })
  }
  // 拱形的開口
  k.rod('#f4dcc0', [0, 0.62, 0.17], 0.5, 0.08, [HALF, 0, 0])
  k.box(1, 0.56, 0.08, 0.02, '#f4dcc0', [0, 0.34, 0.17])
  k.rod('#4a3040', [0, 0.62, 0.19], 0.42, 0.08, [HALF, 0, 0])
  k.box(0.84, 0.56, 0.08, 0.01, '#4a3040', [0, 0.34, 0.19])
  k.box(1.76, 0.1, 0.92, 0.04, '#c9a690', [0, 0.05, 0])
  k.rod('#a8705a', [0, 0.17, 0.32], 0.06, 0.62, [0, 0.25, HALF])
  k.rod('#8a5a48', [0, 0.17, 0.32], 0.06, 0.62, [0, -0.25, HALF])
  for (const [x, z, r, h, c] of [
    [-0.16, 0.3, 0.14, 0.42, '#ff8038'],
    [0.17, 0.3, 0.13, 0.36, '#ff8038'],
    [0, 0.31, 0.19, 0.6, '#ff9a40'],
    [0, 0.4, 0.12, 0.36, '#ffd84c'],
  ] as const) {
    k.free(flame(r, h), new MeshBasicMaterial({ color: c }), [x, 0.17, z], 'flame', x * 9 + z * 7)
  }
  k.box(1.78, 0.12, 0.74, 0.045, '#a8705a', [0, 1.55, -0.08])
  for (const s of [-1, 1]) {
    k.rod('#fff8ec', [s * 0.62, 1.7, -0.04], 0.05, 0.18)
    k.shine(flame(0.032, 0.09), '#ffc83c', [s * 0.62, 1.8, -0.04], 'bulb', s)
  }
  k.box(0.4, 0.3, 0.05, 0.02, '#f8c890', [0, 1.75, -0.12], [-0.12, 0, 0])
  k.box(0.31, 0.21, 0.03, 0.01, '#b8eefc', [0, 1.75, -0.092], [-0.12, 0, 0])
  k.orb('#ff8fb8', [0, 1.75, -0.075], [0.06, 0.055, 0.012])
}

const bunk: Draw = (k) => {
  const wood = '#d9a46c'
  for (const x of [-1.2, 1.2]) {
    for (const z of [-0.62, 0.62]) {
      k.rod(wood, [x, 1.13, z], 0.07, 2.26)
      k.orb('#f0c89a', [x, 2.27, z], 0.085)
    }
    for (const y of [0.55, 0.8, 1.86, 2.06]) k.rod('#e8bd88', [x, y, 0], 0.04, 1.24, [HALF, 0, 0])
  }
  const bed = (y: number, blanket: string, hem: string) => {
    k.box(2.44, 0.14, 1.34, 0.05, wood, [0, y, 0])
    k.box(2.26, 0.2, 1.22, 0.09, '#fff8f0', [0, y + 0.15, 0])
    k.box(0.46, 0.17, 0.86, 0.08, '#ffffff', [-0.82, y + 0.3, 0], [0, 0, 0.12])
    k.box(1.56, 0.24, 1.32, 0.1, blanket, [0.36, y + 0.18, 0])
    k.box(0.2, 0.15, 1.34, 0.07, hem, [-0.38, y + 0.25, 0])
  }
  bed(0.32, '#88b8f0', '#d3e6fc')
  bed(1.62, '#f8b8d8', '#ffe3f0')
  // 上鋪的欄杆
  k.rod('#e8bd88', [-0.35, 2.06, 0.62], 0.04, 1.6, [0, 0, HALF])
  k.rod('#e8bd88', [0, 2.06, -0.62], 0.04, 2.4, [0, 0, HALF])
  for (const x of [-0.75, -0.3, 0.15, 0.45]) k.rod('#e8bd88', [x, 1.9, 0.62], 0.032, 0.32)
  // 梯子
  for (const x of [0.62, 1.02]) k.rod('#ffd45c', [x, 1.02, 0.76], 0.042, 2.06, [-0.06, 0, 0])
  for (let i = 0; i < 6; i++) {
    k.rod('#f8c23c', [0.82, 0.26 + i * 0.3, 0.8 - i * 0.018], 0.034, 0.4, [0, 0, HALF])
  }
}

const moonlamp: Draw = (k) => {
  k.shape(puck(0.27, 0, 0.12, 0.05, 28), '#c08a6c', [0, 0, 0])
  k.rod('#a8705a', [0, 0.22, 0], 0.035, 0.24)
  // 彎彎的月亮：外圈一大段弧、裡面挖掉一個圓
  const R = 0.44
  const pts: [number, number][] = []
  for (let i = 0; i <= 28; i++) {
    const a = 0.87 + (i / 28) * (Math.PI * 2 - 1.74)
    pts.push([Math.cos(a) * R, Math.sin(a) * R])
  }
  const [ex, ey] = [Math.cos(0.87) * R, Math.sin(0.87) * R]
  const cx = 0.32
  const r = Math.hypot(ex - cx, ey)
  const from = Math.atan2(-ey, ex - cx) + Math.PI * 2
  const to = Math.atan2(ey, ex - cx)
  for (let i = 1; i < 18; i++) {
    const a = from + (i / 18) * (to - from)
    pts.push([cx + Math.cos(a) * r, Math.sin(a) * r])
  }
  k.shine(slab(pts, 0.12), '#ffdf6b', [0.04, 0.76, -0.06], 'star')
  const ink = '#8a5a48'
  const arc = (x: number, y: number, size: number) =>
    k.shape(new TorusGeometry(size, 0.011, 6, 14, 2.2), ink, [x, y, 0.09], undefined, [
      0,
      0,
      Math.PI + 0.47,
    ])
  arc(-0.27, 0.82, 0.045)
  arc(-0.12, 0.8, 0.045)
  arc(-0.2, 0.68, 0.04)
  k.orb('#ffab8f', [-0.31, 0.72, 0.085], [0.04, 0.03, 0.012])
  k.orb('#ffab8f', [-0.08, 0.7, 0.085], [0.04, 0.03, 0.012])
  k.shine(starGeometry().scale(0.1, 0.1, 0.08), '#fff3b0', [0.25, 0.9, 0], 'bulb', 0)
  k.shine(starGeometry().scale(0.07, 0.07, 0.07), '#fff3b0', [0.33, 0.66, 0.04], 'bulb', 2)
}

const easel: Draw = (k) => {
  const wood = '#c08a5c'
  for (const s of [-1, 1]) k.rod(wood, [s * 0.32, 0.8, 0.12], 0.036, 1.62, [-0.1, 0, s * 0.12])
  k.rod(wood, [0, 0.78, -0.18], 0.036, 1.62, [0.2, 0, 0])
  k.box(0.08, 0.3, 0.06, 0.02, wood, [0, 1.68, 0])
  const tilt: Triple = [-0.1, 0, 0]
  k.box(1.06, 0.84, 0.05, 0.02, '#f0dcc0', [0, 1.13, 0.13], tilt)
  k.box(0.96, 0.74, 0.03, 0.01, '#d8f2fc', [0, 1.13, 0.155], tilt)
  k.shape(
    new CylinderGeometry(0.1, 0.1, 0.02, 24).rotateX(HALF),
    '#ffd84c',
    [0.26, 1.33, 0.155],
    undefined,
    tilt,
  )
  const hill = (c: string, z: number, top: number, shift: number) => {
    const pts: [number, number][] = [
      [0.45, 0],
      [-0.45, 0],
    ]
    for (let i = 0; i <= 12; i++)
      pts.push([-0.45 + i * 0.075, top + Math.sin(i * 0.55 + shift) * 0.06])
    k.shape(slab(pts, 0.005), c, [0, 0.8, z], undefined, tilt)
  }
  hill('#8fd47a', 0.2, 0.26, 0.4)
  hill('#6ab45a', 0.225, 0.13, 2.6)
  k.box(1.1, 0.07, 0.2, 0.03, '#e0b078', [0, 0.7, 0.24])
  ;['#ff8fb8', '#ffd84c', '#88b8f0'].forEach((c, i) => {
    k.rod('#ffffff', [-0.4 + i * 0.15, 0.76, 0.26], 0.05, 0.07)
    k.rod(c, [-0.4 + i * 0.15, 0.795, 0.26], 0.042, 0.02)
  })
  const brush = (g: BufferGeometry, color: string) =>
    k.free(g.rotateZ(-0.8), new MeshLambertMaterial({ color }), [0.02, 1.12, 0.3], 'pen')
  brush(new CylinderGeometry(0.016, 0.016, 0.34, 8).translate(0, 0.2, 0), '#a8705a')
  brush(new SphereGeometry(1, 10, 8).scale(0.03, 0.06, 0.03), '#ff7fb0')
}

const globe: Draw = (k) => {
  const y = 0.72
  k.shape(puck(0.28, 0, 0.1, 0.04, 28), '#a8705a', [0, 0, 0])
  k.rod('#e8b84c', [0, 0.19, 0], 0.04, 0.2)
  k.shape(new TorusGeometry(0.4, 0.028, 10, 36, Math.PI), '#f0c04c', [0, y, 0], undefined, [
    0,
    0,
    HALF - 0.4,
  ])
  const ball = (g: BufferGeometry, color: string) =>
    k.free(g, new MeshLambertMaterial({ color }), [0, y, 0], 'turn')
  ball(new SphereGeometry(0.34, 28, 20), '#68b8f0')
  // 陸地：一片一片貼在球面上（緯度、經度、寬、高）
  for (const [lat, lon, w, h] of [
    [0.55, 0, 0.17, 0.12],
    [0.3, 0.25, 0.09, 0.1],
    [-0.35, 0.5, 0.1, 0.16],
    [0.6, 2, 0.13, 0.1],
    [0.05, 2.1, 0.13, 0.17],
    [0.5, 3.4, 0.2, 0.14],
    [0.25, 3.9, 0.11, 0.09],
    [-0.45, 4.3, 0.12, 0.08],
  ] as const) {
    const g = new SphereGeometry(1, 14, 10).scale(w, h, 0.05).translate(0, 0, 0.31)
    ball(g.rotateX(-lat).rotateY(lon), '#7ccc6a')
  }
  ball(new SphereGeometry(0.12, 14, 8).scale(1, 0.35, 1).translate(0, 0.32, 0), '#ffffff')
  for (const s of [-1, 1]) k.orb('#e8b84c', [-s * 0.155, y + s * 0.37, 0], 0.045)
}

const hoop: Draw = (k) => {
  k.box(0.8, 0.16, 0.6, 0.07, '#7a86a4', [0, 0.08, -0.14])
  k.rod('#a9b6c6', [0, 1.1, -0.3], 0.06, 2.1)
  k.box(0.12, 0.12, 0.2, 0.03, '#a9b6c6', [0, 2, -0.24])
  k.box(1.24, 0.9, 0.07, 0.05, '#6898e0', [0, 2.08, -0.15])
  k.box(1.1, 0.76, 0.05, 0.03, '#ffffff', [0, 2.08, -0.125])
  const line = '#ff8f5a'
  for (const s of [-1, 1]) {
    k.box(0.035, 0.34, 0.02, 0.008, line, [s * 0.21, 2.06, -0.095])
    k.box(0.45, 0.035, 0.02, 0.008, line, [0, 2.06 + s * 0.16, -0.095])
  }
  const y = 1.8
  const z = 0.16
  k.box(0.12, 0.06, 0.12, 0.02, '#ff7a3c', [0, y, -0.08])
  k.shape(new TorusGeometry(0.23, 0.024, 10, 32), '#ff7a3c', [0, y, z], undefined, [HALF, 0, 0])
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    k.rod('#ffffff', [Math.sin(a) * 0.19, y - 0.16, z + Math.cos(a) * 0.19], 0.009, 0.32, [
      0.24,
      a,
      0,
    ])
  }
  for (const [d, r] of [
    [0.12, 0.2],
    [0.24, 0.17],
    [0.32, 0.15],
  ] as const) {
    k.shape(new TorusGeometry(r, 0.009, 6, 24), '#ffffff', [0, y - d, z], undefined, [HALF, 0, 0])
  }
  const ball = (g: BufferGeometry, color: string) =>
    k.free(g, new MeshLambertMaterial({ color }), [-0.42, 0.17, 0.3], 'shoot')
  ball(new SphereGeometry(0.17, 20, 14), '#ff9a48')
  ball(new TorusGeometry(0.168, 0.007, 6, 28), '#a8583a')
  ball(new TorusGeometry(0.168, 0.007, 6, 28).rotateX(HALF), '#a8583a')
}

const popcorn: Draw = (k) => {
  const red = '#f06a6a'
  k.box(1.02, 0.74, 0.66, 0.07, red, [0, 0.6, 0])
  for (const x of [-0.3, 0, 0.3]) k.box(0.13, 0.64, 0.03, 0.01, '#fff4e4', [x, 0.6, 0.325])
  for (const s of [-1, 1]) {
    k.shape(new TorusGeometry(0.17, 0.035, 10, 28), '#ffd45c', [s * 0.32, 0.205, 0.37])
    k.rod('#f0a848', [s * 0.32, 0.205, 0.37], 0.05, 0.06, [HALF, 0, 0])
    for (const a of [0, 1.05, 2.1]) {
      k.box(0.32, 0.022, 0.022, 0.008, '#ffd45c', [s * 0.32, 0.205, 0.37], [0, 0, a])
    }
    k.rod('#8a5a48', [s * 0.32, 0.1, -0.2], 0.06, 0.2)
  }
  // 玻璃箱：後面一塊淺色的板子，前面直接看到爆米花
  k.box(0.9, 0.78, 0.06, 0.02, '#fff0c8', [0, 1.36, -0.26])
  for (const x of [-0.44, 0.44]) {
    for (const z of [-0.26, 0.26]) k.box(0.06, 0.8, 0.06, 0.02, '#e05252', [x, 1.36, z])
  }
  k.rod('#8a94b0', [0, 1.65, 0], 0.02, 0.24)
  k.rod('#a9b6c6', [0, 1.48, 0], 0.13, 0.17, undefined, 0.19)
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4
    const r = Math.sqrt(i / 46)
    const p: Triple = [Math.cos(a) * r * 0.36, 1.02 + (1 - r) * 0.16, Math.sin(a) * r * 0.2]
    k.orb(['#fffdf2', '#ffedb0', '#fff6d8'][i % 3]!, p, [0.068, 0.058, 0.064])
  }
  for (let i = 0; i < 6; i++) {
    k.free(
      new SphereGeometry(0.05, 10, 8),
      new MeshBasicMaterial({ color: '#fff3c4', transparent: true, depthWrite: false }),
      [-0.3 + i * 0.12, 1.12, 0.22],
      'steam',
      (i * 0.37) % 1,
    )
  }
  k.box(1.08, 0.13, 0.72, 0.05, '#e05252', [0, 1.8, 0])
  k.shape(
    new SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, HALF),
    red,
    [0, 1.85, 0],
    [0.48, 0.2, 0.32],
  )
  k.orb('#ffd45c', [0, 2.07, 0], 0.06)
}

const SCOOPS = ['#ff9fc4', '#fff0c0', '#a8785c', '#a8e4c0']
const icecream: Draw = (k) => {
  k.box(1.6, 0.86, 0.66, 0.08, '#ffb3d1', [0, 0.45, 0])
  k.box(1.76, 0.1, 0.8, 0.045, '#fffaf4', [0, 0.92, 0])
  // 櫃子前面的甜筒圖案
  k.shape(new ConeGeometry(0.13, 0.34, 20), '#e0a860', [0, 0.4, 0.33], [1, 1, 0.3], [Math.PI, 0, 0])
  k.orb('#fffaf4', [0, 0.62, 0.34], [0.14, 0.13, 0.05])
  for (const s of [-1, 1]) k.orb('#ffd9e8', [s * 0.5, 0.48, 0.33], [0.08, 0.08, 0.025])
  SCOOPS.forEach((c, i) => {
    const x = -0.54 + i * 0.36
    k.rod('#d5e0ea', [x, 1, 0.08], 0.15, 0.1)
    k.orb(c, [x, 1.07, 0.08], [0.14, 0.12, 0.14])
  })
  for (const s of [-1, 1]) k.rod('#fffaf4', [s * 0.78, 1.32, -0.24], 0.04, 0.8)
  // 白綠條紋的棚子
  for (let i = 0; i < 7; i++) {
    const c = i % 2 ? '#fffdf8' : '#8fd8b0'
    const x = -0.75 + i * 0.25
    k.box(0.252, 0.05, 0.86, 0.015, c, [x, 1.68, 0.06], [0.34, 0, 0])
    k.shape(new CylinderGeometry(0.125, 0.125, 0.04, 20).rotateX(HALF), c, [x, 1.53, 0.47])
  }
  k.rod('#6cc498', [0, 1.83, -0.34], 0.045, 1.78, [0, 0, HALF])
  // 棚子上的大甜筒
  k.shape(new ConeGeometry(0.16, 0.36, 24), '#e0a860', [0, 1.9, -0.1], undefined, [Math.PI, 0, 0])
  k.orb('#ff9fc4', [-0.11, 2.1, -0.08], 0.13)
  k.orb('#a8e4c0', [0.11, 2.1, -0.08], 0.13)
  k.orb('#fff0c0', [0, 2.25, -0.08], 0.13)
  k.orb('#f06a6a', [0, 2.38, -0.08], 0.045)
}

const capsule: Draw = (k) => {
  k.shape(puck(0.44, 0, 0.12, 0.05, 32), '#5a88d0', [0, 0, 0])
  k.box(0.82, 0.66, 0.66, 0.09, '#6898e0', [0, 0.42, 0])
  k.shape(puck(0.46, 0.72, 0.84, 0.05, 32), '#88b8f0', [0, 0, 0])
  k.rod('#ffffff', [0, 0.55, 0.34], 0.15, 0.04, [HALF, 0, 0])
  k.free(
    new RoundedBoxGeometry(0.25, 0.07, 0.07, 3, 0.03),
    new MeshLambertMaterial({ color: '#ffd45c' }),
    [0, 0.55, 0.39],
    'spin',
  )
  k.box(0.36, 0.2, 0.05, 0.03, '#3f4a78', [0, 0.25, 0.32])
  k.orb('#ff8fb8', [0, 0.23, 0.36], 0.075)
  // 一半彩色一半白的扭蛋
  const c = ['#ff8fb8', '#ffd45c', '#7ccc7a', '#88b8f0', '#c8a8f8', '#ff9a48', '#8fd8d2']
  let n = 0
  for (const [y, r, count] of [
    [0.95, 0.25, 7],
    [1.12, 0.26, 7],
    [1.28, 0.2, 5],
  ] as const) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + y * 3
      const p: Triple = [Math.sin(a) * r, y, Math.cos(a) * r]
      const rot: Triple = [n * 0.7, a, n * 0.5]
      const half = (from: number) => new SphereGeometry(0.095, 14, 7, 0, Math.PI * 2, from, HALF)
      k.shape(half(0), c[n % c.length]!, p, undefined, rot)
      k.shape(half(HALF), '#fffaf4', p, undefined, rot)
      n++
    }
  }
  k.free(
    new SphereGeometry(0.42, 28, 20),
    new MeshLambertMaterial({
      color: '#d8f0ff',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    [0, 1.13, 0],
    'still',
  )
  k.orb('#ffffff', [-0.2, 1.34, 0.31], [0.07, 0.035, 0.02], [0, -0.5, 0.6])
  k.shape(puck(0.3, 1.45, 1.55, 0.04, 28), '#e05252', [0, 0, 0])
  k.orb('#f06a6a', [0, 1.55, 0], [0.24, 0.12, 0.24])
}

export const PLAYGROUND = {
  slide,
  swing,
  trampoline,
  fireplace,
  bunk,
  moonlamp,
  easel,
  globe,
  hoop,
  popcorn,
  icecream,
  capsule,
}
