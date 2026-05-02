import { NodeType } from "./NodeTypes";

export const WORLD_COUNT = 3;
export const WORLD_NODE_COUNTS = [12, 15, 18] as const;
export const WORLD_LAYER_COUNTS = [5, 6, 7] as const;
export const MIN_BRANCH_COUNT = 2;
export const MAX_BRANCH_COUNT = 3;
export const NODE_TYPE_WEIGHTS = [
  { type: NodeType.BATTLE, weight: 50 },
  { type: NodeType.CARD, weight: 25 },
  { type: NodeType.REST, weight: 15 },
  { type: NodeType.EVENT, weight: 10 },
] as const;
export const NODE_WEIGHT_TOTAL = 100;
export const BOSS_LANE = 1;
export const MAP_FIRST_LAYER_DEPTH = 0;
export const MAP_ID_WORLD_OFFSET = 1;
export const MAP_LAYER_MIN_NODE_COUNT = 1;
export const MAP_ROW_BASE_NODE_COUNT = 2;
export const BRANCH_RANGE_OFFSET = 1;
