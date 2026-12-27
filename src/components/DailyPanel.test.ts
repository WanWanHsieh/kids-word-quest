import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useProgressStore } from '@/stores/progress'
import DailyPanel from './DailyPanel.vue'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('今日任務面板', () => {
  it('還沒做的帶去玩，做完的點了拿星星，拿過不能再點', async () => {
    const p = useProgressStore()
    p.today()
    const w = mount(DailyPanel)
    await w.find('.task').trigger('click')
    expect(w.emitted('go')).toEqual([['play']])
    p.completeUnit('tep02', 'day-1', [])
    const before = p.data.wallet
    await w.vm.$nextTick()
    await w.find('.task').trigger('click')
    expect(p.data.wallet).toBe(before + 5)
    expect(w.find('.task').attributes('disabled')).toBeDefined()
    expect(w.emitted('go')).toHaveLength(1)
    expect(w.findAll('.stamp.on')).toHaveLength(1)
  })

  it('集滿才有寶箱，打開得 5 顆', async () => {
    const p = useProgressStore()
    p.today().stamps = 6
    const w = mount(DailyPanel)
    expect(w.find('.box-btn').exists()).toBe(false)
    p.today().stamps = 7
    await w.vm.$nextTick()
    await w.find('.box-btn').trigger('click')
    expect([p.data.wallet, p.today().stamps]).toEqual([5, 0])
    expect(w.text()).toContain('5')
    expect(w.find('.box-btn').exists()).toBe(false)
  })
})
