import type { SeededRandom } from "../game/SeededRandom";
import {
  BOSS_LANE,
  MAP_FIRST_LAYER_DEPTH,
  MAP_ID_WORLD_OFFSET,
  MAP_LAYER_MIN_NODE_COUNT,
  MAP_ROW_BASE_NODE_COUNT,
  MAX_BRANCH_COUNT,
  MIN_BRANCH_COUNT,
  BRANCH_RANGE_OFFSET,
  NODE_TYPE_WEIGHTS,
  NODE_WEIGHT_TOTAL,
  WORLD_COUNT,
  WORLD_LAYER_COUNTS,
  WORLD_NODE_COUNTS,
} from "./mapConstants";
import { type MapNode, NodeType } from "./NodeTypes";

export class MapGraph {
  private readonly worlds: MapNode[][];
  private readonly nodeById = new Map<string, MapNode>();
  private readonly random: SeededRandom;

  public constructor(random: SeededRandom) {
    this.random = random;
    this.worlds = this.generateWorlds();
  }

  public getWorldNodes(worldIndex: number): readonly MapNode[] {
    return this.worlds[worldIndex] ?? [];
  }

  public getAvailableNodes(worldIndex: number, currentNodeId: string | null): readonly MapNode[] {
    const nodes = this.getWorldNodes(worldIndex);

    if (currentNodeId === null) {
      return nodes.filter((node) => node.depth === MAP_FIRST_LAYER_DEPTH);
    }

    const currentNode = this.getNode(currentNodeId);

    return currentNode.nextIds.map((nodeId) => this.getNode(nodeId));
  }

  public getNode(nodeId: string): MapNode {
    const node = this.nodeById.get(nodeId);

    if (node === undefined) {
      throw new Error(`マップノードが見つかりません: ${nodeId}`);
    }

    return node;
  }

  public isFinalWorld(worldIndex: number): boolean {
    return worldIndex >= WORLD_COUNT - 1;
  }

  private generateWorlds(): MapNode[][] {
    const worlds: MapNode[][] = [];

    for (let worldIndex = 0; worldIndex < WORLD_COUNT; worldIndex += 1) {
      const worldNodes = this.generateWorld(worldIndex);
      worlds.push(worldNodes);

      for (const node of worldNodes) {
        this.nodeById.set(node.id, node);
      }
    }

    return worlds;
  }

  private generateWorld(worldIndex: number): MapNode[] {
    const layerCounts = this.distributeLayerCounts(WORLD_NODE_COUNTS[worldIndex], WORLD_LAYER_COUNTS[worldIndex]);
    const layers: MapNode[][] = [];
    const nodes: MapNode[] = [];

    for (let depth = 0; depth < layerCounts.length; depth += 1) {
      const layer: MapNode[] = [];

      for (let lane = 0; lane < layerCounts[depth]; lane += 1) {
        const node: MapNode = {
          id: this.createNodeId(worldIndex, depth, lane),
          worldIndex,
          depth,
          lane,
          type: this.drawNodeType(),
          nextIds: [],
        };

        layer.push(node);
        nodes.push(node);
      }

      layers.push(layer);
    }

    const bossNode: MapNode = {
      id: this.createBossNodeId(worldIndex),
      worldIndex,
      depth: layers.length,
      lane: BOSS_LANE,
      type: NodeType.BOSS,
      nextIds: [],
    };

    nodes.push(bossNode);
    this.connectLayers(layers, bossNode);

    return nodes;
  }

  private distributeLayerCounts(totalNodes: number, layerCount: number): number[] {
    const counts = new Array<number>(layerCount).fill(MAP_ROW_BASE_NODE_COUNT);
    let remaining = totalNodes - MAP_ROW_BASE_NODE_COUNT * layerCount;

    for (let index = 0; remaining > 0; index = (index + 1) % layerCount) {
      counts[index] += 1;
      remaining -= 1;
    }

    return counts.map((count) => Math.max(MAP_LAYER_MIN_NODE_COUNT, count));
  }

  private connectLayers(layers: MapNode[][], bossNode: MapNode): void {
    for (let layerIndex = 0; layerIndex < layers.length; layerIndex += 1) {
      const sourceLayer = layers[layerIndex];
      const targetLayer = layers[layerIndex + 1] ?? [bossNode];

      for (const source of sourceLayer) {
        const branchCount = Math.min(targetLayer.length, this.getBranchCount());
        const targets = this.pickTargets(source, targetLayer, branchCount);
        source.nextIds.push(...targets.map((node) => node.id));
      }
    }
  }

  private pickTargets(source: MapNode, targetLayer: readonly MapNode[], branchCount: number): MapNode[] {
    const pool = [...targetLayer];
    const targets: MapNode[] = [];

    while (targets.length < branchCount && pool.length > 0) {
      const index = this.random.nextInt(pool.length);
      const target = pool.splice(index, 1)[0];

      if (target.type === source.type && target.type !== NodeType.BOSS) {
        target.type = this.drawNodeTypeExcept(source.type);
      }

      targets.push(target);
    }

    return targets;
  }

  private drawNodeType(): NodeType {
    const roll = this.random.nextInt(NODE_WEIGHT_TOTAL);
    let cursor = 0;

    for (const entry of NODE_TYPE_WEIGHTS) {
      cursor += entry.weight;

      if (roll < cursor) {
        return entry.type;
      }
    }

    return NodeType.BATTLE;
  }

  private drawNodeTypeExcept(excludedType: NodeType): NodeType {
    let nodeType = this.drawNodeType();

    while (nodeType === excludedType) {
      nodeType = this.drawNodeType();
    }

    return nodeType;
  }

  private getBranchCount(): number {
    return MIN_BRANCH_COUNT + this.random.nextInt(MAX_BRANCH_COUNT - MIN_BRANCH_COUNT + BRANCH_RANGE_OFFSET);
  }

  private createNodeId(worldIndex: number, depth: number, lane: number): string {
    return `w${worldIndex + MAP_ID_WORLD_OFFSET}-n${depth}-${lane}`;
  }

  private createBossNodeId(worldIndex: number): string {
    return `w${worldIndex + MAP_ID_WORLD_OFFSET}-boss`;
  }
}
