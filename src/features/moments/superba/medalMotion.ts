import { ease } from "../../people/sceneMotion";

export const TURN_START = 1.85;
export const TURN_END = 3.13;
export const TURN_MIDPOINT = (TURN_START + TURN_END) / 2;

export const medalLift = (time: number) => ease(.85, 3.2, time);
export const medalY = (time: number) => 244 - 12 * medalLift(time);
