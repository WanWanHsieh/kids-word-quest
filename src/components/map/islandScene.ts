import {
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { facingGap, islandLayout, spotAt, TIERS, type Spot } from '@/lib/islandLayout'

/*
 * 3D 小島（只負責畫）：島、樹、關卡底座、鏡頭。
 * 數字以外的東西（星星、皇冠、寵物、按鈕）是疊在上面的一般網頁元素，位置由 project() 換算。
 * 所有不會動的東西合併成一個模型，平板才跑得動。
 */
export type PadState = 'locked' | 'current' | 'done'
export interface Pad {
  label: string
  state: PadState
}
export interface ScreenSpot {
  x: number
  y: number
  /** 1 個單位長度在畫面上是幾 px */
  unit: number
  visible: boolean
}

type Triple = [number, number, number]
const PAD_Y = 0.26
/** 一次最多畫這麼多點；超過就降低解析度 */
const MAX_PIXELS = 2_000_000

const PAD_COLORS: Record<PadState, { top: string; base: string; ink: string }> = {
  done: { top: '#ffe04a', base: '#dcb400', ink: '#5e4b00' },
  current: { top: '#ffab1a', base: '#c97800', ink: '#4a2b00' },
  locked: { top: '#f4eeff', base: '#b7a2e2', ink: '#6a5a94' },
}

function starGeometry(): BufferGeometry {
  const s = new Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    const q = i % 2 ? 0.5 : 1
    if (i) s.lineTo(Math.sin(a) * q, Math.cos(a) * q)
    else s.moveTo(Math.sin(a) * q, Math.cos(a) * q)
  }
  s.closePath()
  const g = new ExtrudeGeometry(s, {
    depth: 0.25,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 2,
  })
  g.center()
  return g
}

/** 圓角的圓盤 */
function puck(radius: number, y0: number, y1: number, round: number, seg: number): BufferGeometry {
  const pts = [new Vector2(0, y0), new Vector2(radius - round, y0)]
  for (let i = 0; i <= 6; i++) {
    const a = ((i / 6) * Math.PI) / 2
    pts.push(new Vector2(radius - round + round * Math.cos(a), y1 - round + round * Math.sin(a)))
  }
  pts.push(new Vector2(0, y1))
  return new LatheGeometry(pts, seg)
}

/** 收集不會動的零件，最後合併成一個模型 */
class Builder {
  private parts: BufferGeometry[] = []
  private dummy = new Object3D()

  add(geo: BufferGeometry, color: string, pos: Triple, scale: Triple = [1, 1, 1], rot?: Triple) {
    const g = geo.clone()
    if (!g.index) {
      g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, i) => i))
    }
    g.deleteAttribute('uv')
    this.dummy.position.set(...pos)
    this.dummy.scale.set(...scale)
    this.dummy.rotation.set(...(rot ?? [0, 0, 0]))
    this.dummy.updateMatrix()
    g.applyMatrix4(this.dummy.matrix)
    const c = new Color(color)
    const n = g.getAttribute('position').count
    const rgb = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) c.toArray(rgb, i * 3)
    g.setAttribute('color', new Float32BufferAttribute(rgb, 3))
    this.parts.push(g)
  }

  build(material: MeshLambertMaterial): Mesh {
    const mesh = new Mesh(mergeGeometries(this.parts), material)
    this.parts.forEach((g) => g.dispose())
    this.parts = []
    return mesh
  }
}

const at = (angle: number, r: number, y: number): Triple => [
  Math.sin(angle) * r,
  y,
  Math.cos(angle) * r,
]

function groundAt(r: number): number {
  for (let i = TIERS.length - 1; i > 0; i--) if (r < TIERS[i]!.outer) return TIERS[i]!.y
  return TIERS[0]!.y
}

export class IslandScene {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(32, 1, 0.5, 80)
  private world = new Group()
  private pads: Group[] = []
  private statics: Mesh[] = []
  private paint = new MeshLambertMaterial({ vertexColors: true })
  private flat = new Map<string, MeshLambertMaterial>()
  private baseGeo = puck(0.66, 0, 0.13, 0.05, 32)
  private topGeo = puck(0.57, 0.1, PAD_Y, 0.08, 32)
  private labelGeo = new PlaneGeometry(0.98, 0.98)
  private sun = new DirectionalLight('#fff0d8', 1.9)
  private width = 1
  private height = 1
  private quality = 1
  private yaw = 0
  private v = new Vector3()
  spots: Spot[] = []

  /** 裝置不支援 3D 時會丟出錯誤，由外面改用 2D 地圖 */
  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.shadowMap.enabled = true
    this.scene.add(this.world, new HemisphereLight('#ffffff', '#c9a8ff', 2))
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(1024, 1024)
    this.sun.shadow.bias = -0.0006
    this.sun.shadow.normalBias = 0.04
    this.sun.shadow.radius = 4
    Object.assign(this.sun.shadow.camera, {
      left: -9,
      right: 9,
      top: 9,
      bottom: -9,
      near: 1,
      far: 45,
    })
    this.sun.position.set(-8, 16, 11)
    this.scene.add(this.sun)
  }

  setPads(pads: readonly Pad[]): void {
    if (pads.length !== this.spots.length || this.statics.length === 0) {
      this.spots = islandLayout(pads.length)
      this.buildIsland()
    }
    this.clearPads()
    this.pads = pads.map((p, i) => {
      const s = this.spots[i]!
      const c = PAD_COLORS[p.state]
      const g = new Group()
      g.position.set(...at(s.angle, s.r, s.y - 0.02))
      const label = new Mesh(this.labelGeo, this.labelMaterial(p.label, c.ink))
      label.rotation.x = -Math.PI / 2
      label.position.y = PAD_Y + 0.012
      g.add(
        new Mesh(this.baseGeo, this.solid(c.base)),
        new Mesh(this.topGeo, this.solid(c.top)),
        label,
      )
      g.children.forEach((o) => (o.receiveShadow = o !== label))
      if (p.state === 'current') g.scale.setScalar(1.16)
      this.world.add(g)
      return g
    })
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    const cap = Math.sqrt(MAX_PIXELS / (this.width * this.height))
    this.renderer.setPixelRatio(Math.min(pixelRatio, cap) * this.quality)
    this.renderer.setSize(this.width, this.height, false)
    this.camera.aspect = this.width / this.height
    this.camera.updateProjectionMatrix()
  }

  /** 跑不順時降一級：解析度變低，再不行就關掉影子。回傳還能不能再降 */
  lowerQuality(): boolean {
    if (this.quality > 0.75) {
      this.quality = 0.7
    } else if (this.sun.castShadow) {
      this.sun.castShadow = false
      return false
    }
    return true
  }

  /** 鏡頭對準山路上的第 p 關 */
  render(p: number): void {
    const s = spotAt(this.spots, p)
    this.yaw = s.angle
    this.world.rotation.y = -s.angle
    // 數字永遠正對鏡頭，遠處的才不會歪一邊
    this.pads.forEach((g) => (g.rotation.y = s.angle))
    const half = this.camera.aspect < 1 ? 4.2 : 6.2
    const tan = Math.tan((this.camera.fov * Math.PI) / 360)
    const dist = Math.max(15, half / (tan * this.camera.aspect))
    const z = s.r - 2.1
    const y = s.y + 0.5
    this.camera.position.set(0, y + dist * 0.52, z + dist * 0.85)
    this.camera.lookAt(0, y, z)
    this.scene.updateMatrixWorld()
    this.camera.updateMatrixWorld()
    this.renderer.render(this.scene, this.camera)
  }

  shakePad(i: number, dx: number): void {
    const g = this.pads[i]
    const s = this.spots[i]
    if (g && s) g.position.set(...at(s.angle + dx / s.r, s.r, s.y - 0.02))
  }

  popPad(i: number, scale: number): void {
    this.pads[i]?.scale.setScalar(scale)
  }

  /** 島上的一點現在在畫面的哪裡 */
  project(angle: number, r: number, y: number): ScreenSpot {
    this.v.set(...at(angle, r, y)).applyMatrix4(this.world.matrixWorld)
    const dist = this.v.distanceTo(this.camera.position)
    this.v.project(this.camera)
    return {
      x: ((this.v.x + 1) / 2) * this.width,
      y: ((1 - this.v.y) / 2) * this.height,
      unit: this.height / 2 / (Math.tan((this.camera.fov * Math.PI) / 360) * dist),
      visible: facingGap(angle, this.yaw) < 1.6 && Math.abs(this.v.x) < 1.1,
    }
  }

  padSpot(i: number): ScreenSpot {
    const s = this.spots[i]!
    return this.project(s.angle, s.r, s.y + PAD_Y)
  }

  dispose(): void {
    this.clearPads()
    this.statics.forEach((m) => m.geometry.dispose())
    ;[this.baseGeo, this.topGeo, this.labelGeo].forEach((g) => g.dispose())
    this.flat.forEach((m) => m.dispose())
    this.paint.dispose()
    this.sun.shadow.dispose()
    this.renderer.dispose()
    // 馬上還給瀏覽器；不然每進出一次地圖就多佔一個，等回收才放
    this.renderer.forceContextLoss()
  }

  private solid(color: string): MeshLambertMaterial {
    let m = this.flat.get(color)
    if (!m) this.flat.set(color, (m = new MeshLambertMaterial({ color })))
    return m
  }

  private labelMaterial(text: string, ink: string): MeshBasicMaterial {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const x = c.getContext('2d')
    if (x) {
      x.fillStyle = ink
      x.font = `800 ${text.length > 2 ? 58 : 84}px Nunito, Arial, sans-serif`
      x.textAlign = 'center'
      x.textBaseline = 'middle'
      x.fillText(text, 64, 69)
    }
    const map = new CanvasTexture(c)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 4
    return new MeshBasicMaterial({ map, transparent: true })
  }

  private clearPads(): void {
    this.pads.forEach((g) => {
      const m = (g.children[2] as Mesh).material as MeshBasicMaterial
      m.map?.dispose()
      m.dispose()
      this.world.remove(g)
    })
    this.pads = []
  }

  private buildIsland(): void {
    this.statics.forEach((m) => {
      m.removeFromParent()
      m.geometry.dispose()
    })
    const b = new Builder()
    const o: Triple = [0, 0, 0]
    const [low, mid, top] = TIERS as [
      (typeof TIERS)[number],
      (typeof TIERS)[number],
      (typeof TIERS)[number],
    ]
    b.add(puck(10, -1.6, -0.25, 0.6, 72), '#88e0f8', o)
    b.add(puck(8.65, -0.5, -0.17, 0.06, 72), '#c9f3fd', o)
    b.add(puck(8.1, -0.4, 0.18, 0.28, 72), '#fbe3b0', o)
    b.add(puck(low.outer, 0, low.y, 0.28, 72), '#b8d858', o)
    b.add(puck(mid.outer, 0.5, mid.y, 0.28, 64), '#a5cf4e', o)
    b.add(puck(top.outer, 1.5, top.y, 0.28, 56), '#c6e070', o)

    const ball = new SphereGeometry(1, 14, 10)
    const trunk = new CylinderGeometry(0.1, 0.14, 0.5, 8)
    const star = starGeometry()
    const step = puck(0.42, 0, 1, 0.08, 20)

    // 山路的白石頭；換層的地方放階梯
    for (let i = 0; i < this.spots.length - 1; i++) {
      const a = this.spots[i]!
      const c = this.spots[i + 1]!
      if (a.tier !== c.tier) {
        const edge = TIERS[c.tier]!.outer
        const mid2 = (a.angle + c.angle) / 2
        for (let k = 0; k < 3; k++) {
          const h = ((c.y - a.y) * (k + 1)) / 3
          b.add(step, '#fff4d6', at(mid2, edge + 0.62 - k * 0.34, a.y - 0.02), [1, h, 1])
        }
        continue
      }
      for (let k = 2; k <= 5; k++) {
        const s = spotAt(this.spots, i + k / 7)
        b.add(ball, '#fff4d6', at(s.angle, s.r, s.y + 0.01), [0.13, 0.05, 0.13])
      }
    }

    const tree = (angle: number, r: number, s: number, leaf: string): void => {
      const y = groundAt(r)
      const put = (geo: BufferGeometry, color: string, p: Triple, q: Triple) => {
        const [x, , z] = at(angle, r, 0)
        const cos = Math.cos(angle)
        const sin = Math.sin(angle)
        b.add(
          geo,
          color,
          [x + (p[0] * cos + p[2] * sin) * s, y + p[1] * s, z + (p[2] * cos - p[0] * sin) * s],
          [q[0] * s, q[1] * s, q[2] * s],
        )
      }
      put(trunk, '#b98556', [0, 0.22, 0], [1, 1, 1])
      put(ball, leaf, [0, 0.82, 0], [0.46, 0.44, 0.46])
      put(ball, leaf, [0.2, 1.12, 0.05], [0.3, 0.28, 0.3])
      put(ball, leaf, [-0.2, 1.05, -0.05], [0.28, 0.26, 0.28])
    }
    const LEAF = ['#6fc46a', '#ffb3cf', '#8fd27a', '#5fb767', '#ffc6db']
    const FLOWER = ['#ff8fb8', '#ffffff', '#f8e028', '#c8a8f8']
    // 樹種在兩關中間，才不會擋到數字
    this.spots.forEach((s, i) => {
      const next = this.spots[i + 1]
      if (!next || next.tier !== s.tier || s.tier === 2) return
      const m = (s.angle + next.angle) / 2
      tree(m, s.r - 0.72, 0.72 + (i % 3) * 0.08, LEAF[i % LEAF.length]!)
      b.add(ball, FLOWER[i % 4]!, at(m + 0.09, s.r + 0.72, s.y + 0.06), [0.09, 0.08, 0.09])
      b.add(ball, FLOWER[(i + 1) % 4]!, at(m - 0.1, s.r + 0.6, s.y + 0.05), [0.07, 0.06, 0.07])
    })
    // 每層沒有關卡的那一段種成小樹林
    TIERS.slice(0, 2).forEach((t, k) => {
      const on = this.spots.filter((s) => s.tier === k)
      const from = on.length ? on[on.length - 1]!.angle + (k === 0 ? 1.1 : 1.3) : 0
      const to = (on.length ? on[0]!.angle : 0) + Math.PI * 2 - 0.45
      for (let a = from, j = 0; a < to; a += 1.15 / t.road + 0.03, j++) {
        tree(a, t.road + (j % 2 ? 0.42 : -0.4), 0.85 + (j % 3) * 0.1, LEAF[(j + k) % LEAF.length]!)
      }
    })
    ;['#ff8f7a', '#ffffff', '#ffd0a0', '#ff8f7a', '#ffffff'].forEach((c, i) => {
      const a = 0.3 + i * 1.27
      b.add(star, c, at(a, 7.66, 0.22), [0.18, 0.18, 0.18], [-Math.PI / 2, 0, a])
    })
    // 山頂的小屋和星星
    b.add(new CylinderGeometry(0.42, 0.5, 1, 20), '#fff6e6', [0, top.y + 0.5, 0])
    b.add(new ConeGeometry(0.68, 0.8, 20), '#ff8fb8', [0, top.y + 1.38, 0])
    b.add(new CylinderGeometry(0.03, 0.03, 0.7, 6), '#b98556', [0, top.y + 2.05, 0])
    const island = b.build(this.paint)
    island.castShadow = island.receiveShadow = true
    this.world.add(island)

    // 彩虹和山頂星星不跟著島轉，永遠面向鏡頭
    const colors = ['#ff8f8f', '#ffc27a', '#ffe97a', '#a9e08a', '#8fd8f5', '#c8a8f8']
    colors.forEach((c, i) => {
      b.add(new TorusGeometry(6 - i * 0.24, 0.125, 8, 48, Math.PI), c, [0, 0.4, -3])
    })
    b.add(star, '#ffd93d', [0, top.y + 2.55, 0], [0.34, 0.34, 0.34])
    const sky = b.build(this.paint)
    this.scene.add(sky)
    this.statics = [island, sky]
  }
}
