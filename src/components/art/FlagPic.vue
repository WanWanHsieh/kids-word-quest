<script setup lang="ts">
import type { FlagCode } from '@/types/content'

// 國旗自己畫：Windows 的瀏覽器會把國旗 emoji 顯示成兩個英文字母
defineProps<{ code: FlagCode }>()
</script>

<template>
  <svg viewBox="0 0 60 40" aria-hidden="true">
    <g v-if="code === 'tw'">
      <path fill="#FE0000" d="M0 0h60v40H0z" />
      <path fill="#000095" d="M0 0h30v20H0z" />
      <path
        d="M15.0 2.0 16.1 5.7 19.0 3.1 18.1 6.9 21.9 6.0 19.3 8.9 23.0 10.0 19.3 11.1 21.9 14.0 18.1 13.1 19.0 16.9 16.1 14.3 15.0 18.0 13.9 14.3 11.0 16.9 11.9 13.1 8.1 14.0 10.7 11.1 7.0 10.0 10.7 8.9 8.1 6.0 11.9 6.9 11.0 3.1 13.9 5.7z"
        fill="#fff"
      />
      <circle cx="15" cy="10" r="4.6" fill="#000095" />
      <circle cx="15" cy="10" r="4" fill="#fff" />
    </g>
    <g v-else-if="code === 'uk'">
      <path fill="#012169" d="M0 0h60v40H0z" />
      <path d="M0 0l60 40M60 0L0 40" stroke="#fff" stroke-width="8" />
      <path d="M0 0l60 40M60 0L0 40" stroke="#C8102E" stroke-width="3" />
      <path d="M30 0v40M0 20h60" stroke="#fff" stroke-width="13" />
      <path d="M30 0v40M0 20h60" stroke="#C8102E" stroke-width="8" />
    </g>
    <g v-else-if="code === 'us'">
      <path fill="#fff" d="M0 0h60v40H0z" />
      <path
        d="M0 1.54h60M0 7.69h60M0 13.85h60M0 20.00h60M0 26.16h60M0 32.31h60M0 38.46h60"
        stroke="#B22234"
        stroke-width="3.08"
      />
      <path fill="#3C3B6E" d="M0 0h26v21.5H0z" />
      <g fill="#fff">
        <circle cx="3" cy="3.0" r="1.1" />
        <circle cx="8" cy="3.0" r="1.1" />
        <circle cx="13" cy="3.0" r="1.1" />
        <circle cx="18" cy="3.0" r="1.1" />
        <circle cx="23" cy="3.0" r="1.1" />
        <circle cx="5.5" cy="6.9" r="1.1" />
        <circle cx="10.5" cy="6.9" r="1.1" />
        <circle cx="15.5" cy="6.9" r="1.1" />
        <circle cx="20.5" cy="6.9" r="1.1" />
        <circle cx="3" cy="10.8" r="1.1" />
        <circle cx="8" cy="10.8" r="1.1" />
        <circle cx="13" cy="10.8" r="1.1" />
        <circle cx="18" cy="10.8" r="1.1" />
        <circle cx="23" cy="10.8" r="1.1" />
        <circle cx="5.5" cy="14.7" r="1.1" />
        <circle cx="10.5" cy="14.7" r="1.1" />
        <circle cx="15.5" cy="14.7" r="1.1" />
        <circle cx="20.5" cy="14.7" r="1.1" />
        <circle cx="3" cy="18.6" r="1.1" />
        <circle cx="8" cy="18.6" r="1.1" />
        <circle cx="13" cy="18.6" r="1.1" />
        <circle cx="18" cy="18.6" r="1.1" />
        <circle cx="23" cy="18.6" r="1.1" />
      </g>
    </g>
    <g v-else-if="code === 'au'">
      <path fill="#012169" d="M0 0h60v40H0z" />
      <svg width="30" height="20" viewBox="0 0 60 40">
        <path fill="#012169" d="M0 0h60v40H0z" />
        <path d="M0 0l60 40M60 0L0 40" stroke="#fff" stroke-width="8" />
        <path d="M0 0l60 40M60 0L0 40" stroke="#C8102E" stroke-width="3" />
        <path d="M30 0v40M0 20h60" stroke="#fff" stroke-width="13" />
        <path d="M30 0v40M0 20h60" stroke="#C8102E" stroke-width="8" />
      </svg>
      <path
        d="M15.0 24.5 16.1 27.8 19.3 26.6 17.4 29.4 20.4 31.2 16.9 31.5 17.4 35.0 15.0 32.5 12.6 35.0 13.1 31.5 9.6 31.2 12.6 29.4 10.7 26.6 13.9 27.8z"
        fill="#fff"
      />
      <path
        d="M45.0 30.3 45.6 32.2 47.5 31.5 46.4 33.2 48.1 34.2 46.1 34.4 46.4 36.4 45.0 34.9 43.6 36.4 43.9 34.4 41.9 34.2 43.6 33.2 42.5 31.5 44.4 32.2z"
        fill="#fff"
      />
      <path
        d="M37.5 14.8 38.1 16.7 40.0 16.0 38.9 17.7 40.6 18.7 38.6 18.9 38.9 20.9 37.5 19.4 36.1 20.9 36.4 18.9 34.4 18.7 36.1 17.7 35.0 16.0 36.9 16.7z"
        fill="#fff"
      />
      <path
        d="M45.0 3.8 45.6 5.7 47.5 5.0 46.4 6.7 48.1 7.7 46.1 7.9 46.4 9.9 45.0 8.4 43.6 9.9 43.9 7.9 41.9 7.7 43.6 6.7 42.5 5.0 44.4 5.7z"
        fill="#fff"
      />
      <path
        d="M52.0 12.3 52.6 14.2 54.5 13.5 53.4 15.2 55.1 16.2 53.1 16.4 53.4 18.4 52.0 16.9 50.6 18.4 50.9 16.4 48.9 16.2 50.6 15.2 49.5 13.5 51.4 14.2z"
        fill="#fff"
      />
      <path
        d="M48.5 20.2 48.9 21.4 50.2 21.4 49.2 22.2 49.6 23.5 48.5 22.7 47.4 23.5 47.8 22.2 46.8 21.4 48.1 21.4z"
        fill="#fff"
      />
    </g>
    <g v-else-if="code === 'jp'">
      <path fill="#fff" d="M0 0h60v40H0z" />
      <circle cx="30" cy="20" r="12" fill="#BC002D" />
    </g>
    <g v-else>
      <path fill="#fff" d="M0 0h60v40H0z" />
      <g transform="rotate(33.7 30 20)">
        <circle cx="30" cy="20" r="10" fill="#0047A0" />
        <path d="M20 20a10 10 0 0 1 20 0a5 5 0 0 1-10 0a5 5 0 0 0-10 0z" fill="#CD2E3A" />
      </g>
      <g stroke="#111" stroke-width="2">
        <g transform="translate(13 9) rotate(33.690067525979785)">
          <path d="M-3 -5v10" />
          <path d="M0 -5v10" />
          <path d="M3 -5v10" />
        </g>
        <g transform="translate(47 9) rotate(-33.690067525979785)">
          <path d="M-3 -5v4.3M-3 .7V5" />
          <path d="M0 -5v10" />
          <path d="M3 -5v4.3M3 .7V5" />
        </g>
        <g transform="translate(13 31) rotate(-33.690067525979785)">
          <path d="M-3 -5v10" />
          <path d="M0 -5v4.3M0 .7V5" />
          <path d="M3 -5v10" />
        </g>
        <g transform="translate(47 31) rotate(33.690067525979785)">
          <path d="M-3 -5v4.3M-3 .7V5" />
          <path d="M0 -5v4.3M0 .7V5" />
          <path d="M3 -5v4.3M3 .7V5" />
        </g>
      </g>
    </g>
  </svg>
</template>
