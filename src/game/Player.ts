import { FIELD_WIDTH } from "../sim/simConstants";
import { BeamAttribute } from "./BeamAttribute";
import type { BattleField } from "./BattleField";
import {
  AUTO_REPAIR_FRAME_INTERVAL,
  MIN_AIM_DISTANCE,
  PHYSICS_STEP_SIZE,
  PLAYER_GRAVITY,
  PLAYER_HEIGHT,
  PLAYER_JUMP_VELOCITY,
  PLAYER_MAX_FALL_SPEED,
  PLAYER_MAX_HP,
  PLAYER_MOVE_SPEED,
  PLAYER_SHOOT_COOLDOWN_FRAMES,
  PLAYER_START_X,
  PLAYER_START_Y,
  PLAYER_WIDTH,
  CENTER_DIVISOR,
  PLAYER_BEAM_DAMAGE,
  SUB_BEAM_ROTATION_RADIANS,
} from "./gameConstants";
import type { BeamShot, InputState } from "./gameTypes";
import type { PlayerPartStats } from "./GameState";

export class Player {
  public x = PLAYER_START_X;
  public y = PLAYER_START_Y;
  public readonly width = PLAYER_WIDTH;
  public readonly height = PLAYER_HEIGHT;
  public hp = PLAYER_MAX_HP;
  public currentAttribute = BeamAttribute.FIRE;

  private maxHp = PLAYER_MAX_HP;
  private velocityX = 0;
  private velocityY = 0;
  private grounded = false;
  private jumpLocked = false;
  private shootCooldownFrames = 0;
  private jumpsRemaining = 0;
  private autoRepairFrameCount = 0;

  public reset(currentHp: number, stats: PlayerPartStats): void {
    this.x = PLAYER_START_X;
    this.y = PLAYER_START_Y;
    this.velocityX = 0;
    this.velocityY = 0;
    this.maxHp = stats.maxHp;
    this.hp = Math.min(currentHp, this.maxHp);
    this.currentAttribute = BeamAttribute.FIRE;
    this.grounded = false;
    this.jumpLocked = false;
    this.shootCooldownFrames = 0;
    this.jumpsRemaining = stats.jumpCount;
    this.autoRepairFrameCount = 0;
  }

  public update(input: InputState, field: BattleField, stats: PlayerPartStats): void {
    this.maxHp = stats.maxHp;
    this.velocityX = this.getMoveDirection(input) * PLAYER_MOVE_SPEED;

    if (input.jump && this.jumpsRemaining > 0 && !this.jumpLocked) {
      this.velocityY = PLAYER_JUMP_VELOCITY;
      this.grounded = false;
      this.jumpLocked = true;
      this.jumpsRemaining -= 1;
    }

    if (!input.jump) {
      this.jumpLocked = false;
    }

    this.velocityY = Math.min(this.velocityY + PLAYER_GRAVITY, PLAYER_MAX_FALL_SPEED * stats.maxFallSpeedMultiplier);
    this.moveByAxis(this.velocityX, field, true);
    this.moveByAxis(this.velocityY, field, false);
    this.grounded = field.isAreaSolid(this.x, this.y + this.height + PHYSICS_STEP_SIZE, this.width, PHYSICS_STEP_SIZE);

    if (this.grounded) {
      this.jumpsRemaining = stats.jumpCount;
    }

    this.shootCooldownFrames = Math.max(0, this.shootCooldownFrames - PHYSICS_STEP_SIZE);
    this.repairOverTime(stats);
  }

  public setAttribute(attribute: BeamAttribute): void {
    this.currentAttribute = attribute;
  }

  public tryShoot(input: InputState, stats: PlayerPartStats): BeamShot[] {
    if (!input.fire || this.shootCooldownFrames > 0) {
      return [];
    }

    const startX = this.getCenterX();
    const startY = this.getCenterY();
    const deltaX = input.mouseWorldX - startX;
    const deltaY = input.mouseWorldY - startY;
    const distance = Math.hypot(deltaX, deltaY);

    if (distance <= MIN_AIM_DISTANCE) {
      return [];
    }

    this.shootCooldownFrames = Math.max(PHYSICS_STEP_SIZE, PLAYER_SHOOT_COOLDOWN_FRAMES * stats.shootCooldownMultiplier);
    const directionX = deltaX / distance;
    const directionY = deltaY / distance;
    const shots: BeamShot[] = [
      this.createBeamShot(startX, startY, directionX, directionY, stats),
    ];

    if (stats.subBeamEnabled) {
      const rotated = this.rotateDirection(directionX, directionY, SUB_BEAM_ROTATION_RADIANS);
      shots.push(this.createBeamShot(startX, startY, rotated.x, rotated.y, stats));
    }

    return shots;
  }

  public takeDamage(amount: number): void {
    this.hp = Math.max(0, this.hp - amount);
  }

  public getCenterX(): number {
    return this.x + this.width / CENTER_DIVISOR;
  }

  public getCenterY(): number {
    return this.y + this.height / CENTER_DIVISOR;
  }

  private getMoveDirection(input: InputState): number {
    if (input.left === input.right) {
      return 0;
    }

    return input.left ? -PHYSICS_STEP_SIZE : PHYSICS_STEP_SIZE;
  }

  private repairOverTime(stats: PlayerPartStats): void {
    if (stats.autoRepairPerSecond <= 0 || this.hp >= this.maxHp) {
      return;
    }

    this.autoRepairFrameCount += 1;

    if (this.autoRepairFrameCount < AUTO_REPAIR_FRAME_INTERVAL) {
      return;
    }

    this.autoRepairFrameCount = 0;
    this.hp = Math.min(this.maxHp, this.hp + stats.autoRepairPerSecond);
  }

  private createBeamShot(
    startX: number,
    startY: number,
    directionX: number,
    directionY: number,
    stats: PlayerPartStats,
  ): BeamShot {
    return {
      startX,
      startY,
      directionX,
      directionY,
      attribute: this.currentAttribute,
      damage: Math.round(PLAYER_BEAM_DAMAGE * stats.beamDamageMultiplier),
      halfWidth: stats.beamHalfWidth,
    };
  }

  private rotateDirection(directionX: number, directionY: number, radians: number): { x: number; y: number } {
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);

    return {
      x: directionX * cos - directionY * sin,
      y: directionX * sin + directionY * cos,
    };
  }

  private moveByAxis(delta: number, field: BattleField, horizontal: boolean): void {
    let remaining = delta;

    while (Math.abs(remaining) > 0) {
      const step = Math.sign(remaining) * Math.min(PHYSICS_STEP_SIZE, Math.abs(remaining));
      const nextX = horizontal ? this.x + step : this.x;
      const nextY = horizontal ? this.y : this.y + step;

      if (!field.isAreaSolid(nextX, nextY, this.width, this.height) && this.isInsideField(nextX)) {
        this.x = nextX;
        this.y = nextY;
        remaining -= step;
        continue;
      }

      if (horizontal) {
        this.velocityX = 0;
      } else {
        this.velocityY = 0;
      }

      break;
    }
  }

  private isInsideField(nextX: number): boolean {
    return nextX >= 0 && nextX + this.width < FIELD_WIDTH;
  }
}
