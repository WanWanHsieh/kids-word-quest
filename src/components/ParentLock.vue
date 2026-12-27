<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useParentStore } from '@/stores/parent'
import { useProgressStore } from '@/stores/progress'
import { cleanStarInput, PARENT_STAR_STEPS } from '@/lib/petRoom'
import { forgotQuestion, LIMIT_OPTIONS, PIN_LENGTH } from '@/lib/parentLock'
import { dayKey } from '@/lib/review'
import { sfx } from '@/lib/sfx'
import ZhuyinText from '@/components/ZhuyinText.vue'
import ParentReport from '@/components/ParentReport.vue'
import ParentGift from '@/components/ParentGift.vue'

// 家長模式：先輸入（或第一次設定）4 位數密碼，才能改每天最多過幾關
const emit = defineEmits<{ back: [] }>()
const parent = useParentStore()

/**
 * set：第一次設密碼；confirm：再輸入一次確認；enter：輸入密碼；
 * forgot：忘記密碼答題；open：密碼對了，可以改設定
 */
type Phase = 'set' | 'confirm' | 'enter' | 'forgot' | 'open'
const phase = ref<Phase>(parent.data.pin ? 'enter' : 'set')
const digits = ref('')
const first = ref('')
const error = ref<'' | 'wrong' | 'differ'>('')
const question = ref(forgotQuestion())
const answer = ref('')
/** 打錯太多次：暫停一下才能再打（擋小孩亂試） */
const MAX_WRONG = 5
const PAUSE_MS = 30_000
const wrongCount = ref(0)
const paused = ref(false)
let pauseTimer = 0
function wrongOnce(): void {
  sfx.lock()
  error.value = 'wrong'
  if (++wrongCount.value < MAX_WRONG) return
  wrongCount.value = 0
  paused.value = true
  clearTimeout(pauseTimer)
  pauseTimer = window.setTimeout(() => {
    paused.value = false
    error.value = ''
  }, PAUSE_MS)
}
onBeforeUnmount(() => clearTimeout(pauseTimer))

// 換階段時按鍵會換掉，焦點移到新畫面的第一個按鈕，不要掉到最外面
const bodyEl = ref<HTMLElement | null>(null)
watch(phase, () => nextTick(() => bodyEl.value?.querySelector<HTMLElement>('button')?.focus()))

const maxLen = computed(() => (phase.value === 'forgot' ? 3 : PIN_LENGTH))
const typed = computed(() => (phase.value === 'forgot' ? answer.value : digits.value))

function press(d: string): void {
  if (paused.value || typed.value.length >= maxLen.value) return
  sfx.tap()
  error.value = ''
  if (phase.value === 'forgot') {
    answer.value += d
    return
  }
  digits.value += d
  if (digits.value.length === PIN_LENGTH) finishPin()
}

function back(): void {
  sfx.tap()
  if (phase.value === 'forgot') answer.value = answer.value.slice(0, -1)
  else digits.value = digits.value.slice(0, -1)
}

function finishPin(): void {
  const pin = digits.value
  digits.value = ''
  if (phase.value === 'set') {
    first.value = pin
    phase.value = 'confirm'
  } else if (phase.value === 'confirm') {
    if (pin === first.value) {
      parent.setPin(pin)
      sfx.ok()
      phase.value = 'open'
    } else {
      sfx.lock()
      error.value = 'differ'
      phase.value = 'set'
    }
    first.value = ''
  } else if (phase.value === 'enter') {
    if (parent.checkPin(pin)) {
      sfx.ok()
      wrongCount.value = 0
      viaPin.value = true
      phase.value = 'open'
    } else {
      wrongOnce()
    }
  }
}

function startForgot(): void {
  sfx.tap()
  question.value = forgotQuestion()
  answer.value = ''
  error.value = ''
  phase.value = 'forgot'
}

function checkForgot(): void {
  if (paused.value) return
  if (Number(answer.value) === question.value.a * question.value.b) {
    parent.reset()
    sfx.ok()
    error.value = ''
    phase.value = 'set'
  } else {
    // 答錯就換一題，不能一直猜同一題
    wrongOnce()
    answer.value = ''
    question.value = forgotQuestion()
  }
}

function pickLimit(n: number): void {
  sfx.tap()
  parent.setLimit(n)
}

function moreToday(): void {
  sfx.ok()
  parent.addExtra()
}

function changePin(): void {
  sfx.tap()
  digits.value = ''
  phase.value = 'set'
}

function turnOff(): void {
  sfx.tap()
  parent.reset()
  emit('back')
}

const progress = useProgressStore()
/**
 * 這次是用「已經設好的密碼」進來的。加減星星只在這時候出現：
 * 還沒設密碼時誰都能自己設一組，忘記密碼重設也一樣，不能讓小孩這樣進來刷星星
 */
const viaPin = ref(false)
/** 送禮物的畫面；跟加減星星一樣，要用設好的密碼進來才有 */
const sending = ref(false)
function openGift(): void {
  sfx.tap()
  sending.value = true
}
function closeGift(): void {
  sending.value = false
  void nextTick(() => bodyEl.value?.querySelector<HTMLElement>('.gift-btn')?.focus())
}
/** 學習狀況只能看，剛設好密碼進來也可以開 */
const reading = ref(false)
function openReport(): void {
  sfx.tap()
  reading.value = true
}
function closeReport(): void {
  reading.value = false
  void nextTick(() => bodyEl.value?.querySelector<HTMLElement>('.report-btn')?.focus())
}
let popKey = 0
/** 剛加或扣的數字，在星星數旁邊跳一下 */
const starPop = ref<{ n: number; key: number } | null>(null)
function changeStars(n: number): void {
  const got = progress.adjustWallet(n)
  if (!viaPin.value || got === 0) {
    sfx.lock()
    return
  }
  if (got > 0) sfx.star(Math.min(got, 4))
  else sfx.tap()
  starPop.value = { n: got, key: ++popKey }
}

// 自己輸入數量：打完按「扣掉」或「加上」
const amount = ref('')
function onAmount(e: Event): void {
  const el = e.target as HTMLInputElement
  amount.value = cleanStarInput(el.value)
  // 清掉的字如果讓值沒變，Vue 不會重畫，要自己寫回去
  el.value = amount.value
}
function applyAmount(sign: 1 | -1): void {
  const n = Number(amount.value)
  if (!n) return
  changeStars(sign * n)
  // 清空，免得連按兩次多加
  amount.value = ''
}

const today = computed(() => parent.clearedToday())
const extraToday = computed(() =>
  parent.data.day === dayKey() && parent.data.limit > 0 ? parent.data.extra : 0,
)
</script>

<template>
  <ParentGift v-if="sending && viaPin" @back="closeGift" />
  <ParentReport v-else-if="reading" @back="closeReport" />
  <template v-else>
    <div class="wine-bar"><ZhuyinText text="家長模式" zy="ㄐㄧㄚ ㄓㄤˇ ㄇㄛˊ ㄕˋ" /></div>
    <div ref="bodyEl" class="body">
      <!-- 打密碼或答題 -->
      <template v-if="phase !== 'open'">
        <p class="ask">
          <ZhuyinText v-if="phase === 'set'" text="設定密碼" zy="ㄕㄜˋ ㄉㄧㄥˋ ㄇㄧˋ ㄇㄚˇ" />
          <ZhuyinText
            v-else-if="phase === 'confirm'"
            text="再輸入一次"
            zy="ㄗㄞˋ ㄕㄨ ㄖㄨˋ ㄧˊ ㄘˋ"
          />
          <ZhuyinText v-else-if="phase === 'enter'" text="輸入密碼" zy="ㄕㄨ ㄖㄨˋ ㄇㄧˋ ㄇㄚˇ" />
          <template v-else>{{ question.a }} × {{ question.b }} = ?</template>
        </p>

        <div v-if="phase === 'forgot'" class="answer" aria-live="polite">{{ answer || ' ' }}</div>
        <div v-else class="dots" role="status" :aria-label="`已輸入 ${digits.length} 個數字`">
          <span v-for="i in PIN_LENGTH" :key="i" class="dot" :class="{ on: i <= digits.length }" />
        </div>

        <p class="err" role="status">
          <ZhuyinText v-if="paused" text="等一下再試" zy="ㄉㄥˇ ㄧˊ ㄒㄧㄚˋ ㄗㄞˋ ㄕˋ" />
          <ZhuyinText
            v-else-if="error === 'wrong'"
            :text="phase === 'forgot' ? '答案不對' : '密碼不對'"
            :zy="phase === 'forgot' ? 'ㄉㄚˊ ㄢˋ ㄅㄨˊ ㄉㄨㄟˋ' : 'ㄇㄧˋ ㄇㄚˇ ㄅㄨˊ ㄉㄨㄟˋ'"
          />
          <ZhuyinText
            v-else-if="error === 'differ'"
            text="兩次不一樣"
            zy="ㄌㄧㄤˇ ㄘˋ ㄅㄨˋ ㄧˊ ㄧㄤˋ"
          />
        </p>

        <div class="pad">
          <button v-for="d in '123456789'" :key="d" class="pkey" @click="press(d)">{{ d }}</button>
          <button class="pkey del" aria-label="刪掉一個數字" @click="back">⌫</button>
          <button class="pkey" @click="press('0')">0</button>
          <button
            v-if="phase === 'forgot'"
            class="pkey ok"
            aria-label="確定"
            :disabled="!answer"
            @click="checkForgot"
          >
            ✓
          </button>
          <span v-else />
        </div>

        <button v-if="phase === 'enter'" class="link" @click="startForgot">
          <ZhuyinText text="忘記密碼" zy="ㄨㄤˋ ㄐㄧˋ ㄇㄧˋ ㄇㄚˇ" />
        </button>
        <p v-if="phase === 'forgot'" class="hint">
          <ZhuyinText text="答對就重設密碼" zy="ㄉㄚˊ ㄉㄨㄟˋ ㄐㄧㄡˋ ㄔㄨㄥˊ ㄕㄜˋ ㄇㄧˋ ㄇㄚˇ" />
        </p>
      </template>

      <!-- 設定上限 -->
      <template v-else>
        <p class="ask">
          <ZhuyinText text="每天最多過幾關" zy="ㄇㄟˇ ㄊㄧㄢ ㄗㄨㄟˋ ㄉㄨㄛ ㄍㄨㄛˋ ㄐㄧˇ ㄍㄨㄢ" />
        </p>
        <div class="limits" role="radiogroup" aria-label="每天最多過幾關">
          <button
            v-for="n in LIMIT_OPTIONS"
            :key="n"
            class="limit"
            :class="{ on: parent.data.limit === n }"
            role="radio"
            :aria-checked="parent.data.limit === n"
            @click="pickLimit(n)"
          >
            <span v-if="parent.data.limit === n" aria-hidden="true">✓</span>
            <ZhuyinText v-if="n === 0" text="不限" zy="ㄅㄨˊ ㄒㄧㄢˋ" />
            <template v-else>{{ n }}</template>
          </button>
        </div>
        <p class="today mint">
          <ZhuyinText :text="`今天過了 ${today} 關`" zy="ㄐㄧㄣ ㄊㄧㄢ ㄍㄨㄛˋ ˙ㄌㄜ ㄍㄨㄢ" />
          <template v-if="extraToday">（+{{ extraToday }}）</template>
        </p>
        <button
          v-if="parent.data.limit > 0"
          class="btn btn-primary"
          :disabled="parent.canStartNew()"
          @click="moreToday"
        >
          <ZhuyinText text="今天再多開一關" zy="ㄐㄧㄣ ㄊㄧㄢ ㄗㄞˋ ㄉㄨㄛ ㄎㄞ ㄧˋ ㄍㄨㄢ" />
        </button>
        <div v-if="viaPin" class="stars-box mint">
          <p class="stars-now" role="status">
            <ZhuyinText text="現在有" zy="ㄒㄧㄢˋ ㄗㄞˋ ㄧㄡˇ" />
            <span aria-hidden="true">⭐</span><b>{{ progress.data.wallet }}</b>
            <ZhuyinText text="顆" zy="ㄎㄜ" />
            <span
              v-if="starPop"
              :key="starPop.key"
              class="pop"
              :class="{ minus: starPop.n < 0 }"
              aria-hidden="true"
              >{{ starPop.n > 0 ? '+' : '' }}{{ starPop.n }}</span
            >
          </p>
          <div class="star-btns">
            <button
              v-for="n in [...PARENT_STAR_STEPS].reverse()"
              :key="`m${n}`"
              class="sbtn minus"
              :aria-label="`扣 ${n} 顆星星`"
              :disabled="progress.data.wallet === 0"
              @click="changeStars(-n)"
            >
              −{{ n }}
            </button>
            <button
              v-for="n in PARENT_STAR_STEPS"
              :key="`p${n}`"
              class="sbtn plus"
              :aria-label="`加 ${n} 顆星星`"
              @click="changeStars(n)"
            >
              +{{ n }}
            </button>
          </div>
          <div class="own">
            <input
              class="amount"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              placeholder="0"
              aria-label="自己輸入幾顆星星"
              :value="amount"
              @input="onAmount"
            />
            <button
              class="sbtn minus"
              :aria-label="`扣掉 ${amount || 0} 顆星星`"
              :disabled="!Number(amount) || progress.data.wallet === 0"
              @click="applyAmount(-1)"
            >
              <ZhuyinText text="扣掉" zy="ㄎㄡˋ ㄉㄧㄠˋ" />
            </button>
            <button
              class="sbtn plus"
              :aria-label="`加上 ${amount || 0} 顆星星`"
              :disabled="!Number(amount)"
              @click="applyAmount(1)"
            >
              <ZhuyinText text="加上" zy="ㄐㄧㄚ ㄕㄤˋ" />
            </button>
          </div>
        </div>
        <button class="btn btn-primary report-btn" @click="openReport">
          <span aria-hidden="true">📊</span
          ><ZhuyinText text="學習狀況" zy="ㄒㄩㄝˊ ㄒㄧˊ ㄓㄨㄤˋ ㄎㄨㄤˋ" />
        </button>
        <button v-if="viaPin" class="btn btn-primary gift-btn" @click="openGift">
          <span aria-hidden="true">🎁</span><ZhuyinText text="送禮物" zy="ㄙㄨㄥˋ ㄌㄧˇ ㄨˋ" />
        </button>
        <button class="btn btn-secondary" @click="changePin">
          <ZhuyinText text="改密碼" zy="ㄍㄞˇ ㄇㄧˋ ㄇㄚˇ" />
        </button>
        <button class="btn btn-secondary" @click="turnOff">
          <ZhuyinText text="關掉家長模式" zy="ㄍㄨㄢ ㄉㄧㄠˋ ㄐㄧㄚ ㄓㄤˇ ㄇㄛˊ ㄕˋ" />
        </button>
      </template>

      <button class="btn btn-secondary close" @click="emit('back')">
        <ZhuyinText text="返回" zy="ㄈㄢˇ ㄏㄨㄟˊ" />
      </button>
    </div>
  </template>
</template>

<style scoped>
/* 跟設定面板同樣的版面（父元件的 scoped 樣式管不到這裡） */
.wine-bar {
  font-size: 24px;
  padding: 0 12px;
}
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 18px 20px;
}
.body .btn {
  width: 100%;
  font-size: 22px;
  min-height: 60px;
}
.btn[disabled] {
  opacity: 0.5;
}
.close {
  margin-top: 4px;
}
.ask {
  margin: 0;
  text-align: center;
  font-size: 26px;
  --zy-size: 0.45em;
}
.dots {
  display: flex;
  justify-content: center;
  gap: 16px;
}
.dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 3px var(--line);
  background: var(--surface-2);
}
.dot.on {
  background: var(--menu-violet-deep);
  box-shadow: none;
}
.answer {
  min-width: 120px;
  min-height: 44px;
  align-self: center;
  padding: 2px 16px;
  border-radius: 14px;
  background: var(--surface-2);
  box-shadow: inset 0 0 0 3px var(--line);
  font-size: 32px;
  font-weight: 800;
  text-align: center;
}
.err {
  min-height: 1.6em;
  margin: 0;
  text-align: center;
  font-size: 20px;
  color: var(--danger, #c0504d);
  --zy-size: 0.45em;
}
.pad {
  display: grid;
  grid-template-columns: repeat(3, 72px);
  gap: 10px;
  justify-content: center;
}
.pkey {
  height: 56px;
  border-radius: 16px;
  background: var(--surface);
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.1);
  font-size: 28px;
  font-weight: 800;
  color: var(--text);
}
.pkey:active:not(:disabled) {
  transform: translateY(4px);
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.1);
}
.pkey.del {
  background: var(--peach);
}
.pkey.ok {
  background: var(--leaf);
}
.pkey:disabled {
  opacity: 0.45;
}
.link {
  align-self: center;
  padding: 4px 10px;
  font-size: 20px;
  color: var(--text);
  text-decoration: underline;
  --zy-size: 0.45em;
}
.hint {
  margin: 0;
  text-align: center;
  font-size: 18px;
  --zy-size: 0.45em;
}
.limits {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}
.limit {
  min-width: 56px;
  height: 52px;
  padding: 0 12px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  box-shadow: inset 0 0 0 3px var(--line);
  font-size: 24px;
  font-weight: 800;
  color: var(--text);
  --zy-size: 0.45em;
}
/* 選中：紫底白字＋白框＋✓（不只靠顏色） */
.limit.on {
  background: var(--menu-violet-deep);
  color: #fff;
  box-shadow:
    0 0 0 3px var(--surface-hi),
    0 0 0 6px var(--menu-violet-deep);
}
.stars-box {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 12px 12px;
  border-radius: 14px;
}
.stars-now {
  position: relative;
  margin: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  font-size: 22px;
  --zy-size: 0.45em;
}
.stars-now b {
  font-size: 30px;
}
.pop {
  position: absolute;
  right: 8px;
  font-size: 24px;
  font-weight: 800;
  color: var(--leaf-deep);
  animation: float-up 0.9s ease-out forwards;
}
.pop.minus {
  color: #c0504d;
}
@keyframes float-up {
  from {
    transform: translateY(6px);
    opacity: 0;
  }
  30% {
    opacity: 1;
  }
  to {
    transform: translateY(-22px);
    opacity: 0;
  }
}
.star-btns {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;
}
.own {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.own .sbtn {
  font-weight: 400;
  --zy-size: 0.45em;
}
.amount {
  min-width: 0;
  height: 48px;
  border: 0;
  border-radius: 14px;
  background: var(--surface-hi);
  box-shadow: inset 0 0 0 3px var(--line);
  font: inherit;
  font-size: 24px;
  font-weight: 800;
  color: var(--text);
  text-align: center;
}
.amount:focus {
  outline: none;
  box-shadow: inset 0 0 0 3px var(--menu-violet-deep);
}
.sbtn {
  height: 48px;
  border-radius: 14px;
  font-size: 22px;
  font-weight: 800;
  color: var(--text);
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.1);
}
.sbtn.plus {
  background: var(--leaf);
}
.sbtn.minus {
  background: var(--peach);
}
.sbtn:active:not(:disabled) {
  transform: translateY(3px);
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.1);
}
.sbtn:disabled {
  opacity: 0.45;
}
.today {
  margin: 0;
  padding: 8px 14px;
  border-radius: 14px;
  text-align: center;
  font-size: 22px;
  --zy-size: 0.45em;
}
</style>
