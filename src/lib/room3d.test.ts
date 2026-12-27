import { describe, expect, it } from 'vitest'
import type { FurnitureItem } from '@/types/pet'
import { clampSpot } from './petRoom'
import { SHOP } from '@/data/petRoom'
import {
  clampFoot,
  findPath,
  fromWallY,
  fromX,
  fromZ,
  isFree,
  nearestFree,
  ROOM_D,
  ROOM_W,
  settle,
  sizeOf,
  toWallY,
  toX,
  toZ,
  boardSpot,
  playMove,
  playSpot,
  shotAt,
  WALL_H,
  type Foot,
} from './room3d'

const all = SHOP.filter((i): i is FurnitureItem => i.category === 'furniture')
const floor = all.filter((i) => i.place === 'floor')
/** 全部家具的面積已經比一間房間大，分幾間擺：一間 24 件（實測 28 件以內都排得開） */
const rooms = Array.from({ length: Math.ceil(floor.length / 24) }, (_, n) =>
  floor.filter((_, i) => i % Math.ceil(floor.length / 24) === n),
)
const footOf = (i: FurnitureItem, x = i.x, y = i.y): Foot => ({
  ...sizeOf(i),
  x: toX(x),
  z: toZ(y),
})
const hit = (a: Foot, b: Foot) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.05 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 0.05

describe('位置換算', () => {
  it('換過去再換回來是同一個位置', () => {
    for (const y of [58, 70, 99]) expect(fromZ(toZ(y))).toBeCloseTo(y)
    for (const x of [0, 33, 100]) expect(fromX(toX(x))).toBeCloseTo(x)
  })
  it('平面小屋掛在牆上的地板家具，立體時靠牆站', () => {
    expect(toZ(30)).toBeCloseTo(-ROOM_D / 2)
  })
  it('牆上的東西不會超出牆壁，也不會掉到地上', () => {
    for (const i of all.filter((f) => f.place === 'wall')) {
      for (const y of [1, i.y, 99]) {
        const h = toWallY(i, y)
        expect(h).toBeGreaterThan(0)
        expect(h + sizeOf(i).h).toBeLessThan(WALL_H)
      }
      expect(fromWallY(toWallY(i, i.y))).toBeCloseTo(i.y)
    }
  })
})

describe('settle', () => {
  it.each(rooms)('一間擺 24 件也不會疊在一起、不會超出房間', (...list) => {
    const placed = settle(list.map((i) => footOf(i)))
    placed.forEach((a, i) => {
      expect(clampFoot(a)).toEqual(a)
      placed.slice(i + 1).forEach((b) => expect(hit(a, b)).toBe(false))
    })
  })
  it.each(rooms)('全部擠在同一點也排得開', (...list) => {
    const placed = settle(list.map((i) => footOf(i, 50, 80)))
    placed.forEach((a, i) => placed.slice(i + 1).forEach((b) => expect(hit(a, b)).toBe(false)))
  })
  it.each(rooms)('排好的位置存檔再讀出來，不會又移動', (...list) => {
    const once = settle(list.map((i) => footOf(i, 50, 80)))
    const saved = once.map((f) => ({
      ...f,
      x: toX(Math.round(fromX(f.x) * 10) / 10),
      z: toZ(Math.round(fromZ(f.z) * 10) / 10),
    }))
    settle(saved).forEach((f, i) => {
      expect(Math.abs(f.x - once[i]!.x)).toBeLessThan(0.02)
      expect(Math.abs(f.z - once[i]!.z)).toBeLessThan(0.02)
    })
  })
  it('沒撞到的留在原位；撞到時是後放的讓開', () => {
    const a: Foot = { x: 0, z: 0, w: 2, d: 1 }
    const [p, q] = settle([a, { ...a, x: 0.3 }])
    expect(p).toEqual(a)
    expect(hit(p!, q!)).toBe(false)
  })
})

describe('會帶著寵物動的家具', () => {
  it('溜滑梯：從上面溜到下面再跳回來', () => {
    expect(playMove('slide', 0, 0)).toMatchObject({ x: 0, y: 0 })
    const end = playMove('slide', 0, 1.9)!
    expect(end.x).toBeGreaterThan(0.8)
    expect(end.y).toBeLessThan(-0.5)
    expect(playMove('slide', 0, 3.2)!.y).toBeCloseTo(0)
  })
  it('一開始不會突然跳走，其他家具不會動', () => {
    for (const art of ['slide', 'swing', 'trampoline'] as const) {
      const m = playMove(art, 0.5, 0)!
      expect(Math.hypot(m.x, m.y, m.z)).toBeLessThan(0.001)
    }
    expect(playMove('sofa', 1, 1)).toBeNull()
  })
  it('彈跳床和鞦韆不會跳進地板、不會飛出房間', () => {
    for (let t = 0; t < 8; t += 0.1) {
      for (const art of ['swing', 'trampoline', 'slide'] as const) {
        const m = playMove(art, t, t)!
        expect(m.y).toBeGreaterThan(-0.7)
        expect(m.y).toBeLessThan(1)
        expect(Math.abs(m.z)).toBeLessThan(0.8)
      }
    }
  })
  it('投籃：球一圈接一圈，不會突然跳到別的地方', () => {
    let [x, y, z] = shotAt(0)
    for (let t = 0.02; t < 4; t += 0.02) {
      const [a, b, c] = shotAt(t)
      expect(Math.hypot(a - x, b - y, c - z)).toBeLessThan(0.35)
      ;[x, y, z] = [a, b, c]
    }
  })
})

describe('寵物走路', () => {
  const wall: Foot = { x: 0, z: -0.8, w: 1, d: 3 }
  it('沒東西擋就直直走', () => {
    expect(findPath({ x: -2, z: 0 }, { x: 2, z: 1 }, [])).toEqual([{ x: 2, z: 1 }])
  })
  it('家具擋住就繞過去，路上不會穿過家具', () => {
    let at = { x: -2, z: -1 }
    const path = findPath(at, { x: 2, z: -1 }, [wall])
    expect(path.length).toBeGreaterThan(1)
    for (const p of path) {
      for (let t = 0; t <= 1; t += 0.05) {
        const s = { x: at.x + (p.x - at.x) * t, z: at.z + (p.z - at.z) * t }
        expect(Math.abs(s.x - wall.x) < wall.w / 2 && Math.abs(s.z - wall.z) < wall.d / 2).toBe(
          false,
        )
      }
      at = p
    }
    expect(at.x).toBeCloseTo(2)
  })
  it('要去的地方有家具：走到旁邊最近的空位', () => {
    expect(isFree(nearestFree({ x: 0, z: -0.8 }, [wall]), [wall])).toBe(true)
  })
  it('完全被圍住也不會壞掉', () => {
    const block: Foot = { x: 0, z: 0, w: ROOM_W, d: ROOM_D }
    expect(findPath({ x: 0, z: 0 }, { x: 3, z: 1 }, [block]).length).toBeGreaterThan(0)
  })
})

describe('playSpot', () => {
  it('每件地板家具寵物都有地方站', () => {
    for (const list of rooms) {
      const feet = settle(list.map((i) => footOf(i)))
      list.forEach((i, k) => {
        expect(isFree(playSpot(i.art, feet[k]!, feet).floor, feet)).toBe(true)
      })
    }
  })
  it('衣櫃、冰箱這種高的：站斜前方，旁邊有別的家具也看得到寵物', () => {
    for (const art of ['wardrobe', 'mirror', 'fridge', 'sink'] as const) {
      const f = clampFoot(
        footOf(
          floor.find((i) => i.art === art)!,
          50,
          74,
        ),
      )
      const next: Foot = { x: f.x - f.w / 2 - 0.6, z: f.z, w: 0.8, d: 0.6 }
      const p = playSpot(art, f, [f, next]).floor
      expect(p.z).toBeGreaterThan(f.z + f.d / 2 + 0.3)
      expect(Math.abs(p.x - f.x)).toBeGreaterThan(f.w / 2)
    }
  })
  it('靠右牆的聖誕樹：站左邊', () => {
    const tree = floor.find((i) => i.art === 'xmas-tree')!
    const f = clampFoot(footOf(tree, 99))
    expect(playSpot('xmas-tree', f, [f]).floor.x).toBeLessThan(f.x)
  })
})

describe('boardSpot', () => {
  it('從左邊來就從左邊上床，不繞到右邊', () => {
    const bed = floor.find((i) => i.art === 'bed')!
    const f = clampFoot(footOf(bed, 72, 88))
    const p = boardSpot(f, { x: f.x - 4, z: 0 }, [f])
    expect(isFree(p, [f])).toBe(true)
    expect(p.x).toBeLessThan(f.x - f.w / 2)
  })
})

describe('牆上家具拖到最高', () => {
  it('存檔後位置不變，不會放手就往下彈', () => {
    for (const i of all.filter((f) => f.place === 'wall')) {
      const top = toWallY(i, 0)
      expect(toWallY(i, clampSpot(i, 50, fromWallY(top)).y)).toBeCloseTo(top, 1)
    }
  })
})
