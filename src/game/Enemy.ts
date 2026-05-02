import { FIELD_WIDTH } from "../sim/simConstants";
import type { BattleField } from "./BattleField";
import {
  CENTER_DIVISOR,
  ENEMY_ATTACK_COOLDOWN_FRAMES,
  ENEMY_ATTACK_DAMAGE,
  ENEMY_ATTACK_RANGE,
  ENEMY_DEATH_FIRE_RADIUS,
  ENEMY_GRAVITY,
  ENEMY_HEIGHT,
  ENEMY_KEEP_DISTANCE,
  ENEMY_MAX_FALL_SPEED,
  ENEMY_MAX_HP,
  ENEMY_MOVE_SPEED,
  ENEMY_WIDTH,
  PHYSICS_STEP_SIZE,
} from "./gameConstants";
import type { Player } from "./Player";

export class Enemy {
  public readonly width = ENEMY_WIDTH;
  public readonly height = ENEMY_HEIGHT;
  public x: number;
  public y: number;
  public hp = ENEMY_MAX_HP;
  public isAlive = true;

  private velocityX = 0;
  private velocityY = 0;
  private attackCooldownFrames = 0;

  public constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  public update(player: Player, field: BattleField): void {
    if (!this.isAlive) {
      return;
    }

    const deltaX = player.getCenterX() - this.getCenterX();
    const distanceToPlayer = Math.abs(deltaX);

    this.velocityX = this.getTrackingVelocity(deltaX, distanceToPlayer);
    this.velocityY = Math.min(this.velocityY + ENEMY_GRAVITY, ENEMY_MAX_FALL_SPEED);
    this.moveByAxis(this.velocityX, field, true);
    this.moveByAxis(this.velocityY, field, false);
    this.attackCooldownFrames = Math.max(0, this.attackCooldownFrames - PHYSICS_STEP_SIZE);

    if (this.canShoot(player, field, distanceToPlayer)) {
      player.takeDamage(ENEMY_ATTACK_DAMAGE);
      this.attackCooldownFrames = ENEMY_ATTACK_COOLDOWN_FRAMES;
    }
  }

  public intersectsBeamPoint(x: number, y: number, padding: number): boolean {
    if (!this.isAlive) {
      return false;
    }

    return (
      x >= this.x - padding &&
      x <= this.x + this.width + padding &&
      y >= this.y - padding &&
      y <= this.y + this.height + padding
    );
  }

  public takeBeamDamage(field: BattleField, damage: number): void {
    this.takeDamage(damage, field);
  }

  public takeDamage(amount: number, field: BattleField): void {
    if (!this.isAlive) {
      return;
    }

    this.hp = Math.max(0, this.hp - amount);

    if (this.hp > 0) {
      return;
    }

    this.isAlive = false;
    field.scatterFire(Math.round(this.getCenterX()), Math.round(this.getCenterY()), ENEMY_DEATH_FIRE_RADIUS);
  }

  public getCenterX(): number {
    return this.x + this.width / CENTER_DIVISOR;
  }

  public getCenterY(): number {
    return this.y + this.height / CENTER_DIVISOR;
  }

  private getTrackingVelocity(deltaX: number, distanceToPlayer: number): number {
    if (distanceToPlayer <= ENEMY_KEEP_DISTANCE) {
      return 0;
    }

    return Math.sign(deltaX) * ENEMY_MOVE_SPEED;
  }

  private canShoot(player: Player, field: BattleField, distanceToPlayer: number): boolean {
    if (this.attackCooldownFrames > 0 || distanceToPlayer > ENEMY_ATTACK_RANGE) {
      return false;
    }

    return field.hasLineOfSight(this.getCenterX(), this.getCenterY(), player.getCenterX(), player.getCenterY());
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
