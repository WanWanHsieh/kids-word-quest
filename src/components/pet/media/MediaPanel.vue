<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { SHOWS, type Show } from '@/data/shows'
import { playSong, stopSong } from '@/lib/jukebox'
import { SONGS, type Song } from '@/lib/songs'
import { sfx } from '@/lib/sfx'
import ZhuyinText from '@/components/ZhuyinText.vue'
import CartoonScreen from './CartoonScreen.vue'

// 點電視或音響出現的面板：電視選卡通，音響選歌（2026-12-27 使用者要求）
const props = defineProps<{ kind: 'tv' | 'stereo' }>()
const emit = defineEmits<{
  /** 開始播、停下來 */
  playing: [on: boolean]
  /** 念英文；空字串是不要再念 */
  say: [text: string]
  close: []
}>()

const show = ref<Show | null>(null)
/** 看完了：顯示再看一次 */
const over = ref(false)
/** 再看一次、換一部都要從頭播 */
const round = ref(0)
function watchShow(s: Show): void {
  show.value = s
  over.value = false
  round.value++
  emit('playing', true)
  // 在手指點的當下就念，iPad 才會出聲，後面的角色也才念得出來
  emit('say', s.en)
}
function onEnd(): void {
  over.value = true
  emit('playing', false)
}

const song = ref<Song | null>(null)
function listen(s: Song): void {
  if (song.value?.id === s.id) return quiet()
  emit('say', '')
  song.value = s
  emit('playing', true)
  playSong(s)
}
function quiet(): void {
  stopSong()
  song.value = null
  emit('playing', false)
}

function close(): void {
  sfx.tap()
  emit('close')
}
/** 切到別的 App、關螢幕：停下來，不要在背景一直唱 */
function onHide(): void {
  if (!document.hidden) return
  if (props.kind === 'stereo') quiet()
  else if (show.value && !over.value) {
    emit('say', '')
    onEnd()
  }
}
onMounted(() => document.addEventListener('visibilitychange', onHide))
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onHide)
  stopSong()
})
</script>

<template>
  <div class="media card-frame" :class="kind">
    <button
      class="round-btn close"
      type="button"
      :aria-label="kind === 'tv' ? '關掉電視' : '關掉音響'"
      @click="close"
    >
      ✕
    </button>
    <template v-if="kind === 'tv'">
      <div class="screen-box">
        <CartoonScreen
          v-if="show && !over"
          :key="round"
          :show="show"
          @say="emit('say', $event)"
          @end="onEnd"
        />
        <button v-else-if="show" class="again" type="button" @click="watchShow(show)">
          <span class="play" aria-hidden="true">▶</span>
          <ZhuyinText text="再看一次" zy="ㄗㄞˋ ㄎㄢˋ ㄧˊ ㄘˋ" />
        </button>
        <p v-else class="ask">
          <ZhuyinText text="想看什麼？" zy="ㄒㄧㄤˇ ㄎㄢˋ ㄕㄣˊ ˙ㄇㄜ" />
        </p>
      </div>
      <div class="picks three">
        <button
          v-for="s in SHOWS"
          :key="s.id"
          class="pick"
          :class="{ on: show?.id === s.id }"
          type="button"
          :aria-pressed="show?.id === s.id"
          @click="watchShow(s)"
        >
          <span aria-hidden="true">{{ s.icon }}</span
          ><ZhuyinText :text="s.name" :zy="s.zy" />
        </button>
      </div>
    </template>
    <template v-else>
      <p class="ask">
        <ZhuyinText text="想聽什麼？" zy="ㄒㄧㄤˇ ㄊㄧㄥ ㄕㄣˊ ˙ㄇㄜ" />
      </p>
      <div class="picks two">
        <button
          v-for="s in SONGS"
          :key="s.id"
          class="pick song"
          :class="{ on: song?.id === s.id }"
          type="button"
          :aria-pressed="song?.id === s.id"
          @click="listen(s)"
        >
          <ZhuyinText :text="s.name" :zy="s.zy" />
          <span class="sub"
            ><i aria-hidden="true">{{ song?.id === s.id ? '⏹️' : s.icon }}</i
            ><small lang="en">{{ s.en }}</small></span
          >
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.media {
  position: relative;
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  animation: media-up 0.28s var(--ease-pop);
}
.media.tv {
  /* 矮的手機：面板讓一點，不要超出畫面 */
  flex: 0 1 58%;
  min-height: 0;
}
.close {
  position: absolute;
  top: -22px;
  right: 6px;
  z-index: 3;
  width: 52px;
  height: 52px;
  font-size: 22px;
}
/* 電視機的框 */
.screen-box {
  position: relative;
  flex: 1;
  min-height: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 7px solid #5a5478;
  border-radius: 22px;
  background: #cfe3f8;
}
.ask {
  margin: 0;
  font-size: 26px;
  text-align: center;
}
.again {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  font-size: 24px;
}
.play {
  display: grid;
  place-items: center;
  width: 76px;
  height: 76px;
  padding-left: 6px;
  border-radius: 50%;
  background: var(--sun);
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.12);
  font-size: 34px;
}
.picks {
  flex: none;
  display: grid;
  gap: 10px;
}
.three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.three .pick {
  min-height: 72px;
  flex-direction: column;
  gap: 0;
  line-height: 1.2;
}
.two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.pick {
  min-height: 62px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border-radius: 21px;
  background: var(--lavender-soft);
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.1);
  font-size: 20px;
}
.pick.on {
  background: var(--sun);
  box-shadow: inset 0 0 0 3px var(--surface-hi);
}
.song {
  min-height: 80px;
  flex-direction: column;
  gap: 2px;
  font-size: 18px;
  line-height: 1.2;
}
.sub {
  display: flex;
  align-items: center;
  gap: 6px;
}
.sub i {
  font-size: 22px;
  font-style: normal;
}
.sub small {
  font-size: 14px;
}
@keyframes media-up {
  from {
    transform: translateY(40%);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .media {
    animation: none;
  }
}
</style>
