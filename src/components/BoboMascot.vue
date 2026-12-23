<script setup lang="ts">
import { useBuddy } from '@/composables/useBuddy'
import PetAvatar from './pet/PetAvatar.vue'

// 吉祥物「啵啵」：紫色果凍，頭上綠芽和黃星星（原創手寫 SVG）。
// 孵出寵物以後改畫寵物（跳、跳舞時瞇眼笑），外面的動作動畫一樣
export type MascotMood = 'idle' | 'jump' | 'walk' | 'dance'

const buddy = useBuddy()

withDefaults(defineProps<{ mood?: MascotMood; size?: 'normal' | 'big'; flip?: boolean }>(), {
  mood: 'idle',
  size: 'normal',
  flip: false,
})
</script>

<template>
  <span class="mascot" :class="[mood, size, { flip }]" aria-hidden="true">
    <PetAvatar
      v-if="buddy.kind.value"
      :pet="buddy.kind.value"
      :hat="buddy.hat.value"
      :outfits="buddy.outfits.value"
      :mood="mood === 'jump' || mood === 'dance' ? 'happy' : 'idle'"
    />
    <svg v-else viewBox="0 0 140 160">
      <ellipse cx="70" cy="152" rx="38" ry="7" fill="#2B1B5E" opacity=".15" />
      <ellipse cx="50" cy="142" rx="15" ry="8" fill="#FFB02E" />
      <ellipse cx="90" cy="142" rx="15" ry="8" fill="#FFB02E" />
      <ellipse cx="20" cy="96" rx="9" ry="15" fill="#9566F5" transform="rotate(28 20 96)" />
      <ellipse cx="120" cy="96" rx="9" ry="15" fill="#9566F5" transform="rotate(-28 120 96)" />
      <path
        d="M70 36C30 36 14 70 16 102C18 134 44 146 70 146C96 146 122 134 124 102C126 70 110 36 70 36Z"
        fill="#A87BFF"
      />
      <ellipse cx="70" cy="116" rx="32" ry="24" fill="#E9DCFF" />
      <path d="M70 38V16" stroke="#1FA85A" stroke-width="5" stroke-linecap="round" />
      <path class="leaf-l" d="M70 26C54 8 38 16 44 30C56 33 66 32 70 26Z" fill="#3DDC84" />
      <path class="leaf-r" d="M70 26C86 8 102 16 96 30C84 33 74 32 70 26Z" fill="#3DDC84" />
      <path d="M70 -2l4 9 10 1-7.5 6.5 2.5 10L70 19l-9 5.5 2.5-10L56 8l10-1z" fill="#FFD93D" />
      <g class="eyes">
        <ellipse cx="50" cy="82" rx="12" ry="14" fill="#fff" />
        <ellipse cx="90" cy="82" rx="12" ry="14" fill="#fff" />
        <circle cx="52" cy="85" r="7.5" fill="#2B1B5E" />
        <circle cx="88" cy="85" r="7.5" fill="#2B1B5E" />
        <circle cx="55" cy="81" r="2.8" fill="#fff" />
        <circle cx="91" cy="81" r="2.8" fill="#fff" />
      </g>
      <ellipse cx="34" cy="104" rx="9" ry="6" fill="#FF8FB8" opacity=".8" />
      <ellipse cx="106" cy="104" rx="9" ry="6" fill="#FF8FB8" opacity=".8" />
      <path
        class="smile"
        d="M60 102Q70 112 80 102"
        stroke="#2B1B5E"
        stroke-width="4"
        fill="none"
        stroke-linecap="round"
      />
      <path class="smile-open" d="M58 100Q70 122 82 100Z" fill="#2B1B5E" />
      <path class="smile-open" d="M64 112Q70 108 76 112Q70 118 64 112Z" fill="#FF6FAE" />
    </svg>
  </span>
</template>

<style scoped>
.mascot {
  width: 90px;
  height: 104px;
  display: inline-block;
  transform-origin: 50% 100%;
  flex: none;
}
.mascot.big {
  width: 130px;
  height: 150px;
}
svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}
.flip svg {
  transform: scaleX(-1);
}
.idle {
  animation: bob 2.4s ease-in-out infinite;
}
.jump {
  animation: jump 0.8s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.walk {
  animation: waddle 0.45s ease-in-out infinite;
}
.dance {
  animation: dance 0.7s ease-in-out infinite;
}
.eyes {
  animation: blink 4s infinite;
  transform-box: fill-box;
  transform-origin: center;
}
.leaf-l,
.leaf-r {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: leaf 2s ease-in-out infinite;
}
.leaf-r {
  animation-delay: 0.3s;
}
.smile-open {
  display: none;
}
.jump .smile,
.dance .smile {
  display: none;
}
.jump .smile-open,
.dance .smile-open {
  display: block;
}
@keyframes bob {
  0%,
  100% {
    transform: translateY(0) scale(1, 1);
  }
  50% {
    transform: translateY(-6px) scale(0.97, 1.04);
  }
}
@keyframes jump {
  0% {
    transform: scale(1.15, 0.8);
  }
  30% {
    transform: translateY(-70px) scale(0.9, 1.12) rotate(-8deg);
  }
  60% {
    transform: translateY(-70px) scale(0.95, 1.08) rotate(8deg);
  }
  85% {
    transform: scale(1.15, 0.82);
  }
  100% {
    transform: none;
  }
}
@keyframes waddle {
  0%,
  100% {
    transform: rotate(-8deg) translateY(0);
  }
  50% {
    transform: rotate(8deg) translateY(-8px);
  }
}
@keyframes dance {
  0%,
  100% {
    transform: rotate(-10deg) translateY(0);
  }
  25% {
    transform: translateY(-24px) rotate(0);
  }
  50% {
    transform: rotate(10deg) translateY(0);
  }
  75% {
    transform: translateY(-24px);
  }
}
@keyframes blink {
  0%,
  94%,
  100% {
    transform: scaleY(1);
  }
  97% {
    transform: scaleY(0.1);
  }
}
@keyframes leaf {
  0%,
  100% {
    transform: rotate(-8deg);
  }
  50% {
    transform: rotate(8deg);
  }
}
</style>
