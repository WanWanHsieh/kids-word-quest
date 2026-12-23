import { computed } from 'vue'
import { getItem, getOutfits, getPet, PET_NAMES } from '@/data/petRoom'
import { useProgressStore } from '@/stores/progress'

/**
 * 陪孩子玩的夥伴：孵出寵物以後，所有原本是啵啵的地方都換成她的寵物（2026-12-23 使用者要求），
 * 帽子、衣服跟寵物小屋一樣；還沒孵蛋時是啵啵
 */
export function useBuddy() {
  const progress = useProgressStore()
  const state = computed(() => progress.data.pet)
  const kind = computed(() => getPet(state.value?.kind))
  const hat = computed(() => {
    const it = getItem(state.value?.hat)
    return it?.category === 'hat' ? it : undefined
  })
  const outfits = computed(() => getOutfits(state.value?.outfits ?? []))
  /** 名牌：寵物名字（自己取的名字沒有注音表，就不標） */
  const name = computed(() => {
    const n = state.value?.name
    if (!kind.value || !n) return { text: '啵啵', zy: 'ㄅㄛ ㄅㄛ' }
    return { text: n, zy: PET_NAMES.find((p) => p.text === n)?.zy ?? '' }
  })
  return { kind, hat, outfits, name }
}
