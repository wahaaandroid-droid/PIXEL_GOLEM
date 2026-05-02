export enum ElementType {
  EMPTY = 0,
  SAND = 1,
  WATER = 2,
  FIRE = 3,
  STONE = 4,
  OIL = 5,
  SMOKE = 6,
  ICE = 7,
  ELECTRIC = 8,
}

export type RgbColor = readonly [number, number, number];
export type ElementKey = keyof typeof ELEMENT_KEY_TO_TYPE;

export const ELEMENT_KEY_TO_TYPE = {
  EMPTY: ElementType.EMPTY,
  SAND: ElementType.SAND,
  WATER: ElementType.WATER,
  FIRE: ElementType.FIRE,
  STONE: ElementType.STONE,
  OIL: ElementType.OIL,
  SMOKE: ElementType.SMOKE,
  ICE: ElementType.ICE,
  ELECTRIC: ElementType.ELECTRIC,
} as const;

export const ELEMENT_LABELS: Record<ElementType, string> = {
  [ElementType.EMPTY]: "空気",
  [ElementType.SAND]: "砂",
  [ElementType.WATER]: "水",
  [ElementType.FIRE]: "炎",
  [ElementType.STONE]: "石",
  [ElementType.OIL]: "油",
  [ElementType.SMOKE]: "煙",
  [ElementType.ICE]: "氷",
  [ElementType.ELECTRIC]: "電気",
};

export const ELEMENT_COLORS: Record<ElementType, readonly RgbColor[]> = {
  [ElementType.EMPTY]: [
    [8, 10, 14],
    [9, 11, 16],
    [10, 12, 18],
  ],
  [ElementType.SAND]: [
    [214, 180, 92],
    [232, 198, 110],
    [190, 150, 74],
    [245, 214, 132],
  ],
  [ElementType.WATER]: [
    [45, 126, 196],
    [58, 151, 219],
    [33, 96, 170],
    [89, 178, 226],
  ],
  [ElementType.FIRE]: [
    [255, 88, 36],
    [255, 149, 42],
    [255, 211, 72],
    [207, 44, 34],
  ],
  [ElementType.STONE]: [
    [93, 96, 104],
    [112, 116, 126],
    [73, 78, 89],
    [137, 139, 145],
  ],
  [ElementType.OIL]: [
    [32, 29, 45],
    [45, 38, 65],
    [24, 24, 34],
    [62, 49, 86],
  ],
  [ElementType.SMOKE]: [
    [91, 98, 105],
    [118, 125, 132],
    [71, 78, 87],
    [146, 151, 154],
  ],
  [ElementType.ICE]: [
    [156, 226, 240],
    [183, 241, 250],
    [111, 190, 220],
    [217, 252, 255],
  ],
  [ElementType.ELECTRIC]: [
    [255, 242, 83],
    [255, 255, 178],
    [111, 217, 255],
    [252, 202, 58],
  ],
};
