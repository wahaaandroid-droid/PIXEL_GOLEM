import { ElementType } from "../sim/elements";
import { FIELD_HEIGHT, FIELD_WIDTH, VIEW_WIDTH } from "../sim/simConstants";
import { PixelSim } from "../sim/PixelSim";
import { BeamAttribute } from "./BeamAttribute";
import {
  BEAM_IMPACT_RADIUS,
  BEAM_RANGE,
  BEAM_STEP,
  BEAM_VISUAL_LIFE_FRAMES,
  BEAM_WIDTH_OFFSETS,
  ACTIVE_SIM_MARGIN,
  CAMERA_CENTER_DIVISOR,
  CAMERA_LERP,
  CAMERA_MARGIN_X,
  CAVE_NEIGHBOR_RADIUS,
  CAVE_SMOOTHING_STEPS,
  CAVE_STONE_THRESHOLD,
  EDGE_WALL_WIDTH,
  ELECTRIC_SPREAD_LIMIT,
  ENEMY_COUNT,
  ENEMY_FIRST_SPAWN_X,
  ENEMY_SPAWN_CLEAR_BOTTOM,
  ENEMY_SPAWN_CLEAR_HALF_WIDTH,
  ENEMY_SPAWN_CLEAR_TOP,
  ENEMY_SPAWN_SPACING,
  FIELD_RANDOM_STONE_CHANCE,
  FLOOR_HEIGHT,
  MATERIAL_BASE_Y,
  MATERIAL_FIRE_HEIGHT,
  MATERIAL_FIRE_POOL_COUNT,
  MATERIAL_FIRE_WIDTH,
  MATERIAL_PLACEMENT_RANGE,
  MATERIAL_POOL_COUNT,
  MATERIAL_POOL_MAX_X_PADDING,
  MATERIAL_POOL_MIN_X,
  MATERIAL_SAND_HEIGHT,
  MATERIAL_SAND_WIDTH,
  MATERIAL_WATER_HEIGHT,
  MATERIAL_WATER_WIDTH,
  PLAYABLE_CLEAR_BOTTOM,
  PLAYABLE_CLEAR_TOP,
  START_CLEAR_HEIGHT,
  START_CLEAR_WIDTH,
  START_CLEAR_Y,
} from "./gameConstants";
import type { ActiveBeam, BeamShot } from "./gameTypes";
import type { Enemy } from "./Enemy";

export class BattleField {
  public readonly sim: PixelSim;

  private cameraX = 0;

  public constructor() {
    this.sim = new PixelSim(FIELD_WIDTH, FIELD_HEIGHT);
    this.generate();
  }

  public generate(): void {
    const caveMask = this.createCaveMask();
    this.sim.clear();

    for (let y = 0; y < FIELD_HEIGHT; y += 1) {
      for (let x = 0; x < FIELD_WIDTH; x += 1) {
        if (caveMask[y * FIELD_WIDTH + x] === 1) {
          this.sim.setCell(x, y, ElementType.STONE);
        }
      }
    }

    this.clearRectangle(EDGE_WALL_WIDTH, PLAYABLE_CLEAR_TOP, FIELD_WIDTH - EDGE_WALL_WIDTH, PLAYABLE_CLEAR_BOTTOM);
    this.clearRectangle(EDGE_WALL_WIDTH, START_CLEAR_Y, START_CLEAR_WIDTH, START_CLEAR_Y + START_CLEAR_HEIGHT);
    this.addFixedBoundaries();
    this.placeMaterials();
    this.clearEnemySpawnZones();
    this.addFixedBoundaries();
    this.cameraX = 0;
  }

  public step(): void {
    const cameraX = this.getCameraX();
    this.sim.stepRange(cameraX - ACTIVE_SIM_MARGIN, cameraX + VIEW_WIDTH + ACTIVE_SIM_MARGIN);
  }

  public updateCamera(targetCenterX: number): void {
    const targetCameraX = this.clamp(
      Math.floor(targetCenterX - VIEW_WIDTH / CAMERA_CENTER_DIVISOR),
      CAMERA_MARGIN_X,
      FIELD_WIDTH - VIEW_WIDTH,
    );

    this.cameraX += (targetCameraX - this.cameraX) * CAMERA_LERP;
  }

  public getCameraX(): number {
    return Math.floor(this.cameraX);
  }

  public getMouseWorldX(screenCellX: number): number {
    return this.getCameraX() + screenCellX;
  }

  public isSolidCell(x: number, y: number): boolean {
    const elementType = this.sim.getCell(Math.floor(x), Math.floor(y));

    return elementType === ElementType.STONE || elementType === ElementType.ICE;
  }

  public isAreaSolid(x: number, y: number, width: number, height: number): boolean {
    const startX = Math.floor(x);
    const startY = Math.floor(y);
    const endX = Math.floor(x + width - 1);
    const endY = Math.floor(y + height - 1);

    for (let cellY = startY; cellY <= endY; cellY += 1) {
      for (let cellX = startX; cellX <= endX; cellX += 1) {
        if (this.isSolidCell(cellX, cellY)) {
          return true;
        }
      }
    }

    return false;
  }

  public overlapsElement(
    x: number,
    y: number,
    width: number,
    height: number,
    elementTypes: ReadonlySet<ElementType>,
  ): boolean {
    const startX = Math.floor(x);
    const startY = Math.floor(y);
    const endX = Math.floor(x + width - 1);
    const endY = Math.floor(y + height - 1);

    for (let cellY = startY; cellY <= endY; cellY += 1) {
      for (let cellX = startX; cellX <= endX; cellX += 1) {
        if (elementTypes.has(this.sim.getCell(cellX, cellY))) {
          return true;
        }
      }
    }

    return false;
  }

  public hasLineOfSight(startX: number, startY: number, endX: number, endY: number): boolean {
    const deltaX = endX - startX;
    const deltaY = endY - startY;
    const distance = Math.hypot(deltaX, deltaY);

    if (distance <= 0) {
      return true;
    }

    const directionX = deltaX / distance;
    const directionY = deltaY / distance;

    for (let step = 0; step <= distance; step += BEAM_STEP) {
      const x = Math.round(startX + directionX * step);
      const y = Math.round(startY + directionY * step);

      if (this.isSolidCell(x, y)) {
        return false;
      }
    }

    return true;
  }

  public firePlayerBeam(shot: BeamShot, enemies: readonly Enemy[]): ActiveBeam {
    let endX = shot.startX + shot.directionX * BEAM_RANGE;
    let endY = shot.startY + shot.directionY * BEAM_RANGE;

    for (let step = 0; step <= BEAM_RANGE; step += BEAM_STEP) {
      const x = shot.startX + shot.directionX * step;
      const y = shot.startY + shot.directionY * step;

      const hitEnemy = enemies.find((enemy) => enemy.isAlive && enemy.intersectsBeamPoint(x, y, shot.halfWidth));

      if (hitEnemy !== undefined) {
        endX = x;
        endY = y;
        hitEnemy.takeBeamDamage(this, shot.damage);
        break;
      }

      if (this.shouldBeamImpactElement(shot.attribute, x, y, shot.directionX, shot.directionY)) {
        endX = x;
        endY = y;
        this.applyBeamImpact(shot.attribute, Math.round(x), Math.round(y));
        break;
      }
    }

    return {
      startX: shot.startX,
      startY: shot.startY,
      endX,
      endY,
      attribute: shot.attribute,
      halfWidth: shot.halfWidth,
      lifeFrames: BEAM_VISUAL_LIFE_FRAMES,
    };
  }

  public scatterFire(centerX: number, centerY: number, radius: number): void {
    this.forEachCircleCell(centerX, centerY, radius, (x, y) => {
      if (!this.isSolidCell(x, y)) {
        this.sim.setCell(x, y, ElementType.FIRE);
      }
    });
  }

  private createCaveMask(): Uint8Array<ArrayBufferLike> {
    let mask: Uint8Array<ArrayBufferLike> = new Uint8Array(FIELD_WIDTH * FIELD_HEIGHT);

    for (let y = 0; y < FIELD_HEIGHT; y += 1) {
      for (let x = 0; x < FIELD_WIDTH; x += 1) {
        const index = y * FIELD_WIDTH + x;
        mask[index] = this.shouldBeInitialStone(x, y) ? 1 : 0;
      }
    }

    for (let step = 0; step < CAVE_SMOOTHING_STEPS; step += 1) {
      mask = this.smoothCaveMask(mask);
    }

    return mask;
  }

  private shouldBeInitialStone(x: number, y: number): boolean {
    if (x < EDGE_WALL_WIDTH || x >= FIELD_WIDTH - EDGE_WALL_WIDTH) {
      return true;
    }

    if (y >= FIELD_HEIGHT - FLOOR_HEIGHT) {
      return true;
    }

    return Math.random() < FIELD_RANDOM_STONE_CHANCE;
  }

  private smoothCaveMask(mask: Uint8Array<ArrayBufferLike>): Uint8Array<ArrayBufferLike> {
    const nextMask = new Uint8Array(mask.length);

    for (let y = 0; y < FIELD_HEIGHT; y += 1) {
      for (let x = 0; x < FIELD_WIDTH; x += 1) {
        const index = y * FIELD_WIDTH + x;
        const stoneCount = this.countNeighborStones(mask, x, y);
        nextMask[index] = stoneCount >= CAVE_STONE_THRESHOLD ? 1 : 0;
      }
    }

    return nextMask;
  }

  private countNeighborStones(mask: Uint8Array<ArrayBufferLike>, centerX: number, centerY: number): number {
    let count = 0;

    for (let offsetY = -CAVE_NEIGHBOR_RADIUS; offsetY <= CAVE_NEIGHBOR_RADIUS; offsetY += 1) {
      for (let offsetX = -CAVE_NEIGHBOR_RADIUS; offsetX <= CAVE_NEIGHBOR_RADIUS; offsetX += 1) {
        const x = centerX + offsetX;
        const y = centerY + offsetY;

        if (!this.sim.isCellInside(x, y)) {
          count += 1;
          continue;
        }

        count += mask[y * FIELD_WIDTH + x];
      }
    }

    return count;
  }

  private addFixedBoundaries(): void {
    for (let y = 0; y < FIELD_HEIGHT; y += 1) {
      for (let x = 0; x < EDGE_WALL_WIDTH; x += 1) {
        this.sim.setCell(x, y, ElementType.STONE);
        this.sim.setCell(FIELD_WIDTH - x - 1, y, ElementType.STONE);
      }
    }

    for (let y = FIELD_HEIGHT - FLOOR_HEIGHT; y < FIELD_HEIGHT; y += 1) {
      for (let x = 0; x < FIELD_WIDTH; x += 1) {
        this.sim.setCell(x, y, ElementType.STONE);
      }
    }
  }

  private clearRectangle(startX: number, startY: number, endX: number, endY: number): void {
    for (let y = startY; y < endY; y += 1) {
      for (let x = startX; x < endX; x += 1) {
        this.sim.setCell(x, y, ElementType.EMPTY);
      }
    }
  }

  private placeMaterials(): void {
    for (let index = 0; index < MATERIAL_POOL_COUNT; index += 1) {
      const x = this.getRandomMaterialX();
      this.setRectangle(x, MATERIAL_BASE_Y - MATERIAL_WATER_HEIGHT, x + MATERIAL_WATER_WIDTH, MATERIAL_BASE_Y, ElementType.WATER);
      this.setRectangle(
        x + MATERIAL_SAND_WIDTH,
        MATERIAL_BASE_Y - MATERIAL_SAND_HEIGHT,
        x + MATERIAL_SAND_WIDTH + MATERIAL_SAND_WIDTH,
        MATERIAL_BASE_Y,
        ElementType.SAND,
      );
    }

    for (let index = 0; index < MATERIAL_FIRE_POOL_COUNT; index += 1) {
      const x = this.getRandomMaterialX();
      this.setRectangle(x, MATERIAL_BASE_Y - MATERIAL_FIRE_HEIGHT, x + MATERIAL_FIRE_WIDTH, MATERIAL_BASE_Y, ElementType.FIRE);
    }
  }

  private clearEnemySpawnZones(): void {
    for (let index = 0; index < ENEMY_COUNT; index += 1) {
      const spawnX = ENEMY_FIRST_SPAWN_X + index * ENEMY_SPAWN_SPACING;
      this.clearRectangle(
        spawnX - ENEMY_SPAWN_CLEAR_HALF_WIDTH,
        ENEMY_SPAWN_CLEAR_TOP,
        spawnX + ENEMY_SPAWN_CLEAR_HALF_WIDTH,
        ENEMY_SPAWN_CLEAR_BOTTOM,
      );
    }
  }

  private getRandomMaterialX(): number {
    const maxX = FIELD_WIDTH - MATERIAL_POOL_MAX_X_PADDING;
    const x = MATERIAL_POOL_MIN_X + Math.floor(Math.random() * MATERIAL_PLACEMENT_RANGE);

    return this.clamp(x, MATERIAL_POOL_MIN_X, maxX);
  }

  private setRectangle(startX: number, startY: number, endX: number, endY: number, elementType: ElementType): void {
    for (let y = startY; y < endY; y += 1) {
      for (let x = startX; x < endX; x += 1) {
        this.sim.setCell(x, y, elementType);
      }
    }
  }

  private isBeamBlocked(x: number, y: number, directionX: number, directionY: number): boolean {
    const perpendicularX = -directionY;
    const perpendicularY = directionX;

    for (const offset of BEAM_WIDTH_OFFSETS) {
      const cellX = Math.round(x + perpendicularX * offset);
      const cellY = Math.round(y + perpendicularY * offset);

      if (this.isSolidCell(cellX, cellY)) {
        return true;
      }
    }

    return false;
  }

  private shouldBeamImpactElement(
    attribute: BeamAttribute,
    x: number,
    y: number,
    directionX: number,
    directionY: number,
  ): boolean {
    if (this.isBeamBlocked(x, y, directionX, directionY)) {
      return true;
    }

    const elementType = this.sim.getCell(Math.round(x), Math.round(y));

    switch (attribute) {
      case BeamAttribute.FIRE:
        return elementType === ElementType.SAND || elementType === ElementType.OIL;
      case BeamAttribute.ICE:
        return elementType === ElementType.WATER || elementType === ElementType.ELECTRIC;
      case BeamAttribute.ELECTRIC:
        return elementType === ElementType.WATER;
      case BeamAttribute.ACID:
        return elementType === ElementType.STONE || elementType === ElementType.ICE;
    }
  }

  private applyBeamImpact(attribute: BeamAttribute, x: number, y: number): void {
    switch (attribute) {
      case BeamAttribute.FIRE:
        this.applyFireImpact(x, y);
        break;
      case BeamAttribute.ICE:
        this.applyIceImpact(x, y);
        break;
      case BeamAttribute.ELECTRIC:
        this.applyElectricImpact(x, y);
        break;
      case BeamAttribute.ACID:
        this.applyAcidImpact(x, y);
        break;
    }
  }

  private applyFireImpact(centerX: number, centerY: number): void {
    this.forEachCircleCell(centerX, centerY, BEAM_IMPACT_RADIUS, (x, y) => {
      if (!this.isSolidCell(x, y)) {
        this.sim.setCell(x, y, ElementType.FIRE);
      }
    });
  }

  private applyIceImpact(centerX: number, centerY: number): void {
    this.forEachCircleCell(centerX, centerY, BEAM_IMPACT_RADIUS, (x, y) => {
      if (this.sim.getCell(x, y) === ElementType.WATER || this.sim.getCell(x, y) === ElementType.ELECTRIC) {
        this.sim.setCell(x, y, ElementType.ICE);
      }
    });
  }

  private applyElectricImpact(centerX: number, centerY: number): void {
    const queue: Array<{ x: number; y: number }> = [{ x: centerX, y: centerY }];
    const visited = new Set<string>();

    while (queue.length > 0 && visited.size < ELECTRIC_SPREAD_LIMIT) {
      const current = queue.shift();

      if (current === undefined) {
        break;
      }

      const key = `${current.x}:${current.y}`;

      if (visited.has(key)) {
        continue;
      }

      visited.add(key);

      if (this.sim.getCell(current.x, current.y) !== ElementType.WATER) {
        continue;
      }

      this.sim.setCell(current.x, current.y, ElementType.ELECTRIC);
      queue.push({ x: current.x + 1, y: current.y });
      queue.push({ x: current.x - 1, y: current.y });
      queue.push({ x: current.x, y: current.y + 1 });
      queue.push({ x: current.x, y: current.y - 1 });
    }
  }

  private applyAcidImpact(centerX: number, centerY: number): void {
    this.forEachCircleCell(centerX, centerY, BEAM_IMPACT_RADIUS, (x, y) => {
      const elementType = this.sim.getCell(x, y);

      if (elementType === ElementType.STONE || elementType === ElementType.ICE) {
        this.sim.setCell(x, y, ElementType.EMPTY);
      }
    });
  }

  private forEachCircleCell(
    centerX: number,
    centerY: number,
    radius: number,
    callback: (x: number, y: number) => void,
  ): void {
    const radiusSquared = radius * radius;

    for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
      for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
        if (offsetX * offsetX + offsetY * offsetY > radiusSquared) {
          continue;
        }

        const x = centerX + offsetX;
        const y = centerY + offsetY;

        if (this.sim.isCellInside(x, y)) {
          callback(x, y);
        }
      }
    }
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }
}
