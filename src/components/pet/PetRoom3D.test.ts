import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { getItem } from '@/data/petRoom'
import type { Word } from '@/types/content'
import type { FurnitureItem } from '@/types/pet'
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
    pick() {
      return { kind: 'furniture', id: 'furn-sofa' }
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
  onDown: (e: unknown) => void
  onUp: (e: unknown) => void
}

describe('3D 小屋', () => {
  let store: ReturnType<typeof useProgressStore>
  let inside: Inside
  const word = ref<Word | null>(null)
  const asking = ref<{ kind: 'word'; en: string } | null>(null)
  const named = vi.fn<(item: FurnitureItem) => void>()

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
    word.value = asking.value = null
    named.mockReset()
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
          word: word.value,
          asking: asking.value,
          sentence: false,
          dancing: false,
          movable: ['furn-sofa'],
          onName: named,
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

  const tap = () => {
    const e = {
      button: 0,
      type: 'pointerup',
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      timeStamp: 0,
      currentTarget: { setPointerCapture() {} },
    }
    inside.onDown(e)
    inside.onUp(e)
  }

  it('點家具：念它的英文，寵物照樣走過去；之後說別的話才停下來', async () => {
    const say = (id: string) => {
      word.value = { id, en: id, kk: '', zh: '', zy: '', ex: '', pic: { kind: 'emoji', char: '' } }
    }
    named.mockImplementation((item) => say(item.id))
    Object.assign(inside, { time: 5 })
    tap()
    expect(named.mock.calls[0]?.[0].en).toBe('sofa')
    await nextTick()
    expect(inside.path.length).toBeGreaterThan(0)
    say('cat')
    await nextTick()
    expect(inside.path).toHaveLength(0)
  })

  it('考考你的時候點家具不念，才不會跟題目混在一起', async () => {
    asking.value = { kind: 'word', en: 'cat' }
    await nextTick()
    tap()
    expect(named).not.toHaveBeenCalled()
  })
})
