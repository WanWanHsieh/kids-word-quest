<script setup lang="ts">
import { getBooks } from '@/data/books'
import { useProgressStore } from '@/stores/progress'
import BoboMascot from '@/components/BoboMascot.vue'
import FullscreenButton from '@/components/FullscreenButton.vue'

const books = getBooks()
const progress = useProgressStore()
</script>

<template>
  <section class="screen shelf bg-lav">
    <div class="corner"><FullscreenButton /></div>
    <div class="hello"><BoboMascot size="big" /></div>
    <div class="books">
      <RouterLink
        v-for="b in books"
        :key="b.id"
        :to="{ name: 'map', params: { bookId: b.id } }"
        class="book card-frame"
      >
        <span class="cover" aria-hidden="true">{{ b.cover }}</span>
        <span class="title">{{ b.title }}</span>
        <span class="stars-pill"
          ><span aria-hidden="true">⭐</span> {{ progress.totalStars(b.id) }}</span
        >
      </RouterLink>
    </div>
  </section>
</template>

<style scoped>
.shelf {
  align-items: center;
  overflow-y: auto;
}
.corner {
  position: absolute;
  top: calc(env(safe-area-inset-top) / var(--s, 1) + 12px);
  right: 14px;
  z-index: 5;
}
.hello {
  margin: 24px 0 8px;
}
.books {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 22px 18px;
  width: 100%;
  padding: 16px 22px;
}
.book {
  padding: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  color: var(--text);
}
.cover {
  font-size: 72px;
  line-height: 1.1;
}
.title {
  font-size: 20px;
  font-weight: 800;
}
.book .stars-pill {
  height: 40px;
  font-size: 20px;
  background: var(--surface-mint);
}
</style>
