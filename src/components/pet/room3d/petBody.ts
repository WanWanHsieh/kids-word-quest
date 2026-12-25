import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Mesh,
  MeshLambertMaterial,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { Triple } from '@/components/three/builder'
import { Kit } from './furniture'

/*
 * 3D 寵物的身形：把 PetAvatar 的輪廓（正面圖）轉一圈變成立體，臉和衣服都用原圖的座標貼上去，
 * 所以跟平面版是同一隻。這裡的 x、y 都是 PetAvatar 的 viewBox 座標（0 0 160 170）。
 */
/** 原圖 1 格是幾個單位長度 */
export const S = 0.0093
/** 前後比左右扁一點 */
const DEEP = 0.84
const MID = 80
/** 腳底 */
const FOOT = 158

export const px = (x: number): number => (x - MID) * S
export const py = (y: number): number => (FOOT - y) * S

/** 輪廓的右半邊，由下往上：[半徑, y] */
const PROFILE: [number, number][] = []
function trace(p: readonly [number, number][]): void {
  const [a, b, c, d] = p as [[number, number], [number, number], [number, number], [number, number]]
  for (let i = PROFILE.length ? 1 : 0; i <= 18; i++) {
    const t = i / 18
    const u = 1 - t
    const at = (k: 0 | 1): number =>
      u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]
    PROFILE.push([Math.max(0, at(0) - MID), at(1)])
  }
}
// 跟 PetAvatar 的 BODY 右半邊一樣
trace([
  [80, 150],
  [108, 150],
  [134, 136],
  [136, 100],
])
trace([
  [136, 100],
  [138, 68],
  [122, 36],
  [80, 36],
])

/** 身體在這個高度有多胖 */
export function girth(y: number): number {
  for (let i = 1; i < PROFILE.length; i++) {
    const [r0, y0] = PROFILE[i - 1]!
    const [r1, y1] = PROFILE[i]!
    if (y <= y0 && y >= y1) return y0 === y1 ? r1 : r0 + ((r1 - r0) * (y0 - y)) / (y0 - y1)
  }
  return 0
}

/** 正面身體表面上的一點；lift：浮起來幾格 */
export function onSkin(x: number, y: number, lift = 0): Vector3 {
  const r = girth(y) + lift
  const dx = x - MID
  return new Vector3(dx * S, py(y), Math.sqrt(Math.max(0, r * r - dx * dx)) * DEEP * S)
}

/** 混色：t 0 是 a、1 是 b */
export const mix = (a: string, b: string, t: number): string =>
  `#${new Color(a).lerp(new Color(b), t).getHexString()}`

/** 身體表面（或衣服上）的一個位置，有自己的左右、上下、前後 */
export interface Spot3 {
  rot: Triple
  /** 往右 u、往上 v、往外 w（單位長度） */
  at(u: number, v: number, w?: number): Triple
}
export function facing(p: Vector3, n: Vector3): Spot3 {
  const yaw = Math.atan2(n.x, n.z)
  const pitch = -Math.asin(Math.max(-1, Math.min(1, n.y)))
  const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
  const up = new Vector3().crossVectors(n, right)
  return {
    rot: [pitch, yaw, 0],
    at: (u, v, w = 0) =>
      p.clone().addScaledVector(right, u).addScaledVector(up, v).addScaledVector(n, w).toArray(),
  }
}
/** 正面 (x, y) 這個點，朝著身體外面 */
export function spotOn(x: number, y: number, lift: number): Spot3 {
  const p = onSkin(x, y, lift)
  const dx = onSkin(x + 1, y, lift).sub(onSkin(x - 1, y, lift))
  const dy = onSkin(x, y - 1, lift).sub(onSkin(x, y + 1, lift))
  return facing(p, new Vector3().crossVectors(dx, dy).normalize())
}
/** 項鍊繞脖子一圈，前面比較低；a：0 是正前方 */
export function neckSpot(a: number, lift: number): Spot3 {
  const y = 110 + 12 * ((1 + Math.cos(a)) / 2) ** 4
  const r = (girth(y) + lift) * S
  return facing(
    new Vector3(Math.sin(a) * r, py(y), Math.cos(a) * r * DEEP),
    new Vector3(Math.sin(a), -0.15, Math.cos(a)).normalize(),
  )
}
export interface Hem {
  top: number
  bottom: number
  flare: number
  waves?: number
  wave?: number
}
/** 裙襬上的一點：t 0 腰～1 下擺 */
export function hemPoint(h: Hem, t: number, a: number, lift = 0): Vector3 {
  const w = Math.sin(a * (h.waves ?? 0)) * (h.wave ?? 0) * t
  const r = girth(h.top) + 2 + lift + h.flare * t ** 0.75 + w
  return new Vector3(
    Math.sin(a) * r * S,
    py(h.top + (h.bottom - h.top) * t ** 1.25 - w * 0.5),
    Math.cos(a) * r * DEEP * S,
  )
}
export const hemSpot = (h: Hem, t: number, a: number, lift = 0.5): Spot3 =>
  facing(hemPoint(h, t, a, lift), new Vector3(Math.sin(a), 0.55, Math.cos(a)).normalize())

export function heartGeometry(r: number): ExtrudeGeometry {
  const s = new Shape()
  s.moveTo(0, -r)
  s.bezierCurveTo(-r * 0.5, -r * 0.55, -r * 1.15, -r * 0.1, -r * 1.05, r * 0.4)
  s.bezierCurveTo(-r * 0.95, r * 0.95, -r * 0.2, r, 0, r * 0.45)
  s.bezierCurveTo(r * 0.2, r, r * 0.95, r * 0.95, r * 1.05, r * 0.4)
  s.bezierCurveTo(r * 1.15, -r * 0.1, r * 0.5, -r * 0.55, 0, -r)
  return puffy(s, r * 0.3)
}
export const puffy = (s: Shape, d: number): ExtrudeGeometry =>
  new ExtrudeGeometry(s, {
    depth: d,
    bevelSize: d * 0.6,
    bevelThickness: d * 0.6,
    bevelSegments: 3,
    curveSegments: 10,
  })

export class PetKit extends Kit {
  /** 半透明的零件（太空頭盔、仙女翅膀），不能跟別的合併 */
  glass: Mesh[] = []
  clear(geo: BufferGeometry, color: string, opacity: number, pos: Triple): void {
    const m = new Mesh(
      geo,
      new MeshLambertMaterial({ color, transparent: true, opacity, depthWrite: false }),
    )
    m.position.set(...pos)
    this.glass.push(m)
  }
  /** 沿著身體表面畫線 */
  line(color: string, width: number, lift: number, pts: readonly [number, number][]): void {
    const v: Vector3[] = []
    pts.forEach(([x, y], i) => {
      const next = pts[i + 1]
      for (let j = 0; j < (next ? 4 : 1); j++) {
        const t = j / 4
        v.push(onSkin(x + ((next?.[0] ?? x) - x) * t, y + ((next?.[1] ?? y) - y) * t, lift))
      }
    })
    const r = (width / 2) * S
    this.shape(new TubeGeometry(new CatmullRomCurve3(v), v.length * 3, r, 8), color, [0, 0, 0])
    for (const p of [v[0]!, v[v.length - 1]!]) this.orb(color, p.toArray(), r)
  }
  /** 項鍊的繩子 */
  chain(color: string, thick: number, lift: number): void {
    const v = Array.from({ length: 40 }, (_, i) => {
      return new Vector3(...neckSpot((i / 40) * Math.PI * 2, lift).at(0, 0))
    })
    this.shape(
      new TubeGeometry(new CatmullRomCurve3(v, true), 80, thick * S, 8, true),
      color,
      [0, 0, 0],
    )
  }
  /** 裙襬上的線：沿著 t 或 a 走 */
  seam(color: string, width: number, pts: readonly Vector3[]): void {
    this.shape(
      new TubeGeometry(new CatmullRomCurve3([...pts]), pts.length * 2, (width / 2) * S, 6),
      color,
      [0, 0, 0],
    )
  }
  skin(color: string): void {
    this.shape(
      new LatheGeometry(
        PROFILE.map(([r, y]) => new Vector2(r * S, py(y))),
        44,
      ),
      color,
      [0, 0, 0],
      [1, 1, DEEP],
    )
  }
  /** 貼在身體上的橢圓（肚子、眼睛、臉頰） */
  patch(color: string, cx: number, cy: number, rx: number, ry: number, lift: number): void {
    const RINGS = 5
    const SEG = 28
    const pos: number[] = []
    const index: number[] = []
    const put = (q: number, a: number): void => {
      const v = onSkin(cx + rx * q * Math.cos(a), cy + ry * q * Math.sin(a), lift)
      pos.push(v.x, v.y, v.z)
    }
    put(0, 0)
    for (let r = 1; r <= RINGS; r++) {
      for (let i = 0; i < SEG; i++) put(r / RINGS, (i / SEG) * Math.PI * 2)
    }
    const at = (r: number, i: number): number => 1 + (r - 1) * SEG + (i % SEG)
    for (let i = 0; i < SEG; i++) {
      index.push(0, at(1, i + 1), at(1, i))
      for (let r = 1; r < RINGS; r++) {
        index.push(at(r, i), at(r, i + 1), at(r + 1, i))
        index.push(at(r, i + 1), at(r + 1, i + 1), at(r + 1, i))
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    this.shape(g, color, [0, 0, 0])
  }
  /** 沿著身體畫線（嘴巴、閉起來的眼睛）：跟 SVG 的 Q 曲線一樣，起點、控制點、終點 */
  stroke(color: string, width: number, ...q: [number, number, number, number, number, number]) {
    const [x0, y0, cx, cy, x1, y1] = q
    const pts = Array.from({ length: 11 }, (_, i) => {
      const t = i / 10
      const u = 1 - t
      return onSkin(
        u * u * x0 + 2 * u * t * cx + t * t * x1,
        u * u * y0 + 2 * u * t * cy + t * t * y1,
        1,
      )
    })
    const r = (width / 2) * S
    this.shape(new TubeGeometry(new CatmullRomCurve3(pts), 16, r, 8), color, [0, 0, 0])
    for (const p of [pts[0]!, pts[10]!]) this.orb(color, [p.x, p.y, p.z], r)
  }
  /** 穿在身上的一圈布，從 top 到 bottom */
  cloth(color: string, top: number, bottom: number, lift = 2.5): void {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const y = bottom + ((top - bottom) * i) / 8
      return new Vector2((girth(y) + lift) * S, py(y))
    })
    this.shape(new LatheGeometry(pts, 44), color, [0, 0, 0], [1, 1, DEEP])
  }
  /** 繞身體一圈的繩子、圍巾、領口 */
  ring(color: string, y: number, thick: number, lift = 1): void {
    this.shape(
      new TorusGeometry((girth(y) + lift) * S, thick * S, 10, 44),
      color,
      [0, py(y), 0],
      [1, DEEP, 1],
      [Math.PI / 2, 0, 0],
    )
  }
  /** 裙襬、披風：從腰往外張開。只畫一段：t 從 from 到 to、角度從 a0 到 a1；inside：畫裡面那一面 */
  frill(
    color: string,
    h: Hem,
    {
      from = 0,
      to = 1,
      a0 = 0,
      a1 = Math.PI * 2,
      inside = false,
    }: { from?: number; to?: number; a0?: number; a1?: number; inside?: boolean } = {},
  ): void {
    const SEG = Math.max(36, (h.waves ?? 0) * 6)
    const ROWS = 5
    const pos: number[] = []
    const index: number[] = []
    for (let j = 0; j <= ROWS; j++) {
      const t = from + ((to - from) * j) / ROWS
      for (let i = 0; i <= SEG; i++) {
        pos.push(...hemPoint(h, t, a0 + ((a1 - a0) * i) / SEG, inside ? -0.6 : 0).toArray())
      }
    }
    for (let j = 0; j < ROWS; j++) {
      for (let i = 0; i < SEG; i++) {
        const a = j * (SEG + 1) + i
        const b = a + SEG + 1
        if (inside) index.push(a, a + 1, b, a + 1, b + 1, b)
        else index.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    this.shape(g, color, [0, 0, 0])
  }
  tube(color: string, points: readonly Triple[], r: number): void {
    const pts = points.map((p) => new Vector3(...p))
    this.shape(new TubeGeometry(new CatmullRomCurve3(pts), 24, r, 10), color, [0, 0, 0])
    for (const p of [points[0]!, points[points.length - 1]!]) this.orb(color, p, r)
  }
}
