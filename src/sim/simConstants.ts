export const SIM_WIDTH = 320;
export const SIM_HEIGHT = 200;
export const FIELD_WIDTH = 640;
export const FIELD_HEIGHT = 200;
export const VIEW_WIDTH = 320;
export const VIEW_HEIGHT = 200;
export const DISPLAY_SCALE = 2;
export const TARGET_FPS = 60;
export const FRAME_DURATION_MS = 1000 / TARGET_FPS;

export const BRUSH_RADIUS = 3;
export const COLOR_CHANNEL_COUNT = 4;
export const RED_CHANNEL_OFFSET = 0;
export const GREEN_CHANNEL_OFFSET = 1;
export const BLUE_CHANNEL_OFFSET = 2;
export const ALPHA_CHANNEL_OFFSET = 3;
export const OPAQUE_ALPHA = 255;

export const FIRE_SMOKE_CHANCE = 0.15;
export const FIRE_EXTINGUISH_CHANCE = 0.04;
export const SAND_IGNITION_CHANCE = 0.08;
export const SMOKE_FADE_CHANCE = 0.02;
export const ELECTRIC_FADE_CHANCE = 0.28;
export const OIL_EXPLOSION_RADIUS = 15;
export const ORTHOGONAL_DIRECTIONS = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
] as const;
