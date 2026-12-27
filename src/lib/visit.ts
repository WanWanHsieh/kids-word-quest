import type { GardenState, PetState, PlacedFurniture, RoomContent } from './progressStorage'
import { isRoomId, ROOM_IDS, type ItemCategory } from '@/types/pet'
import { getItem, getOutfits, getPet, NAME_MAX } from '@/data/petRoom'
import { getFish, getSeed, WATER_DAYS } from '@/data/garden'
import { emptyGarden, plotIndex } from './garden'
import { clampSpot } from './petRoom'

/**
 * 參觀連結（2026-12-26 使用者要求）：把小屋的樣子寫進網址，朋友點開就能看，不用伺服器。
 * 只放寵物、穿戴、每間房間的布置；星星、學習進度、買過什麼都不放。
 *
 * 格式：版本 Z 寵物 Z 名字 Z 帽子 Z 衣服 Z 現在哪一間 Z 每間房間（照 ROOM_IDS 的順序）Z 檢查碼
 * 清單用 Y 隔開；家具是「id X 左右 X 上下」（位置乘 10 變整數）。id 都是小寫，所以大寫可以當分隔。
 * 花園那間的清單後面多了「plot-幾 X 種子 X 澆過幾次」和「fish X 哪種魚」；舊版不認得這些 id，會跳過。
 * 只用英文、數字和 -：傳到各種聊天軟體都不會被切斷或改掉。
 * 加房間只能排在最後面：舊連結少了後面的房間，就當作空的，不用換版本號。
 * 傳出去的連結收不回來：格式要改就換新的版本號，舊的也要繼續看得懂。
 */
const FORMAT = '1'
/** 全部房間放滿也不到這麼長；更長的不是我們做的 */
export const CODE_MAX = 4000

/** 檢查碼：連結被截斷或打錯字時認得出來（不是用來防偽造） */
function checksum(text: string): string {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 33) ^ text.charCodeAt(i)) >>> 0
  return h.toString(36)
}

const toHex = (text: string): string =>
  [...new TextEncoder().encode(text)].map((b) => b.toString(16).padStart(2, '0')).join('')

function fromHex(hex: string): string {
  const bytes = (hex.match(/[0-9a-f]{2}/g) ?? []).map((h) => parseInt(h, 16))
  return new TextDecoder().decode(new Uint8Array(bytes))
}

const EMPTY: RoomContent = { background: null, furniture: [] }

/** 只寫長到哪裡，不寫哪一天澆的水 */
const gardenCodes = (g: GardenState | undefined): string[] => [
  ...(g?.plots ?? []).flatMap((p, i) => (p ? [`plot-${i + 1}X${p.seed}X${p.water}`] : [])),
  ...(g?.fish ?? []).map((id) => `fishX${id}`),
]
function readGarden(codes: readonly string[]): GardenState | null {
  const g = emptyGarden()
  for (const code of codes) {
    const [id = '', what = '', water] = code.split('X')
    const i = plotIndex(id)
    if (id === 'fish' && getFish(what) && !g.fish.includes(what)) g.fish.push(what)
    else if (i >= 0 && getSeed(what)) {
      const n = Math.min(WATER_DAYS, Math.max(0, Math.floor(Number(water) || 0)))
      g.plots[i] = { seed: what, water: n, last: '' }
    }
  }
  return g.fish.length || g.plots.some(Boolean) ? g : null
}

/** 小屋 → 網址裡的那串字；withName 沒開就不放寵物的名字 */
export function encodeVisit(pet: PetState, withName: boolean): string {
  const rooms = ROOM_IDS.map((id) => {
    const r = id === pet.room ? pet : (pet.away[id] ?? EMPTY)
    const spots = r.furniture.map((f) => `${f.id}X${Math.round(f.x * 10)}X${Math.round(f.y * 10)}`)
    if (id === 'garden') spots.push(...gardenCodes(pet.garden))
    return [r.background ?? '', ...spots].join('Y')
  })
  const body = [
    FORMAT,
    pet.kind,
    withName ? toHex(pet.name) : '',
    pet.hat ?? '',
    pet.outfits.join('Y'),
    pet.room,
    ...rooms,
  ].join('Z')
  return `${body}Z${checksum(body)}`
}

/** 認得、而且種類對的商品才留（朋友的遊戲可能是舊版，還沒有這樣商品） */
const known = (id: string | undefined, category: ItemCategory): string | null =>
  getItem(id)?.category === category ? id! : null

/**
 * 網址裡的那串字 → 小屋；看不懂就是 null。
 * 內容來自外面，每一項都照清單檢查過才用。沒寫名字時 name 是空字串
 */
export function decodeVisit(code: string): PetState | null {
  if (code.length > CODE_MAX) return null
  const cut = code.lastIndexOf('Z')
  const body = code.slice(0, cut)
  if (cut < 0 || checksum(body) !== code.slice(cut + 1)) return null
  const [format, kind, name = '', hat, outfits = '', room, ...rooms] = body.split('Z')
  if (format !== FORMAT || !kind || !getPet(kind) || !isRoomId(room)) return null

  // 同一件家具只會在一間
  const placed = new Set<string>()
  const contents = ROOM_IDS.map((_, i): RoomContent => {
    const [background, ...spots] = (rooms[i] ?? '').split('Y')
    const furniture: PlacedFurniture[] = []
    for (const s of spots) {
      const [id = '', x, y] = s.split('X')
      const item = getItem(id)
      if (item?.category !== 'furniture' || placed.has(id)) continue
      const at = { x: Number(x) / 10, y: Number(y) / 10 }
      if (!Number.isFinite(at.x) || !Number.isFinite(at.y)) continue
      placed.add(id)
      furniture.push({ id, ...clampSpot(item, at.x, at.y) })
    }
    return { background: known(background, 'background'), furniture }
  })
  const garden = readGarden((rooms[ROOM_IDS.indexOf('garden')] ?? '').split('Y'))
  const away: PetState['away'] = {}
  ROOM_IDS.forEach((id, i) => {
    if (id !== room) away[id] = contents[i]
  })
  return {
    kind,
    name: [...fromHex(name).trim()].slice(0, NAME_MAX).join(''),
    hat: known(hat, 'hat'),
    outfits: getOutfits(outfits.split('Y')).map((o) => o.id),
    room,
    away,
    ...contents[ROOM_IDS.indexOf(room)]!,
    ...(garden ? { garden } : {}),
  }
}

/** 完整的參觀網址；page 是現在這一頁的網址 */
export function visitUrl(pet: PetState, withName: boolean, page: string = location.href): string {
  const u = new URL(page)
  return `${u.origin}${u.pathname}#/visit/${encodeVisit(pet, withName)}`
}
