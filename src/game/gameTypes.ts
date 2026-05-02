import type { BeamAttribute } from "./BeamAttribute";

export interface InputState {
  readonly left: boolean;
  readonly right: boolean;
  readonly jump: boolean;
  readonly fire: boolean;
  readonly mouseWorldX: number;
  readonly mouseWorldY: number;
}

export interface BeamShot {
  readonly startX: number;
  readonly startY: number;
  readonly directionX: number;
  readonly directionY: number;
  readonly attribute: BeamAttribute;
  readonly damage: number;
  readonly halfWidth: number;
}

export interface ActiveBeam {
  readonly startX: number;
  readonly startY: number;
  readonly endX: number;
  readonly endY: number;
  readonly attribute: BeamAttribute;
  readonly halfWidth: number;
  lifeFrames: number;
}
