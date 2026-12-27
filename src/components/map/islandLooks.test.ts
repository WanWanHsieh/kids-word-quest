import { describe, expect, it } from 'vitest'
import { MeshBasicMaterial } from 'three'
import { getBooks } from '@/data/books'
import { Builder } from '@/components/three/builder'
import { DEFAULT_THEME, MAP_LOOKS, themeOf } from '@/lib/mapThemes'
import { decorations } from '@/lib/mapLayout'
import { ISLAND_LOOKS, type IslandLook, type Put, stand } from './islandLooks'

const looks = Object.entries(ISLAND_LOOKS)

function boxOf(draw: (put: Put) => void) {
  const b = new Builder()
  draw(stand(b, 0, 0, 0, 1))
  const geo = b.build(new MeshBasicMaterial()).geometry
  geo.computeBoundingBox()
  return geo.boundingBox!
}

describe('地圖主題', () => {
  it('每本書的主題都有登記，沒指定就用草原', () => {
    const missing = getBooks().filter((b) => !MAP_LOOKS[themeOf(b)] || !ISLAND_LOOKS[themeOf(b)])
    expect(missing.map((b) => b.id)).toEqual([])
    expect(themeOf({})).toBe(DEFAULT_THEME)
    expect(themeOf(undefined)).toBe(DEFAULT_THEME)
  })

  it('平面版的裝飾每一種都用得到、沒有重複', () => {
    for (const l of Object.values(MAP_LOOKS)) {
      expect(new Set(l.decos).size).toBe(l.decos.length)
      const used = new Set(decorations(5000, l.decos).map((d) => d.char))
      expect(used.size).toBe(l.decos.length)
    }
  })

  it.each(looks)('%s：路旁的東西夠小，不會擋到數字', (_id, look: IslandLook) => {
    for (let i = 0; i < 12; i++) {
      const box = boxOf((put) => look.plant(put, i))
      expect(Math.max(-box.min.x, box.max.x)).toBeLessThanOrEqual(0.6)
      expect(box.max.y).toBeLessThanOrEqual(1.5)
      expect(box.min.y).toBeLessThan(0.05)
    }
  })

  it.each(looks)('%s：岸邊、海上、山頂、背景都做得出來', (_id, look: IslandLook) => {
    for (let i = 0; i < 5; i++) {
      expect(boxOf((put) => look.shore(put, i)).max.y).toBeLessThan(0.6)
      // 太高會擋住最下層的關卡
      const high = look.offshore ? boxOf((put) => look.offshore!(put, i)).max.y : 0
      expect(high).toBeLessThan(1.2)
    }
    const peak = boxOf(look.peak)
    expect(peak.max.y).toBeLessThan(3)
    expect(peak.max.x).toBeLessThan(1.15)
    expect(boxOf(look.backdrop).max.z).toBeLessThan(0)
  })
})
