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
  playSpot,
  WALL_H,
  type Foot,
} from './room3d'

const all = SHOP.filter((i): i is FurnitureItem => i.category === 'furniture')
const floor = all.filter((i) => i.place === 'floor')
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
  it('全部家具都擺出來也不會疊在一起、不會超出房間', () => {
    const placed = settle(floor.map((i) => footOf(i)))
    placed.forEach((a, i) => {
      expect(clampFoot(a)).toEqual(a)
      placed.slice(i + 1).forEach((b) => expect(hit(a, b)).toBe(false))
    })
  })
  it('全部擠在同一點也排得開', () => {
    const placed = settle(floor.map((i) => footOf(i, 50, 80)))
    placed.forEach((a, i) => placed.slice(i + 1).forEach((b) => expect(hit(a, b)).toBe(false)))
  })
  it('排好的位置存檔再讀出來，不會又移動', () => {
    const once = settle(floor.map((i) => footOf(i, 50, 80)))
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
    const feet = settle(floor.map((i) => footOf(i)))
    floor.forEach((i, k) => {
      expect(isFree(playSpot(i.art, feet[k]!, feet).floor, feet)).toBe(true)
    })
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
