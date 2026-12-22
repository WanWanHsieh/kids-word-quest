import { registerSW } from 'virtual:pwa-register'

/**
 * 離線版：註冊 service worker。
 * 有新版時自動重新整理（進度存在 localStorage，不會不見），
 * 免得已經開著的舊畫面去抓新版已刪掉的舊檔案而打不開關卡。
 * 平板的 App 常常一直開著，所以回到 App 時也檢查一次有沒有新版。
 */
export function setupPwa(): void {
  if (!('serviceWorker' in navigator)) return
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      if (!registration) return
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine) void registration.update()
      })
    },
  })
}
