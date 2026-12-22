import { readonly, ref } from 'vue'

/** Safari（iPad）仍用 webkit 開頭的舊名稱 */
interface LegacyDocument {
  webkitFullscreenEnabled?: boolean
  webkitFullscreenElement?: Element | null
  webkitExitFullscreen?: () => Promise<void> | void
}
interface LegacyElement {
  webkitRequestFullscreen?: () => Promise<void> | void
}

const active = ref(false)
let listening = false

function doc(): Document & LegacyDocument {
  return document as Document & LegacyDocument
}

function current(): Element | null {
  return doc().fullscreenElement ?? doc().webkitFullscreenElement ?? null
}

function sync(): void {
  active.value = current() !== null
}

/** iPhone 的 Safari 不支援網頁全螢幕，這時按鈕要藏起來 */
function isSupported(): boolean {
  if (typeof document === 'undefined') return false
  if (INSTALLED) return false
  return Boolean(doc().fullscreenEnabled || doc().webkitFullscreenEnabled)
}

/**
 * 從主畫面打開（PWA）時本來就沒有網址列，不需要全螢幕按鈕。
 * 只在程式剛載入時判斷一次：按了全螢幕之後 display-mode 也會變成 fullscreen，
 * 那時再判斷會把「離開全螢幕」的按鈕藏掉。
 */
const INSTALLED = typeof window !== 'undefined' && isInstalledApp()

function isInstalledApp(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  const displayMode =
    typeof matchMedia !== 'undefined' &&
    matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches
  return iosStandalone || displayMode
}

export function useFullscreen() {
  const supported = isSupported()
  if (supported && !listening) {
    listening = true
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    sync()
  }

  async function toggle(): Promise<void> {
    try {
      if (current()) {
        if (document.exitFullscreen) await document.exitFullscreen()
        else await doc().webkitExitFullscreen?.()
      } else {
        const root = document.documentElement as HTMLElement & LegacyElement
        if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' })
        else await root.webkitRequestFullscreen?.()
      }
    } catch {
      // 瀏覽器拒絕（例如不是由點擊觸發）就維持原狀
    }
    sync()
  }

  return { supported, active: readonly(active), toggle }
}
