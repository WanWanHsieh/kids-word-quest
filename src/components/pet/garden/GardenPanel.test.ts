import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useProgressStore } from '@/stores/progress'
import GardenPanel from './GardenPanel.vue'

vi.mock('@/composables/useBurst', () => ({ burstFrom: () => {} }))

describe('花園的面板', () => {
  let store: ReturnType<typeof useProgressStore>
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    store = useProgressStore()
    store.hatch('cat', '咪咪')
    store.adjustWallet(6)
  })

  it('點種子只是看看、念英文；按「種下去」才扣星星', async () => {
    const w = mount(GardenPanel, { props: { plot: 2 } })
    await w.findAll('.cell')[0]!.trigger('click')
    expect(w.emitted('say')).toEqual([['tulip']])
    expect(store.data.wallet).toBe(6)
    await w.find('.act').trigger('click')
    expect(store.data.wallet).toBe(3)
    expect(store.data.pet?.garden?.plots[2]?.seed).toBe('tulip')
    expect(w.emitted('planted')).toHaveLength(1)
  })

  it('星星不夠：不能種，也不扣', async () => {
    const w = mount(GardenPanel, { props: { plot: 0 } })
    await w.findAll('.cell')[5]!.trigger('click')
    await w.find('.act').trigger('click')
    expect(store.data.wallet).toBe(6)
    expect(w.emitted('planted')).toBeUndefined()
  })

  it('魚池：還沒有魚不能餵；買了魚馬上餵，再點那條魚不會再買一次', async () => {
    const w = mount(GardenPanel, { props: { plot: null } })
    expect(w.find('.act').exists()).toBe(false)
    await w.findAll('.cell')[0]!.trigger('click')
    await w.find('.act').trigger('click')
    expect(store.data.pet?.garden?.fish).toEqual(['goldfish'])
    expect(w.emitted('feed')).toHaveLength(1)
    await w.findAll('.cell')[0]!.trigger('click')
    await w.find('.act').trigger('click')
    expect(store.data.wallet).toBe(1)
    expect(w.emitted('feed')).toHaveLength(2)
  })
})
