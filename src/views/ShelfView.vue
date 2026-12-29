<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { getBooks } from '@/data/books'
import type { Book } from '@/types/content'
import { useProgressStore } from '@/stores/progress'
import { dayKey, reviewCount } from '@/lib/review'
import BoboMascot from '@/components/BoboMascot.vue'
import FullscreenButton from '@/components/FullscreenButton.vue'
import { VERSION } from '@/data/version'
import ZhuyinText from '@/components/ZhuyinText.vue'

const books = getBooks()
const progress = useProgressStore()
function cleared(b: Book): number {
  const recs = progress.recordsOf(b.id)
  return b.units.filter((u) => (recs[u.id]?.stars ?? 0) > 0).length
}

// 待複習：跟那本書地圖上複習島的數字一樣。網站停在書架過了一夜，回來時要換成新的一天
const today = ref(dayKey())
const review = computed(() =>
  Object.fromEntries(
    books.map((b) => [
      b.id,
      reviewCount(b, progress.recordsOf(b.id), progress.scheduleOf(b.id), today.value),
    ]),
  ),
)
function refreshDay(): void {
  today.value = dayKey()
}
onMounted(() => document.addEventListener('visibilitychange', refreshDay))
onBeforeUnmount(() => document.removeEventListener('visibilitychange', refreshDay))
</script>

<template>
  <section class="screen shelf bg-lav">
    <p class="version">
      <b>v{{ VERSION.no }}</b
      ><br />{{ VERSION.date }}
    </p>
    <div class="corner"><FullscreenButton /></div>
    <div class="hello"><BoboMascot size="big" /></div>
    <div class="books" :class="{ many: books.length > 4 }">
      <RouterLink
        v-for="b in books"
        :key="b.id"
        :to="{ name: 'map', params: { bookId: b.id } }"
        class="book card-frame"
      >
        <span class="cover" aria-hidden="true">{{ b.cover }}</span>
        <span class="title">{{ b.title }}</span>
        <!-- 書的進度用「過了幾關」，不用星星（星星只代表可以用的星星，免得數字對不上） -->
        <span class="stars-pill" :aria-label="`過了 ${cleared(b)} 關，共 ${b.units.length} 關`"
          ><span aria-hidden="true">✅</span> {{ cleared(b) }}/{{ b.units.length }}</span
        >
        <span
          v-if="review[b.id]"
          class="review"
          role="img"
          :aria-label="`有 ${review[b.id]} 個字要複習`"
        >
          <span class="isle" aria-hidden="true">🏝️</span>
          <ZhuyinText text="待複習" zy="ㄉㄞˋ ㄈㄨˋ ㄒㄧˊ" />
          <b class="count">{{ review[b.id] }}</b>
        </span>
      </RouterLink>
    </div>
    <!-- 給大人看的說明，不加注音 -->
    <details class="about">
      <summary>給家長：關於這個網站</summary>
      <p>
        這是家長為了陪孩子學英文而做的非營利網站，沒有廣告，也不收費，不是出版社或學校的官方網站。
      </p>
      <p>
        單字、中文與例句取自孩子使用的英文教材 TEP/TEPI，著作權屬原權利人所有。權利人如有疑慮，請到
        <a
          href="https://github.com/WanWanHsieh/kids-word-quest/issues"
          target="_blank"
          rel="noopener"
          >GitHub 留言</a
        >，我會立即移除。
      </p>
    </details>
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
  flex-shrink: 0;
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
  position: relative;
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
/* 超過 4 本：收緊一點，6 本以內手機一頁看得完 */
.many {
  gap: 14px 18px;
  padding-top: 8px;
}
.many .book {
  padding-block: 10px;
  gap: 5px;
}
.many .cover {
  font-size: 56px;
}
/* 待複習：跟地圖的複習島同一組（🏝️＋紫底白字的數字） */
.review {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 18px;
  font-weight: 800;
  white-space: nowrap;
}
.count {
  min-width: 28px;
  height: 28px;
  border-radius: var(--radius-pill);
  background: var(--menu-violet-deep);
  color: #fff;
  font-size: 18px;
  line-height: 28px;
  text-align: center;
}
/* 手機：一行放不下，數字移到卡片右上角 */
@container (max-width: 500px) {
  .book {
    padding: 16px 8px;
  }
  .count {
    position: absolute;
    top: 10px;
    right: 10px;
  }
}
@container (max-width: 350px) {
  .title {
    font-size: 18px;
  }
  .isle {
    display: none;
  }
}
/* 說明：給大人看的小字，用系統字型，不必為它增加字型檔 */
.about {
  flex-shrink: 0;
  width: 100%;
  margin-top: auto;
  padding: 4px 22px calc(env(safe-area-inset-bottom) / var(--s, 1) + 14px);
  font-family: system-ui, sans-serif;
  font-size: 15px;
  line-height: 1.6;
}
.about summary {
  padding: 10px 0;
  text-align: center;
  cursor: pointer;
}
.about p {
  margin: 0 0 8px;
}
.about a {
  color: inherit;
}
/* 版本：給大人看的小字，一打開就看得到 */
.version {
  position: absolute;
  top: calc(env(safe-area-inset-top) / var(--s, 1) + 12px);
  left: 14px;
  margin: 0;
  font-size: 13px;
  line-height: 1.3;
}
.version b {
  font-size: 20px;
}
</style>
