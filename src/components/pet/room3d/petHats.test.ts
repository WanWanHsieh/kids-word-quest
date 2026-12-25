import { describe, expect, it } from 'vitest'
import { SHOP } from '@/data/petRoom'
import { PETS } from '@/data/petRoom'
import type { HatItem, OutfitItem } from '@/types/pet'
import { MeshLambertMaterial, Mesh } from 'three'
import { HATS } from './petHats'
import { PetModel } from './petModel'

const hats = SHOP.filter((i): i is HatItem => i.category === 'hat')
const outfits = SHOP.filter((i): i is OutfitItem => i.category === 'outfit')

describe('3D 寵物的帽子和衣服', () => {
  it.each(hats)('$name 有立體造型', (h) => {
    expect(HATS[h.id]).toBeDefined()
  })
  it.each([...hats, ...outfits])('$name 的模型沒有壞掉的座標', (i) => {
    const m = new PetModel(
      PETS[0]!,
      i.category === 'hat' ? i : undefined,
      i.category === 'outfit' ? [i] : [],
      new MeshLambertMaterial(),
    )
    m.group.traverse((o) => {
      if (!(o instanceof Mesh)) return
      const bad = [...o.geometry.getAttribute('position').array].some((n) => !Number.isFinite(n))
      expect(bad).toBe(false)
    })
    m.dispose()
  })
})
