import { describe, expect, it } from 'vitest'
import { PETS, SHOP } from '@/data/petRoom'
import { ROOM_IDS } from '@/types/pet'
import { clampSpot } from './petRoom'
import type { PetState } from './progressStorage'
import { CODE_MAX, decodeVisit, encodeVisit, visitUrl } from './visit'

const PET: PetState = {
  kind: 'bunny',
  name: '小花 Z1',
  hat: 'hat-crown',
  outfits: ['outfit-scarf', 'outfit-tutu'],
  background: 'bg-stars',
  furniture: [
    { id: 'furn-bed', x: 40.5, y: 90 },
    { id: 'furn-rug', x: 60, y: 88.3 },
  ],
  room: 'bedroom',
  away: {
    living: { background: null, furniture: [{ id: 'furn-sofa', x: 30, y: 85 }] },
    kitchen: { background: null, furniture: [] },
    bathroom: { background: null, furniture: [{ id: 'furn-toilet', x: 66, y: 80 }] },
    garden: { background: null, furniture: [{ id: 'furn-bear', x: 10, y: 90 }] },
  },
  garden: {
    plots: [{ seed: 'rose', water: 2, last: '' }, null, null, null, null, null],
    fish: ['koi', 'goldfish'],
  },
}
/** 改內容後重新算檢查碼：用正常的連結換掉其中一段，模擬有人自己做連結 */
function forge(change: (p: PetState) => void): PetState | null {
  const p = structuredClone(PET)
  change(p)
  return decodeVisit(encodeVisit(p, true))
}

describe('參觀連結', () => {
  it('轉成網址再轉回來，每間房間都一樣', () => {
    expect(decodeVisit(encodeVisit(PET, true))).toEqual(PET)
  })

  it('以前只有三間房間時傳出去的連結，還是看得懂；後來才有的房間是空的', () => {
    const old =
      '1ZbunnyZe5b08fe88ab1Zhat-crownZoutfit-scarfZbedroomZYfurn-sofaX300X850Zbg-starsYfurn-bedX405X900Zbg-skyZ1b39bb3'
    expect(decodeVisit(old)).toEqual({
      kind: 'bunny',
      name: '小花',
      hat: 'hat-crown',
      outfits: ['outfit-scarf'],
      background: 'bg-stars',
      furniture: [{ id: 'furn-bed', x: 40.5, y: 90 }],
      room: 'bedroom',
      away: {
        living: { background: null, furniture: [{ id: 'furn-sofa', x: 30, y: 85 }] },
        kitchen: { background: 'bg-sky', furniture: [] },
        bathroom: { background: null, furniture: [] },
        garden: { background: null, furniture: [] },
      },
    })
  })

  it('不寫名字：連結裡沒有名字，其他一樣', () => {
    expect(decodeVisit(encodeVisit(PET, false))).toEqual({ ...PET, name: '' })
  })

  it('不管現在在哪一間、別間沒布置過，都看得到', () => {
    for (const room of ROOM_IDS) {
      const back = decodeVisit(encodeVisit({ ...PET, room, away: {} }, true))
      expect(back?.room).toBe(room)
      expect(back?.furniture).toEqual(PET.furniture)
      expect(Object.keys(back!.away)).toHaveLength(ROOM_IDS.length - 1)
    }
  })

  it('商品和寵物的 id 只有小寫、數字和 -（大寫拿來分隔）', () => {
    for (const { id } of [...SHOP, ...PETS]) expect(id).toMatch(/^[a-z0-9-]+$/)
  })

  it('全部家具都擺出來，連結也在上限內、只有安全的字', () => {
    const all = SHOP.flatMap((i) =>
      i.category === 'furniture' ? [{ id: i.id, ...clampSpot(i, 99.9, 99.9) }] : [],
    )
    const code = encodeVisit({ ...PET, name: '一二三四五六', furniture: all, away: {} }, true)
    expect(code).toMatch(/^[A-Za-z0-9-]+$/)
    expect(code.length).toBeLessThan(CODE_MAX / 2)
    expect(decodeVisit(code)?.furniture).toHaveLength(all.length)
  })

  it('被截斷、改過、不是我們的：null', () => {
    const code = encodeVisit(PET, true)
    for (let n = 0; n < code.length; n++) expect(decodeVisit(code.slice(0, n))).toBeNull()
    expect(decodeVisit(code.replace('crown', 'party'))).toBeNull()
    expect(decodeVisit('hello')).toBeNull()
    expect(decodeVisit('a'.repeat(CODE_MAX + 1))).toBeNull()
  })

  it('不認得的寵物：null；不認得或種類不對的商品：略過', () => {
    expect(forge((p) => (p.kind = 'dragon'))).toBeNull()
    const p = forge((q) => {
      q.hat = 'furn-bed'
      q.outfits = ['outfit-nope', 'outfit-scarf', 'hat-crown']
      q.background = 'bg-nope'
      q.furniture.push({ id: 'furn-nope', x: 1, y: 1 }, { id: 'hat-crown', x: 1, y: 1 })
    })
    expect(p?.hat).toBeNull()
    expect(p?.outfits).toEqual(['outfit-scarf'])
    expect(p?.background).toBeNull()
    expect(p?.furniture).toEqual(PET.furniture)
  })

  it('位置超出房間就拉回來，不是數字就略過；同一件家具只留一個', () => {
    const p = forge((q) => {
      q.furniture = [
        { id: 'furn-bed', x: 9999, y: -50 },
        { id: 'furn-rug', x: NaN, y: 80 },
        { id: 'furn-sofa', x: 50, y: 80 },
      ]
    })
    // 客廳先讀到沙發，臥室的就不留
    expect(p?.furniture.map((f) => f.id)).toEqual(['furn-bed'])
    expect(p!.furniture[0]!.x).toBeLessThan(100)
    expect(p!.furniture[0]!.y).toBeGreaterThan(0)
  })

  it('名字太長會切短', () => {
    expect(forge((p) => (p.name = '一二三四五六七八'))?.name).toBe('一二三四五六')
  })

  it('網址：留網站位置，換成參觀頁', () => {
    const url = visitUrl(PET, false, 'https://example.com/kids/?a=1#/pet')
    expect(url).toBe(`https://example.com/kids/#/visit/${encodeVisit(PET, false)}`)
  })
})
