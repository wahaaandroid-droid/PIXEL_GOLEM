import type { RgbColor } from "../sim/elements";

export enum BeamAttribute {
  FIRE = "FIRE",
  ICE = "ICE",
  ELECTRIC = "ELECTRIC",
  ACID = "ACID",
}

export const BEAM_ATTRIBUTE_LABELS: Record<BeamAttribute, string> = {
  [BeamAttribute.FIRE]: "炎",
  [BeamAttribute.ICE]: "氷",
  [BeamAttribute.ELECTRIC]: "電気",
  [BeamAttribute.ACID]: "酸",
};

export const BEAM_ATTRIBUTE_COLORS: Record<BeamAttribute, RgbColor> = {
  [BeamAttribute.FIRE]: [255, 118, 38],
  [BeamAttribute.ICE]: [150, 236, 255],
  [BeamAttribute.ELECTRIC]: [255, 245, 82],
  [BeamAttribute.ACID]: [154, 238, 54],
};
