import { HudCue } from './HudOverlay';

export interface ShotSpec {
  id: string;
  scene: string;
  variant: string;
  startSec: number;
  endSec: number;
}

export declare const FPS: number;
export declare const DURATION: number;
export declare const SHOTS: ShotSpec[];
export declare const HUD_CUES: HudCue[];
export declare function getShotAt(t: number): ShotSpec;
