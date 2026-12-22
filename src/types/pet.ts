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
export type OutfitShape = 'bowtie' | 'scarf' | 'cape' | 'shirt' | 'tutu'

interface ItemBase {
  /** 全清單唯一，存進進度 */
  id: string
  category: ItemCategory
  name: string
  zy: string
  /** 要幾顆星（3～15） */
  price: number
}

export interface HatItem extends ItemBase {
  category: 'hat'
  /** 戴在頭上的 emoji */
  icon: string
}
export interface OutfitItem extends ItemBase {
  category: 'outfit'
  slot: OutfitSlot
  shape: OutfitShape
  color: string
}
export interface FurnitureItem extends ItemBase {
  category: 'furniture'
  icon: string
  /** 擺在小屋的哪裡（百分比，相對小屋左上；指的是物品底部中央） */
  x: number
  y: number
  /** 字的大小（px） */
  size: number
}
export interface BackgroundItem extends ItemBase {
  category: 'background'
  /** 牆壁的 CSS background */
  wall: string
  /** 地板的 CSS background */
  floor: string
}

export type ShopItem = HatItem | OutfitItem | FurnitureItem | BackgroundItem
