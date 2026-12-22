<script setup lang="ts">
import { getBooks } from '@/data/books'
import { useProgressStore } from '@/stores/progress'
import BoboMascot from '@/components/BoboMascot.vue'
import FullscreenButton from '@/components/FullscreenButton.vue'

const books = getBooks()
const progress = useProgressStore()
</script>

<template>
  <section class="screen shelf">
    <div class="corner"><FullscreenButton /></div>
    <div class="hello"><BoboMascot size="big" /></div>
    <div class="books">
      <RouterLink
        v-for="b in books"
        :key="b.id"
        :to="{ name: 'map', params: { bookId: b.id } }"
        class="book"
      >
        <span class="cover">{{ b.cover }}</span>
        <span class="title">{{ b.title }}</span>
        <span class="stars">⭐ {{ progress.totalStars(b.id) }}</span>
      </RouterLink>
    </div>
  </section>
</template>

<style scoped>
.shelf {
  background: linear-gradient(180deg, #ffb6e1, #c7a8ff 50%, #8ec5ff);
  align-items: center;
  overflow-y: auto;
}
.corner {
  position: absolute;
  top: calc(env(safe-area-inset-top) / var(--s, 1) + 10px);
  right: 12px;
  z-index: 5;
}
.hello {
  margin: 24px 0 8px;
}
.books {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  width: 100%;
  padding: 16px;
}
.book {
  background: #fff;
  border-radius: 28px;
  box-shadow: 0 8px 0 rgba(43, 27, 94, 0.2);
  padding: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-decoration: none;
  color: var(--ink);
}
.cover {
  font-size: 72px;
}
.title {
  font-size: 20px;
  font-weight: 900;
}
.stars {
  font-size: 18px;
}
</style>
