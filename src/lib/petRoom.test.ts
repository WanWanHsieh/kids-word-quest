import { describe, expect, it } from 'vitest'
import { emptyProgress, migrate, starsFromRecords, VERSION } from './progressStorage'
import {
  bagItems,
  shopItems,
  actionFor,
  furnitureAt,
  petSpot,
  restSpot,
  addStars,
  adjustStars,
  buyItem,
  cleanStarInput,
  clampSpot,
  clearReward,
  equip,
  hatchPet,
  isEquipped,
  moveFurniture,
  previewLook,
  shortBy,
  goRoom,
  awayRoomOf,
} from './petRoom'
import {
  CATEGORIES,
  FLOOR_TOP,
  GIFT_ITEM_ID,
  getItem,
  getOutfits,
  PETS,
  ROOM_RATIO,
  SHOP,
} from '@/data/petRoom'
import { countHan } from './zhuyin'
import type { FurnitureItem, ShopItem } from '@/types/pet'

function item(id: string): ShopItem {
  const it = getItem(id)
  if (!it) throw new Error(`沒有 ${id}`)
  return it
}

function furn(id: string): FurnitureItem {
  const it = item(id)
  if (it.category !== 'furniture') throw new Error(`${id} 不是家具`)
  return it
}
const ids = (list: { id: string }[] | undefined): string[] => (list ?? []).map((f) => f.id)

describe('過關給星星', () => {
  it('第一次過關 3 顆，重玩 1 顆', () => {
    expect(clearReward(undefined)).toBe(3)
    expect(clearReward(0)).toBe(3)
    expect(clearReward(3)).toBe(1)
  })

  it('拿到星星：可用和總共拿過的都加', () => {
    const d = emptyProgress()
    addStars(d, 3)
    addStars(d, 1)
    expect(d.wallet).toBe(4)
    expect(d.earned).toBe(4)
  })
})

describe('星星商店', () => {
  it('買東西只扣可用星星，總共拿過的不變', () => {
    const d = emptyProgress()
    addStars(d, 10)
    expect(buyItem(d, item('hat-top'))).toBe('bought')
    expect(d.wallet).toBe(2)
    expect(d.earned).toBe(10)
    expect(d.owned).toEqual(['hat-top'])
  })

  it('星星不夠買不到，會知道還差幾顆', () => {
    const d = emptyProgress()
    addStars(d, 5)
    const crown = item('hat-crown')
    expect(shortBy(d, crown)).toBe(7)
    expect(buyItem(d, crown)).toBe('short')
    expect(d.wallet).toBe(5)
    expect(d.owned).toEqual([])
  })

  it('只送不賣的東西買不到', () => {
    const d = emptyProgress()
    addStars(d, 50)
    expect(buyItem(d, item('furn-xmas-tree'))).toBe('gift')
    expect(d.owned).toEqual([])
  })

  it('買過的不會再扣一次', () => {
    const d = emptyProgress()
    addStars(d, 20)
    buyItem(d, item('furn-plant'))
    expect(buyItem(d, item('furn-plant'))).toBe('owned')
    expect(d.wallet).toBe(17)
  })

  it('買到的從商店移到包包；只送不賣的收到才在包包，商店永遠沒有', () => {
    const ids = (list: { id: string }[]) => list.map((i) => i.id)
    const d = emptyProgress()
    addStars(d, 20)
    expect(ids(shopItems(d, 'furniture'))).toContain('furn-plant')
    expect(bagItems(d, 'furniture')).toEqual([])

    buyItem(d, item('furn-plant'))
    expect(ids(shopItems(d, 'furniture'))).not.toContain('furn-plant')
    expect(ids(bagItems(d, 'furniture'))).toEqual(['furn-plant'])
    expect(bagItems(d, 'hat')).toEqual([])

    expect(ids(shopItems(d, 'furniture'))).not.toContain('furn-xmas-tree')
    d.owned.push('furn-xmas-tree')
    expect(ids(shopItems(d, 'furniture'))).not.toContain('furn-xmas-tree')
    expect(ids(bagItems(d, 'furniture'))).toContain('furn-xmas-tree')
  })
})

describe('孵蛋與打扮', () => {
  it('孵蛋送的帽子直接擁有並戴上，不扣星星', () => {
    const d = emptyProgress()
    hatchPet(d, 'cat', '  咪咪 ', item(GIFT_ITEM_ID))
    expect(d.pet).toMatchObject({ kind: 'cat', name: '咪咪', hat: GIFT_ITEM_ID })
    expect(d.owned).toEqual([GIFT_ITEM_ID])
    expect(d.wallet).toBe(0)
  })

  it('帽子同時只能戴一頂，再點一次是脫下', () => {
    const d = emptyProgress()
    addStars(d, 30)
    hatchPet(d, 'bunny', '糖糖')
    buyItem(d, item('hat-cap'))
    buyItem(d, item('hat-top'))
    equip(d, item('hat-cap'))
    equip(d, item('hat-top'))
    expect(d.pet?.hat).toBe('hat-top')
    expect(equip(d, item('hat-top'))).toBe(false)
    expect(d.pet?.hat).toBeNull()
  })

  it('不同位置的衣服可以一起穿', () => {
    const d = emptyProgress()
    addStars(d, 50)
    hatchPet(d, 'cat', '咪咪')
    for (const id of ['outfit-scarf', 'outfit-tutu', 'outfit-cape', 'outfit-shirt']) {
      buyItem(d, item(id))
      equip(d, item(id))
    }
    expect(d.pet?.outfits).toEqual(['outfit-scarf', 'outfit-tutu', 'outfit-cape', 'outfit-shirt'])
  })

  it('同一個位置只能穿一件：穿領結會換掉圍巾，再點一次是脫下', () => {
    const d = emptyProgress()
    addStars(d, 50)
    hatchPet(d, 'cat', '咪咪')
    for (const id of ['outfit-scarf', 'outfit-bowtie', 'outfit-tutu']) buyItem(d, item(id))
    equip(d, item('outfit-scarf'))
    equip(d, item('outfit-tutu'))
    equip(d, item('outfit-bowtie'))
    expect(d.pet?.outfits).toEqual(['outfit-tutu', 'outfit-bowtie'])
    expect(equip(d, item('outfit-bowtie'))).toBe(false)
    expect(d.pet?.outfits).toEqual(['outfit-tutu'])
  })

  it('新衣服也照位置換：毛衣換掉條紋衣、翅膀換掉披風、紗裙換掉蓬蓬裙', () => {
    const d = emptyProgress()
    addStars(d, 200)
    hatchPet(d, 'cat', '咪咪')
    const ids = [
      'outfit-shirt',
      'outfit-cape',
      'outfit-tutu',
      'outfit-sweater',
      'outfit-angel',
      'outfit-tulle',
    ]
    for (const id of ids) buyItem(d, item(id))
    for (const id of ids.slice(0, 3)) equip(d, item(id))
    for (const id of ids.slice(3)) equip(d, item(id))
    expect(d.pet?.outfits).toEqual(['outfit-sweater', 'outfit-angel', 'outfit-tulle'])
  })

  it('清單找不到的衣服 id 穿別的衣服時會留著；畫的時候同位置只畫一件', () => {
    const d = emptyProgress()
    addStars(d, 50)
    hatchPet(d, 'cat', '咪咪')
    if (d.pet) d.pet.outfits = ['gone', 'outfit-scarf', 'outfit-bowtie']
    buyItem(d, item('outfit-tutu'))
    equip(d, item('outfit-tutu'))
    expect(d.pet?.outfits).toContain('gone')
    expect(getOutfits(d.pet?.outfits ?? []).map((o) => o.id)).toEqual([
      'outfit-bowtie',
      'outfit-tutu',
    ])
  })

  it('試穿衣服也照位置換，不改存檔', () => {
    const d = emptyProgress()
    addStars(d, 50)
    const pet = hatchPet(d, 'cat', '咪咪')
    buyItem(d, item('outfit-scarf'))
    equip(d, item('outfit-scarf'))
    expect(previewLook(pet, item('outfit-bowtie')).outfits).toEqual(['outfit-bowtie'])
    expect(previewLook(pet, item('outfit-cape')).outfits).toEqual(['outfit-scarf', 'outfit-cape'])
    expect(pet.outfits).toEqual(['outfit-scarf'])
  })

  it('家具可以擺很多件，也可以收起來', () => {
    const d = emptyProgress()
    addStars(d, 30)
    hatchPet(d, 'dino', '豆豆')
    buyItem(d, item('furn-plant'))
    buyItem(d, item('furn-sofa'))
    equip(d, item('furn-plant'))
    equip(d, item('furn-sofa'))
    expect(ids(d.pet?.furniture)).toEqual(['furn-plant', 'furn-sofa'])
    expect(d.pet?.furniture[0]).toEqual({ id: 'furn-plant', x: 30, y: 90 })
    equip(d, item('furn-plant'))
    expect(ids(d.pet?.furniture)).toEqual(['furn-sofa'])
  })

  it('新擺出來的家具放在畫面中間附近（at），高度用預設的', () => {
    const d = emptyProgress()
    addStars(d, 30)
    hatchPet(d, 'dino', '豆豆')
    buyItem(d, item('furn-clock'))
    equip(d, item('furn-clock'), { x: 72 })
    expect(d.pet?.furniture).toEqual([{ id: 'furn-clock', x: 72, y: 44 }])
  })

  it('拖曳家具：換位置、移到最前面；牆上的也能拖到地板', () => {
    const d = emptyProgress()
    addStars(d, 30)
    hatchPet(d, 'dino', '豆豆')
    for (const id of ['furn-clock', 'furn-plant']) {
      buyItem(d, item(id))
      equip(d, item(id))
    }
    moveFurniture(d, 'furn-clock', 40, 95)
    expect(ids(d.pet?.furniture)).toEqual(['furn-plant', 'furn-clock'])
    const clock = d.pet?.furniture[1]
    expect(clock?.x).toBe(40)
    expect(clock?.y).toBe(95)
    moveFurniture(d, 'furn-bear', 10, 10)
    expect(ids(d.pet?.furniture)).toEqual(['furn-plant', 'furn-clock'])
  })

  it('試擺時拖到的位置，買下後就放在那裡', () => {
    const d = emptyProgress()
    addStars(d, 30)
    hatchPet(d, 'dino', '豆豆')
    const pet = d.pet
    if (!pet) throw new Error('應該已經孵出寵物')
    const spot = { x: 30, y: 40 }
    const look = previewLook(pet, item('furn-bear'), spot)
    expect(look.furniture.find((f) => f.id === 'furn-bear')).toEqual({ id: 'furn-bear', ...spot })
    buyItem(d, item('furn-bear'))
    equip(d, item('furn-bear'), spot)
    expect(d.pet?.furniture.find((f) => f.id === 'furn-bear')).toEqual({ id: 'furn-bear', ...spot })
  })

  it('家具可以放任何地方，但整件不出房間', () => {
    const sofa = clampSpot(furn('furn-sofa'), -20, 10)
    expect(sofa.y).toBeLessThan(FLOOR_TOP)
    expect(sofa.x).toBeGreaterThan(0)
    const pic = clampSpot(furn('furn-picture'), 150, 90)
    expect(pic.x).toBeLessThan(100)
    expect(pic.y).toBe(90)
    const top = clampSpot(furn('furn-picture'), 50, 0)
    expect(top.y).toBe(furn('furn-picture').h + 1)
    expect(clampSpot(furn('furn-rug'), 50, 200).y).toBe(99)
  })

  it('沒買的東西不能穿', () => {
    const d = emptyProgress()
    hatchPet(d, 'cat', '咪咪')
    expect(equip(d, item('bg-stars'))).toBe(false)
    expect(d.pet?.background).toBeNull()
  })

  it('試穿只影響畫面，不改存檔', () => {
    const d = emptyProgress()
    const pet = hatchPet(d, 'cat', '咪咪')
    const look = previewLook(pet, item('furn-bear'))
    expect(ids(look.furniture)).toEqual(['furn-bear'])
    expect(pet.furniture).toEqual([])
    expect(isEquipped(pet, item('furn-bear'))).toBe(false)
  })
})

describe('進度 v1 → v2', () => {
  const v1 = {
    version: 1,
    muted: false,
    books: {
      tep02: {
        'day-1': { stars: 3, mistakes: [], plays: 3 },
        'day-2': { stars: 3, mistakes: ['one'], plays: 1 },
      },
    },
  }

  it('舊玩家的星星從紀錄換算：第一次 3 顆，重玩每次 1 顆', () => {
    const d = migrate(v1)
    expect(d.version).toBe(VERSION)
    expect(d.wallet).toBe(3 + 2 + 3)
    expect(d.earned).toBe(8)
    expect(d.owned).toEqual([])
    expect(d.pet).toBeNull()
    expect(starsFromRecords(d.books)).toBe(8)
  })

  it('沒穿衣服的舊存檔轉成空的衣服清單', () => {
    const pet = { kind: 'cat', name: '咪咪', hat: null, furniture: [] }
    expect(
      migrate({ ...v1, version: 2, wallet: 0, pet: { ...pet, outfit: null } }).pet?.outfits,
    ).toEqual([])
    expect(migrate({ ...v1, version: 2, wallet: 0, pet }).pet?.outfits).toEqual([])
  })

  it('v3 的衣服清單照存的讀，壞掉的 id 丟掉', () => {
    const d = migrate({
      ...v1,
      version: 3,
      wallet: 0,
      earned: 8,
      pet: {
        kind: 'cat',
        name: '咪咪',
        outfits: ['outfit-scarf', 7, 'outfit-tutu'],
        furniture: [],
      },
    })
    expect(d.pet?.outfits).toEqual(['outfit-scarf', 'outfit-tutu'])
  })

  it('v2 存的錢包照存的數字，不重算；身上那件衣服搬進衣服清單', () => {
    const d = migrate({
      ...v1,
      version: 2,
      wallet: 1,
      earned: 8,
      owned: ['hat-top', 'hat-top', 5],
      pet: {
        kind: 'cat',
        name: '咪咪',
        hat: 'hat-top',
        outfit: 'outfit-cape',
        furniture: ['x', 1],
      },
    })
    expect(d.wallet).toBe(1)
    expect(d.earned).toBe(8)
    expect(d.owned).toEqual(['hat-top'])
    expect(d.pet).toEqual({
      kind: 'cat',
      name: '咪咪',
      hat: 'hat-top',
      outfits: ['outfit-cape'],
      room: 'living',
      away: {},
      background: null,
      furniture: [{ id: 'x', x: 50, y: 90 }],
    })
  })

  it('v3 只存家具 id：放在預設位置', () => {
    const d = migrate({
      ...v1,
      version: 3,
      wallet: 0,
      pet: { kind: 'cat', name: '咪咪', outfits: [], furniture: ['furn-sofa', 'furn-sofa'] },
    })
    expect(d.pet?.furniture).toEqual([{ id: 'furn-sofa', x: 16, y: 86 }])
  })

  it('v4 的家具位置照存的讀，超出範圍拉回 0～100、壞掉的用預設', () => {
    const d = migrate({
      ...v1,
      version: 4,
      wallet: 0,
      pet: {
        kind: 'cat',
        name: '咪咪',
        outfits: [],
        furniture: [
          { id: 'furn-bed', x: 120, y: 70 },
          { id: 'furn-rug', x: 'a' },
          { x: 3, y: 3 },
        ],
      },
    })
    expect(d.pet?.furniture).toEqual([
      { id: 'furn-bed', x: 100, y: 70 },
      { id: 'furn-rug', x: 50, y: 96 },
    ])
  })

  it('v2 的錢包壞掉當 0，不重算（不把花掉的星星補回來）', () => {
    const d = migrate({ ...v1, version: 2, wallet: null, earned: 8 })
    expect(d.wallet).toBe(0)
    expect(d.earned).toBe(8)
  })

  it('壞掉的錢包和寵物不會讓進度消失', () => {
    const d = migrate({ ...v1, wallet: -5, earned: 'a', pet: { kind: 'cat', name: '  ' } })
    expect(d.wallet).toBe(8)
    expect(d.pet).toBeNull()
    expect(Object.keys(d.books.tep02 ?? {})).toHaveLength(2)
  })
})

describe('寵物小屋清單', () => {
  it('id 不重複、價格 3～15、注音數量對得上', () => {
    const ids = SHOP.map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const i of SHOP) {
      expect(i.price).toBeGreaterThanOrEqual(i.giftOnly ? 0 : 3)
      expect(i.price).toBeLessThanOrEqual(15)
      expect(i.zy.trim().split(/\s+/)).toHaveLength(countHan(i.name))
    }
    for (const p of PETS) expect(p.zy.trim().split(/\s+/)).toHaveLength(countHan(p.name))
  })

  it('每件家具都有英文可以念，而且不重複', () => {
    const en = SHOP.flatMap((i) => (i.category === 'furniture' ? [i.en] : []))
    for (const w of en) expect(w).toMatch(/^[A-Za-z]+( [a-z]+)*$/)
    expect(new Set(en).size).toBe(en.length)
  })

  it('每件家具的預設位置都在能放的地方', () => {
    for (const it of SHOP) {
      if (it.category !== 'furniture') continue
      expect({ id: it.id, ...clampSpot(it, it.x, it.y) }).toEqual({ id: it.id, x: it.x, y: it.y })
    }
  })

  it('四類都有商品，送的禮物在清單裡', () => {
    for (const c of CATEGORIES) expect(SHOP.some((i) => i.category === c.id)).toBe(true)
    expect(getItem(GIFT_ITEM_ID)).toBeDefined()
  })
})

describe('寵物跟家具玩', () => {
  const furn = (id: string, x?: number, y?: number) => {
    const item = getItem(id)
    if (item?.category !== 'furniture') throw new Error(id)
    return { item, x: x ?? item.x, y: y ?? item.y }
  }

  it('床睡覺、桌子吃點心，沒列到的家具跳一下', () => {
    expect(actionFor(furn('furn-bed').item)).toBe('sleep')
    expect(actionFor(furn('furn-table').item)).toBe('eat')
    expect(actionFor(furn('furn-rug').item)).toBe('roll')
    expect(actionFor(furn('furn-lamp').item)).toBe('hop')
    expect(actionFor(furn('furn-chair').item)).toBe('sit')
    expect(actionFor(furn('furn-desk').item)).toBe('study')
    expect(actionFor(furn('furn-kitchen').item)).toBe('cook')
    expect(actionFor(furn('furn-vacuum').item)).toBe('vacuum')
    expect(actionFor(furn('furn-xmas-tree').item)).toBe('cheer')
    expect(actionFor(furn('furn-wardrobe').item)).toBe('dress')
    expect(actionFor(furn('furn-mirror').item)).toBe('admire')
    expect(actionFor(furn('furn-toybox').item)).toBe('play')
    expect(actionFor(furn('furn-fridge').item)).toBe('snack')
    expect(actionFor(furn('furn-sink').item)).toBe('wash')
    expect(actionFor(furn('furn-dining').item)).toBe('cake')
    expect(actionFor(furn('furn-tv').item)).toBe('watch')
    expect(actionFor(furn('furn-piano').item)).toBe('music')
    expect(actionFor(furn('furn-fishtank').item)).toBe('fish')
    expect(actionFor(furn('furn-tent').item)).toBe('camp')
    expect(actionFor(furn('furn-horse').item)).toBe('ride')
    expect(actionFor(furn('furn-oven').item)).toBe('bake')
    expect(actionFor(furn('furn-bathtub').item)).toBe('bath')
    expect(actionFor(furn('furn-toilet').item)).toBe('potty')
    expect(actionFor(furn('furn-washstand').item)).toBe('wash')
    expect(actionFor(furn('furn-shower').item)).toBe('shower')
    expect(actionFor(furn('furn-washer').item)).toBe('laundry')
    expect(actionFor(furn('furn-slide').item)).toBe('slide')
    expect(actionFor(furn('furn-swing').item)).toBe('swing')
    expect(actionFor(furn('furn-trampoline').item)).toBe('bounce')
    expect(actionFor(furn('furn-fireplace').item)).toBe('warm')
    expect(actionFor(furn('furn-bunk-bed').item)).toBe('sleep')
    expect(actionFor(furn('furn-moon-lamp').item)).toBe('nap')
    expect(actionFor(furn('furn-easel').item)).toBe('paint')
    expect(actionFor(furn('furn-globe').item)).toBe('globe')
    expect(actionFor(furn('furn-hoop').item)).toBe('shoot')
    expect(actionFor(furn('furn-popcorn').item)).toBe('popcorn')
    expect(actionFor(furn('furn-icecream').item)).toBe('icecream')
    expect(actionFor(furn('furn-capsule').item)).toBe('cheer')
  })

  it('手指底下的家具：疊在一起拿前面那件，地毯在最後', () => {
    const rug = furn('furn-rug', 50, 90)
    const bed = furn('furn-bed', 50, 96)
    expect(furnitureAt([rug, bed], 50, 90)?.item.id).toBe('furn-bed')
    expect(furnitureAt([bed, rug], 50, 90)?.item.id).toBe('furn-bed')
    expect(furnitureAt([rug], 50, 90)?.item.id).toBe('furn-rug')
    expect(furnitureAt([rug, bed], 5, 60)).toBeNull()
  })

  it('寵物站的位置不超出房間；牆上的東西站在地板上', () => {
    for (const id of ['furn-bed', 'furn-bear', 'furn-clock', 'furn-table']) {
      for (const x of [0, 50, 100]) {
        const s = restSpot(furn(id, x))
        expect(s.x).toBe(petSpot(s.x, s.y).x)
        expect(s.y).toBeLessThanOrEqual(99)
      }
    }
    const clock = restSpot(furn('furn-clock'))
    expect(clock).toEqual(petSpot(clock.x, clock.y))
  })

  it('新家具：站旁邊的會避開房間邊緣，也會挑看得到的那一邊', () => {
    const hw = (id: string) => furn(id).item.w / 2 / ROOM_RATIO
    for (const id of ['furn-desk', 'furn-kitchen', 'furn-vacuum']) {
      // 平常站左邊，不擋住家具
      const mid = furn(id, 50)
      expect(restSpot(mid).x).toBeCloseTo(50 - hw(id) - 4.5)
      // 貼著房間最左邊：左邊擠不下，改站右邊
      const edge = furn(id, hw(id))
      expect(restSpot(edge).x).toBeCloseTo(edge.x + hw(id) + 4.5)
      // 左邊在畫面外、右邊看得到：站右邊
      expect(restSpot(mid, [52, 80]).x).toBeGreaterThan(50)
    }
    // 椅子坐上去
    const chair = furn('furn-chair', 50, 90)
    expect(restSpot(chair).x).toBe(50)
    expect(restSpot(chair).y).toBeLessThan(90)
  })

  it('床推到牆邊時，寵物還是睡在床上，不會被拉到地板', () => {
    const bed = furn('furn-bed', 50, 62)
    const s = restSpot(bed)
    expect(s.y).toBeLessThan(bed.y)
    expect(s.y).toBeGreaterThan(bed.y - bed.item.h)
    expect(petSpot(-10, 10)).toEqual(petSpot(0, 0))
    expect(petSpot(-10, 10).y).toBeGreaterThan(FLOOR_TOP)
  })
})

describe('家長加減星星', () => {
  it('自己輸入的數量：只留數字、最多 3 位數', () => {
    expect(cleanStarInput('12')).toBe('12')
    expect(cleanStarInput('１２')).toBe('12')
    expect(cleanStarInput('-5')).toBe('5')
    expect(cleanStarInput('1.5a')).toBe('15')
    expect(cleanStarInput('12345')).toBe('123')
    expect(cleanStarInput('abc')).toBe('')
  })

  it('加：可用和總共都加；扣：最少扣到 0，總共不會少於可用的', () => {
    const d = emptyProgress()
    expect(adjustStars(d, 5)).toBe(5)
    expect([d.wallet, d.earned]).toEqual([5, 5])
    expect(adjustStars(d, -3)).toBe(-3)
    expect([d.wallet, d.earned]).toEqual([2, 2])
    expect(adjustStars(d, -5)).toBe(-2)
    expect([d.wallet, d.earned]).toEqual([0, 0])
    expect(adjustStars(d, -1)).toBe(0)
    expect(adjustStars(d, 0)).toBe(0)
    expect(adjustStars(d, 1.5)).toBe(0)
  })

  it('買過東西時扣星星：總共拿過的照樣收回，但不會少於可用的', () => {
    const d = { ...emptyProgress(), wallet: 4, earned: 10 }
    adjustStars(d, -3)
    expect([d.wallet, d.earned]).toEqual([1, 7])
  })
})

describe('小屋的房間', () => {
  const start = () => {
    const d = emptyProgress()
    hatchPet(d, 'cat', '咪咪')
    d.owned = ['furn-bear', 'furn-sofa', 'bg-sky', 'bg-grass']
    equip(d, getItem('furn-bear')!, { x: 30, y: 90 })
    equip(d, getItem('furn-sofa')!)
    equip(d, getItem('bg-sky')!)
    return d
  }
  const bear = { id: 'furn-bear', x: 30, y: 90 }

  it('新房間是空的；回到客廳，家具和背景都在原位', () => {
    const d = start()
    const before = structuredClone(d.pet!.furniture)
    expect(goRoom(d, 'living')).toBe(false)
    expect(goRoom(d, 'bedroom')).toBe(true)
    expect(d.pet).toMatchObject({ room: 'bedroom', background: null, furniture: [] })
    goRoom(d, 'kitchen')
    goRoom(d, 'living')
    expect(d.pet).toMatchObject({ room: 'living', background: 'bg-sky', furniture: before })
    expect(d.pet?.away).not.toHaveProperty('living')
  })

  it('每間的背景各自換', () => {
    const d = start()
    goRoom(d, 'bedroom')
    equip(d, getItem('bg-grass')!)
    goRoom(d, 'living')
    expect(d.pet?.background).toBe('bg-sky')
    goRoom(d, 'bedroom')
    expect(d.pet?.background).toBe('bg-grass')
  })

  it('家具擺到這間，就從別間搬走；收起來不影響別間', () => {
    const d = start()
    goRoom(d, 'bedroom')
    expect(awayRoomOf(d.pet, 'furn-bear')).toBe('living')
    expect(equip(d, getItem('furn-bear')!)).toBe(true)
    expect(awayRoomOf(d.pet, 'furn-bear')).toBeNull()
    equip(d, getItem('furn-bear')!)
    goRoom(d, 'living')
    expect(d.pet?.furniture.map((f) => f.id)).toEqual(['furn-sofa'])
  })

  it('舊進度（v8）的小屋變成客廳，東西和位置都不變', () => {
    const pet = {
      kind: 'cat',
      name: '咪咪',
      hat: null,
      outfits: [],
      background: 'bg-sky',
      furniture: [bear],
    }
    const d = migrate({ version: 8, wallet: 7, earned: 9, owned: ['furn-bear'], pet })
    expect(d).toMatchObject({ version: VERSION, wallet: 7, earned: 9, owned: ['furn-bear'] })
    expect(d.pet).toEqual({ ...pet, room: 'living', away: {} })
  })

  it('存檔再讀回來一樣；壞掉或重複的家具會整理掉', () => {
    const d = start()
    goRoom(d, 'kitchen')
    expect(migrate(JSON.parse(JSON.stringify(d))).pet).toEqual(d.pet)
    const bad = migrate({
      ...d,
      pet: {
        ...d.pet,
        room: 'garage',
        furniture: [bear],
        away: {
          living: { background: 'bg-sky', furniture: [bear, { id: 'furn-sofa', x: 16, y: 86 }] },
          bedroom: { background: 3, furniture: [bear] },
          kitchen: 'x',
          attic: {},
        },
      },
    }).pet
    // 不知道在哪一間：放到沒有布置的廚房，客廳的布置還在
    expect(bad).toMatchObject({ room: 'kitchen', furniture: [bear] })
    expect(bad?.away).toEqual({
      living: { background: 'bg-sky', furniture: [{ id: 'furn-sofa', x: 16, y: 86 }] },
      bedroom: { background: null, furniture: [] },
    })
  })
})
