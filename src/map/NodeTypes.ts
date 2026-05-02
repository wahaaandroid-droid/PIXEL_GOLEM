export enum NodeType {
  BATTLE = "BATTLE",
  CARD = "CARD",
  REST = "REST",
  EVENT = "EVENT",
  BOSS = "BOSS",
}

export interface MapNode {
  readonly id: string;
  readonly worldIndex: number;
  readonly depth: number;
  readonly lane: number;
  type: NodeType;
  readonly nextIds: string[];
}

export const NODE_TYPE_LABELS: Record<NodeType, string> = {
  [NodeType.BATTLE]: "戦闘",
  [NodeType.CARD]: "カード",
  [NodeType.REST]: "休憩",
  [NodeType.EVENT]: "イベント",
  [NodeType.BOSS]: "ボス",
};
