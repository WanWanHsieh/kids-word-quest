import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadMapMode, saveMapMode } from './mapPref'

describe('mapPref', () => {
  beforeEach(() => localStorage.clear())

  it('沒選過、存了怪東西都是立體', () => {
    expect(loadMapMode()).toBe('3d')
    localStorage.setItem('kids-word-quest:map', 'xyz')
    expect(loadMapMode()).toBe('3d')
  })

  it('選了平面會記住，也能換回來', () => {
    saveMapMode('flat')
    expect(loadMapMode()).toBe('flat')
    saveMapMode('3d')
    expect(loadMapMode()).toBe('3d')
  })

  it('瀏覽器不給存也不會壞', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    expect(() => saveMapMode('flat')).not.toThrow()
    spy.mockRestore()
  })
})
