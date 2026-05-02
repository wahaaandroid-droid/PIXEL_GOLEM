import { ElementType, ELEMENT_COLORS } from "./elements";
import {
  ALPHA_CHANNEL_OFFSET,
  BLUE_CHANNEL_OFFSET,
  COLOR_CHANNEL_COUNT,
  ELECTRIC_FADE_CHANCE,
  FIRE_EXTINGUISH_CHANCE,
  FIRE_SMOKE_CHANCE,
  GREEN_CHANNEL_OFFSET,
  OIL_EXPLOSION_RADIUS,
  OPAQUE_ALPHA,
  ORTHOGONAL_DIRECTIONS,
  RED_CHANNEL_OFFSET,
  SAND_IGNITION_CHANCE,
  SMOKE_FADE_CHANCE,
} from "./simConstants";

export class PixelSim {
  public readonly width: number;
  public readonly height: number;
  public readonly cells: Uint8Array;

  private readonly variants: Uint8Array;
  private readonly movedCells: Uint8Array;
  private imageData: ImageData | null = null;

  public constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.cells = new Uint8Array(width * height);
    this.variants = new Uint8Array(width * height);
    this.movedCells = new Uint8Array(width * height);
  }

  public step(): void {
    this.stepRange(0, this.width);
  }

  public stepRange(startX: number, endX: number): void {
    this.movedCells.fill(0);
    const clampedStartX = Math.max(0, Math.floor(startX));
    const clampedEndX = Math.min(this.width, Math.ceil(endX));

    for (let y = this.height - 1; y >= 0; y -= 1) {
      const direction = this.getRandomDirection();
      const scanStartX = direction > 0 ? clampedStartX : clampedEndX - 1;
      const scanEndX = direction > 0 ? clampedEndX : clampedStartX - 1;

      for (let x = scanStartX; x !== scanEndX; x += direction) {
        const index = this.getIndex(x, y);

        if (this.movedCells[index] === 1) {
          continue;
        }

        switch (this.cells[index]) {
          case ElementType.SAND:
            this.stepSand(x, y, index);
            break;
          case ElementType.WATER:
            this.stepWater(x, y, index);
            break;
          case ElementType.FIRE:
            this.stepFire(x, y, index);
            break;
          case ElementType.OIL:
            this.stepOil(x, y, index);
            break;
          case ElementType.SMOKE:
            this.stepSmoke(x, y, index);
            break;
          case ElementType.ELECTRIC:
            this.stepElectric(index);
            break;
          case ElementType.EMPTY:
          case ElementType.ICE:
          case ElementType.STONE:
            break;
        }
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    if (this.imageData === null) {
      this.imageData = ctx.createImageData(this.width, this.height);
    }

    this.writeViewToImageData(this.imageData, 0, this.width, this.height);

    ctx.putImageData(this.imageData, 0, 0);
  }

  public writeViewToImageData(imageData: ImageData, cameraX: number, viewWidth: number, viewHeight: number): void {
    const data = imageData.data;
    const clampedCameraX = Math.max(0, Math.min(this.width - viewWidth, Math.floor(cameraX)));

    for (let y = 0; y < viewHeight; y += 1) {
      for (let viewX = 0; viewX < viewWidth; viewX += 1) {
        const worldX = clampedCameraX + viewX;
        const sourceIndex = this.getIndex(worldX, y);
        const elementType = this.cells[sourceIndex] as ElementType;
        const palette = ELEMENT_COLORS[elementType];
        const color = palette[this.variants[sourceIndex] % palette.length];
        const pixelIndex = (y * viewWidth + viewX) * COLOR_CHANNEL_COUNT;

        data[pixelIndex + RED_CHANNEL_OFFSET] = color[RED_CHANNEL_OFFSET];
        data[pixelIndex + GREEN_CHANNEL_OFFSET] = color[GREEN_CHANNEL_OFFSET];
        data[pixelIndex + BLUE_CHANNEL_OFFSET] = color[BLUE_CHANNEL_OFFSET];
        data[pixelIndex + ALPHA_CHANNEL_OFFSET] = OPAQUE_ALPHA;
      }
    }
  }

  public clear(): void {
    this.cells.fill(ElementType.EMPTY);
    this.variants.fill(0);
    this.movedCells.fill(0);
  }

  public setCell(x: number, y: number, elementType: ElementType): void {
    if (!this.isInside(x, y)) {
      return;
    }

    this.setCellAtIndex(this.getIndex(x, y), elementType);
  }

  public getCell(x: number, y: number): ElementType {
    if (!this.isInside(x, y)) {
      return ElementType.STONE;
    }

    return this.cells[this.getIndex(x, y)] as ElementType;
  }

  public isCellInside(x: number, y: number): boolean {
    return this.isInside(x, y);
  }

  public paintCircle(centerX: number, centerY: number, elementType: ElementType, radius: number): void {
    const radiusSquared = radius * radius;

    for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
      for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
        if (offsetX * offsetX + offsetY * offsetY > radiusSquared) {
          continue;
        }

        this.setCell(centerX + offsetX, centerY + offsetY, elementType);
      }
    }
  }

  private stepSand(x: number, y: number, index: number): void {
    const below = this.getIndexIfInside(x, y + 1);

    if (below !== null && this.cells[below] === ElementType.EMPTY) {
      this.moveCell(index, below);
      return;
    }

    if (below !== null && this.cells[below] === ElementType.WATER) {
      this.swapCells(index, below);
      return;
    }

    const direction = this.getRandomDirection();

    if (this.tryMoveToEmpty(index, x + direction, y + 1)) {
      return;
    }

    this.tryMoveToEmpty(index, x - direction, y + 1);
  }

  private stepWater(x: number, y: number, index: number): void {
    const below = this.getIndexIfInside(x, y + 1);

    if (below !== null && this.cells[below] === ElementType.EMPTY) {
      this.moveCell(index, below);
      return;
    }

    if (below !== null && this.cells[below] === ElementType.OIL) {
      this.swapCells(index, below);
      return;
    }

    const direction = this.getRandomDirection();

    if (this.tryMoveToEmpty(index, x + direction, y + 1)) {
      return;
    }

    if (this.tryMoveToEmpty(index, x - direction, y + 1)) {
      return;
    }

    if (this.tryMoveToEmpty(index, x + direction, y)) {
      return;
    }

    this.tryMoveToEmpty(index, x - direction, y);
  }

  private stepFire(x: number, y: number, index: number): void {
    this.igniteNeighbors(x, y);

    const above = this.getIndexIfInside(x, y - 1);

    if (above !== null && this.cells[above] === ElementType.EMPTY && Math.random() < FIRE_SMOKE_CHANCE) {
      this.setCellAtIndex(above, ElementType.SMOKE);
      this.markMoved(above);
    }

    if (Math.random() < FIRE_EXTINGUISH_CHANCE) {
      this.setCellAtIndex(index, ElementType.EMPTY);
      this.markMoved(index);
    }
  }

  private stepOil(x: number, y: number, index: number): void {
    if (this.hasAdjacentFire(x, y)) {
      this.explodeOil(x, y);
      return;
    }

    const above = this.getIndexIfInside(x, y - 1);

    if (above !== null && this.cells[above] === ElementType.WATER) {
      this.swapCells(index, above);
      return;
    }

    const below = this.getIndexIfInside(x, y + 1);

    if (below !== null && this.cells[below] === ElementType.EMPTY) {
      this.moveCell(index, below);
      return;
    }

    const direction = this.getRandomDirection();

    if (this.tryMoveToEmpty(index, x + direction, y + 1)) {
      return;
    }

    if (this.tryMoveToEmpty(index, x - direction, y + 1)) {
      return;
    }

    if (this.tryMoveToEmpty(index, x + direction, y)) {
      return;
    }

    this.tryMoveToEmpty(index, x - direction, y);
  }

  private stepSmoke(x: number, y: number, index: number): void {
    if (Math.random() < SMOKE_FADE_CHANCE) {
      this.setCellAtIndex(index, ElementType.EMPTY);
      this.markMoved(index);
      return;
    }

    const direction = this.getRandomDirection();

    if (this.tryMoveToEmpty(index, x, y - 1)) {
      return;
    }

    if (this.tryMoveToEmpty(index, x + direction, y - 1)) {
      return;
    }

    if (this.tryMoveToEmpty(index, x - direction, y - 1)) {
      return;
    }

    if (this.tryMoveToEmpty(index, x + direction, y)) {
      return;
    }

    this.tryMoveToEmpty(index, x - direction, y);
  }

  private stepElectric(index: number): void {
    if (Math.random() >= ELECTRIC_FADE_CHANCE) {
      return;
    }

    this.setCellAtIndex(index, ElementType.WATER);
    this.markMoved(index);
  }

  private igniteNeighbors(x: number, y: number): void {
    for (const direction of ORTHOGONAL_DIRECTIONS) {
      const neighborX = x + direction.x;
      const neighborY = y + direction.y;
      const neighborIndex = this.getIndexIfInside(neighborX, neighborY);

      if (neighborIndex === null) {
        continue;
      }

      const elementType = this.cells[neighborIndex];

      if (elementType === ElementType.OIL) {
        this.explodeOil(neighborX, neighborY);
        continue;
      }

      if (elementType === ElementType.SAND && Math.random() < SAND_IGNITION_CHANCE) {
        this.setCellAtIndex(neighborIndex, ElementType.FIRE);
        this.markMoved(neighborIndex);
      }
    }
  }

  private hasAdjacentFire(x: number, y: number): boolean {
    for (const direction of ORTHOGONAL_DIRECTIONS) {
      const neighborIndex = this.getIndexIfInside(x + direction.x, y + direction.y);

      if (neighborIndex !== null && this.cells[neighborIndex] === ElementType.FIRE) {
        return true;
      }
    }

    return false;
  }

  private explodeOil(centerX: number, centerY: number): void {
    const radiusSquared = OIL_EXPLOSION_RADIUS * OIL_EXPLOSION_RADIUS;

    for (let offsetY = -OIL_EXPLOSION_RADIUS; offsetY <= OIL_EXPLOSION_RADIUS; offsetY += 1) {
      for (let offsetX = -OIL_EXPLOSION_RADIUS; offsetX <= OIL_EXPLOSION_RADIUS; offsetX += 1) {
        if (offsetX * offsetX + offsetY * offsetY > radiusSquared) {
          continue;
        }

        const x = centerX + offsetX;
        const y = centerY + offsetY;
        const index = this.getIndexIfInside(x, y);

        if (index === null || this.cells[index] === ElementType.STONE) {
          continue;
        }

        this.setCellAtIndex(index, ElementType.FIRE);
        this.markMoved(index);
      }
    }
  }

  private tryMoveToEmpty(sourceIndex: number, targetX: number, targetY: number): boolean {
    const targetIndex = this.getIndexIfInside(targetX, targetY);

    if (targetIndex === null || this.cells[targetIndex] !== ElementType.EMPTY) {
      return false;
    }

    this.moveCell(sourceIndex, targetIndex);
    return true;
  }

  private moveCell(sourceIndex: number, targetIndex: number): void {
    this.cells[targetIndex] = this.cells[sourceIndex];
    this.variants[targetIndex] = this.variants[sourceIndex];
    this.cells[sourceIndex] = ElementType.EMPTY;
    this.variants[sourceIndex] = this.getRandomVariant(ElementType.EMPTY);
    this.markMoved(sourceIndex);
    this.markMoved(targetIndex);
  }

  private swapCells(firstIndex: number, secondIndex: number): void {
    const firstElement = this.cells[firstIndex];
    const firstVariant = this.variants[firstIndex];

    this.cells[firstIndex] = this.cells[secondIndex];
    this.variants[firstIndex] = this.variants[secondIndex];
    this.cells[secondIndex] = firstElement;
    this.variants[secondIndex] = firstVariant;
    this.markMoved(firstIndex);
    this.markMoved(secondIndex);
  }

  private setCellAtIndex(index: number, elementType: ElementType): void {
    this.cells[index] = elementType;
    this.variants[index] = this.getRandomVariant(elementType);
  }

  private getRandomVariant(elementType: ElementType): number {
    return Math.floor(Math.random() * ELEMENT_COLORS[elementType].length);
  }

  private getRandomDirection(): -1 | 1 {
    return Math.random() < 0.5 ? -1 : 1;
  }

  private markMoved(index: number): void {
    this.movedCells[index] = 1;
  }

  private getIndex(x: number, y: number): number {
    return y * this.width + x;
  }

  private getIndexIfInside(x: number, y: number): number | null {
    if (!this.isInside(x, y)) {
      return null;
    }

    return this.getIndex(x, y);
  }

  private isInside(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }
}
