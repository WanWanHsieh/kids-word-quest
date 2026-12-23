import type { DialogLine } from '@/components/BoboDialog.vue'
import type { BackgroundItem, ItemCategory, OutfitItem, PetKind, ShopItem } from '@/types/pet'

/**
 * 寵物小屋的清單：寵物、商品、預設名字、寵物會說的話。
 * 之後加商品或寵物只改這個檔（id 存進進度，改名可以，id 不要改）。
 * 所有中文都要附注音（每個漢字一組，空白分隔），新文案請使用者確認。
 */

export const PETS: readonly PetKind[] = [
  {
    id: 'cat',
    name: '小貓',
    zy: 'ㄒㄧㄠˇ ㄇㄠ',
    body: '#f8c890',
    belly: '#fff3e0',
    cheek: '#f4a0a0',
    ears: 'cat',
  },
  {
    id: 'bunny',
    name: '兔子',
    zy: 'ㄊㄨˋ ˙ㄗ',
    body: '#f4f0fa',
    belly: '#ffffff',
    cheek: '#f8b8c8',
    ears: 'bunny',
  },
  {
    id: 'dino',
    name: '小恐龍',
    zy: 'ㄒㄧㄠˇ ㄎㄨㄥˇ ㄌㄨㄥˊ',
    body: '#b8d858',
    belly: '#eef6c8',
    cheek: '#f8b090',
    ears: 'dino',
  },
]

/** 預設名字（也可以自己打） */
export const PET_NAMES: readonly DialogLine[] = [
  { text: '咪咪', zy: 'ㄇㄧ ㄇㄧ' },
  { text: '糖糖', zy: 'ㄊㄤˊ ㄊㄤˊ' },
  { text: '豆豆', zy: 'ㄉㄡˋ ㄉㄡˋ' },
  { text: '球球', zy: 'ㄑㄧㄡˊ ㄑㄧㄡˊ' },
  { text: '皮皮', zy: 'ㄆㄧˊ ㄆㄧˊ' },
  { text: '果果', zy: 'ㄍㄨㄛˇ ㄍㄨㄛˇ' },
]

/** 自己打的名字最多幾個字 */
export const NAME_MAX = 6

/** 點寵物時輪流說的話 */
export const PET_LINES: readonly DialogLine[] = [
  { text: '好開心！', zy: 'ㄏㄠˇ ㄎㄞ ㄒㄧㄣ' },
  { text: '最喜歡你了！', zy: 'ㄗㄨㄟˋ ㄒㄧˇ ㄏㄨㄢ ㄋㄧˇ ˙ㄌㄜ' },
  { text: '一起背單字！', zy: 'ㄧ ㄑㄧˇ ㄅㄟˋ ㄉㄢ ㄗˋ' },
  { text: '謝謝你！', zy: 'ㄒㄧㄝˋ ˙ㄒㄧㄝ ㄋㄧˇ' },
]

/** 孵蛋時送的帽子（要是 SHOP 裡的 id） */
export const GIFT_ITEM_ID = 'hat-ribbon'

/** 小屋的寬度是高度的幾倍（手機直放約 2.5 個畫面寬，可以左右滑） */
export const ROOM_RATIO = 2.4
/** 牆和地板的交界（房間高度的百分比） */
export const FLOOR_TOP = 56
/** 寵物的高度（房間高度的百分比） */
export const PET_H = 30

/** 還沒換背景時的小屋 */
export const DEFAULT_ROOM: Pick<BackgroundItem, 'wall' | 'floor'> = {
  wall: 'radial-gradient(rgba(255,255,255,.35) 4px, transparent 4.5px) 0 0 / 30px 30px, #e4d6fa',
  floor: 'repeating-linear-gradient(90deg, #e8c8a0 0 46px, #dcb890 46px 48px)',
}

export const CATEGORIES: readonly { id: ItemCategory; name: string; zy: string }[] = [
  { id: 'hat', name: '帽子', zy: 'ㄇㄠˋ ˙ㄗ' },
  { id: 'outfit', name: '衣服', zy: 'ㄧ ˙ㄈㄨ' },
  { id: 'furniture', name: '家具', zy: 'ㄐㄧㄚ ㄐㄩˋ' },
  { id: 'background', name: '背景', zy: 'ㄅㄟˋ ㄐㄧㄥˇ' },
]

export const SHOP: readonly ShopItem[] = [
  // 帽子
  {
    id: 'hat-ribbon',
    category: 'hat',
    name: '蝴蝶結',
    zy: 'ㄏㄨˊ ㄉㄧㄝˊ ㄐㄧㄝˊ',
    price: 3,
    icon: '🎀',
  },
  { id: 'hat-flower', category: 'hat', name: '小花', zy: 'ㄒㄧㄠˇ ㄏㄨㄚ', price: 4, icon: '🌼' },
  {
    id: 'hat-cap',
    category: 'hat',
    name: '棒球帽',
    zy: 'ㄅㄤˋ ㄑㄧㄡˊ ㄇㄠˋ',
    price: 6,
    icon: '🧢',
  },
  { id: 'hat-top', category: 'hat', name: '紳士帽', zy: 'ㄕㄣ ㄕˋ ㄇㄠˋ', price: 8, icon: '🎩' },
  { id: 'hat-crown', category: 'hat', name: '皇冠', zy: 'ㄏㄨㄤˊ ㄍㄨㄢ', price: 12, icon: '👑' },
  { id: 'hat-sakura', category: 'hat', name: '櫻花', zy: 'ㄧㄥ ㄏㄨㄚ', price: 4, icon: '🌸' },
  { id: 'hat-straw', category: 'hat', name: '草帽', zy: 'ㄘㄠˇ ㄇㄠˋ', price: 5, icon: '👒' },
  {
    id: 'hat-sunflower',
    category: 'hat',
    name: '向日葵',
    zy: 'ㄒㄧㄤˋ ㄖˋ ㄎㄨㄟˊ',
    price: 5,
    icon: '🌻',
  },
  { id: 'hat-cherry', category: 'hat', name: '櫻桃', zy: 'ㄧㄥ ㄊㄠˊ', price: 5, icon: '🍒' },
  { id: 'hat-star', category: 'hat', name: '星星', zy: 'ㄒㄧㄥ ㄒㄧㄥ', price: 6, icon: '⭐' },
  {
    id: 'hat-clover',
    category: 'hat',
    name: '幸運草',
    zy: 'ㄒㄧㄥˋ ㄩㄣˋ ㄘㄠˇ',
    price: 6,
    icon: '🍀',
  },
  { id: 'hat-butterfly', category: 'hat', name: '蝴蝶', zy: 'ㄏㄨˊ ㄉㄧㄝˊ', price: 7, icon: '🦋' },
  {
    id: 'hat-grad',
    category: 'hat',
    name: '學士帽',
    zy: 'ㄒㄩㄝˊ ㄕˋ ㄇㄠˋ',
    price: 8,
    icon: '🎓',
  },
  // 衣服
  {
    id: 'outfit-bowtie',
    category: 'outfit',
    name: '領結',
    zy: 'ㄌㄧㄥˇ ㄐㄧㄝˊ',
    price: 4,
    slot: 'neck',
    shape: 'bowtie',
    color: '#d06050',
  },
  {
    id: 'outfit-scarf',
    category: 'outfit',
    name: '圍巾',
    zy: 'ㄨㄟˊ ㄐㄧㄣ',
    price: 5,
    slot: 'neck',
    shape: 'scarf',
    color: '#88c8f0',
  },
  {
    id: 'outfit-shirt',
    category: 'outfit',
    name: '條紋衣',
    zy: 'ㄊㄧㄠˊ ㄨㄣˊ ㄧ',
    price: 7,
    slot: 'top',
    shape: 'shirt',
    color: '#f8e028',
  },
  {
    id: 'outfit-tutu',
    category: 'outfit',
    name: '蓬蓬裙',
    zy: 'ㄆㄥˊ ㄆㄥˊ ㄑㄩㄣˊ',
    price: 9,
    slot: 'skirt',
    shape: 'tutu',
    color: '#f8b8d8',
  },
  {
    id: 'outfit-cape',
    category: 'outfit',
    name: '披風',
    zy: 'ㄆㄧ ㄈㄥ',
    price: 11,
    slot: 'back',
    shape: 'cape',
    color: '#a080f8',
  },
  {
    id: 'outfit-pearls',
    category: 'outfit',
    name: '珍珠項鍊',
    zy: 'ㄓㄣ ㄓㄨ ㄒㄧㄤˋ ㄌㄧㄢˋ',
    price: 10,
    slot: 'neck',
    shape: 'pearls',
    color: '#f8a0c0',
  },
  {
    id: 'outfit-wreath',
    category: 'outfit',
    name: '花環',
    zy: 'ㄏㄨㄚ ㄏㄨㄢˊ',
    price: 10,
    slot: 'neck',
    shape: 'wreath',
    color: '#f8b8d8',
  },
  {
    id: 'outfit-sweater',
    category: 'outfit',
    name: '毛衣',
    zy: 'ㄇㄠˊ ㄧ',
    price: 12,
    slot: 'top',
    shape: 'sweater',
    color: '#8fd0b0',
  },
  {
    id: 'outfit-sailor',
    category: 'outfit',
    name: '水手服',
    zy: 'ㄕㄨㄟˇ ㄕㄡˇ ㄈㄨˊ',
    price: 13,
    slot: 'top',
    shape: 'sailor',
    color: '#5878d8',
  },
  {
    id: 'outfit-tulle',
    category: 'outfit',
    name: '星星紗裙',
    zy: 'ㄒㄧㄥ ㄒㄧㄥ ㄕㄚ ㄑㄩㄣˊ',
    price: 14,
    slot: 'skirt',
    shape: 'tulle',
    color: '#b8a0f0',
  },
  {
    id: 'outfit-plaid',
    category: 'outfit',
    name: '格子裙',
    zy: 'ㄍㄜˊ ˙ㄗ ㄑㄩㄣˊ',
    price: 12,
    slot: 'skirt',
    shape: 'plaid',
    color: '#e07070',
  },
  {
    id: 'outfit-angel',
    category: 'outfit',
    name: '天使翅膀',
    zy: 'ㄊㄧㄢ ㄕˇ ㄔˋ ㄅㄤˇ',
    price: 15,
    slot: 'back',
    shape: 'angel',
    color: '#ffffff',
  },
  {
    id: 'outfit-butterfly',
    category: 'outfit',
    name: '蝴蝶翅膀',
    zy: 'ㄏㄨˊ ㄉㄧㄝˊ ㄔˋ ㄅㄤˇ',
    price: 15,
    slot: 'back',
    shape: 'butterfly',
    color: '#88c8f0',
  },
  // 家具（位置與大小的單位見 types/pet.ts 的 FurnitureItem）
  {
    id: 'furn-plant',
    category: 'furniture',
    name: '盆栽',
    zy: 'ㄆㄣˊ ㄗㄞ',
    price: 3,
    art: 'plant',
    place: 'floor',
    w: 14,
    h: 22,
    x: 30,
    y: 90,
  },
  {
    id: 'furn-bear',
    category: 'furniture',
    name: '熊熊',
    zy: 'ㄒㄩㄥˊ ㄒㄩㄥˊ',
    price: 5,
    art: 'bear',
    place: 'floor',
    w: 13,
    h: 14,
    x: 58,
    y: 94,
  },
  {
    id: 'furn-bunting',
    category: 'furniture',
    name: '彩旗',
    zy: 'ㄘㄞˇ ㄑㄧˊ',
    price: 5,
    art: 'bunting',
    place: 'wall',
    w: 36,
    h: 10,
    x: 50,
    y: 22,
  },
  {
    id: 'furn-clock',
    category: 'furniture',
    name: '時鐘',
    zy: 'ㄕˊ ㄓㄨㄥ',
    price: 6,
    art: 'clock',
    place: 'wall',
    w: 13,
    h: 16,
    x: 22,
    y: 44,
  },
  {
    id: 'furn-rug',
    category: 'furniture',
    name: '地毯',
    zy: 'ㄉㄧˋ ㄊㄢˇ',
    price: 6,
    art: 'rug',
    place: 'rug',
    w: 44,
    h: 12,
    x: 50,
    y: 96,
  },
  {
    id: 'furn-lamp',
    category: 'furniture',
    name: '落地燈',
    zy: 'ㄌㄨㄛˋ ㄉㄧˋ ㄉㄥ',
    price: 6,
    art: 'lamp',
    place: 'floor',
    w: 12,
    h: 36,
    x: 8,
    y: 80,
  },
  {
    id: 'furn-picture',
    category: 'furniture',
    name: '圖畫',
    zy: 'ㄊㄨˊ ㄏㄨㄚˋ',
    price: 7,
    art: 'picture',
    place: 'wall',
    w: 22,
    h: 17,
    x: 38,
    y: 40,
  },
  {
    id: 'furn-table',
    category: 'furniture',
    name: '小桌子',
    zy: 'ㄒㄧㄠˇ ㄓㄨㄛ ˙ㄗ',
    price: 7,
    art: 'table',
    place: 'floor',
    w: 20,
    h: 15,
    x: 70,
    y: 90,
  },
  {
    id: 'furn-window',
    category: 'furniture',
    name: '窗戶',
    zy: 'ㄔㄨㄤ ㄏㄨˋ',
    price: 8,
    art: 'window',
    place: 'wall',
    w: 24,
    h: 26,
    x: 64,
    y: 48,
  },
  {
    id: 'furn-bookshelf',
    category: 'furniture',
    name: '書櫃',
    zy: 'ㄕㄨ ㄍㄨㄟˋ',
    price: 10,
    art: 'bookshelf',
    place: 'floor',
    w: 22,
    h: 38,
    x: 88,
    y: 74,
  },
  {
    id: 'furn-sofa',
    category: 'furniture',
    name: '沙發',
    zy: 'ㄕㄚ ㄈㄚ',
    price: 12,
    art: 'sofa',
    place: 'floor',
    w: 40,
    h: 20,
    x: 16,
    y: 86,
  },
  {
    id: 'furn-bed',
    category: 'furniture',
    name: '床',
    zy: 'ㄔㄨㄤˊ',
    price: 14,
    art: 'bed',
    place: 'floor',
    w: 46,
    h: 22,
    x: 82,
    y: 96,
  },
  // 背景
  {
    id: 'bg-grass',
    category: 'background',
    name: '草地',
    zy: 'ㄘㄠˇ ㄉㄧˋ',
    price: 6,
    wall: 'radial-gradient(rgba(255,255,255,.4) 4px, transparent 4.5px) 0 0 / 30px 30px, #dcefb0',
    floor: 'repeating-linear-gradient(90deg, #a8cc58 0 30px, #9cc04c 30px 60px)',
  },
  {
    id: 'bg-sky',
    category: 'background',
    name: '天空',
    zy: 'ㄊㄧㄢ ㄎㄨㄥ',
    price: 8,
    wall: 'radial-gradient(ellipse 60px 22px at 30% 30%, #fff 60%, transparent 62%), radial-gradient(ellipse 50px 18px at 75% 55%, #fff 60%, transparent 62%), linear-gradient(#a8e4f8, #d8f4fc)',
    floor: 'repeating-linear-gradient(90deg, #f0f0f0 0 46px, #e2e2e2 46px 48px)',
  },
  {
    id: 'bg-candy',
    category: 'background',
    name: '糖果',
    zy: 'ㄊㄤˊ ㄍㄨㄛˇ',
    price: 10,
    wall: 'repeating-linear-gradient(90deg, #fde0ec 0 26px, #fff4f8 26px 52px)',
    floor: 'repeating-conic-gradient(#f8c8dc 0 25%, #fff 0 50%) 0 0 / 40px 40px',
  },
  {
    id: 'bg-stars',
    category: 'background',
    name: '星空',
    zy: 'ㄒㄧㄥ ㄎㄨㄥ',
    price: 15,
    wall: 'radial-gradient(#fff 1.5px, transparent 2px) 0 0 / 36px 36px, radial-gradient(#f8e028 2px, transparent 2.5px) 18px 14px / 52px 52px, linear-gradient(#4c3c8c, #7656d0)',
    floor: 'repeating-linear-gradient(90deg, #5a4aa0 0 46px, #4e3f90 46px 48px)',
  },
]

export function getPet(id: string | undefined): PetKind | undefined {
  return PETS.find((p) => p.id === id)
}

export function getItem(id: string | null | undefined): ShopItem | undefined {
  return id ? SHOP.find((i) => i.id === id) : undefined
}

/** 穿著的衣服 id → 衣服清單（找不到的略過；存檔壞掉時同一個位置只留最後一件） */
export function getOutfits(ids: readonly string[]): OutfitItem[] {
  const bySlot = new Map<string, OutfitItem>()
  for (const id of ids) {
    const it = getItem(id)
    if (it?.category === 'outfit') bySlot.set(it.slot, it)
  }
  return [...bySlot.values()]
}
