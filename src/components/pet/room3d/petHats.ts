import {
  CanvasTexture,
  ConeGeometry,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three'
import { starGeometry, type Triple } from '@/components/three/builder'
import type { HatItem } from '@/types/pet'
import { facing, heartGeometry, px, py, S, type PetKit, type Spot3 } from './petBody'

/*
 * 3D 寵物的帽子。新帽子在 HATS 加一個函式；還沒加的先用圖示立在頭上。
 */
/** 頭頂 */
const TOP = py(40)

const FLAT: Triple = [Math.PI / 2, 0, 0]
/** 小裝飾別在頭頂前面，微微朝上 */
const onHead = (up = 0.05): Spot3 =>
  facing(new Vector3(0, TOP + up, 0.24), new Vector3(0, 0.2, 0.98))

export function flower(
  k: PetKit,
  f: Spot3,
  n: number,
  reach: number,
  petal: number,
  color: string,
  heart: string,
  core: number,
): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const at = f.at(Math.sin(a) * reach, Math.cos(a) * reach)
    k.orb(color, at, [petal, Math.max(petal, reach * 0.62), petal * 0.4], [f.rot[0], f.rot[1], -a])
  }
  k.orb(heart, f.at(0, 0, petal * 0.35), [core, core, core * 0.6], f.rot)
}
const bloom = (
  k: PetKit,
  n: number,
  reach: number,
  petal: number,
  color: string,
  heart: string,
  core: number,
): void => flower(k, onHead(), n, reach, petal, color, heart, core)

/** 帽子圓頂 */
function dome(k: PetKit, color: string, y: number, r: number, h: number): void {
  k.shape(
    new SphereGeometry(1, 30, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    color,
    [0, y, 0],
    [r, h, r],
  )
}

/** 帽子 id → 立體造型 */
export const HATS: Partial<Record<string, (k: PetKit) => void>> = {
  'hat-ribbon'(k) {
    const z = 0.2
    for (const s of [-1, 1]) {
      k.orb('#e8405a', [s * 0.17, TOP + 0.02, z], [0.16, 0.12, 0.075], [0, 0, s * 0.3])
      k.orb('#c92c48', [s * 0.19, TOP + 0.02, z + 0.05], [0.09, 0.06, 0.04], [0, 0, s * 0.3])
      k.box(0.09, 0.2, 0.04, 0.02, '#e8405a', [s * 0.09, TOP - 0.11, z + 0.09], [-0.3, 0, s * 0.45])
    }
    k.orb('#ff6a80', [0, TOP + 0.01, z + 0.05], [0.065, 0.075, 0.06])
  },
  'hat-crown'(k) {
    const y = TOP + 0.02
    k.rod('#f8c830', [0, y + 0.05, 0], 0.25, 0.13, undefined, 0.27)
    k.shape(new TorusGeometry(0.255, 0.026, 8, 32), '#ffe07a', [0, y, 0], undefined, [
      Math.PI / 2,
      0,
      0,
    ])
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const p = [Math.sin(a) * 0.245, 0, Math.cos(a) * 0.245] as const
      k.shape(new ConeGeometry(0.105, 0.2, 14), '#f8c830', [p[0], y + 0.2, p[2]])
      k.orb('#ffe88a', [p[0], y + 0.31, p[2]], 0.036)
      k.orb(['#f0567a', '#6fc0f8'][i % 2]!, [p[0] * 1.06, y + 0.07, p[2] * 1.06], 0.035)
    }
  },
  'hat-santa'(k) {
    const y = TOP - 0.05
    k.shape(
      new TorusGeometry(0.31, 0.075, 12, 36),
      '#ffffff',
      [0, y, 0],
      [1, 0.9, 1],
      [Math.PI / 2, 0, 0],
    )
    // 一節一節變細、往旁邊垂下
    for (let i = 0; i <= 14; i++) {
      const t = i / 14
      k.orb(
        '#e04a52',
        [0.36 * t * t, y + 0.02 + Math.sin(t * 2.2) * 0.36, 0],
        [0.3 - 0.22 * t, 0.17 - 0.06 * t, 0.3 - 0.22 * t],
      )
    }
    k.orb('#ffffff', [0.42, y + 0.26, 0.02], 0.1)
  },
  'hat-antlers'(k) {
    k.shape(new TorusGeometry(0.4, 0.028, 8, 32, Math.PI), '#d06050', [0, TOP - 0.34, 0])
    for (const s of [-1, 1]) {
      const at = (x: number, y: number): [number, number, number] => [s * x, TOP + y, 0]
      k.tube('#a8705a', [at(0.17, -0.02), at(0.24, 0.16), at(0.3, 0.38)], 0.036)
      k.tube('#a8705a', [at(0.23, 0.13), at(0.35, 0.2), at(0.42, 0.29)], 0.03)
      k.tube('#a8705a', [at(0.265, 0.25), at(0.2, 0.33), at(0.18, 0.4)], 0.026)
      k.orb('#f8d048', [s * 0.12, TOP + 0.05, 0.09], 0.05)
    }
  },
  'hat-flower': (k) => bloom(k, 11, 0.11, 0.05, '#ffffff', '#f8c830', 0.075),
  'hat-sakura'(k) {
    bloom(k, 5, 0.105, 0.085, '#f8b0cc', '#f070a0', 0.045)
    const f = onHead()
    for (let i = 0; i < 5; i++) {
      const a = ((i + 0.5) / 5) * Math.PI * 2
      k.orb('#f8d048', f.at(Math.sin(a) * 0.065, Math.cos(a) * 0.065, 0.045), 0.014)
    }
  },
  'hat-sunflower'(k) {
    bloom(k, 14, 0.17, 0.045, '#f8b820', '#8a5530', 0.115)
    const f = onHead()
    for (let i = 0; i < 9; i++) {
      const r = 0.032 * Math.sqrt(i)
      k.orb('#6a3f24', f.at(Math.sin(i * 2.4) * r, Math.cos(i * 2.4) * r, 0.062), 0.015)
    }
  },
  'hat-clover'(k) {
    const f = onHead()
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4
      const at = f.at(-Math.sin(a) * 0.11, Math.cos(a) * 0.11)
      k.shape(heartGeometry(0.1), i % 2 ? '#58b850' : '#6ccc60', at, undefined, [f.rot[0], 0, a])
    }
    k.tube('#4a9a48', [f.at(0, 0), f.at(0.04, -0.14, 0.02), f.at(0.12, -0.2, 0.02)], 0.018)
  },
  'hat-star'(k) {
    const f = onHead(0.12)
    k.shape(starGeometry(), '#f8c830', f.at(0, 0), [0.24, 0.24, 0.24], f.rot)
    for (const s of [-1, 1]) k.orb('#5a3a20', f.at(s * 0.055, 0.02, 0.066), [0.016, 0.024, 0.012])
    for (const s of [-1, 1]) k.orb('#f8a070', f.at(s * 0.1, -0.025, 0.062), [0.022, 0.014, 0.008])
  },
  'hat-cherry'(k) {
    const y = TOP + 0.09
    for (const [x, h] of [
      [-0.14, 0],
      [0.13, 0.02],
    ] as const) {
      k.orb('#e03048', [x, y + h, 0.12], 0.125)
      k.orb('#ff9aa8', [x - 0.04, y + h + 0.06, 0.22], [0.03, 0.022, 0.014], [0, 0, 0.5])
      k.tube(
        '#6a9a40',
        [
          [x, y + h + 0.1, 0.12],
          [x * 0.75, y + 0.28, 0.1],
          [0.03, y + 0.4, 0.08],
        ],
        0.016,
      )
    }
    k.orb('#6cbf5c', [0.13, y + 0.41, 0.08], [0.12, 0.05, 0.03], [0, 0, 0.25])
  },
  'hat-butterfly'(k) {
    const f = onHead(0.05)
    for (const s of [-1, 1]) {
      const yaw = -s * 0.35
      k.orb('#4a90e8', f.at(s * 0.14, 0.08, 0.05), [0.14, 0.11, 0.022], [f.rot[0], yaw, s * 0.6])
      k.orb('#a8d8ff', f.at(s * 0.15, 0.09, 0.075), [0.075, 0.055, 0.016], [f.rot[0], yaw, s * 0.6])
      k.orb('#68b0f8', f.at(s * 0.1, -0.08, 0.04), [0.095, 0.08, 0.022], [f.rot[0], yaw, -s * 0.6])
      k.tube(
        '#3a2a4a',
        [f.at(0, 0.1, 0.05), f.at(s * 0.04, 0.2, 0.06), f.at(s * 0.09, 0.24, 0.06)],
        0.01,
      )
    }
    k.orb('#3a2a4a', f.at(0, 0, 0.05), [0.026, 0.12, 0.03], f.rot)
  },
  'hat-cap'(k) {
    const y = TOP - 0.06
    dome(k, '#3f7fe0', y, 0.36, 0.29)
    k.orb('#2f68c8', [0, y + 0.03, 0.4], [0.27, 0.032, 0.23], [0.15, 0, 0])
    k.orb('#2f68c8', [0, y + 0.29, 0], [0.045, 0.03, 0.045])
    const f = facing(new Vector3(0, y + 0.13, 0.325), new Vector3(0, 0.4, 0.92).normalize())
    k.shape(starGeometry(), '#ffffff', f.at(0, 0), [0.07, 0.07, 0.07], f.rot)
  },
  'hat-top'(k) {
    const y = TOP - 0.01
    k.rod('#3a3450', [0, y, 0], 0.42, 0.045)
    k.shape(new TorusGeometry(0.42, 0.024, 8, 36), '#4a4464', [0, y, 0], undefined, FLAT)
    k.rod('#3a3450', [0, y + 0.21, 0], 0.26, 0.4, undefined, 0.29)
    k.rod('#e04a62', [0, y + 0.075, 0], 0.27, 0.1, undefined, 0.273)
    k.shape(new TorusGeometry(0.275, 0.018, 8, 36), '#4a4464', [0, y + 0.41, 0], undefined, FLAT)
  },
  'hat-straw'(k) {
    const y = TOP - 0.03
    k.rod('#f0cc78', [0, y, 0], 0.54, 0.03, undefined, 0.5)
    for (const r of [0.52, 0.44, 0.36]) {
      k.shape(new TorusGeometry(r, 0.022, 8, 40), '#e0b458', [0, y + 0.01, 0], undefined, FLAT)
    }
    dome(k, '#f4d488', y, 0.31, 0.3)
    k.rod('#f07898', [0, y + 0.075, 0], 0.317, 0.08, undefined, 0.305)
    const f = facing(new Vector3(0.17, y + 0.08, 0.29), new Vector3(0.45, 0.2, 0.87).normalize())
    flower(k, f, 5, 0.05, 0.042, '#ffffff', '#f8c830', 0.032)
  },
  'hat-grad'(k) {
    const y = TOP - 0.03
    k.rod('#3a3f68', [0, y + 0.06, 0], 0.31, 0.18, undefined, 0.29)
    k.box(0.72, 0.045, 0.72, 0.02, '#474e80', [0, y + 0.19, 0], [0, Math.PI / 4, 0])
    k.orb('#f8c830', [0, y + 0.225, 0], [0.04, 0.02, 0.04])
    k.tube(
      '#f8c830',
      [
        [0, y + 0.225, 0],
        [0.2, y + 0.225, 0.12],
        [0.34, y + 0.2, 0.2],
        [0.35, y + 0.06, 0.21],
      ],
      0.014,
    )
    k.shape(new ConeGeometry(0.05, 0.15, 12), '#f8c830', [0.35, y, 0.21])
  },
}
/** 這些帽子蓋住頭頂，小恐龍中間那根刺要收起來 */
export const COVERS = new Set([
  'hat-crown',
  'hat-santa',
  'hat-cap',
  'hat-top',
  'hat-straw',
  'hat-grad',
])

/** 還沒做成立體的帽子：把圖示立在頭上 */
export function iconHat(hat: HatItem): Mesh<PlaneGeometry, MeshBasicMaterial> | null {
  if (!hat.icon) return null
  const c = document.createElement('canvas')
  c.width = c.height = 192
  const x = c.getContext('2d')
  if (!x) return null
  x.font = '150px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText(hat.icon, 96, 104)
  const map = new CanvasTexture(c)
  map.colorSpace = SRGBColorSpace
  const m = new Mesh(
    new PlaneGeometry(56 * S, 56 * S),
    new MeshBasicMaterial({ map, transparent: true, alphaTest: 0.3 }),
  )
  m.position.set(px(80), py(24), 0.3)
  return m
}
