import {
  CircleGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  PointLight,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three'
import type { FurnitureArtId, HatItem, OutfitItem, PetKind } from '@/types/pet'
import { bounceHeight, ROOM_D, ROOM_W, shotAt, swingAngle, WALL_H } from '@/lib/room3d'
import { buildFurniture, type Piece } from './furniture'
import { fence } from './garden'
import { PetModel, type Face } from './petModel'
import { lookOf, patternTexture } from './roomLooks'

/*
 * 3D 寵物小屋（只負責畫）：房間、家具、寵物、鏡頭、燈光。
 * 位置規則在 lib/room3d.ts，手指操作和寵物要做什麼在 PetRoom3D.vue。
 */
export interface Pose {
  x: number
  y: number
  z: number
}
export interface PetPose extends Pose {
  /** 面向哪裡：0 是鏡頭，正的往右轉 */
  yaw: number
  /** 躺下：0 站著～1 頭朝左躺平 */
  lie: number
  /** 擠壓：寬、高的倍率 */
  sx: number
  sy: number
  tilt: number
  /** 坐在家具上時不畫地上的影子 */
  grounded: boolean
  face: Face
  /** 走路的步伐（弧度），沒在走是 null */
  step: number | null
  wave: boolean
}
export type Hit = { kind: 'furniture'; id: string } | { kind: 'floor' } | { kind: 'wall' }

/** 寵物頭頂離腳底多高（泡泡放這裡） */
export const PET_TOP = 1.52
const MAX_PIXELS = 2_000_000
const FOV = 28
/** 鏡頭往下看幾度 */
const PITCH = 21
const RAD = Math.PI / 180
/** 關燈時會照亮旁邊的家具 */
const WARM: FurnitureArtId[] = ['xmas-tree', 'fireplace', 'moonlamp']

interface Entry {
  piece: Piece
  art: FurnitureArtId
  look?: string
}

export class RoomScene {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(FOV, 1, 0.5, 60)
  private paint = new MeshLambertMaterial({ vertexColors: true })
  private hemi = new HemisphereLight('#ffffff', '#d8c0ff', 2.1)
  private sun = new DirectionalLight('#fff0d8', 1.7)
  private moon = new PointLight('#b8a0ff', 0, 0, 1.2)
  private warm = new PointLight('#ffc870', 0, 7, 1.6)
  private shell = new Group()
  private shellId: string | null | undefined
  /** 戶外的天空（關燈時自己變暗） */
  private skies: MeshBasicMaterial[] = []
  private entries = new Map<string, Entry>()
  private pet = new Group()
  /** 傾斜、躺下、擠壓都在這層，外層只管位置和方向 */
  private petPose = new Group()
  private model: PetModel | null = null
  private blob: Mesh<CircleGeometry, MeshBasicMaterial>
  private ray = new Raycaster()
  private floorPlane = new Plane(new Vector3(0, 1, 0), 0)
  private wallPlane = new Plane(new Vector3(0, 0, 1), ROOM_D / 2)
  private v = new Vector3()
  private c = new Color()
  private night = new Color('#2f2766')
  private width = 1
  private height = 1
  private quality = 1

  /** 裝置不支援 3D 時會丟出錯誤，由外面改用平面小屋 */
  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    // 影子只在有東西動的時候重算
    this.renderer.shadowMap.autoUpdate = false
    this.scene.background = new Color('#e4d6fa')
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 1024)
    this.sun.shadow.bias = -0.0008
    this.sun.shadow.normalBias = 0.03
    this.sun.shadow.radius = 4
    Object.assign(this.sun.shadow.camera, {
      left: -8,
      right: 8,
      top: 5,
      bottom: -5,
      near: 1,
      far: 30,
    })
    this.sun.position.set(-4, 10, 9)
    this.moon.position.set(0, 4, 3)
    this.blob = new Mesh(
      new CircleGeometry(0.42, 28),
      new MeshBasicMaterial({
        color: '#2b1b5e',
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
      }),
    )
    this.blob.rotation.x = -Math.PI / 2
    this.blob.position.set(0, 0.075, 0.05)
    this.pet.add(this.petPose, this.blob)
    this.scene.add(this.shell, this.hemi, this.sun, this.moon, this.warm, this.pet)
  }

  setRoom(id: string | null): void {
    if (this.shellId === id) return
    this.shellId = id
    this.clearShell()
    const look = lookOf(id)
    // 地板和側牆往鏡頭這邊多鋪一段，畫面邊邊才不會看到房間外面
    const deep = ROOM_D + 9
    const zMid = -ROOM_D / 2 + deep / 2
    const high = WALL_H + 2
    const plane = (w: number, h: number, wall: boolean, pos: number[], rx: number, ry: number) => {
      const sky = wall && look.fence
      const map = patternTexture(wall ? look.wall : look.floor, w, h)
      // 戶外：天空不受光、三面剛好接起來，才看不出牆角
      if (sky) map.repeat.setX(Math.round(map.repeat.x))
      const material = sky ? new MeshBasicMaterial({ map }) : new MeshLambertMaterial({ map })
      if (sky) this.skies.push(material as MeshBasicMaterial)
      const m = new Mesh(new PlaneGeometry(w, h), material)
      m.position.set(pos[0]!, pos[1]!, pos[2]!)
      m.rotation.set(rx, ry, 0)
      m.receiveShadow = true
      m.userData.surface = wall ? 'wall' : 'floor'
      this.shell.add(m)
    }
    plane(ROOM_W, high, true, [0, high / 2, -ROOM_D / 2], 0, 0)
    plane(deep, high, true, [-ROOM_W / 2, high / 2, zMid], 0, Math.PI / 2)
    plane(deep, high, true, [ROOM_W / 2, high / 2, zMid], 0, -Math.PI / 2)
    plane(ROOM_W, deep, false, [0, 0, zMid], -Math.PI / 2, 0)
    const trim = new MeshLambertMaterial({ color: look.trim })
    const strip = (w: number, x: number, z: number, ry: number) => {
      const m = new Mesh(new PlaneGeometry(w, 0.2), trim)
      m.position.set(x, 0.1, z)
      m.rotation.y = ry
      m.receiveShadow = true
      this.shell.add(m)
    }
    strip(ROOM_W, 0, -ROOM_D / 2 + 0.015, 0)
    strip(deep, -ROOM_W / 2 + 0.015, zMid, Math.PI / 2)
    strip(deep, ROOM_W / 2 - 0.015, zMid, -Math.PI / 2)
    if (look.fence) this.shell.add(fence())
  }

  /** 房間裡要有哪些家具；沒列到的收掉，樣子變了的（花長大）重做。回傳新做的 id */
  setFurniture(list: readonly { id: string; art: FurnitureArtId; look?: string }[]): string[] {
    const same = list.filter((f) => {
      const e = this.entries.get(f.id)
      return e?.art === f.art && e.look === f.look
    })
    const keep = new Set(same.map((f) => f.id))
    for (const [id, e] of this.entries) {
      if (keep.has(id)) continue
      e.piece.dispose()
      this.entries.delete(id)
      this.renderer.shadowMap.needsUpdate = true
    }
    const added: string[] = []
    for (const { id, art, look } of list) {
      if (this.entries.has(id)) continue
      const piece = buildFurniture(art, this.paint, look)
      piece.group.userData.id = id
      this.scene.add(piece.group)
      this.entries.set(id, { piece, art, look })
      added.push(id)
      this.renderer.shadowMap.needsUpdate = true
    }
    return added
  }

  poseFurniture(id: string, p: Pose, scale: Pose, tilt: number): void {
    const g = this.entries.get(id)?.piece.group
    if (!g) return
    g.position.set(p.x, p.y, p.z)
    g.scale.set(scale.x, scale.y, scale.z)
    g.rotation.z = tilt
  }

  setPet(kind: PetKind, hat: HatItem | undefined, outfits: readonly OutfitItem[]): void {
    this.model?.dispose()
    this.model = new PetModel(kind, hat, outfits, this.paint)
    this.petPose.add(this.model.group)
    // 換了衣服或帽子，影子也要跟著換
    this.renderer.shadowMap.needsUpdate = true
  }

  posePet(p: PetPose, time: number): void {
    this.pet.position.set(p.x, 0, p.z)
    const g = this.petPose
    g.position.y = p.y
    // 鏡頭從上往下看，所以身體往後仰一點，臉和衣服才看得清楚
    g.rotation.set(-0.3 - 0.45 * p.lie, p.yaw, p.tilt + (p.lie * Math.PI) / 2, 'XYZ')
    const size = 1 - 0.12 * p.lie
    g.scale.set(p.sx * size, p.sy * size, p.sx * size)
    this.model?.look(p.face)
    this.model?.animate(time, p.step, p.wave)
    this.blob.visible = p.grounded
    const s = Math.max(0.4, 1 - p.y * 0.4)
    this.blob.scale.set(s, s * 0.7, 1)
  }

  /** 冒煙、寫字、雲飄過。active：這件家具剛被點、或寵物正在用 */
  private animatedAt = 0
  animate(active: (id: string) => boolean, time: number, dark: number): void {
    // 開關門要慢慢轉：用離上次幾秒來算，畫得快或慢都一樣
    const ease = 1 - Math.exp(-Math.max(0, time - this.animatedAt) * 8)
    this.animatedAt = time
    for (const [id, { piece }] of this.entries) {
      if (!piece.loose.length) continue
      const on = active(id)
      for (const { mesh, kind, home, phase } of piece.loose) {
        const [x, y] = home
        if (kind === 'steam') {
          const t = (time * 0.7 + phase) % 1
          mesh.visible = on
          mesh.position.y = y + t * 0.5
          mesh.position.x = x + Math.sin(t * 5 + phase * 6) * 0.05
          mesh.scale.setScalar(0.5 + t)
          mesh.material.opacity = Math.sin(t * Math.PI) * 0.75
        } else if (kind === 'pen') {
          mesh.position.x = x + (on ? Math.sin(time * 9) * 0.06 : 0)
          mesh.rotation.z = on ? Math.sin(time * 18) * 0.08 : 0
        } else if (kind === 'drop') {
          const t = (time * 1.3 + phase) % 1
          mesh.visible = on
          mesh.position.y = y * (1 - t) + 0.16 * t
        } else if (kind === 'bob') {
          mesh.position.y = y + Math.sin(time * 2.6) * 0.06
        } else if (kind === 'swim') {
          const z = home[2]
          const a = time * 0.32 + phase
          const hop = on ? Math.abs(Math.sin(time * 4.2 + phase)) : 0
          mesh.position.set(Math.cos(a) * x, y + hop * 0.34, Math.sin(a) * z)
          // 沿著圈圈的方向游，尾巴左右擺一下
          mesh.rotation.y =
            Math.atan2(-Math.cos(a) * z, -Math.sin(a) * x) + Math.sin(time * 5 + phase) * 0.12
        } else if (kind === 'sway' || kind === 'dip') {
          // 跟寵物一樣從不動慢慢盪起來（lib/room3d.ts 的 playMove）
          const soft = (mesh.userData.soft ?? 0) + ((on ? 1 : 0) - (mesh.userData.soft ?? 0)) * ease
          mesh.userData.soft = soft
          if (kind === 'sway') mesh.rotation.x = -swingAngle(time) * soft
          else mesh.position.y = y - Math.max(0, 0.25 - bounceHeight(time)) * 0.5 * soft
        } else if (kind === 'flame') {
          const t = Math.sin(time * (on ? 11 : 5) + phase)
          mesh.scale.set(1 - t * 0.06, (on ? 1.15 : 1) + t * 0.12, 1 - t * 0.06)
        } else if (kind === 'turn') {
          mesh.rotation.set(0, on ? time * 1.8 : mesh.rotation.y, 0.4, 'ZYX')
        } else if (kind === 'shoot') {
          const p = on ? shotAt(time) : home
          // 從寵物站的那一邊丟
          const flip = on && this.pet.position.x > piece.group.position.x ? -1 : 1
          mesh.position.set(p[0] * flip, p[1], p[2])
          mesh.rotation.x = on ? -time * 6 : 0
        } else if (kind === 'still') {
          continue
        } else if (kind === 'beat') {
          mesh.scale.setScalar(on ? 1 + Math.abs(Math.sin(time * 6.5 + phase)) * 0.16 : 1)
        } else if (kind === 'spin') {
          if (on) mesh.rotation.z = time * 5
        } else if (kind === 'door') {
          mesh.rotation.y += ((on ? phase : 0) - mesh.rotation.y) * ease
        } else if (kind === 'lid') {
          mesh.rotation.x += ((on ? -1.75 : 0) - mesh.rotation.x) * ease
        } else if (kind === 'ball') {
          const up = on ? 0.3 + Math.abs(Math.sin(time * 4.5)) * 0.5 : 0
          mesh.position.y += (y + up - mesh.position.y) * ease
        } else {
          mesh.position.x = x + (on ? Math.sin(time * 1.8 + phase) * 0.16 : 0)
          mesh.material.color.setScalar(1 - 0.45 * dark)
        }
      }
    }
  }

  /** dark：0 白天～1 關燈；time：秒，燈泡閃爍用；busy：聖誕樹閃快一點 */
  light(dark: number, time: number, busy: boolean): void {
    this.hemi.intensity = 2.1 - 1.4 * dark
    this.sun.intensity = 1.7 - 1.35 * dark
    this.moon.intensity = 5 * dark
    for (const m of this.skies) m.color.set('#ffffff').lerp(this.night, dark * 0.75)
    let tree: Object3D | null = null
    let best = WARM.length
    for (const { piece, art } of this.entries.values()) {
      // 暖暖的光只有一盞：聖誕樹、壁爐、月亮燈，照順序選一個
      const rank = WARM.indexOf(art)
      if (rank >= 0 && rank < best) {
        best = rank
        tree = piece.group
      }
      for (const g of piece.glows) {
        if (g.kind === 'sky') g.material.color.copy(g.base).lerp(this.night, dark)
        else if (g.kind === 'shade') {
          g.material.color.copy(g.base).lerp(this.c.set('#a8949c'), dark)
        } else {
          const on = 0.5 + 0.5 * Math.sin(time * (busy ? 9 : 2.6) + g.phase * 2.1)
          g.material.color
            .copy(g.base)
            .multiplyScalar(g.kind === 'star' ? 0.94 + 0.06 * on : 0.78 + 0.22 * on)
        }
      }
    }
    this.warm.intensity = tree ? 0.6 + 7 * dark : 0
    if (tree) this.warm.position.set(tree.position.x, 1.5, tree.position.z + 0.9)
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    const cap = Math.sqrt(MAX_PIXELS / (this.width * this.height))
    this.renderer.setPixelRatio(Math.min(pixelRatio, cap) * this.quality)
    this.renderer.setSize(this.width, this.height, false)
    this.camera.aspect = this.width / this.height
    this.camera.updateProjectionMatrix()
    this.renderer.shadowMap.needsUpdate = true
  }

  /** 跑不順時降一級：解析度變低，再不行就關掉影子。回傳還能不能再降 */
  lowerQuality(): boolean {
    if (this.quality > 0.75) {
      this.quality = 0.7
      return true
    }
    this.sun.castShadow = false
    return false
  }

  /** 房間中段看得到多寬的一半 */
  get halfView(): number {
    return Math.tan((FOV / 2) * RAD) * this.camera.aspect * this.distance
  }
  private distance = 10

  /** 鏡頭對準房間的 x；moved：有東西動過，影子要重算 */
  render(x: number, moved: boolean): void {
    this.aim(x)
    if (moved) this.renderer.shadowMap.needsUpdate = true
    this.scene.updateMatrixWorld()
    this.renderer.render(this.scene, this.camera)
  }

  /** 畫面上緣剛好是牆頂、下緣剛好是地板前緣，不管畫面多高都一樣 */
  private aim(x: number): void {
    const top = Math.tan((FOV / 2 - PITCH) * RAD)
    const bottom = Math.tan((-FOV / 2 - PITCH) * RAD)
    const front = ROOM_D / 2 + 0.15
    const z = (WALL_H - front * bottom - (ROOM_D / 2) * top) / (top - bottom)
    const y = -bottom * (z - front)
    this.camera.position.set(x, y, z)
    this.camera.rotation.set(-PITCH * RAD, 0, 0)
    this.camera.updateMatrixWorld()
    this.distance = z * Math.cos(PITCH * RAD) + (y - 1) * Math.sin(PITCH * RAD)
  }

  private cast(px: number, py: number): Raycaster {
    this.ray.setFromCamera(
      new Vector2((px / this.width) * 2 - 1, 1 - (py / this.height) * 2),
      this.camera,
    )
    return this.ray
  }

  /** 畫面上這一點是什麼（寵物不算，牠上面有真的按鈕）；skip：正在拖的那件 */
  pick(px: number, py: number): Hit {
    const list = [...this.shell.children, ...[...this.entries.values()].map((e) => e.piece.group)]
    // 還沒掉下來的水滴、熱氣看不到，也不能被點到
    const hit = this.cast(px, py)
      .intersectObjects(list, true)
      .find((h) => h.object.visible)
    let o: Object3D | null = hit?.object ?? null
    if (o?.userData.surface === 'floor') return { kind: 'floor' }
    for (; o; o = o.parent) {
      if (o.userData.id) return { kind: 'furniture', id: o.userData.id as string }
    }
    return { kind: 'wall' }
  }

  /** 手指指到地板的哪裡；指到牆上（看不到地板的方向）就是牆角 */
  onFloor(px: number, py: number): Pose {
    const hit = this.cast(px, py).ray.intersectPlane(this.floorPlane, this.v)
    if (hit && hit.z > -ROOM_D / 2) return { x: hit.x, y: 0, z: hit.z }
    return { ...this.onWall(px, py), y: 0 }
  }
  onWall(px: number, py: number): Pose {
    const hit = this.cast(px, py).ray.intersectPlane(this.wallPlane, this.v)
    return hit ? { x: hit.x, y: hit.y, z: hit.z } : { x: 0, y: 0, z: -ROOM_D / 2 }
  }

  /** 房間裡的一點在畫面哪裡；unit 是那裡 1 個單位長度有幾 px */
  project(p: Pose): { x: number; y: number; unit: number } {
    this.v.set(p.x, p.y, p.z)
    const depth = -this.v.applyMatrix4(this.camera.matrixWorldInverse).z
    this.v.set(p.x, p.y, p.z).project(this.camera)
    return {
      x: ((this.v.x + 1) / 2) * this.width,
      y: ((1 - this.v.y) / 2) * this.height,
      unit: this.height / 2 / (Math.tan((FOV / 2) * RAD) * depth),
    }
  }

  dispose(): void {
    this.entries.forEach((e) => e.piece.dispose())
    this.clearShell()
    this.model?.dispose()
    this.blob.geometry.dispose()
    this.blob.material.dispose()
    this.paint.dispose()
    this.sun.shadow.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }

  private clearShell(): void {
    this.skies = []
    for (const o of [...this.shell.children] as Mesh[]) {
      o.geometry.dispose()
      const m = o.material as MeshLambertMaterial
      m.map?.dispose()
      m.dispose()
      this.shell.remove(o)
    }
  }
}
