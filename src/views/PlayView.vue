<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted } from 'vue'
import { getGame } from '@/games'
import { useUnit } from '@/composables/useUnit'
import type { GameResult } from '@/types/game'

const props = defineProps<{ bookId: string; unitId: string; gameId: string }>()
const { unit, session, ensureSession, goGameOrReward, goMap } = useUnit(
  () => props.bookId,
  () => props.unitId,
)

const game = computed(() => getGame(props.gameId))
const GameComponent = computed(() => {
  const g = game.value
  return g ? defineAsyncComponent(g.load) : null
})

onMounted(async () => {
  await ensureSession()
  if (!game.value || !unit.value) goMap()
})

function onFinish(result: GameResult): void {
  goGameOrReward(session.finishGame(props.gameId, result.mistakes))
}
</script>

<template>
  <component
    :is="GameComponent"
    v-if="GameComponent && unit"
    :words="unit.words"
    :extras="unit.extras"
    @finish="onFinish"
    @exit="goMap()"
  />
</template>
