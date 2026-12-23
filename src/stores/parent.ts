import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import {
  addExtra,
  canStartNew,
  checkPin,
  clearedToday,
  emptyParent,
  hashPin,
  loadParent,
  noteClear,
  saveParent,
} from '@/lib/parentLock'

/** 家長模式：每天新關卡上限與密碼（跟進度分開存，不進備份） */
export const useParentStore = defineStore('parent', () => {
  const data = ref(loadParent())
  watch(data, (v) => saveParent(v), { deep: true })

  return {
    data,
    /** today 可以傳進來，讓畫面的 computed 換日時跟著重算 */
    canStartNew: (today?: string) => canStartNew(data.value, today),
    clearedToday: (today?: string) => clearedToday(data.value, today),
    noteClear: () => noteClear(data.value),
    addExtra: () => addExtra(data.value),
    checkPin: (pin: string) => checkPin(data.value, pin),
    setPin: (pin: string) => {
      data.value.pin = hashPin(pin)
    },
    setLimit: (n: number) => {
      if (data.value.pin) data.value.limit = n
    },
    /** 關掉家長模式、或忘記密碼答對題目：密碼和上限都清掉 */
    reset: () => {
      data.value = emptyParent()
    },
  }
})
