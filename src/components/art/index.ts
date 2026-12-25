import type { Component } from 'vue'
import type { ArtId } from '@/types/content'
import PencilCaseArt from './PencilCaseArt.vue'
import EraserArt from './EraserArt.vue'
import TowelArt from './TowelArt.vue'
import HairdryerArt from './HairdryerArt.vue'
import CombArt from './CombArt.vue'
import HairbrushArt from './HairbrushArt.vue'
import TaipeiArt from './TaipeiArt.vue'
import SydneyArt from './SydneyArt.vue'
import SeoulArt from './SeoulArt.vue'
import TableArt from './TableArt.vue'
import SodaBottleArt from './SodaBottleArt.vue'
import ColaCanArt from './ColaCanArt.vue'
import UnderArt from './UnderArt.vue'
import WarmArt from './WarmArt.vue'
import CoolArt from './CoolArt.vue'
import GarageArt from './GarageArt.vue'
import RugArt from './RugArt.vue'
import FridgeArt from './FridgeArt.vue'
import WardrobeArt from './WardrobeArt.vue'
import CupboardArt from './CupboardArt.vue'
import NothingArt from './NothingArt.vue'
import CeilingArt from './CeilingArt.vue'
import RacquetArt from './RacquetArt.vue'
import BatArt from './BatArt.vue'
import MittArt from './MittArt.vue'
import AllGoneArt from './AllGoneArt.vue'
import ForksArt from './ForksArt.vue'
import PlatesArt from './PlatesArt.vue'
import PeasArt from './PeasArt.vue'
import BeansArt from './BeansArt.vue'
import YoghurtArt from './YoghurtArt.vue'
import SplitsArt from './SplitsArt.vue'
import FieldArt from './FieldArt.vue'

// ★新增手寫插圖＝加一個 .vue，在 types/content.ts 的 ArtId 加代號，再在這裡登記
export const artRegistry: Record<ArtId, Component> = {
  'pencil-case': PencilCaseArt,
  eraser: EraserArt,
  towel: TowelArt,
  hairdryer: HairdryerArt,
  comb: CombArt,
  hairbrush: HairbrushArt,
  taipei: TaipeiArt,
  sydney: SydneyArt,
  seoul: SeoulArt,
  table: TableArt,
  'soda-bottle': SodaBottleArt,
  'cola-can': ColaCanArt,
  under: UnderArt,
  warm: WarmArt,
  cool: CoolArt,
  garage: GarageArt,
  rug: RugArt,
  fridge: FridgeArt,
  wardrobe: WardrobeArt,
  cupboard: CupboardArt,
  nothing: NothingArt,
  ceiling: CeilingArt,
  racquet: RacquetArt,
  bat: BatArt,
  mitt: MittArt,
  'all-gone': AllGoneArt,
  forks: ForksArt,
  plates: PlatesArt,
  peas: PeasArt,
  beans: BeansArt,
  yoghurt: YoghurtArt,
  splits: SplitsArt,
  field: FieldArt,
}
