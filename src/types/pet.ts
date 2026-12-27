/** 寵物小屋的清單型別；實際清單在 src/data/petRoom.ts */

export type ItemCategory = 'hat' | 'outfit' | 'furniture' | 'background'

/** 寵物的耳朵／頭頂造型（PetAvatar 依這個畫） */
export type PetEars = 'cat' | 'bunny' | 'dino'

export interface PetKind {
  id: string
  /** 種類名稱（中文＋注音） */
  name: string
  zy: string
  /** 身體、肚子、臉頰的顏色 */
  body: string
  belly: string
  cheek: string
  ears: PetEars
}

/** 衣服穿在哪裡：同一個位置只能穿一件，不同位置可以一起穿 */
export type OutfitSlot = 'neck' | 'top' | 'skirt' | 'back'

/** 衣服的畫法（PetAvatar 依這個畫） */
export type OutfitShape =
  | 'bowtie'
  | 'scarf'
  | 'cape'
  | 'shirt'
  | 'tutu'
  | 'pearls'
  | 'wreath'
  | 'sweater'
  | 'sailor'
  | 'tulle'
  | 'plaid'
  | 'angel'
  | 'butterfly'
  | 'bell'
  | 'heart'
  | 'berry'
  | 'raincoat'
  | 'shorts'
  | 'princess'
  | 'backpack'
  | 'fairy'
  | 'santa'
  | 'snow'
  | 'apron'
  | 'astronaut'
  | 'bearpack'
  | 'rainbow'
  | 'pajama'
  | 'jersey'
  | 'melon'
  | 'wizard'
  | 'bee'
  | 'medal'
  | 'pirate'
  | 'firesuit'
  | 'overalls'
  | 'mermaid'
  | 'icecream'
  | 'rocket'
  | 'dinospikes'
  | 'bandana'

/** 手繪帽子的代號（components/pet/HatArt.vue 依這個畫） */
export type HatArtId =
  | 'santa'
  | 'antlers'
  | 'chef'
  | 'party'
  | 'wizard'
  | 'tiara'
  | 'headphones'
  | 'helmet'
  | 'cat-ears'
  | 'pirate'
  | 'beret'
  | 'frog'
  | 'icecream'
  | 'beanie'
  | 'fire'
  | 'unicorn'

interface ItemBase {
  /** 全清單唯一，存進進度 */
  id: string
  category: ItemCategory
  name: string
  zy: string
  /** 要幾顆星（3～15） */
  price: number
  /** 只能收禮拿到（data/gifts.ts），或打贏魔王拿到，商店不賣；收到後在包包裡，可以收起來再擺 */
  giftOnly?: true
}

/** 帽子：用 emoji（icon）或手繪（art） */
export type HatItem = ItemBase & { category: 'hat' } & (
    { icon: string; art?: undefined } | { art: HatArtId; icon?: undefined }
  )
export interface OutfitItem extends ItemBase {
  category: 'outfit'
  slot: OutfitSlot
  shape: OutfitShape
  color: string
}
/** 家具的手繪 SVG 代號（components/pet/FurnitureArt.vue 依這個畫） */
export type FurnitureArtId =
  | 'plant'
  | 'bear'
  | 'clock'
  | 'picture'
  | 'window'
  | 'sofa'
  | 'bed'
  | 'rug'
  | 'table'
  | 'bookshelf'
  | 'bunting'
  | 'lamp'
  | 'chair'
  | 'desk'
  | 'kitchen'
  | 'vacuum'
  | 'xmas-tree'
  | 'wardrobe'
  | 'mirror'
  | 'toybox'
  | 'fridge'
  | 'sink'
  | 'dining'
  | 'tv'
  | 'piano'
  | 'fishtank'
  | 'tent'
  | 'horse'
  | 'oven'
  | 'bathtub'
  | 'toilet'
  | 'washstand'
  | 'shower'
  | 'towels'
  | 'cabinet'
  | 'washer'
  | 'stereo'
  | 'slide'
  | 'swing'
  | 'trampoline'
  | 'fireplace'
  | 'bunk'
  | 'moonlamp'
  | 'easel'
  | 'globe'
  | 'hoop'
  | 'popcorn'
  | 'icecream'
  | 'capsule'
  // 打贏魔王送的娃娃：一個地圖主題一隻
  | 'boss-meadow'
  | 'boss-ocean'
  | 'boss-snow'
  | 'boss-candy'
  | 'boss-space'
  // 花園固定的東西（data/garden.ts）：空的花圃、種了東西的花圃、魚池
  | 'soil'
  | 'plot'
  | 'pond'

/** 家具放哪裡：牆上、地板、地毯（地毯貼地，永遠在最下層） */
export type FurniturePlace = 'wall' | 'floor' | 'rug'

/**
 * 家具。小屋是一個可以左右滑的長房間：
 * x 是房間寬度的百分比，y 是房間高度的百分比（指物品底部中央）；
 * w、h 是物品的寬高，單位是「房間高度的百分比」，房間變矮時會跟著等比縮小。
 */
export interface FurnitureItem extends ItemBase {
  category: 'furniture'
  /** 點家具時念的英文 */
  en: string
  art: FurnitureArtId
  place: FurniturePlace
  w: number
  h: number
  /** 第一次擺出來的位置 */
  x: number
  y: number
  /** 固定在那裡，不能搬（花園的花圃和魚池） */
  fixed?: true
  /** 同一件東西現在的樣子（花長到哪裡、池子裡有哪些魚），用空格隔開 */
  look?: string
}
export interface BackgroundItem extends ItemBase {
  category: 'background'
  /** 牆壁的 CSS background */
  wall: string
  /** 地板的 CSS background */
  floor: string
}

export type ShopItem = HatItem | OutfitItem | FurnitureItem | BackgroundItem

/** 小屋的房間。id 會存進進度，不要改；參觀連結照這個順序寫，新房間只能加在最後面 */
export const ROOM_IDS = ['living', 'bedroom', 'kitchen', 'bathroom', 'garden'] as const
export type RoomId = (typeof ROOM_IDS)[number]
export const isRoomId = (v: unknown): v is RoomId => ROOM_IDS.some((id) => id === v)

export interface RoomDef {
  id: RoomId
  /** 換房間時寵物會念的英文 */
  en: string
  name: string
  zy: string
  icon: string
  /** 還沒換背景時的牆壁和地板（CSS background）；3D 的在 room3d/roomLooks.ts */
  wall: string
  floor: string
}
