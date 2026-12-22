import { readonly, ref } from 'vue'
import { frameSize, type FrameSize } from '@/lib/frameScale'

/** 全 app 共用一份：目前畫面的放大倍率與邏輯寬高 */
const size = ref<FrameSize>(measure())
let listening = false

function measure(): FrameSize {
  if (typeof window === 'undefined') return frameSize(390, 844)
  return frameSize(window.innerWidth, window.innerHeight)
}

function update(): void {
  size.value = measure()
  document.documentElement.style.setProperty('--s', String(size.value.scale))
}

export function useFrame() {
  if (!listening && typeof window !== 'undefined') {
    listening = true
    update()
    window.addEventListener('resize', update)
    window.addEventListener('orientationchange', update)
    // iOS 網址列收放時 window 的 resize 偶爾不觸發，visualViewport 比較可靠
    window.visualViewport?.addEventListener('resize', update)
    window.addEventListener('pageshow', update)
  }
  return readonly(size)
}

/** 螢幕上的實際像素換成畫面裡的邏輯像素（例如手指拖曳距離） */
export function toFramePx(screenPx: number): number {
  return screenPx / size.value.scale
}

/** 畫面裡的邏輯像素換成螢幕實際像素（例如畫在畫面外的星星） */
export function toScreenPx(framePx: number): number {
  return framePx * size.value.scale
}
