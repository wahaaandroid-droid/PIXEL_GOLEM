import { BeamAttribute } from "./game/BeamAttribute";

export const FPS_UPDATE_INTERVAL_MS = 500;
export const PRIMARY_POINTER_BUTTON = 0;
export const RESET_KEY = "r";
export const MOVE_LEFT_KEY = "a";
export const MOVE_RIGHT_KEY = "d";
export const JUMP_KEY = "w";
export const SPACE_KEY_CODE = "Space";
export const SPACE_KEY_STATE = "space";
export const INITIAL_RANDOM_SEED = Date.now();
export const WORLD_DISPLAY_OFFSET = 1;

export const KEY_TO_BEAM_ATTRIBUTE: Record<string, BeamAttribute> = {
  "1": BeamAttribute.FIRE,
  "2": BeamAttribute.ICE,
  "3": BeamAttribute.ELECTRIC,
  "4": BeamAttribute.ACID,
};
