export enum CardCategory {
  ATTACK = "ATTACK",
  DEFENSE = "DEFENSE",
  MOVE = "MOVE",
  PHYSICS = "PHYSICS",
}

export enum PartEffectType {
  SUB_BEAM = "SUB_BEAM",
  RAPID_FIRE = "RAPID_FIRE",
  WIDE_SHOT = "WIDE_SHOT",
  MISSILE = "MISSILE",
  ATTRIBUTE_DAMAGE = "ATTRIBUTE_DAMAGE",
  MAX_HP = "MAX_HP",
  SHIELD = "SHIELD",
  AUTO_REPAIR = "AUTO_REPAIR",
  ELECTRIC_BARRIER = "ELECTRIC_BARRIER",
  DASH = "DASH",
  DOUBLE_JUMP = "DOUBLE_JUMP",
  HOVER = "HOVER",
  JETPACK = "JETPACK",
  GRAVITY_GUN = "GRAVITY_GUN",
  ELEMENT_ABSORB = "ELEMENT_ABSORB",
  MAGNET_FIELD = "MAGNET_FIELD",
}

export interface PartCardData {
  readonly id: string;
  readonly name: string;
  readonly category: CardCategory;
  readonly effectType: PartEffectType;
  readonly description: string;
}

export interface OwnedPart {
  readonly cardId: string;
  rank: number;
}

export const CARD_CHOICE_COUNT = 3;
export const CARD_UPGRADE_INCREMENT = 1;

export const PART_CARDS: readonly PartCardData[] = [
  {
    id: "sub_beam",
    name: "サブビーム砲",
    category: CardCategory.ATTACK,
    effectType: PartEffectType.SUB_BEAM,
    description: "第2ビームを斜め45度方向へ追加",
  },
  {
    id: "rapid_fire",
    name: "ラピッドファイア",
    category: CardCategory.ATTACK,
    effectType: PartEffectType.RAPID_FIRE,
    description: "射撃速度+50%",
  },
  {
    id: "wide_shot",
    name: "ワイドショット",
    category: CardCategory.ATTACK,
    effectType: PartEffectType.WIDE_SHOT,
    description: "ビーム幅x3",
  },
  {
    id: "missile_launcher",
    name: "ミサイルランチャー",
    category: CardCategory.ATTACK,
    effectType: PartEffectType.MISSILE,
    description: "追尾ミサイルを発射",
  },
  {
    id: "attribute_converter",
    name: "属性変換器",
    category: CardCategory.ATTACK,
    effectType: PartEffectType.ATTRIBUTE_DAMAGE,
    description: "全属性のダメージ+20%",
  },
  {
    id: "armor_plate",
    name: "装甲板",
    category: CardCategory.DEFENSE,
    effectType: PartEffectType.MAX_HP,
    description: "最大HP+30",
  },
  {
    id: "energy_shield",
    name: "エネルギーシールド",
    category: CardCategory.DEFENSE,
    effectType: PartEffectType.SHIELD,
    description: "被ダメージを1回無効化",
  },
  {
    id: "auto_repair",
    name: "自動修復装置",
    category: CardCategory.DEFENSE,
    effectType: PartEffectType.AUTO_REPAIR,
    description: "毎秒HP+1",
  },
  {
    id: "electric_barrier",
    name: "電磁バリア",
    category: CardCategory.DEFENSE,
    effectType: PartEffectType.ELECTRIC_BARRIER,
    description: "近接した敵に電気ダメージ",
  },
  {
    id: "booster",
    name: "ブースター",
    category: CardCategory.MOVE,
    effectType: PartEffectType.DASH,
    description: "Shiftキーでダッシュ",
  },
  {
    id: "double_jump",
    name: "2段ジャンプ",
    category: CardCategory.MOVE,
    effectType: PartEffectType.DOUBLE_JUMP,
    description: "ジャンプ回数+1",
  },
  {
    id: "hover_unit",
    name: "ホバーユニット",
    category: CardCategory.MOVE,
    effectType: PartEffectType.HOVER,
    description: "落下速度-60%",
  },
  {
    id: "jetpack",
    name: "ジェットパック",
    category: CardCategory.MOVE,
    effectType: PartEffectType.JETPACK,
    description: "Wキー長押しで浮遊補助",
  },
  {
    id: "gravity_gun",
    name: "重力砲",
    category: CardCategory.PHYSICS,
    effectType: PartEffectType.GRAVITY_GUN,
    description: "周囲の砂・水を引き寄せる",
  },
  {
    id: "element_absorber",
    name: "元素吸引装置",
    category: CardCategory.PHYSICS,
    effectType: PartEffectType.ELEMENT_ABSORB,
    description: "着弾点の元素をHPに変換",
  },
  {
    id: "magnet_field",
    name: "磁力フィールド",
    category: CardCategory.PHYSICS,
    effectType: PartEffectType.MAGNET_FIELD,
    description: "敵の弾を弾く",
  },
];

export const PART_CARD_BY_ID = new Map(PART_CARDS.map((card) => [card.id, card]));
