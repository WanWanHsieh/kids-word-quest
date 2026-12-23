import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './styles/base.css'
import { setupPwa } from './pwa'
import { requestPersist } from './lib/backup'
import { setupAudioUnlock } from './lib/sfx'

createApp(App).use(createPinia()).use(router).mount('#app')
setupPwa()
// iPad 靜音模式、念完英文後，音效也要出聲
setupAudioUnlock()
// 請瀏覽器不要自動清掉紀錄（可能被拒絕，沒關係）
void requestPersist()
