<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Actor, Show } from '@/data/shows'
import ZhuyinText from '@/components/ZhuyinText.vue'
import ShowActor from './ShowActor.vue'
import ShowStage from './ShowStage.vue'

// 一部卡通：片名 → 角色一個一個到中間來、念英文 → 大家一起說再見。
// 出場過的角色可以點，再念一次
const props = defineProps<{ show: Show }>()
const emit = defineEmits<{ say: [text: string]; end: [] }>()

const TITLE_MS = 2200
const ACTOR_MS = 3800
const BYE_MS = 3600

/** -1 片名；0～ 第幾個角色；最後一格是大家一起 */
const step = ref(-1)
const last = computed(() => props.show.cast.length)
const tapped = ref<Actor | null>(null)
const caption = computed(() => {
  if (tapped.value) return tapped.value
  if (step.value < 0) return props.show
  return props.show.cast[step.value] ?? { en: 'Bye-bye!', name: '再見', zy: 'ㄗㄞˋ ㄐㄧㄢˋ' }
})
let timer = 0
function next(): void {
  if (step.value >= last.value) return emit('end')
  step.value++
  tapped.value = null
  emit('say', caption.value.en)
  timer = window.setTimeout(next, step.value === last.value ? BYE_MS : ACTOR_MS)
}
function tap(a: Actor, i: number): void {
  if (i > step.value) return
  tapped.value = a
  emit('say', a.en)
}
onMounted(() => {
  timer = window.setTimeout(next, TITLE_MS)
})
onBeforeUnmount(() => clearTimeout(timer))

function place(a: Actor, i: number): { transform: string } {
  const [x, y, s] =
    i > step.value ? [...a.from, 1.3] : i === step.value ? [160, 92, 1.3] : [...a.home, a.size]
  return { transform: `translate(${x}px, ${y}px) scale(${s})` }
}
</script>

<template>
  <div class="cartoon">
    <svg
      viewBox="0 0 320 200"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      :aria-label="show.name"
    >
      <ShowStage :id="show.id" />
      <!-- 後出場的畫在上面，介紹時才不會被擋住 -->
      <g
        v-for="(a, i) in show.cast"
        :key="a.id"
        class="actor"
        :class="{ now: i === step }"
        :style="place(a, i)"
        @click="tap(a, i)"
      >
        <g :class="[a.move, { bye: step === last }]" :style="{ animationDelay: `${-i * 0.35}s` }">
          <ShowActor :id="a.id" />
        </g>
      </g>
    </svg>
    <p :key="caption.en" class="caption">
      <b lang="en">{{ caption.en }}</b
      ><ZhuyinText :text="caption.name" :zy="caption.zy" />
    </p>
  </div>
</template>

<style scoped>
.cartoon {
  position: absolute;
  inset: 0;
}
.cartoon svg {
  display: block;
  width: 100%;
  height: 100%;
}
.actor {
  cursor: pointer;
  transition: transform 0.9s cubic-bezier(0.3, 0.9, 0.4, 1.05);
}
.swim {
  animation: swim 1.6s ease-in-out infinite alternate;
}
.float {
  animation: float 1.9s ease-in-out infinite alternate;
}
.hop {
  animation: hop 0.55s cubic-bezier(0.3, 0, 0.5, 1) infinite alternate;
}
.bye {
  animation: bye 0.4s ease-in-out infinite alternate;
}
@keyframes swim {
  from {
    transform: translate(-6px, 3px) rotate(-3deg);
  }
  to {
    transform: translate(6px, -3px) rotate(3deg);
  }
}
@keyframes float {
  from {
    transform: translateY(5px) rotate(-3deg);
  }
  to {
    transform: translateY(-5px) rotate(3deg);
  }
}
@keyframes hop {
  from {
    transform: translateY(2px) scale(1.03, 0.97);
  }
  to {
    transform: translateY(-7px);
  }
}
@keyframes bye {
  from {
    transform: translateY(2px) rotate(-9deg);
  }
  to {
    transform: translateY(-8px) rotate(9deg);
  }
}
.caption {
  position: absolute;
  left: 50%;
  bottom: 6px;
  transform: translateX(-50%);
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.94);
  color: var(--text);
  font-size: 19px;
  white-space: nowrap;
  pointer-events: none;
  animation: caption-in 0.3s var(--ease-pop);
}
.caption b {
  font-size: 25px;
}
@keyframes caption-in {
  from {
    opacity: 0;
    transform: translate(-50%, 10px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .actor {
    transition: none;
  }
  .swim,
  .float,
  .hop,
  .bye,
  .caption {
    animation: none;
  }
}
</style>
