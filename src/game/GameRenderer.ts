import type { RgbColor } from "../sim/elements";
import {
  ALPHA_CHANNEL_OFFSET,
  BLUE_CHANNEL_OFFSET,
  COLOR_CHANNEL_COUNT,
  GREEN_CHANNEL_OFFSET,
  OPAQUE_ALPHA,
  RED_CHANNEL_OFFSET,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from "../sim/simConstants";
import { BEAM_ATTRIBUTE_COLORS } from "./BeamAttribute";
import type { BattleField } from "./BattleField";
import type { Enemy } from "./Enemy";
import {
  ENEMY_MAX_HP,
  PLAYER_MAX_HP,
  RENDER_BEAM_SPARK_COLOR,
  RENDER_CORE_SIZE,
  RENDER_ENEMY_COLOR,
  RENDER_ENEMY_CORE_COLOR,
  RENDER_HEALTH_BACK_COLOR,
  RENDER_HEALTH_BAR_HEIGHT,
  RENDER_HEALTH_BAR_OFFSET_Y,
  RENDER_HEALTH_FILL_COLOR,
  RENDER_LINE_STEP,
  RENDER_PLAYER_COLOR,
  RENDER_PLAYER_CORE_COLOR,
} from "./gameConstants";
import type { ActiveBeam } from "./gameTypes";
import type { Player } from "./Player";

export class GameRenderer {
  private readonly imageData: ImageData;

  public constructor(ctx: CanvasRenderingContext2D) {
    this.imageData = ctx.createImageData(VIEW_WIDTH, VIEW_HEIGHT);
  }

  public render(
    ctx: CanvasRenderingContext2D,
    field: BattleField,
    player: Player,
    enemies: readonly Enemy[],
    beams: readonly ActiveBeam[],
  ): void {
    const cameraX = field.getCameraX();
    field.sim.writeViewToImageData(this.imageData, cameraX, VIEW_WIDTH, VIEW_HEIGHT);

    for (const beam of beams) {
      this.drawBeam(beam, cameraX);
    }

    for (const enemy of enemies) {
      if (enemy.isAlive) {
        this.drawActor(enemy.x, enemy.y, enemy.width, enemy.height, RENDER_ENEMY_COLOR, RENDER_ENEMY_CORE_COLOR, cameraX);
        this.drawHealthBar(enemy.x, enemy.y, enemy.width, enemy.hp, ENEMY_MAX_HP, cameraX);
      }
    }

    this.drawActor(player.x, player.y, player.width, player.height, RENDER_PLAYER_COLOR, RENDER_PLAYER_CORE_COLOR, cameraX);
    this.drawHealthBar(player.x, player.y, player.width, player.hp, PLAYER_MAX_HP, cameraX);
    ctx.putImageData(this.imageData, 0, 0);
  }

  private drawActor(
    worldX: number,
    worldY: number,
    width: number,
    height: number,
    bodyColor: RgbColor,
    coreColor: RgbColor,
    cameraX: number,
  ): void {
    this.drawRectangleWorld(worldX, worldY, width, height, bodyColor, cameraX);
    this.drawRectangleWorld(
      worldX + Math.floor(width / RENDER_CORE_SIZE),
      worldY + Math.floor(height / RENDER_CORE_SIZE),
      RENDER_CORE_SIZE,
      RENDER_CORE_SIZE,
      coreColor,
      cameraX,
    );
  }

  private drawHealthBar(worldX: number, worldY: number, width: number, hp: number, maxHp: number, cameraX: number): void {
    const barY = worldY - RENDER_HEALTH_BAR_OFFSET_Y;
    const fillWidth = Math.ceil(width * (hp / maxHp));

    this.drawRectangleWorld(worldX, barY, width, RENDER_HEALTH_BAR_HEIGHT, RENDER_HEALTH_BACK_COLOR, cameraX);
    this.drawRectangleWorld(worldX, barY, fillWidth, RENDER_HEALTH_BAR_HEIGHT, RENDER_HEALTH_FILL_COLOR, cameraX);
  }

  private drawBeam(beam: ActiveBeam, cameraX: number): void {
    const color = BEAM_ATTRIBUTE_COLORS[beam.attribute];
    const deltaX = beam.endX - beam.startX;
    const deltaY = beam.endY - beam.startY;
    const steps = Math.max(RENDER_LINE_STEP, Math.ceil(Math.max(Math.abs(deltaX), Math.abs(deltaY))));

    for (let step = 0; step <= steps; step += RENDER_LINE_STEP) {
      const progress = step / steps;
      const x = beam.startX + deltaX * progress;
      const y = beam.startY + deltaY * progress;

      this.drawRectangleWorld(
        x - beam.halfWidth,
        y - beam.halfWidth,
        beam.halfWidth + beam.halfWidth,
        beam.halfWidth + beam.halfWidth,
        color,
        cameraX,
      );
    }

    this.drawRectangleWorld(
      beam.endX - beam.halfWidth,
      beam.endY - beam.halfWidth,
      beam.halfWidth + beam.halfWidth,
      beam.halfWidth + beam.halfWidth,
      RENDER_BEAM_SPARK_COLOR,
      cameraX,
    );
  }

  private drawRectangleWorld(
    worldX: number,
    worldY: number,
    width: number,
    height: number,
    color: RgbColor,
    cameraX: number,
  ): void {
    const startX = Math.floor(worldX - cameraX);
    const startY = Math.floor(worldY);
    const endX = Math.floor(startX + width);
    const endY = Math.floor(startY + height);

    for (let y = startY; y < endY; y += 1) {
      for (let x = startX; x < endX; x += 1) {
        this.setPixel(x, y, color);
      }
    }
  }

  private setPixel(x: number, y: number, color: RgbColor): void {
    if (x < 0 || x >= VIEW_WIDTH || y < 0 || y >= VIEW_HEIGHT) {
      return;
    }

    const pixelIndex = (y * VIEW_WIDTH + x) * COLOR_CHANNEL_COUNT;
    const data = this.imageData.data;

    data[pixelIndex + RED_CHANNEL_OFFSET] = color[RED_CHANNEL_OFFSET];
    data[pixelIndex + GREEN_CHANNEL_OFFSET] = color[GREEN_CHANNEL_OFFSET];
    data[pixelIndex + BLUE_CHANNEL_OFFSET] = color[BLUE_CHANNEL_OFFSET];
    data[pixelIndex + ALPHA_CHANNEL_OFFSET] = OPAQUE_ALPHA;
  }
}
