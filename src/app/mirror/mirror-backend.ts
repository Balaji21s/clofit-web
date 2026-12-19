import { InjectionToken } from '@angular/core';
import type { Shape } from '../shared/garment-spec';

/** Launch data each Lens reads (lens/contract.md). Kept well under Snap's 3 KB. */
export type LaunchParams = Record<string, string | number>;

export type BodyStatus = 'none' | 'partial' | 'full';

/** What the Lens asks the app for, through the Remote API. */
export interface LensRequests {
  /** get_cloth: the fabric picture for the garment being worn. */
  getCloth(): Promise<{ data: ArrayBuffer; mime: string } | null>;
  /** report_status: whether the Lens can see a whole body. */
  reportStatus(body: BodyStatus): void;
}

/**
 * The part of the mirror that talks to Camera Kit. MirrorService holds the rules;
 * this only draws. Tests swap in a fake.
 */
export interface MirrorBackend {
  readonly configured: boolean;
  start(canvas: HTMLCanvasElement, source: MediaStream | HTMLImageElement, requests: LensRequests): Promise<void>;
  applyLens(shape: Shape, launch: LaunchParams): Promise<void>;
  /** Average frames a second since the last call. */
  fps(): number;
  stop(): Promise<void>;
}

export const MIRROR_BACKEND = new InjectionToken<MirrorBackend>('MirrorBackend');
