<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useProgressStore } from '@/stores/progress'
import { getPet } from '@/data/petRoom'
import {
  daysSince,
  dateLabel,
  deliverBackup,
  loadLastBackup,
  makeBackup,
  needsBackup,
  parseBackup,
  saveLastBackup,
  summarize,
  type ParsedBackup,
} from '@/lib/backup'
import { sfx } from '@/lib/sfx'
import type { MapMode } from '@/lib/mapPref'
import { useSpeech } from '@/composables/useSpeech'
import { VERSION } from '@/data/version'
import ZhuyinText from '@/components/ZhuyinText.vue'
import ParentLock from '@/components/ParentLock.vue'

// 設定：音效開關、備份紀錄、從檔案還原（給大人用，還原前一定先確認）
const props = defineProps<{ mapMode: MapMode }>()
const emit = defineEmits<{ close: []; backedUp: []; mapMode: [mode: MapMode] }>()
const progress = useProgressStore()
const speech = useSpeech()

// 英文聲音：iPad 清單裡有搞怪聲音，讓大人自己挑一個聽起來順的
const voiceList = ref<SpeechSynthesisVoice[]>(speech.voices())
const voiceValue = computed(() => {
  const id = speech.voiceId.value
  return id && voiceList.value.some((v) => voiceKey(v) === id) ? id : ''
})
let voiceTimer: ReturnType<typeof setInterval> | undefined

function voiceKey(v: SpeechSynthesisVoice): string {
  return v.voiceURI || v.name
}

/** 「Samantha (English (US))」「Microsoft Zira - English (United States)」→「Samantha · US」 */
function voiceLabel(v: SpeechSynthesisVoice): string {
  const name = v.name.replace(/\s*(-\s*English|\(English).*$/i, '').trim()
  const region = v.lang.replace('_', '-').split('-')[1]?.toUpperCase()
  return region ? `${name} · ${region}` : name
}

function refreshVoices(): void {
  voiceList.value = speech.voices()
}

function onVoice(e: Event): void {
  const id = (e.target as HTMLSelectElement).value
  speech.setVoice(id || null)
  tryVoice()
}

function tryVoice(): void {
  void speech.speak('Hello! Apple, banana, pencil case.')
}

function toggleMap(): void {
  sfx.pop()
  emit('mapMode', props.mapMode === '3d' ? 'flat' : '3d')
}

const last = ref(loadLastBackup())
const lastDays = computed(() => daysSince(last.value))
const due = computed(() => needsBackup(last.value))
/** 備份檔正常只有幾 KB；太大的一定不是，也免得讀進記憶體卡住 */
const MAX_BYTES = 1024 * 1024
const note = ref<'saved' | 'restored' | 'bad' | ''>('')
const pending = ref<ParsedBackup | null>(null)
const busy = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
const panel = ref<HTMLElement | null>(null)
/** 家長模式（要密碼）開著 */
const parentOpen = ref(false)
function openParent(): void {
  sfx.tap()
  parentOpen.value = true
}

const preview = computed(() => {
  const p = pending.value
  if (!p) return null
  const s = summarize(p.data)
  return { ...s, date: p.savedAt ? dateLabel(p.savedAt) : '', pet: getPet(s.petKind ?? undefined) }
})

async function backup(): Promise<void> {
  if (busy.value) return
  busy.value = true
  note.value = ''
  try {
    const now = new Date()
    if (await deliverBackup(makeBackup(progress.data, now))) {
      saveLastBackup(now)
      last.value = now
      note.value = 'saved'
      sfx.ok()
      emit('backedUp')
    }
  } finally {
    busy.value = false
  }
}

function pickFile(): void {
  note.value = ''
  fileInput.value?.click()
}

async function onFile(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  let parsed = null
  if (file.size <= MAX_BYTES) {
    try {
      parsed = parseBackup(await file.text())
    } catch {
      // 讀不到（例如 iCloud 檔案還沒下載完）：當成壞檔
    }
  }
  if (!parsed) {
    sfx.lock()
    note.value = 'bad'
    return
  }
  pending.value = parsed
}

function confirmRestore(): void {
  if (!pending.value) return
  progress.restore(pending.value.data)
  pending.value = null
  note.value = 'restored'
  sfx.ok()
}

function cancelRestore(): void {
  pending.value = null
}

function toggleSound(): void {
  progress.toggleMuted()
  sfx.tap()
}

function onKey(e: KeyboardEvent): void {
  if (e.key !== 'Escape') return
  if (pending.value) cancelRestore()
  else if (parentOpen.value) parentOpen.value = false
  else emit('close')
}
// 換畫面（設定 ↔ 還原確認）時，焦點回到面板，不要掉到後面
watch([pending, parentOpen], () => nextTick(() => panel.value?.focus()))
onMounted(() => {
  window.addEventListener('keydown', onKey)
  panel.value?.focus()
  // iPad 的聲音清單常常晚一點才載好
  if (voiceList.value.length === 0) {
    let tries = 0
    voiceTimer = setInterval(() => {
      refreshVoices()
      if (voiceList.value.length > 0 || ++tries >= 8) clearInterval(voiceTimer)
    }, 250)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  clearInterval(voiceTimer)
  speech.stop()
})
</script>

<template>
  <div
    class="veil"
    @click.self="pending ? cancelRestore() : parentOpen ? (parentOpen = false) : emit('close')"
  >
    <section
      ref="panel"
      class="card-frame panel"
      role="dialog"
      aria-modal="true"
      :aria-label="pending ? '要用這個備份嗎？' : parentOpen ? '家長模式' : '設定'"
      tabindex="-1"
    >
      <!-- 還原前確認 -->
      <template v-if="pending && preview">
        <div class="wine-bar">
          <ZhuyinText text="要用這個備份嗎？" zy="ㄧㄠˋ ㄩㄥˋ ㄓㄜˋ ˙ㄍㄜ ㄅㄟˋ ㄈㄣˋ ˙ㄇㄚ" />
        </div>
        <div class="body">
          <div class="mint info">
            <p v-if="preview.date">
              <ZhuyinText text="備份日期" zy="ㄅㄟˋ ㄈㄣˋ ㄖˋ ㄑㄧˊ" /> {{ preview.date }}
            </p>
            <p>
              <ZhuyinText
                :text="`過了 ${preview.cleared} 關`"
                zy="ㄍㄨㄛˋ ˙ㄌㄜ ㄍㄨㄢ"
              />、<ZhuyinText :text="`${preview.stars} 顆星`" zy="ㄎㄜ ㄒㄧㄥ" />
            </p>
            <p>
              <ZhuyinText text="寵物" zy="ㄔㄨㄥˇ ㄨˋ" />：<ZhuyinText
                v-if="preview.pet"
                :text="preview.pet.name"
                :zy="preview.pet.zy"
              /><ZhuyinText v-else text="還沒有" zy="ㄏㄞˊ ㄇㄟˊ ㄧㄡˇ" />
            </p>
          </div>
          <p class="warn">
            <ZhuyinText
              text="目前的紀錄會被換掉"
              zy="ㄇㄨˋ ㄑㄧㄢˊ ˙ㄉㄜ ㄐㄧˋ ㄌㄨˋ ㄏㄨㄟˋ ㄅㄟˋ ㄏㄨㄢˋ ㄉㄧㄠˋ"
            />
          </p>
          <button class="btn btn-primary" @click="confirmRestore">
            <ZhuyinText text="換成這個備份" zy="ㄏㄨㄢˋ ㄔㄥˊ ㄓㄜˋ ˙ㄍㄜ ㄅㄟˋ ㄈㄣˋ" />
          </button>
          <button class="btn btn-secondary" @click="cancelRestore">
            <ZhuyinText text="取消" zy="ㄑㄩˇ ㄒㄧㄠ" />
          </button>
        </div>
      </template>

      <ParentLock v-else-if="parentOpen" @back="parentOpen = false" />

      <!-- 設定 -->
      <template v-else>
        <div class="wine-bar title">
          <ZhuyinText text="設定" zy="ㄕㄜˋ ㄉㄧㄥˋ" />
          <span class="version">v{{ VERSION.no }}</span>
        </div>
        <div class="body">
          <button
            class="btn btn-secondary"
            :aria-pressed="!progress.data.muted"
            :aria-label="progress.data.muted ? '音效：關，點一下打開' : '音效：開，點一下關掉'"
            @click="toggleSound"
          >
            <span aria-hidden="true">{{ progress.data.muted ? '🔕' : '🔔' }}</span>
            <ZhuyinText text="音效" zy="ㄧㄣ ㄒㄧㄠˋ" />：<ZhuyinText
              v-if="progress.data.muted"
              text="關"
              zy="ㄍㄨㄢ"
            /><ZhuyinText v-else text="開" zy="ㄎㄞ" />
          </button>

          <button
            class="btn btn-secondary"
            :aria-label="
              mapMode === '3d'
                ? '地圖和小屋的畫面：立體，點一下換成平面'
                : '地圖和小屋的畫面：平面，點一下換成立體'
            "
            @click="toggleMap"
          >
            <span aria-hidden="true">🗺️</span>
            <ZhuyinText text="畫面" zy="ㄏㄨㄚˋ ㄇㄧㄢˋ" />：<ZhuyinText
              v-if="mapMode === '3d'"
              text="立體"
              zy="ㄌㄧˋ ㄊㄧˇ"
            /><ZhuyinText v-else text="平面" zy="ㄆㄧㄥˊ ㄇㄧㄢˋ" />
          </button>

          <div v-if="voiceList.length > 0" class="voice">
            <label class="voice-title" for="voice-select">
              <ZhuyinText text="英文聲音" zy="ㄧㄥ ㄨㄣˊ ㄕㄥ ㄧㄣ" />
            </label>
            <div class="voice-row">
              <select id="voice-select" class="voice-select" :value="voiceValue" @change="onVoice">
                <option value="">⭐ Auto</option>
                <option v-for="v in voiceList" :key="voiceKey(v)" :value="voiceKey(v)">
                  {{ voiceLabel(v) }}
                </option>
              </select>
              <button class="btn btn-secondary try" aria-label="試聽英文聲音" @click="tryVoice">
                <span aria-hidden="true">🔊</span>
                <ZhuyinText text="試聽" zy="ㄕˋ ㄊㄧㄥ" />
              </button>
            </div>
          </div>

          <button class="btn btn-primary" :disabled="busy" @click="backup">
            <span aria-hidden="true">💾</span>
            <ZhuyinText text="備份紀錄" zy="ㄅㄟˋ ㄈㄣˋ ㄐㄧˋ ㄌㄨˋ" />
          </button>
          <p class="last" :class="{ due }">
            <template v-if="lastDays === null">
              <ZhuyinText text="還沒備份過" zy="ㄏㄞˊ ㄇㄟˊ ㄅㄟˋ ㄈㄣˋ ㄍㄨㄛˋ" />
            </template>
            <template v-else-if="lastDays === 0">
              <ZhuyinText text="上次備份：今天" zy="ㄕㄤˋ ㄘˋ ㄅㄟˋ ㄈㄣˋ ㄐㄧㄣ ㄊㄧㄢ" />
            </template>
            <template v-else>
              <ZhuyinText
                :text="`上次備份：${lastDays} 天前`"
                zy="ㄕㄤˋ ㄘˋ ㄅㄟˋ ㄈㄣˋ ㄊㄧㄢ ㄑㄧㄢˊ"
              />
            </template>
          </p>

          <button class="btn btn-secondary" @click="pickFile">
            <span aria-hidden="true">📂</span>
            <ZhuyinText text="從檔案還原" zy="ㄘㄨㄥˊ ㄉㄤˇ ㄢˋ ㄏㄨㄢˊ ㄩㄢˊ" />
          </button>
          <input
            ref="fileInput"
            class="file"
            type="file"
            accept=".json,application/json"
            tabindex="-1"
            aria-hidden="true"
            @change="onFile"
          />

          <p class="note" role="status">
            <ZhuyinText v-if="note === 'saved'" text="備份好了" zy="ㄅㄟˋ ㄈㄣˋ ㄏㄠˇ ˙ㄌㄜ" />
            <ZhuyinText
              v-else-if="note === 'restored'"
              text="還原好了"
              zy="ㄏㄨㄢˊ ㄩㄢˊ ㄏㄠˇ ˙ㄌㄜ"
            />
            <ZhuyinText
              v-else-if="note === 'bad'"
              class="bad"
              text="這不是單字冒險島的備份"
              zy="ㄓㄜˋ ㄅㄨˊ ㄕˋ ㄉㄢ ㄗˋ ㄇㄠˋ ㄒㄧㄢˇ ㄉㄠˇ ˙ㄉㄜ ㄅㄟˋ ㄈㄣˋ"
            />
          </p>

          <button class="btn btn-secondary" @click="openParent">
            <span aria-hidden="true">🔒</span>
            <ZhuyinText text="家長模式" zy="ㄐㄧㄚ ㄓㄤˇ ㄇㄛˊ ㄕˋ" />
          </button>

          <button class="btn btn-secondary close" @click="emit('close')">
            <ZhuyinText text="關閉" zy="ㄍㄨㄢ ㄅㄧˋ" />
          </button>
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.veil {
  position: absolute;
  inset: 0;
  z-index: 50;
  display: grid;
  /* 欄寬不讓內容撐開：標題太長也不會超出畫面 */
  grid-template-columns: minmax(0, 400px);
  justify-content: center;
  padding: calc(env(safe-area-inset-top) / var(--s, 1) + 16px) 18px
    calc(env(safe-area-inset-bottom) / var(--s, 1) + 16px);
  background: rgba(58, 42, 74, 0.45);
  overflow-y: auto;
}
.panel {
  /* 上下置中；比畫面高時從頂端開始，標題才捲得到 */
  margin-block: auto;
  min-width: 0;
  outline: none;
}
.panel > .wine-bar {
  font-size: 24px;
  padding: 0 12px;
}
.title {
  position: relative;
}
.version {
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 18px;
}
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 18px 20px;
}
.body .btn {
  width: 100%;
  font-size: 24px;
  min-height: 64px;
}
.btn[disabled] {
  opacity: 0.6;
}
.last {
  margin: -4px 0 4px;
  text-align: center;
  font-size: 19px;
}
/* 該備份了：不只靠顏色，前面加一個鬧鐘 */
.last.due {
  color: var(--wine);
}
.last.due::before {
  content: '⏰ ';
}
.note {
  min-height: 1.6em;
  margin: 0;
  text-align: center;
  font-size: 20px;
}
.bad {
  color: var(--wine);
}
.file {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.info {
  padding: 12px 16px;
  font-size: 21px;
}
.info p {
  margin: 4px 0;
}
.warn {
  margin: 0;
  text-align: center;
  font-size: 20px;
}
.close {
  margin-top: 4px;
}
.voice {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.voice-title {
  font-size: 20px;
}
.voice-row {
  display: flex;
  gap: 8px;
}
.voice-select {
  flex: 1;
  min-width: 0;
  min-height: 64px;
  padding: 0 14px;
  border: 3px solid var(--line, #d8d0e8);
  border-radius: 999px;
  background: #fff;
  color: var(--text);
  font: inherit;
  font-size: 20px;
}
.voice-select:focus-visible {
  outline: 4px solid var(--plate-violet);
  outline-offset: 2px;
}
.body .btn.try {
  width: auto;
  flex: none;
  padding: 0 16px;
  font-size: 21px;
}
</style>
