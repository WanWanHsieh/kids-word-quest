/**
 * 畫面等比放大：所有畫面都以「手機大小」排版，
 * 平板等大螢幕再整體放大，讓圖、字、按鈕跟著變大。
 */

/** 排版基準：至少有這麼大的邏輯空間（約一支大手機） */
export const BASE_W = 430
export const BASE_H = 760
/** 放大上限，避免超大螢幕上按鈕大得誇張 */
export const MAX_SCALE = 2.4

export interface FrameSize {
  /** 放大倍率（≥ 1） */
  scale: number
  /** 放大前的邏輯寬高（px），畫面就在這個大小裡排版 */
  width: number
  height: number
}

export function frameSize(viewW: number, viewH: number): FrameSize {
  const w = Math.max(1, viewW)
  const h = Math.max(1, viewH)
  const fit = Math.min(w / BASE_W, h / BASE_H)
  const scale = Math.min(MAX_SCALE, Math.max(1, fit))
  return { scale, width: w / scale, height: h / scale }
}
