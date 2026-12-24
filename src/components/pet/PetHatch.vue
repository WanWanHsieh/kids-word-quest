<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { NAME_MAX, PET_NAMES, PETS } from '@/data/petRoom'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import BoboDialog, { type DialogLine } from '@/components/BoboDialog.vue'
import BoboMascot from '@/components/BoboMascot.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'
import PetAvatar from './PetAvatar.vue'

// 第一次進小屋：點蛋三下孵出來 → 選一隻寵物、取名字（選預設的，或自己打）
const emit = defineEmits<{ done: [kind: string, name: string] }>()

const step = ref<'egg' | 'pick'>('egg')
const taps = ref(0)
const wobble = ref(false)
const egg = ref<HTMLElement | null>(null)

const EGG_LINES: DialogLine[] = [
  { text: '蛋在動了！', zy: 'ㄉㄢˋ ㄗㄞˋ ㄉㄨㄥˋ ˙ㄌㄜ' },
  { text: '點‹三下›看看！', zy: 'ㄉㄧㄢˇ ㄙㄢ ㄒㄧㄚˋ ㄎㄢˋ ˙ㄎㄢ' },
]

async function tapEgg(): Promise<void> {
  if (step.value !== 'egg') return
  taps.value++
  wobble.value = false
  await nextTick()
  wobble.value = true
  if (taps.value < 3) {
    sfx.tap()
    return
  }
  sfx.win()
  burstFrom(egg.value, 18)
  window.setTimeout(() => (step.value = 'pick'), 600)
}

const kind = ref('')
const preset = ref('')
const typing = ref(false)
const typed = ref('')
const input = ref<HTMLInputElement | null>(null)
const name = computed(() => (typing.value ? typed.value.trim() : preset.value))
const ready = computed(() => !!kind.value && !!name.value)

function pickKind(id: string): void {
  sfx.pop()
  kind.value = id
}
function pickName(n: string): void {
  sfx.pop()
  typing.value = false
  preset.value = n
}
async function startTyping(): Promise<void> {
  sfx.pop()
  typing.value = true
  await nextTick()
  input.value?.focus()
}
/** 注音選字時按的 Enter 不算送出 */
function onEnter(ev: KeyboardEvent): void {
  if (ev.isComposing || ev.keyCode === 229) return
  confirm()
}
function confirm(): void {
  if (!ready.value) return
  sfx.ok()
  emit('done', kind.value, name.value.slice(0, NAME_MAX))
}
</script>

<template>
  <div class="hatch">
    <template v-if="step === 'egg'">
      <div class="egg-stage">
        <button
          ref="egg"
          class="egg"
          :class="{ wobble }"
          type="button"
          :aria-label="`點蛋，還要點 ${3 - taps} 下`"
          @click="tapEgg"
          @animationend="wobble = false"
        >
          <svg viewBox="0 0 120 160" aria-hidden="true">
            <defs>
              <radialGradient id="egg-shine" cx="36%" cy="26%" r="70%">
                <stop offset="0" stop-color="#fff" stop-opacity=".95" />
                <stop offset=".4" stop-color="#fff" stop-opacity=".2" />
                <stop offset="1" stop-color="#fff" stop-opacity="0" />
              </radialGradient>
              <linearGradient id="egg-shade" x1="0" y1="0" x2="0" y2="1">
                <stop offset=".5" stop-color="#7a5aa0" stop-opacity="0" />
                <stop offset="1" stop-color="#7a5aa0" stop-opacity=".25" />
              </linearGradient>
              <clipPath id="egg-clip">
                <path
                  d="M60 14C30 14 10 62 10 96C10 128 32 146 60 146C88 146 110 128 110 96C110 62 90 14 60 14Z"
                />
              </clipPath>
            </defs>
            <ellipse cx="60" cy="152" rx="40" ry="6" fill="#2b1b5e" opacity=".14" />
            <g clip-path="url(#egg-clip)">
              <rect x="0" y="0" width="120" height="160" fill="#fff6e6" />
              <!-- 波浪腰帶與圓點 -->
              <path
                d="M0 92Q15 82 30 92T60 92T90 92T120 92V112Q105 102 90 112T60 112T30 112T0 112Z"
                fill="#c8a8f8"
              />
              <circle cx="36" cy="52" r="9" fill="#88e0f8" />
              <circle cx="80" cy="40" r="6" fill="#f8c890" />
              <circle cx="84" cy="70" r="8" fill="#b8d858" />
              <circle cx="40" cy="130" r="7" fill="#f8c890" />
              <circle cx="82" cy="128" r="9" fill="#88e0f8" />
              <rect x="0" y="0" width="120" height="160" fill="url(#egg-shade)" />
              <rect x="0" y="0" width="120" height="160" fill="url(#egg-shine)" />
            </g>
            <path
              v-if="taps >= 1"
              d="M26 74L40 66L50 78L60 68"
              fill="none"
              stroke="#a08ab8"
              stroke-width="3.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path
              v-if="taps >= 2"
              d="M60 68L70 80L82 70L94 78"
              fill="none"
              stroke="#a08ab8"
              stroke-width="3.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
      <BoboDialog class="hatch-dialog" :lines="EGG_LINES">
        <template #mascot><BoboMascot mood="idle" /></template>
      </BoboDialog>
    </template>

    <template v-else>
      <div class="card-frame sec">
        <div class="wine-bar">
          <ZhuyinText text="選一隻寵物" zy="ㄒㄩㄢˇ ㄧˋ ㄓ ㄔㄨㄥˇ ㄨˋ" />
        </div>
        <div class="pets">
          <button
            v-for="p in PETS"
            :key="p.id"
            class="pet-card"
            :class="{ on: kind === p.id }"
            :aria-pressed="kind === p.id"
            :aria-label="p.name"
            @click="pickKind(p.id)"
          >
            <PetAvatar :pet="p" :mood="kind === p.id ? 'hop' : 'idle'" />
            <span class="lbl"><ZhuyinText :text="p.name" :zy="p.zy" /></span>
            <span v-if="kind === p.id" class="chk" aria-hidden="true">✓</span>
          </button>
        </div>
      </div>

      <div class="card-frame sec">
        <div class="wine-bar">
          <ZhuyinText text="取名字" zy="ㄑㄩˇ ㄇㄧㄥˊ ˙ㄗ" />
        </div>
        <div class="names">
          <button
            v-for="n in PET_NAMES"
            :key="n.text"
            class="name"
            :class="{ on: !typing && preset === n.text }"
            :aria-pressed="!typing && preset === n.text"
            :aria-label="n.text"
            @click="pickName(n.text)"
          >
            <ZhuyinText :text="n.text" :zy="n.zy" />
          </button>
          <button
            class="name own"
            :class="{ on: typing }"
            :aria-pressed="typing"
            aria-label="自己打名字"
            @click="startTyping"
          >
            <span aria-hidden="true">✏️</span><ZhuyinText text="自己打" zy="ㄗˋ ㄐㄧˇ ㄉㄚˇ" />
          </button>
        </div>
        <input
          v-if="typing"
          ref="input"
          v-model="typed"
          class="type-in"
          type="text"
          :maxlength="NAME_MAX"
          enterkeyhint="done"
          autocomplete="off"
          aria-label="寵物的名字"
          @keydown.enter="onEnter"
        />
      </div>

      <div class="go col">
        <button v-if="ready" class="btn btn-primary" @click="confirm">
          <ZhuyinText text="就是你了！" zy="ㄐㄧㄡˋ ㄕˋ ㄋㄧˇ ˙ㄌㄜ" />
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.hatch {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 26px;
  padding: 24px 18px 22px;
  overflow-y: auto;
}
.egg-stage {
  flex: 1;
  display: grid;
  place-items: center;
}
.egg {
  width: 200px;
  animation: floaty 2.4s ease-in-out infinite;
}
.egg.wobble {
  animation: egg-wobble 0.5s ease-in-out;
}
.egg svg {
  display: block;
  width: 100%;
}
@keyframes egg-wobble {
  0%,
  100% {
    transform: rotate(0);
  }
  25% {
    transform: rotate(-12deg);
  }
  75% {
    transform: rotate(12deg);
  }
}
.hatch-dialog {
  flex: none;
  margin: 70px 2px 0;
}
.sec {
  flex: none;
}
.sec > .wine-bar {
  height: 50px;
  font-size: 24px;
}
.pets {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  padding: 22px 12px 14px;
}
.pet-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 8px 6px;
  border-radius: 22px;
  background: var(--surface-2);
  font-size: 20px;
}
.pet-card.on,
.name.on {
  background: var(--sun);
  box-shadow:
    0 0 0 4px var(--surface-hi),
    0 0 0 7px var(--tooltip-border);
}
.pet-card :deep(.pet) {
  width: 88%;
  /* 兔耳朵畫在 viewBox 上方約 28 單位，留位置給它（% 以卡片寬為準） */
  margin-top: 21%;
}
.chk {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--leaf);
  font-size: 18px;
  line-height: 30px;
  text-align: center;
}
.names {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  padding: 22px 12px 14px;
}
.name {
  height: 58px;
  border-radius: var(--radius-pill);
  background: var(--surface-2);
  font-size: 22px;
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.06);
}
.name.own {
  grid-column: span 3;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.type-in {
  display: block;
  width: calc(100% - 24px);
  margin: 0 12px 14px;
  height: 60px;
  padding: 0 20px;
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--surface-hi);
  box-shadow: inset 0 0 0 3px var(--dialog-border);
  font: inherit;
  font-size: 28px;
  color: var(--text);
  text-align: center;
}
.type-in:focus {
  outline: none;
  box-shadow: inset 0 0 0 3px var(--menu-violet-deep);
}
.go {
  flex: none;
  min-height: 72px;
}
.go .btn {
  width: 100%;
  animation: pulse 1.4s ease-in-out infinite;
}
</style>
