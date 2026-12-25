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
import CatchArt from './CatchArt.vue'
import WashFaceArt from './WashFaceArt.vue'
import BlocksArt from './BlocksArt.vue'
import BeforeArt from './BeforeArt.vue'
import AfterArt from './AfterArt.vue'
import CageArt from './CageArt.vue'
import ChineseArt from './ChineseArt.vue'
import JapaneseArt from './JapaneseArt.vue'
import StomachacheArt from './StomachacheArt.vue'
import ElbowArt from './ElbowArt.vue'
import RockArt from './RockArt.vue'
import ActionFigureArt from './ActionFigureArt.vue'
import PuppetArt from './PuppetArt.vue'
import CloseArt from './CloseArt.vue'
import SquareArt from './SquareArt.vue'
import ThickArt from './ThickArt.vue'
import ThinArt from './ThinArt.vue'
import CubeArt from './CubeArt.vue'
import TubeArt from './TubeArt.vue'
import LongArt from './LongArt.vue'
import ShortArt from './ShortArt.vue'
import CrewArt from './CrewArt.vue'
import FewerArt from './FewerArt.vue'
import UniformArt from './UniformArt.vue'
import HiveArt from './HiveArt.vue'
import TrousersArt from './TrousersArt.vue'
import SkirtArt from './SkirtArt.vue'
import ShortsArt from './ShortsArt.vue'
import SweaterArt from './SweaterArt.vue'
import SwitchArt from './SwitchArt.vue'
import TurnOffArt from './TurnOffArt.vue'
import BehindArt from './BehindArt.vue'
import InFrontOfArt from './InFrontOfArt.vue'
import BetweenArt from './BetweenArt.vue'
import NextToArt from './NextToArt.vue'
import OppositeArt from './OppositeArt.vue'
import EveryArt from './EveryArt.vue'
import ComeArt from './ComeArt.vue'
import PlumArt from './PlumArt.vue'
import SlideArt from './SlideArt.vue'
import HourArt from './HourArt.vue'
import QuarterArt from './QuarterArt.vue'
import HalfArt from './HalfArt.vue'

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
  catch: CatchArt,
  'wash-face': WashFaceArt,
  blocks: BlocksArt,
  before: BeforeArt,
  after: AfterArt,
  cage: CageArt,
  chinese: ChineseArt,
  japanese: JapaneseArt,
  stomachache: StomachacheArt,
  elbow: ElbowArt,
  rock: RockArt,
  'action-figure': ActionFigureArt,
  puppet: PuppetArt,
  close: CloseArt,
  square: SquareArt,
  thick: ThickArt,
  thin: ThinArt,
  cube: CubeArt,
  tube: TubeArt,
  long: LongArt,
  short: ShortArt,
  crew: CrewArt,
  fewer: FewerArt,
  uniform: UniformArt,
  hive: HiveArt,
  trousers: TrousersArt,
  skirt: SkirtArt,
  shorts: ShortsArt,
  sweater: SweaterArt,
  switch: SwitchArt,
  'turn-off': TurnOffArt,
  behind: BehindArt,
  'in-front-of': InFrontOfArt,
  between: BetweenArt,
  'next-to': NextToArt,
  opposite: OppositeArt,
  every: EveryArt,
  come: ComeArt,
  plum: PlumArt,
  slide: SlideArt,
  hour: HourArt,
  quarter: QuarterArt,
  half: HalfArt,
}
