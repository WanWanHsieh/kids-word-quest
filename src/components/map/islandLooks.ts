import {
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three'
import type { MapThemeId } from '@/types/content'
import { type Builder, puck, starGeometry, type Triple } from '@/components/three/builder'

/*
 * 立體小島的五種樣子：顏色、路旁的東西、岸邊、海上、山頂、背景。
 * 關卡和山路的位置都一樣，這裡只管長相。
 * 路旁的東西（plant）站在關卡中間，寬度不要超過 0.6、高度不要超過 1.5，才不會擋到數字。
 */

/** 以某個立足點為原點放零件：x 往右、y 往上、z 朝外（朝鏡頭） */
export type Put = (geo: BufferGeometry, color: string, p: Triple, q?: Triple, rot?: Triple) => void

export function stand(b: Builder, angle: number, r: number, y: number, s: number): Put {
  const cx = Math.sin(angle) * r
  const cz = Math.cos(angle) * r
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return (geo, color, p, q = [1, 1, 1], rot = [0, 0, 0]) =>
    b.add(
      geo,
      color,
      [cx + (p[0] * cos + p[2] * sin) * s, y + p[1] * s, cz + (p[2] * cos - p[0] * sin) * s],
      [q[0] * s, q[1] * s, q[2] * s],
      [rot[0], rot[1] + angle, rot[2]],
    )
}

export interface IslandLook {
  sea: string
  shallow: string
  beach: string
  /** 由下往上三層地面 */
  tiers: readonly [string, string, string]
  /** 山路的石頭和階梯 */
  stone: string
  /** 從下面反射上來的光 */
  glow: string
  /** 路旁的小點點（花、貝殼、糖粒） */
  bits: readonly string[]
  plant: (put: Put, i: number) => void
  /** 沙灘上的小東西 */
  shore: (put: Put, i: number) => void
  /** 島外面的水上 */
  offshore?: (put: Put, i: number) => void
  /** 山頂，永遠正面朝鏡頭 */
  peak: (put: Put) => void
  /** 島後面的背景，不跟著島轉；原點在島中心的海面 */
  backdrop: (put: Put) => void
}

export const ball = new SphereGeometry(1, 14, 10)
const tube = new CylinderGeometry(1, 1, 1, 14)
const taper = new CylinderGeometry(0.72, 1, 1, 10)
const cone = new ConeGeometry(1, 1, 16)
const gem = new OctahedronGeometry(1)
const ring = new TorusGeometry(1, 0.16, 8, 28)
const star = starGeometry()
const LIE = -Math.PI / 2

const pick = <T>(list: readonly T[], i: number): T => list[i % list.length]!

function starfish(colors: readonly string[]) {
  return (put: Put, i: number) =>
    put(star, pick(colors, i), [0, 0.04, 0], [0.18, 0.18, 0.18], [LIE, 0, i])
}

function arch(put: Put, colors: readonly string[]): void {
  colors.forEach((c, i) =>
    put(new TorusGeometry(6 - i * 0.24, 0.125, 8, 48, Math.PI), c, [0, 0.4, -3]),
  )
}

// ── 草原 ──
const LEAF = ['#6fc46a', '#ffb3cf', '#8fd27a', '#5fb767', '#ffc6db']
const meadow: IslandLook = {
  sea: '#88e0f8',
  shallow: '#c9f3fd',
  beach: '#fbe3b0',
  tiers: ['#b8d858', '#a5cf4e', '#c6e070'],
  stone: '#fff4d6',
  glow: '#c9a8ff',
  bits: ['#ff8fb8', '#ffffff', '#f8e028', '#c8a8f8'],
  plant(put, i) {
    const leaf = pick(LEAF, i)
    put(taper, '#b98556', [0, 0.22, 0], [0.14, 0.5, 0.14])
    put(ball, leaf, [0, 0.82, 0], [0.46, 0.44, 0.46])
    put(ball, leaf, [0.2, 1.12, 0.05], [0.3, 0.28, 0.3])
    put(ball, leaf, [-0.2, 1.05, -0.05], [0.28, 0.26, 0.28])
  },
  shore: starfish(['#ff8f7a', '#ffffff', '#ffd0a0']),
  peak(put) {
    put(new CylinderGeometry(0.42, 0.5, 1, 20), '#fff6e6', [0, 0.5, 0])
    put(cone, '#ff8fb8', [0, 1.38, 0], [0.68, 0.8, 0.68])
    put(tube, '#b98556', [0, 2.05, 0], [0.03, 0.7, 0.03])
    put(star, '#ffd93d', [0, 2.55, 0], [0.34, 0.34, 0.34])
  },
  backdrop: (put) => arch(put, ['#ff8f8f', '#ffc27a', '#ffe97a', '#a9e08a', '#8fd8f5', '#c8a8f8']),
}

// ── 海洋 ──
const CORAL = ['#ff7f8e', '#ff9f5a', '#c78bf0', '#ff8fc0']
const FISH = ['#ff9a3d', '#ffd84a', '#ff7f9f']
const ocean: IslandLook = {
  sea: '#35aee6',
  shallow: '#9fe8f5',
  beach: '#fff0cc',
  tiers: ['#f5d695', '#efc67c', '#fbe3ab'],
  stone: '#ffffff',
  glow: '#9fd8ff',
  bits: ['#ff9fb4', '#ffffff', '#8fe0d8', '#c8a8f8'],
  plant(put, i) {
    if (i % 3 === 2) {
      // 海草：三條彎彎的
      ;[-0.26, 0, 0.26].forEach((x, k) => {
        const n = k === 1 ? 6 : 4
        for (let j = 0; j < n; j++) {
          const sway = Math.sin(j * 1.1 + k * 2) * 0.09
          const w = 0.13 * (1 - j / (n + 3))
          put(ball, k === 1 ? '#3fb98a' : '#66cf9a', [x + sway, 0.12 + j * 0.2, 0], [w, 0.16, w])
        }
      })
      return
    }
    // 珊瑚：主幹加圓頭的分枝
    const c = pick(CORAL, i)
    put(taper, c, [0, 0.35, 0], [0.13, 0.75, 0.13])
    put(ball, c, [0, 0.98, 0], [0.16, 0.3, 0.16])
    // 分枝朝不同方向長，從旁邊看才不會扁扁的
    for (const [x, y, lean, len, yaw] of [
      [-0.24, 0.62, 0.75, 0.5, 0.5],
      [0.25, 0.72, -0.7, 0.5, 0.5],
      [-0.2, 0.9, 0.6, 0.4, -0.8],
      [0.2, 0.98, -0.55, 0.38, -0.8],
    ] as const) {
      const cos = Math.cos(yaw)
      const sin = Math.sin(yaw)
      put(tube, c, [x * 0.7 * cos, y, x * 0.7 * sin], [0.085, len, 0.085], [0, -yaw, lean])
      put(ball, c, [x * 1.5 * cos, y + len * 0.38, x * 1.5 * sin], [0.13, 0.13, 0.13])
    }
  },
  shore(put, i) {
    if (i % 2) return starfish(['#ff8f7a', '#ffb347'])(put, i)
    // 扇貝
    const c = pick(['#ffb3c8', '#ffffff', '#d9c2ff'], i)
    for (let k = -2; k <= 2; k++)
      put(ball, c, [k * 0.075, 0.09, -Math.abs(k) * 0.02], [0.055, 0.17, 0.05], [-0.5, 0, -k * 0.3])
    put(ball, c, [0, 0, 0.09], [0.1, 0.05, 0.06])
  },
  offshore(put, i) {
    if (i % 3 === 0) {
      // 小帆船
      put(ball, '#ff7a6b', [0, 0.06, 0], [0.5, 0.2, 0.22])
      put(tube, '#b98556', [0, 0.55, 0], [0.03, 0.9, 0.03])
      put(cone, '#ffffff', [0.17, 0.62, 0], [0.24, 0.72, 0.04])
      put(cone, '#ffe07a', [-0.14, 0.52, 0], [0.16, 0.5, 0.04])
    } else if (i % 3 === 1) {
      // 噴水的鯨魚
      put(ball, '#5b7fd6', [0, 0.1, 0], [0.55, 0.34, 0.36])
      put(ball, '#5b7fd6', [-0.55, 0.28, 0], [0.12, 0.2, 0.1], [0, 0, 0.5])
      put(ball, '#5b7fd6', [-0.66, 0.46, 0], [0.2, 0.07, 0.2])
      put(ball, '#2b2f55', [0.3, 0.2, 0.3], [0.045, 0.055, 0.03])
      put(tube, '#dff7ff', [0.05, 0.56, 0], [0.035, 0.3, 0.035])
      put(ball, '#dff7ff', [-0.06, 0.74, 0], [0.12, 0.06, 0.08])
      put(ball, '#dff7ff', [0.16, 0.74, 0], [0.12, 0.06, 0.08])
    } else {
      // 跳出水面的小魚
      const c = pick(FISH, i)
      put(ball, c, [0, 0.3, 0], [0.32, 0.2, 0.12], [0, 0, 0.35])
      put(cone, c, [-0.34, 0.17, 0], [0.17, 0.24, 0.05], [0, 0, -1.2])
      put(ball, '#ffffff', [0.17, 0.4, 0.09], [0.06, 0.06, 0.04])
      put(ball, '#2b2f55', [0.19, 0.4, 0.125], [0.03, 0.035, 0.02])
      put(ring, '#dff7ff', [0, 0.02, 0], [0.42, 0.42, 0.2], [LIE, 0, 0])
    }
  },
  peak(put) {
    // 燈塔
    for (let k = 0; k < 4; k++) {
      const lo = 0.5 - k * 0.055
      put(new CylinderGeometry(lo - 0.055, lo, 0.4, 24), k % 2 ? '#ffffff' : '#ff6b6b', [
        0,
        0.2 + k * 0.4,
        0,
      ])
    }
    put(tube, '#4a6fb0', [0, 1.64, 0], [0.42, 0.08, 0.42])
    put(tube, '#ffe97a', [0, 1.86, 0], [0.22, 0.36, 0.22])
    put(cone, '#ff6b6b', [0, 2.24, 0], [0.38, 0.42, 0.38])
    put(ball, '#ffd93d', [0, 2.5, 0], [0.08, 0.08, 0.08])
    put(ball, '#8a5a3a', [0, 0.2, 0.46], [0.13, 0.24, 0.05])
  },
  backdrop(put) {
    // 遠遠的小島
    for (const [x, z, s] of [
      [-4.6, -7.5, 1],
      [4.9, -7, 0.8],
    ] as const) {
      put(ball, '#fbe3b0', [x, -0.2, z], [1.7 * s, 0.7 * s, 1 * s])
      put(tube, '#b98556', [x, 1.1 * s, z], [0.1 * s, 1.7 * s, 0.1 * s], [0, 0, -0.12])
      for (let k = 0; k < 5; k++) {
        const a = -1.5 + k * 0.75
        put(
          ball,
          k % 2 ? '#4fb86f' : '#6fcf7d',
          [x + 0.1 * s + Math.sin(a) * 0.55 * s, (1.8 + Math.cos(a) * 0.28) * s, z],
          [0.13 * s, 0.6 * s, 0.2 * s],
          [0, 0, -a],
        )
      }
    }
  },
}

// ── 雪地 ──
const snow: IslandLook = {
  sea: '#7fbfe8',
  shallow: '#c4e6f8',
  beach: '#ffffff',
  tiers: ['#dbeefb', '#c6e1f6', '#e9f5fd'],
  stone: '#8db9de',
  glow: '#b8ccff',
  bits: ['#ffffff', '#a8d4f2', '#ffffff', '#ff9f9f'],
  plant(put, i) {
    if (i % 4 === 2) {
      // 雪人
      put(ball, '#ffffff', [0, 0.32, 0], [0.4, 0.36, 0.4])
      put(ball, '#ffffff', [0, 0.84, 0], [0.28, 0.27, 0.28])
      put(ring, '#ff6b6b', [0, 0.63, 0], [0.21, 0.21, 0.4], [LIE, 0, 0])
      put(cone, '#ff9a3d', [0, 0.84, 0.36], [0.05, 0.2, 0.05], [Math.PI / 2, 0, 0])
      put(ball, '#3b3f5a', [-0.1, 0.92, 0.245], [0.035, 0.04, 0.03])
      put(ball, '#3b3f5a', [0.1, 0.92, 0.245], [0.035, 0.04, 0.03])
      put(ball, '#3b3f5a', [0, 0.42, 0.385], [0.04, 0.04, 0.03])
      put(tube, '#5b6fc0', [0, 1.09, 0], [0.27, 0.05, 0.27])
      put(tube, '#5b6fc0', [0, 1.22, 0], [0.18, 0.25, 0.18])
      return
    }
    // 雪松：綠色三層，每層蓋一點雪
    const c = i % 2 ? '#4fa38a' : '#62b592'
    put(tube, '#a5754e', [0, 0.12, 0], [0.1, 0.3, 0.1])
    ;[
      [0.42, 0.5, 0.52],
      [0.76, 0.4, 0.46],
      [1.08, 0.29, 0.42],
    ].forEach(([y, r, h]) => {
      put(cone, c, [0, y!, 0], [r!, h!, r!])
      put(cone, '#ffffff', [0, y! + h! * 0.24, 0], [r! * 0.62, h! * 0.58, r! * 0.62])
    })
  },
  shore(put, i) {
    // 雪堆
    put(ball, '#eaf6ff', [0, 0, 0], [0.3, 0.16, 0.2])
    put(ball, '#ffffff', [i % 2 ? 0.2 : -0.2, 0, 0.04], [0.2, 0.1, 0.16])
  },
  offshore(put, i) {
    // 浮冰，有的上面站一隻企鵝
    put(puck(0.62, -0.1, 0.12, 0.06, 7), '#f4fbff', [0, 0, 0])
    if (i % 2) {
      put(gem, '#cdeafb', [0.1, 0.3, 0], [0.24, 0.42, 0.2])
      return
    }
    put(ball, '#3f4a78', [0, 0.45, 0], [0.22, 0.34, 0.2])
    put(ball, '#ffffff', [0, 0.41, 0.07], [0.16, 0.26, 0.15])
    put(ball, '#ffffff', [0, 0.64, 0.09], [0.13, 0.1, 0.1])
    put(ball, '#2b2f55', [-0.06, 0.67, 0.185], [0.025, 0.03, 0.02])
    put(ball, '#2b2f55', [0.06, 0.67, 0.185], [0.025, 0.03, 0.02])
    put(cone, '#ffb13d', [0, 0.61, 0.22], [0.045, 0.1, 0.045], [Math.PI / 2, 0, 0])
    put(ball, '#ffb13d', [-0.09, 0.13, 0.12], [0.08, 0.03, 0.1])
    put(ball, '#ffb13d', [0.09, 0.13, 0.12], [0.08, 0.03, 0.1])
  },
  peak(put) {
    // 冰屋
    put(new SphereGeometry(1, 28, 18), '#f8fdff', [0, 0, 0], [0.98, 1.02, 0.98])
    for (const y of [0.28, 0.58, 0.83]) {
      const r = Math.sqrt(1 - (y / 1.02) ** 2) * 0.98
      put(new TorusGeometry(r, 0.022, 6, 40), '#a9d2ee', [0, y, 0], [1, 1, 1], [LIE, 0, 0])
    }
    put(tube, '#dff1fc', [0, 0.16, 0.86], [0.42, 0.55, 0.42], [Math.PI / 2, 0, 0])
    put(tube, '#4a6a9c', [0, 0.14, 1.13], [0.29, 0.03, 0.29], [Math.PI / 2, 0, 0])
    put(tube, '#b98556', [0, 1.45, 0], [0.03, 0.95, 0.03])
    put(ball, '#ff6b6b', [0.22, 1.76, 0], [0.24, 0.13, 0.03])
    put(star, '#ffd93d', [0, 2.05, 0], [0.17, 0.17, 0.17])
  },
  backdrop(put) {
    // 遠方的雪山
    for (const [x, z, r, h] of [
      [-4.4, -8, 2.6, 4.4],
      [4.7, -8, 2.8, 4],
      [0.6, -9.5, 3, 5],
    ] as const) {
      put(cone, '#9dbfe4', [x, h / 2 - 0.6, z], [r, h, r])
      put(cone, '#ffffff', [x, h * 0.8 - 0.56, z], [r * 0.43, h * 0.43, r * 0.43])
    }
  },
}

// ── 糖果 ──
const SWEET = ['#ff7fb0', '#7fd6c2', '#ffb84a', '#b58cf0', '#ff8a7a']
function candyCane(put: Put, s: number): void {
  const n = 7
  for (let k = 0; k < n; k++)
    put(
      tube,
      k % 2 ? '#ffffff' : '#ff6b81',
      [0.16 * s, (0.075 + k * 0.13) * s, 0],
      [0.085 * s, 0.132 * s, 0.085 * s],
    )
  for (let k = 0; k <= 6; k++) {
    const a = (k / 6) * Math.PI
    put(
      ball,
      k % 2 ? '#ff6b81' : '#ffffff',
      [Math.cos(a) * 0.16 * s, (0.95 + Math.sin(a) * 0.2) * s, 0],
      [0.09 * s, 0.09 * s, 0.09 * s],
    )
  }
}
const candy: IslandLook = {
  sea: '#ff9fc6',
  shallow: '#ffe0ec',
  beach: '#d99a5b',
  tiers: ['#ffbdd6', '#ffe6bd', '#b9ecd4'],
  stone: '#d79a5c',
  glow: '#ffc4e6',
  bits: ['#ff7fb0', '#ffffff', '#7fd6c2', '#ffd84a'],
  plant(put, i) {
    const c = pick(SWEET, i)
    if (i % 3 === 1) return candyCane(put, 1.1)
    if (i % 3 === 2) {
      // 杯子蛋糕
      put(new CylinderGeometry(0.4, 0.29, 0.42, 14), pick(SWEET, i + 1), [0, 0.21, 0])
      put(ball, '#fff3e0', [0, 0.48, 0], [0.44, 0.22, 0.44])
      put(ball, '#fff3e0', [0, 0.68, 0], [0.31, 0.19, 0.31])
      put(ball, '#fff3e0', [0, 0.86, 0], [0.18, 0.15, 0.18])
      put(ball, '#ff5c7a', [0, 1.03, 0], [0.11, 0.11, 0.11])
      return
    }
    // 棒棒糖
    put(tube, '#ffffff', [0, 0.36, 0], [0.05, 0.75, 0.05])
    put(tube, c, [0, 0.98, 0], [0.45, 0.16, 0.45], [Math.PI / 2, 0, 0])
    put(ring, '#ffffff', [0, 0.98, 0.07], [0.31, 0.31, 0.3])
    put(ring, '#ffffff', [0, 0.98, 0.07], [0.13, 0.13, 0.3])
  },
  shore(put, i) {
    // 包起來的糖果
    const c = pick(SWEET, i)
    put(ball, c, [0, 0.1, 0], [0.16, 0.13, 0.13])
    put(cone, c, [-0.2, 0.1, 0], [0.11, 0.16, 0.11], [0, 0, LIE])
    put(cone, c, [0.2, 0.1, 0], [0.11, 0.16, 0.11], [0, 0, -LIE])
  },
  offshore(put, i) {
    // 游泳圈一樣漂著的甜甜圈
    const donut = new TorusGeometry(0.4, 0.19, 12, 28)
    put(donut, '#e0a868', [0, 0.06, 0], [1, 1, 1], [LIE, 0, 0])
    put(donut, pick(['#fff3e0', '#8a5a44', '#b58cf0'], i), [0, 0.12, 0], [1, 1, 0.92], [LIE, 0, 0])
    for (let k = 0; k < 9; k++) {
      const a = k * 0.7
      put(
        ball,
        pick(SWEET, k),
        [Math.sin(a) * 0.4, 0.29, Math.cos(a) * 0.4],
        [0.05, 0.025, 0.025],
        [0, k, 0],
      )
    }
  },
  peak(put) {
    // 三層蛋糕
    ;[
      [0.92, 0, 0.55, '#ff9fc4'],
      [0.66, 0.52, 0.5, '#fff0d6'],
      [0.4, 0.98, 0.45, '#9fe3cd'],
    ].forEach(([r, y, h, c]) => {
      const [rr, yy, hh] = [r as number, y as number, h as number]
      put(puck(rr, 0, hh, 0.09, 32), c as string, [0, yy, 0])
      const n = Math.round(rr * 16)
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2
        put(
          ball,
          '#ffffff',
          [Math.sin(a) * rr * 0.97, yy + hh - 0.07, Math.cos(a) * rr * 0.97],
          [0.11, k % 2 ? 0.16 : 0.1, 0.11],
        )
      }
    })
    put(tube, '#b58cf0', [0, 1.68, 0], [0.06, 0.5, 0.06])
    put(ball, '#ffb13d', [0, 2.04, 0], [0.09, 0.15, 0.09])
    for (const x of [-0.24, 0.24]) put(ball, '#ff4d6d', [x, 1.48, 0.12], [0.1, 0.1, 0.1])
  },
  backdrop(put) {
    // 紅白相間的糖果拱門
    const n = 16
    const part = new TorusGeometry(5.3, 0.34, 10, 6, Math.PI / n)
    for (let k = 0; k < n; k++)
      put(part, k % 2 ? '#ffffff' : '#ff6b8f', [0, 0.2, -3.4], [1, 1, 1], [0, 0, (k * Math.PI) / n])
  },
}

// ── 太空 ──
const CRYSTAL = ['#7fe8f0', '#ff9fe0', '#ffe97a', '#9fb8ff']
const space: IslandLook = {
  sea: '#4d3f9e',
  shallow: '#8f7be0',
  beach: '#b7a6ee',
  tiers: ['#9c86dd', '#8770cc', '#ad99e8'],
  stone: '#fff0b0',
  glow: '#b79cff',
  bits: ['#7fe8f0', '#ffe97a', '#ff9fe0', '#ffffff'],
  plant(put, i) {
    if (i % 4 === 2) {
      // 插在桿子上的小土星
      put(tube, '#e9e2ff', [0, 0.35, 0], [0.04, 0.7, 0.04])
      put(ball, pick(['#ffb86b', '#7fd6f0'], i >> 2), [0, 0.98, 0], [0.31, 0.31, 0.31])
      put(ring, '#ffe9b0', [0, 0.98, 0], [0.48, 0.48, 0.3], [LIE + 0.45, 0, 0])
      return
    }
    // 水晶
    const c = pick(CRYSTAL, i)
    put(gem, c, [0, 0.52, 0], [0.24, 0.72, 0.24])
    put(gem, c, [-0.27, 0.32, 0.06], [0.16, 0.46, 0.16], [0, 0, 0.35])
    put(gem, '#ffffff', [0.25, 0.28, 0.08], [0.13, 0.38, 0.13], [0, 0, -0.35])
  },
  shore(put, i) {
    // 隕石坑
    put(ring, i % 2 ? '#9c86dd' : '#cdbff7', [0, 0, 0], [0.22, 0.22, 0.4], [LIE, 0, 0])
    put(tube, '#7a65c4', [0, 0, 0], [0.2, 0.04, 0.2])
  },
  offshore(put, i) {
    if (i % 2) {
      // 小隕石
      put(ball, '#8d80b8', [0, 0.35, 0], [0.34, 0.28, 0.3])
      put(ball, '#a89bd0', [0.2, 0.46, 0.1], [0.18, 0.16, 0.18])
      return
    }
    // 小飛碟
    put(ball, '#e4e0f5', [0, 0.5, 0], [0.55, 0.14, 0.55])
    put(ball, '#7fe8f0', [0, 0.62, 0], [0.26, 0.24, 0.26])
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4
      put(
        ball,
        pick(['#ffe97a', '#ff9fe0'], k),
        [Math.sin(a) * 0.46, 0.47, Math.cos(a) * 0.46],
        [0.06, 0.06, 0.06],
      )
    }
  },
  peak(put) {
    // 火箭
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3 + Math.PI / 3
      put(
        ball,
        '#ff6b81',
        [Math.sin(a) * 0.42, 0.42, Math.cos(a) * 0.42],
        [0.07, 0.42, 0.24],
        [0, a, 0],
      )
    }
    put(tube, '#6a5a94', [0, 0.24, 0], [0.26, 0.2, 0.26])
    put(new SphereGeometry(1, 24, 18), '#ffffff', [0, 1.15, 0], [0.45, 0.95, 0.45])
    put(new ConeGeometry(1, 1, 24), '#ff6b81', [0, 2.02, 0], [0.31, 0.62, 0.31])
    put(ball, '#ffd93d', [0, 2.36, 0], [0.08, 0.08, 0.08])
    put(ring, '#ffb84a', [0, 1.3, 0.4], [0.18, 0.18, 0.3], [-0.12, 0, 0])
    put(ball, '#7fd6f0', [0, 1.3, 0.38], [0.16, 0.16, 0.07], [-0.12, 0, 0])
  },
  backdrop(put) {
    // 大土星和月亮
    put(new SphereGeometry(1, 28, 20), '#ffb86b', [-3.7, 2.6, -6], [1.15, 1.15, 1.15])
    put(
      new TorusGeometry(1, 0.1, 8, 56),
      '#ffe3b0',
      [-3.7, 2.6, -6],
      [1.85, 1.85, 0.6],
      [LIE + 0.55, 0, 0.25],
    )
    put(new SphereGeometry(1, 24, 16), '#f4eec8', [4.1, 3, -6], [0.8, 0.8, 0.8])
    put(ball, '#dcd3a6', [3.85, 3.25, -5.3], [0.16, 0.16, 0.1])
    put(ball, '#dcd3a6', [4.4, 2.9, -5.3], [0.22, 0.22, 0.1])
  },
}

export const ISLAND_LOOKS: Record<MapThemeId, IslandLook> = { meadow, ocean, snow, candy, space }
