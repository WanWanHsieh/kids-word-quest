<script setup lang="ts">
// 魚池的魚（原創手寫 SVG）：畫在 80 × 60 的格子裡，頭朝右
defineProps<{ fish: string }>()
</script>

<template>
  <g>
    <g v-if="fish === 'goldfish'">
      <path d="M26 30C12 12 2 14 4 24C6 30 6 32 4 38C2 48 14 48 26 30Z" fill="#ffb04a" />
      <path d="M36 16C42 4 54 6 54 14Z" fill="#ffb04a" />
      <ellipse cx="46" cy="30" rx="24" ry="17" fill="#ff8a3c" />
      <ellipse cx="48" cy="38" rx="16" ry="8" fill="#ffd9a0" />
    </g>
    <g v-else-if="fish === 'koi'">
      <path d="M20 30C10 16 2 18 4 26L8 30L4 36C4 44 12 44 20 30Z" fill="#ff7a5a" />
      <path d="M34 18C40 8 52 10 52 16Z" fill="#ffe4dc" />
      <ellipse cx="45" cy="30" rx="28" ry="14" fill="#fffaf4" />
      <path d="M24 22C32 14 42 16 42 24C40 34 26 34 24 22Z" fill="#f4583c" />
      <path d="M50 17C60 16 66 20 66 25C60 30 50 26 50 17Z" fill="#f4583c" />
      <path
        d="M70 34q5 1 6 5"
        fill="none"
        stroke="#e8c8a0"
        stroke-width="2"
        stroke-linecap="round"
      />
    </g>
    <g v-else-if="fish === 'catfish'">
      <path d="M20 28C8 14 2 18 4 28C2 40 10 42 20 30Z" fill="#6f86b8" />
      <path d="M32 16L42 6L46 16Z" fill="#6f86b8" />
      <path d="M12 28C24 12 46 12 62 16C78 20 78 42 62 44C44 48 24 44 12 28Z" fill="#88a0d0" />
      <path d="M24 38C36 48 56 48 66 40C56 38 40 36 24 38Z" fill="#dfe8fa" />
      <path
        d="M70 34Q78 36 79 44M67 38Q72 44 70 52M70 28Q78 24 79 16"
        fill="none"
        stroke="#5a6fa0"
        stroke-width="2.4"
        stroke-linecap="round"
      />
    </g>
    <g v-else>
      <path d="M22 30C12 20 4 20 6 28L8 31L6 35C6 42 14 42 22 30Z" fill="#ffc53a" />
      <path d="M30 20C32 4 26 0 18 0C36 -4 52 4 56 16Z" fill="#ffc53a" />
      <path d="M30 42C32 56 26 60 18 60C36 64 52 56 56 44Z" fill="#ffc53a" />
      <ellipse cx="44" cy="30" rx="24" ry="20" fill="#ffe27a" />
      <path d="M34 12.5Q30 30 34 47.5L41 49.5Q37 30 41 10.5Z" fill="#7a6ad0" />
      <path d="M50 10.5Q47 30 50 49.5L55 48Q53 30 55 12.5Z" fill="#7a6ad0" />
    </g>
    <circle cx="60" cy="26" r="3.6" fill="#3a2a4a" />
    <circle cx="61.2" cy="24.8" r="1.2" fill="#fff" />
    <path
      d="M62 34Q65 36 68 33"
      fill="none"
      stroke="#3a2a4a"
      stroke-width="2"
      stroke-linecap="round"
    />
    <ellipse cx="55" cy="33" rx="3.5" ry="2.2" fill="#ff8fa8" opacity=".6" />
  </g>
</template>
