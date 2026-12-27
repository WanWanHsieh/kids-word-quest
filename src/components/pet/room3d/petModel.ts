import { CylinderGeometry, Group, Mesh, type MeshLambertMaterial, type Object3D } from 'three'
import type { HatItem, OutfitItem, PetKind } from '@/types/pet'
import { PetKit, px, py, S } from './petBody'
import { COVERS, COVERS_BACK, HATS, iconHat } from './petHats'
import { OUTFITS, sleeveOf } from './petWear'

/** 立體寵物。原點在兩腳中間的地上，臉朝 z 正向 */
export type Face = 'open' | 'sleep' | 'happy'
const INK = '#3a2a4a'
/** 恐龍的刺、貓耳朵都用這個圓錐 */
const spike = (r: number, h: number): CylinderGeometry => new CylinderGeometry(r * 0.16, r, h, 18)

export class PetModel {
  readonly group = new Group()
  private faces: Record<Face, Mesh>
  private arms: Mesh[] = []
  private feet: Mesh[] = []
  private tail: Mesh
  private kit = new PetKit()

  constructor(
    pet: PetKind,
    hat: HatItem | undefined,
    outfits: readonly OutfitItem[],
    private paint: MeshLambertMaterial,
  ) {
    const k = this.kit
    k.skin(pet.body)
    k.patch(pet.belly, 80, 122, 32, 19, 0.6)
    for (const s of [-1, 1]) k.patch(pet.cheek, 80 + s * 40, 104, 10, 6, 0.8)
    this.ears(pet, !!hat && COVERS.has(hat.id), !!hat && COVERS_BACK.has(hat.id))
    if (pet.ears === 'cat') {
      k.stroke(INK, 3.2, 72, 100, 76, 106, 80, 100)
      k.stroke(INK, 3.2, 80, 100, 84, 106, 88, 100)
    } else k.stroke(INK, 3.2, 72, 100, 80, 109, 88, 100)
    if (pet.ears === 'bunny') k.patch('#f08aa8', 80, 97, 3.5, 2.5, 1.6)
    for (const o of outfits) OUTFITS[o.shape](k, o.color)
    const model = hat && HATS[hat.id]
    model?.(k)
    this.part()
    const icon = hat && !model ? iconHat(hat) : null
    if (icon) this.group.add(icon)

    // 三種表情：張開、閉著睡、瞇眼笑
    const open = [-1, 1].map((s) => 80 + s * 22)
    for (const [i, x] of open.entries()) {
      const inward = i ? -2 : 2
      k.patch('#ffffff', x, 84, 11, 13, 1)
      k.patch(INK, x + inward, 87, 7.5, 7.5, 1.6)
      k.patch('#ffffff', x + inward + 3, 83, 2.8, 2.8, 2.1)
      k.patch('#ffffff', x + inward - 2, 91, 1.3, 1.3, 2.1)
    }
    const eyes = this.part()
    for (const x of open) k.stroke(INK, 4.2, x - 10, 86, x, 94, x + 10, 86)
    const shut = this.part()
    for (const x of open) k.stroke(INK, 4.2, x - 10, 90, x, 77, x + 10, 90)
    this.faces = { open: eyes, sleep: shut, happy: this.part() }

    // 手、腳、尾巴會動，各自一個模型，轉軸在肩膀、腳踝、屁股
    const sleeve = sleeveOf(outfits)
    for (const s of [-1, 1]) {
      k.orb(pet.body, [s * 0.03, -0.1, 0.03], [9 * S, 14 * S, 9 * S], [0, 0, s * 0.42])
      if (sleeve) {
        k.orb(sleeve, [s * 0.01, -0.05, 0.03], [10.5 * S, 11 * S, 10.5 * S], [0, 0, s * 0.42])
      }
      const arm = this.part()
      arm.position.set(px(80 + s * 53), py(104), 0.04)
      this.arms.push(arm)
      k.orb(pet.body, [0, 0, 0.05], [15 * S, 8 * S, 19 * S])
      const foot = this.part()
      foot.position.set(px(80 + s * 22), py(150), 0.14)
      this.feet.push(foot)
    }
    this.buildTail(pet)
    this.tail = this.part()
    this.tail.position.set(0, py(132), -0.34)
    if (k.glass.length) this.group.add(...k.glass)
    k.close()
    this.look('open')
  }

  look(face: Face): void {
    for (const [f, m] of Object.entries(this.faces)) m.visible = f === face
  }

  /** step：走路走到第幾步（弧度），沒在走是 null；wave：開心時揮手 */
  animate(time: number, step: number | null, wave: boolean): void {
    const [la, ra] = this.arms as [Mesh, Mesh]
    const [lf, rf] = this.feet as [Mesh, Mesh]
    const s = step === null ? 0 : Math.sin(step)
    lf.position.z = 0.14 + s * 0.14
    rf.position.z = 0.14 - s * 0.14
    lf.position.y = py(150) + Math.max(0, step === null ? 0 : Math.cos(step)) * 0.07
    rf.position.y = py(150) + Math.max(0, step === null ? 0 : -Math.cos(step)) * 0.07
    la.rotation.x = -s * 0.8
    ra.rotation.x = s * 0.8
    const up = wave ? 1.5 + Math.sin(time * 9) * 0.35 : 0
    la.rotation.z = -up
    ra.rotation.z = up
    this.tail.rotation.y = Math.sin(time * (wave ? 9 : 2.6)) * 0.3
  }

  dispose(): void {
    this.group.removeFromParent()
    this.group.traverse((o: Object3D) => {
      if (!(o instanceof Mesh)) return
      o.geometry.dispose()
      if (o.material !== this.paint) {
        o.material.map?.dispose()
        o.material.dispose()
      }
    })
  }

  /** 把目前收集的零件變成一個模型 */
  private part(): Mesh {
    const m = this.kit.build(this.paint)
    m.castShadow = true
    this.group.add(m)
    return m
  }

  private ears(pet: PetKind, covered: boolean, low: boolean): void {
    const k = this.kit
    if (pet.ears === 'cat') {
      for (const s of [-1, 1]) {
        k.shape(spike(0.24, 0.42), pet.body, [s * 0.29, 1.11, 0], [1, 1, 0.5], [0, 0, -s * 0.38])
        k.orb(pet.body, [s * 0.366, 1.305, 0], [0.038, 0.038, 0.019])
        k.shape(
          spike(0.13, 0.25),
          pet.cheek,
          [s * 0.3, 1.11, 0.09],
          [1, 1, 0.35],
          [-0.12, 0, -s * 0.38],
        )
      }
    } else if (pet.ears === 'bunny') {
      for (const s of [-1, 1]) {
        k.orb(pet.body, [s * 0.255, 1.34, -0.02], [14 * S, 36 * S, 9 * S], [0, 0, -s * 0.21])
        k.orb(pet.cheek, [s * 0.255, 1.33, 0.045], [7 * S, 26 * S, 3 * S], [0, 0, -s * 0.21])
      }
    } else {
      // 頭頂三根（跟平面版一樣），背上再兩根
      const c = '#ffb02e'
      k.shape(spike(0.12, 0.26), c, [-0.2, 1.12, 0], undefined, [0, 0, 0.35])
      if (!covered) k.shape(spike(0.14, 0.32), c, [0.02, 1.24, 0])
      k.shape(spike(0.12, 0.26), c, [0.24, 1.11, 0], undefined, [0, 0, -0.4])
      if (!low) k.shape(spike(0.13, 0.26), c, [0, 0.98, -0.34], undefined, [-0.95, 0, 0])
      k.shape(spike(0.12, 0.24), c, [0, 0.68, -0.48], undefined, [-1.4, 0, 0])
    }
  }

  private buildTail(pet: PetKind): void {
    const k = this.kit
    if (pet.ears === 'cat') {
      k.tube(
        pet.body,
        [
          [0, 0, 0],
          [0.3, -0.04, -0.12],
          [0.56, 0.08, -0.1],
          [0.6, 0.34, -0.06],
        ],
        0.055,
      )
    } else if (pet.ears === 'bunny') k.orb(pet.belly, [0.06, 0, -0.1], 0.15)
    else {
      for (let i = 0; i <= 10; i++) {
        const t = i / 10
        const r = 0.2 * (1 - t * 0.8)
        k.orb(pet.body, [0.62 * t, -0.03 + 0.26 * t * t, -0.04 - 0.12 * Math.sin(t * 3)], r)
      }
    }
  }
}
