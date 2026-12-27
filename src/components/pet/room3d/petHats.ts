import {
  CanvasTexture,
  ConeGeometry,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three'
import { starGeometry, type Triple } from '@/components/three/builder'
import type { HatItem } from '@/types/pet'
import { facing, heartGeometry, puffy, px, py, S, type PetKit, type Spot3 } from './petBody'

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

/** 戴得比較低的帽子（毛線帽、青蛙帽）：跟頭一樣前後扁一點 */
const LOW = TOP - 0.2
function hood(k: PetKit, color: string, h: number): void {
  k.shape(
    new SphereGeometry(1, 34, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    color,
    [0, LOW, 0],
    [0.5, h, 0.45],
  )
}
/** 髮箍 */
const band = (k: PetKit, color: string): void =>
  k.shape(new TorusGeometry(0.4, 0.028, 8, 32, Math.PI), color, [0, TOP - 0.34, 0])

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
  'hat-chef'(k) {
    const y = TOP - 0.04
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2
      k.orb(i % 2 ? '#ffffff' : '#f6f2fc', [Math.sin(a) * 0.2, y + 0.33, Math.cos(a) * 0.2], 0.16)
    }
    k.orb('#ffffff', [0, y + 0.39, 0], [0.24, 0.19, 0.24])
    k.rod('#f1ecfa', [0, y + 0.18, 0], 0.27, 0.2, undefined, 0.27)
    k.rod('#ffffff', [0, y + 0.08, 0], 0.3, 0.17, undefined, 0.29)
    k.shape(new TorusGeometry(0.3, 0.02, 8, 36), '#e2daf0', [0, y + 0.01, 0], undefined, FLAT)
  },
  'hat-party'(k) {
    const y = TOP - 0.03
    const H = 0.62
    const r = (t: number): number => 0.27 * (1 - t)
    // 一圈一圈的條紋
    const bands = 7
    for (let i = 0; i < bands; i++) {
      const [a, b] = [i / bands, (i + 1) / bands]
      k.rod(
        i % 2 ? '#f8e06a' : '#f88fb4',
        [0, y + ((a + b) / 2) * H, 0],
        r(a),
        H / bands,
        undefined,
        r(b),
      )
    }
    k.shape(new TorusGeometry(0.27, 0.024, 8, 36), '#ffffff', [0, y + 0.01, 0], undefined, FLAT)
    k.orb('#88c8f0', [0, y + H, 0], 0.085)
  },
  'hat-wizard'(k) {
    const y = TOP - 0.02
    k.rod('#7a5cd4', [0, y, 0], 0.52, 0.035, undefined, 0.5)
    k.shape(new TorusGeometry(0.51, 0.022, 8, 40), '#5b45a8', [0, y, 0], undefined, FLAT)
    // 越往上越細、越往右彎
    const N = 30
    const at = (t: number): [number, number, number] => [0.24 * t * t, y + 0.02 + t * 0.68, 0]
    for (let i = 0; i < N; i++) {
      const t = i / N
      const p = at(t + 0.5 / N)
      k.rod(
        '#6a50c0',
        p,
        0.29 * (1 - t) + 0.015,
        0.68 / N + 0.004,
        undefined,
        0.29 * (1 - t - 1 / N) + 0.015,
      )
    }
    k.orb('#6a50c0', at(1), 0.022)
    k.rod('#f8c830', [0, y + 0.07, 0], 0.296, 0.09, undefined, 0.266)
    const pin = (t: number, a: number, size: number): void => {
      const [cx, cy] = at(t)
      const q = 0.29 * (1 - t) + 0.025
      const f = facing(
        new Vector3(cx + Math.sin(a) * q, cy, Math.cos(a) * q),
        new Vector3(Math.sin(a), 0.4, Math.cos(a)).normalize(),
      )
      k.shape(starGeometry(), '#f8e06a', f.at(0, 0), [size, size, size * 0.6], f.rot)
    }
    pin(0.34, 0, 0.075)
    pin(0.6, 0.5, 0.036)
    pin(0.3, -1, 0.04)
    pin(0.3, 1.1, 0.04)
    pin(0.4, Math.PI, 0.06)
  },
  'hat-tiara'(k) {
    // 前面半圈，戴在額頭上面
    const y = py(46)
    const r = 0.335
    const at = (a: number, up = 0, out = 0): [number, number, number] => [
      Math.sin(a) * (r + out),
      y + up + (Math.cos(a) - 1) * -0.05,
      Math.cos(a) * (r + out) * 0.84,
    ]
    const arc = Array.from({ length: 13 }, (_, i) => at(-1.45 + (i / 12) * 2.9))
    k.tube('#f8c830', arc, 0.03)
    k.tube(
      '#ffe88a',
      arc.map(([x, h, z]) => [x * 1.03, h + 0.035, z * 1.03]),
      0.013,
    )
    for (const [a, h] of [
      [0, 0.32],
      [-0.48, 0.2],
      [0.48, 0.2],
      [-0.95, 0.13],
      [0.95, 0.13],
    ] as const) {
      k.shape(
        new ConeGeometry(0.085, h, 14),
        '#f8c830',
        at(a, h / 2 + 0.01),
        [1, 1, 0.5],
        [0, a, 0],
      )
      k.orb(a ? '#88c8f0' : '#ffffff', at(a, h + 0.02), 0.032)
    }
    k.shape(heartGeometry(0.062), '#f070a0', at(0, 0.1, 0.05))
    for (const s of [-1, 1]) k.orb('#ffffff', at(s * 0.48, 0.05, 0.045), 0.024)
  },
  'hat-headphones'(k) {
    const y = py(82)
    const band = Array.from({ length: 17 }, (_, i): [number, number, number] => {
      const a = (i / 16) * Math.PI
      return [Math.cos(a) * 0.56, y + Math.sin(a) * 0.49, 0.03]
    })
    k.tube('#9a78f0', band, 0.042)
    k.tube(
      '#c8b4ff',
      band.slice(4, 13).map(([x, h, z]) => [x * 1.03, h + 0.03, z]),
      0.018,
    )
    const side = [0, 0, Math.PI / 2] as Triple
    for (const s of [-1, 1]) {
      k.rod('#ffffff', [s * 0.535, y - 0.02, 0.03], 0.15, 0.08, side)
      k.rod(
        '#f88fb4',
        [s * 0.61, y - 0.02, 0.03],
        s > 0 ? 0.17 : 0.13,
        0.1,
        side,
        s > 0 ? 0.13 : 0.17,
      )
      k.orb('#ffd0e0', [s * 0.655, y - 0.02, 0.03], [0.02, 0.08, 0.08])
    }
  },
  'hat-helmet'(k) {
    const R = 0.67
    const y = py(78)
    /** 臉的開口：左右各開幾度、上緣在哪裡 */
    const OPEN = 0.84
    const BROW = 1.0
    const CHIN = 2.05
    const shell = (phi: number, len: number, t0: number, t1: number): void => {
      const g = new SphereGeometry(R, 40, 18, phi, len, t0, t1 - t0)
      k.shape(g.clone(), '#f4f6fb', [0, y, 0])
      // 裡面那一面：左右翻過來，面就朝裡
      k.shape(g, '#e4e9f4', [0, y, 0], [-0.985, 0.985, 0.985])
    }
    shell(Math.PI / 2 + OPEN, Math.PI * 2 - OPEN * 2, BROW, CHIN)
    shell(0, Math.PI * 2, 0, BROW)
    const on = (a: number, t: number): [number, number, number] => [
      Math.sin(t) * Math.sin(a) * R,
      y + Math.cos(t) * R,
      Math.sin(t) * Math.cos(a) * R,
    ]
    const rim = [
      ...Array.from({ length: 6 }, (_, i) => on(-OPEN, CHIN + ((BROW + 0.12 - CHIN) * i) / 5)),
      ...Array.from({ length: 7 }, (_, i) => on(-OPEN + 0.14 + ((OPEN * 2 - 0.28) * i) / 6, BROW)),
      ...Array.from({ length: 6 }, (_, i) =>
        on(OPEN, BROW + 0.12 + ((CHIN - BROW - 0.12) * i) / 5),
      ),
    ]
    k.tube('#aab4d0', rim, 0.034)
    k.shape(
      new TorusGeometry(Math.sin(CHIN) * R, 0.045, 10, 44),
      '#aab4d0',
      on(0, CHIN).map((v, i) => (i === 1 ? v : 0)) as Triple,
      undefined,
      FLAT,
    )
    k.clear(
      new SphereGeometry(R * 0.99, 28, 14, Math.PI / 2 - OPEN, OPEN * 2, BROW, CHIN - BROW),
      '#a8dcf8',
      0.2,
      [0, y, 0],
    )
    for (const s of [-1, 1]) {
      k.rod('#ff9a5a', [s * R, y - 0.04, -0.02], 0.14, 0.09, [0, 0, Math.PI / 2])
      k.orb('#ffc49a', [s * (R + 0.045), y - 0.04, -0.02], [0.02, 0.07, 0.07])
    }
    k.tube('#aab4d0', [on(Math.PI / 2, 0.5), [0.44, y + 0.86, 0]], 0.02)
    k.orb('#ff6a78', [0.45, y + 0.89, 0], 0.055)
    const [bx, by, bz] = on(0, 0.72)
    const f = facing(new Vector3(bx, by, bz), new Vector3(0, Math.cos(0.72), Math.sin(0.72)))
    k.shape(starGeometry(), '#5878d8', f.at(0, 0), [0.075, 0.075, 0.05], f.rot)
  },
  'hat-cat-ears'(k) {
    band(k, '#4a4458')
    for (const s of [-1, 1]) {
      // 比小貓自己的耳朵大一點，才包得住
      const at = [s * 0.3, TOP + 0.05, 0.01] as const
      const tilt = -s * 0.38
      k.shape(new ConeGeometry(0.28, 0.56, 24), '#4a4458', [...at], [1, 1, 0.55], [0, 0, tilt])
      k.shape(
        new ConeGeometry(0.14, 0.32, 24),
        '#f4a6bc',
        [at[0] + s * 0.01, at[1] + 0.02, 0.11],
        [1, 1, 0.45],
        [-0.12, 0, tilt],
      )
    }
  },
  'hat-pirate'(k) {
    const y = TOP - 0.08
    k.orb('#33304a', [0, y, -0.02], [0.38, 0.34, 0.27])
    // 前後兩片翹起來的帽簷
    for (const s of [1, -1]) {
      const g = new Shape()
      g.moveTo(-0.6, -0.04)
      g.bezierCurveTo(-0.5, 0.2, -0.42, 0.16, -0.32, 0.2)
      g.bezierCurveTo(-0.22, 0.5, 0.22, 0.5, 0.32, 0.2)
      g.bezierCurveTo(0.42, 0.16, 0.5, 0.2, 0.6, -0.04)
      g.bezierCurveTo(0.35, 0.1, -0.35, 0.1, -0.6, -0.04)
      const z = s > 0 ? 0.26 : -0.32
      k.shape(puffy(g, 0.04), '#3d3a50', [0, y, z], undefined, [-s * 0.12, 0, 0])
      const edge = g.getPoints(12).slice(-13)
      k.tube(
        '#f8d048',
        edge.map((p) => [p.x, y + p.y, z + (s > 0 ? 0.05 : -0.01)]),
        0.024,
      )
    }
    // 骷髏頭
    const [sy, z] = [y + 0.25, 0.33]
    for (const s of [-1, 1]) {
      k.tube(
        '#ffffff',
        [
          [-0.13, sy - s * 0.075, z - 0.01],
          [0, sy, z],
          [0.13, sy + s * 0.075, z - 0.01],
        ],
        0.018,
      )
    }
    k.orb('#ffffff', [0, sy + 0.02, z + 0.02], [0.088, 0.08, 0.045])
    k.box(0.085, 0.06, 0.05, 0.02, '#ffffff', [0, sy - 0.055, z + 0.02])
    for (const s of [-1, 1]) {
      k.orb('#33304a', [s * 0.034, sy + 0.015, z + 0.06], [0.022, 0.026, 0.012])
    }
  },
  'hat-beret'(k) {
    const y = TOP - 0.02
    k.shape(new TorusGeometry(0.31, 0.035, 10, 36), '#a83a50', [0, y - 0.03, 0], undefined, FLAT)
    k.orb('#d9536b', [0.04, y + 0.06, 0], [0.47, 0.15, 0.43], [0, 0, -0.07])
    k.tube(
      '#a83a50',
      [
        [0.09, y + 0.19, 0],
        [0.1, y + 0.26, 0],
        [0.13, y + 0.31, 0],
      ],
      0.024,
    )
  },
  'hat-frog'(k) {
    const c = '#7cc36a'
    hood(k, c, 0.4)
    k.shape(
      new TorusGeometry(0.49, 0.028, 8, 44),
      '#5fa850',
      [0, LOW, 0],
      [1, 0.9, 1],
      [Math.PI / 2, 0, 0],
    )
    for (const s of [-1, 1]) {
      const [x, y, z] = [s * 0.25, TOP + 0.15, 0.16]
      k.orb(c, [x, y, z], 0.14)
      k.orb('#ffffff', [x, y + 0.01, z + 0.075], [0.1, 0.1, 0.085])
      k.orb('#3a2a4a', [x, y, z + 0.135], [0.052, 0.058, 0.034])
      k.orb('#ffffff', [x + 0.02, y + 0.03, z + 0.163], 0.014)
      k.orb('#f7a8c4', [s * 0.24, LOW + 0.18, 0.37], [0.05, 0.03, 0.02], [-0.5, s * 0.5, 0])
    }
    k.tube(
      '#3f8a44',
      [-0.13, -0.07, 0, 0.07, 0.13].map((x) => [x, LOW + 0.2 + x * x * 2.4, 0.405 - x * x * 1.4]),
      0.013,
    )
  },
  'hat-icecream'(k) {
    const y = TOP - 0.05
    k.rod('#e0ac64', [0, y + 0.03, 0], 0.35, 0.16, undefined, 0.38)
    // 甜筒的格子
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2
      for (const d of [-0.2, 0.2]) {
        const on = (t: number, h: number, r: number): [number, number, number] => [
          Math.sin(a + d * t) * r,
          y + 0.03 + h,
          Math.cos(a + d * t) * r,
        ]
        k.tube('#b5803c', [on(-1, -0.075, 0.352), on(0, 0, 0.367), on(1, 0.075, 0.381)], 0.008)
      }
    }
    dome(k, '#f7a8c4', y + 0.1, 0.37, 0.36)
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2
      const r = i % 2 ? 0.085 : 0.11
      k.orb('#f7a8c4', [Math.sin(a) * 0.33, y + 0.11, Math.cos(a) * 0.33], [0.1, r, 0.1])
    }
    const colors = ['#6bb7e8', '#f8e06a', '#7cc36a', '#ffffff']
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4
      const t = 0.35 + 0.95 * Math.sqrt(i / 22)
      const n = new Vector3(Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a))
      const f = facing(new Vector3(n.x * 0.372, y + 0.1 + n.y * 0.362, n.z * 0.372), n)
      k.orb(colors[i % 4]!, f.at(0, 0), [0.036, 0.013, 0.013], [f.rot[0], f.rot[1], i])
    }
    k.orb('#e0455e', [0, y + 0.51, 0], 0.075)
    k.orb('#ff9aa8', [-0.025, y + 0.54, 0.055], [0.018, 0.014, 0.01])
    k.tube(
      '#6a9a40',
      [
        [0, y + 0.57, 0],
        [0.03, y + 0.64, 0],
        [0.09, y + 0.67, 0],
      ],
      0.012,
    )
  },
  'hat-beanie'(k) {
    hood(k, '#5aa7d6', 0.44)
    // 直條紋
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      const rib = Array.from({ length: 7 }, (_, j): [number, number, number] => {
        const t = 0.25 + (j / 6) * 1.2
        const r = Math.sin(t)
        return [Math.sin(a) * r * 0.5, LOW + Math.cos(t) * 0.44, Math.cos(a) * r * 0.45]
      })
      k.tube('#8cc6e8', rib, 0.016)
    }
    const cuff = [Math.PI / 2, 0, 0] as Triple
    for (const [h, r] of [
      [0.02, 0.49],
      [0.08, 0.485],
    ] as const) {
      k.shape(new TorusGeometry(r, 0.058, 12, 44), '#ffffff', [0, LOW + h, 0], [1, 0.9, 1], cuff)
    }
    for (let i = 0; i < 14; i++) {
      const y = 1 - (i / 13) * 2
      const r = Math.sqrt(1 - y * y)
      const at = [Math.sin(i * 2.4) * r, y, Math.cos(i * 2.4) * r] as const
      k.orb('#ffffff', [at[0] * 0.07, TOP + 0.31 + at[1] * 0.07, at[2] * 0.07], 0.062)
    }
  },
  'hat-fire'(k) {
    const y = TOP - 0.05
    // 帽簷後面比較長
    k.orb('#c23a2e', [0, y, -0.06], [0.52, 0.035, 0.58], [0.1, 0, 0])
    dome(k, '#de4a3c', y, 0.37, 0.36)
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      const rib = Array.from({ length: 9 }, (_, i): [number, number, number] => {
        const t = -1.4 + (i / 8) * 2.8
        return [
          Math.sin(a) * Math.cos(t) * 0.36,
          y + Math.cos(a) * Math.cos(t) * 0.365,
          Math.sin(t) * 0.37,
        ]
      })
      k.tube(a ? '#c23a2e' : '#f8cc45', rib, a ? 0.014 : 0.024)
    }
    const g = new Shape()
    g.moveTo(0, 0.14)
    g.bezierCurveTo(0.05, 0.09, 0.09, 0.1, 0.12, 0.1)
    g.bezierCurveTo(0.13, -0.02, 0.09, -0.08, 0, -0.13)
    g.bezierCurveTo(-0.09, -0.08, -0.13, -0.02, -0.12, 0.1)
    g.bezierCurveTo(-0.09, 0.1, -0.05, 0.09, 0, 0.14)
    const f = facing(new Vector3(0, y + 0.18, 0.345), new Vector3(0, 0.3, 0.95).normalize())
    k.shape(puffy(g, 0.025), '#f8cc45', f.at(0, 0), undefined, f.rot)
    k.orb('#de4a3c', f.at(0, -0.02, 0.045), [0.042, 0.045, 0.016], f.rot)
    k.shape(new ConeGeometry(0.034, 0.08, 14), '#de4a3c', f.at(0, 0.035, 0.045), [1, 1, 0.4], f.rot)
  },
  'hat-unicorn'(k) {
    band(k, '#f4a6c8')
    const [y, z, H] = [TOP + 0.01, 0.1, 0.52]
    k.shape(new ConeGeometry(0.105, H, 24), '#f8d56b', [0, y + H / 2, z])
    // 一圈一圈的螺旋
    const turn = Array.from({ length: 36 }, (_, i): [number, number, number] => {
      const t = i / 35
      const r = 0.105 * (1 - t * 0.93)
      return [Math.sin(t * 22) * r, y + t * H * 0.93, z + Math.cos(t * 22) * r]
    })
    for (let i = 0; i < 35; i += 5) k.tube('#fff6d8', turn.slice(i, i + 6), 0.016 - i * 0.0002)
    for (const s of [-1, 1]) {
      const n = new Vector3(s * 0.3, 0.4, 0.86).normalize()
      const f = facing(new Vector3(s * 0.23, TOP - 0.03, 0.2), n)
      flower(k, f, 5, 0.075, 0.055, s < 0 ? '#f48ab8' : '#b79ae8', '#f8e06a', 0.042)
    }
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
  'hat-chef',
  'hat-party',
  'hat-wizard',
  'hat-helmet',
  'hat-pirate',
  'hat-beret',
  'hat-frog',
  'hat-icecream',
  'hat-beanie',
  'hat-fire',
  'hat-unicorn',
])

/** 這些帽子戴得低，連小恐龍後腦那根刺也要收起來 */
export const COVERS_BACK = new Set(['hat-frog', 'hat-beanie'])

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
