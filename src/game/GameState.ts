import {
  BASE_AUTO_REPAIR_PER_SECOND,
  BASE_BEAM_DAMAGE_MULTIPLIER,
  BASE_BEAM_HALF_WIDTH,
  BASE_JUMP_COUNT,
  BASE_MAX_FALL_SPEED_MULTIPLIER,
  BASE_SHOOT_COOLDOWN_MULTIPLIER,
  DOUBLE_JUMP_BONUS,
  HOVER_FALL_SPEED_MULTIPLIER_PER_RANK,
  MAX_HP_BONUS_PER_RANK,
  MIN_FALL_SPEED_MULTIPLIER,
  REST_HEAL_RATIO,
  SHOOT_COOLDOWN_REDUCTION_PER_RANK,
  STAT_BONUS_PER_ATTRIBUTE_RANK,
  WIDE_SHOT_WIDTH_BONUS_PER_RANK,
  INITIAL_WORLD_INDEX,
} from "./stateConstants";
import { PLAYER_MAX_HP } from "./gameConstants";
import { CARD_UPGRADE_INCREMENT, PART_CARD_BY_ID, PartEffectType, type OwnedPart } from "../card/parts";

export interface PlayerPartStats {
  readonly maxHp: number;
  readonly beamDamageMultiplier: number;
  readonly shootCooldownMultiplier: number;
  readonly beamHalfWidth: number;
  readonly subBeamEnabled: boolean;
  readonly jumpCount: number;
  readonly maxFallSpeedMultiplier: number;
  readonly autoRepairPerSecond: number;
}

export class GameState {
  public currentHp = PLAYER_MAX_HP;
  public currentWorldIndex = INITIAL_WORLD_INDEX;
  public currentNodeId: string | null = null;
  public readonly randomSeed: number;
  public readonly ownedParts: OwnedPart[] = [];
  public readonly completedNodeIds = new Set<string>();
  public runWon = false;

  public constructor(randomSeed: number) {
    this.randomSeed = randomSeed;
  }

  public addOrUpgradePart(cardId: string, amount: number): void {
    const beforeMaxHp = this.getStats().maxHp;
    const ownedPart = this.ownedParts.find((part) => part.cardId === cardId);

    if (ownedPart === undefined) {
      this.ownedParts.push({ cardId, rank: amount });
    } else {
      ownedPart.rank += amount;
    }

    const afterMaxHp = this.getStats().maxHp;
    this.currentHp = Math.min(afterMaxHp, this.currentHp + Math.max(0, afterMaxHp - beforeMaxHp));
  }

  public healAtRest(): void {
    const maxHp = this.getStats().maxHp;
    this.currentHp = Math.min(maxHp, this.currentHp + Math.ceil(maxHp * REST_HEAL_RATIO));
  }

  public upgradePart(cardId: string): void {
    this.addOrUpgradePart(cardId, CARD_UPGRADE_INCREMENT);
  }

  public setCurrentHpFromBattle(hp: number): void {
    this.currentHp = Math.max(0, Math.min(this.getStats().maxHp, Math.floor(hp)));
  }

  public completeNode(nodeId: string): void {
    this.currentNodeId = nodeId;
    this.completedNodeIds.add(nodeId);
  }

  public advanceWorld(): void {
    this.currentWorldIndex += 1;
    this.currentNodeId = null;
  }

  public getStats(): PlayerPartStats {
    let maxHp = PLAYER_MAX_HP;
    let beamDamageMultiplier = BASE_BEAM_DAMAGE_MULTIPLIER;
    let shootCooldownMultiplier = BASE_SHOOT_COOLDOWN_MULTIPLIER;
    let beamHalfWidth = BASE_BEAM_HALF_WIDTH;
    let subBeamEnabled = false;
    let jumpCount = BASE_JUMP_COUNT;
    let maxFallSpeedMultiplier = BASE_MAX_FALL_SPEED_MULTIPLIER;
    let autoRepairPerSecond = BASE_AUTO_REPAIR_PER_SECOND;

    for (const ownedPart of this.ownedParts) {
      const card = PART_CARD_BY_ID.get(ownedPart.cardId);

      if (card === undefined) {
        continue;
      }

      switch (card.effectType) {
        case PartEffectType.MAX_HP:
          maxHp += MAX_HP_BONUS_PER_RANK * ownedPart.rank;
          break;
        case PartEffectType.ATTRIBUTE_DAMAGE:
          beamDamageMultiplier += STAT_BONUS_PER_ATTRIBUTE_RANK * ownedPart.rank;
          break;
        case PartEffectType.RAPID_FIRE:
          shootCooldownMultiplier = Math.max(
            SHOOT_COOLDOWN_REDUCTION_PER_RANK,
            shootCooldownMultiplier - SHOOT_COOLDOWN_REDUCTION_PER_RANK * ownedPart.rank,
          );
          break;
        case PartEffectType.WIDE_SHOT:
          beamHalfWidth += WIDE_SHOT_WIDTH_BONUS_PER_RANK * ownedPart.rank;
          break;
        case PartEffectType.SUB_BEAM:
          subBeamEnabled = true;
          break;
        case PartEffectType.DOUBLE_JUMP:
          jumpCount += DOUBLE_JUMP_BONUS * ownedPart.rank;
          break;
        case PartEffectType.HOVER:
        case PartEffectType.JETPACK:
          maxFallSpeedMultiplier = Math.max(
            MIN_FALL_SPEED_MULTIPLIER,
            maxFallSpeedMultiplier - HOVER_FALL_SPEED_MULTIPLIER_PER_RANK * ownedPart.rank,
          );
          break;
        case PartEffectType.AUTO_REPAIR:
          autoRepairPerSecond += ownedPart.rank;
          break;
        case PartEffectType.MISSILE:
        case PartEffectType.SHIELD:
        case PartEffectType.ELECTRIC_BARRIER:
        case PartEffectType.DASH:
        case PartEffectType.GRAVITY_GUN:
        case PartEffectType.ELEMENT_ABSORB:
        case PartEffectType.MAGNET_FIELD:
          break;
      }
    }

    return {
      maxHp,
      beamDamageMultiplier,
      shootCooldownMultiplier,
      beamHalfWidth,
      subBeamEnabled,
      jumpCount,
      maxFallSpeedMultiplier,
      autoRepairPerSecond,
    };
  }
}
