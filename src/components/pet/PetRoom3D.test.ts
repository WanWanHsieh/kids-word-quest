import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { getItem } from '@/data/petRoom'
import { useProgressStore } from '@/stores/progress'
import PetRoom3D from './PetRoom3D.vue'

// 測試環境沒有 WebGL：只換掉畫圖的那一層，記下最後畫的房間和家具
const drawn = vi.hoisted(() => ({ room: '', furniture: [] as string[] }))
vi.mock('./room3d/roomScene', () => ({
  PET_TOP: 1.5,
  RoomScene: class {
    halfView = 2
    setRoom(id: string) {
      drawn.room = id
    }
    setFurniture(list: { id: string }[]) {
      const fresh = list.map((f) => f.id).filter((id) => !drawn.furniture.includes(id))
      drawn.furniture = list.map((f) => f.id)
      return fresh
    }
    project() {
      return { x: 0, y: 0, unit: 1 }
    }
    setPet() {}
    poseFurniture() {}
    posePet() {}
    animate() {}
    light() {}
    render() {}
    resize() {}
    dispose() {}
  },
}))

/** 元件裡面的狀態（只有測試會看） */
interface Inside {
  busy: string | null
  busyAt: unknown
  held: boolean
  lampOff: boolean
  dragId: string | null
  drag: unknown
  jump: unknown
  arrive: unknown
  path: unknown[]
}

describe('3D 小屋換房間', () => {
  let store: ReturnType<typeof useProgressStore>
  let inside: Inside

  beforeEach(async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
    vi.stubGlobal('requestAnimationFrame', () => 1)
    localStorage.clear()
    drawn.furniture = []
    setActivePinia(createPinia())
    store = useProgressStore()
    store.hatch('cat', '咪咪')
    store.data.owned.push('furn-sofa', 'furn-bear', 'bg-sky')
    store.toggleItem(getItem('furn-sofa')!, { x: 50, y: 85 })
    store.toggleItem(getItem('bg-sky')!)
    const Host = defineComponent(() => {
      const look = computed(() => store.data.pet!)
      return () =>
        h(PetRoom3D, {
          kind: 'cat',
          look: look.value,
          hop: false,
          saying: null,
          word: null,
          asking: null,
          sentence: false,
          dancing: false,
          movable: [],
        } as never)
    })
    const vm = mount(Host).findComponent(PetRoom3D).vm as unknown as {
      $: { setupState: Inside }
    }
    inside = vm.$.setupState
    await nextTick()
  })

  it('換成那一間的牆和家具，回來還是原本的', async () => {
    expect(drawn).toEqual({ room: 'bg-sky', furniture: ['furn-sofa'] })
    store.enterRoom('bedroom')
    await nextTick()
    expect(drawn).toEqual({ room: 'room-bedroom', furniture: [] })
    store.enterRoom('living')
    await nextTick()
    expect(drawn).toEqual({ room: 'bg-sky', furniture: ['furn-sofa'] })
  })

  it('睡覺、抱著、關燈、拖家具、跳到一半都會停下來', async () => {
    const done = vi.fn<() => void>()
    Object.assign(inside, {
      busy: 'sleep',
      busyAt: { id: 'furn-sofa', x: 0, z: 0 },
      held: true,
      lampOff: true,
      dragId: 'furn-sofa',
      drag: { pointer: 1 },
      jump: { from: {}, to: {}, t: 0, done },
      arrive: done,
      path: [{ x: 1, z: 1 }],
    })
    store.enterRoom('kitchen')
    await nextTick()
    const { busy, busyAt, held, lampOff, dragId, drag, jump, arrive, path } = inside
    expect([busy, busyAt, dragId, drag, jump, arrive]).toEqual(Array(6).fill(null))
    expect([held, lampOff, path.length]).toEqual([false, false, 0])
    expect(done).not.toHaveBeenCalled()
  })

  it('換房間後擺新家具，寵物會讓開（拖家具時換房間也一樣）', async () => {
    inside.dragId = 'furn-sofa'
    store.enterRoom('bedroom')
    await nextTick()
    await nextTick()
    store.toggleItem(getItem('furn-sofa')!, { x: 50, y: 80 })
    await nextTick()
    expect(inside.path.length).toBeGreaterThan(0)
  })
})
