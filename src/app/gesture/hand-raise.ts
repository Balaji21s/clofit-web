import { environment } from '../../environments/environment';

/** Pose landmark indexes (MediaPipe BlazePose). */
const NOSE = 0, LEFT_WRIST = 15, RIGHT_WRIST = 16;

export interface Landmark {
  x: number;
  y: number;
  visibility?: number;
}

/** A hand counts as raised when a visible wrist is clearly above the nose. */
export function handRaised(pose: Landmark[] | undefined): boolean {
  const nose = pose?.[NOSE];
  if (!pose || !nose) return false;
  return [LEFT_WRIST, RIGHT_WRIST].some((i) => {
    const w = pose[i];
    return !!w && (w.visibility ?? 1) > 0.5 && w.y < nose.y - 0.05;
  });
}

/**
 * Turns raised-hand frames into single "next" signals: the hand must stay up for
 * `holdMs`, and then nothing fires again for `cooldownMs`, so one wave moves one item.
 */
export class RaiseDetector {
  private upSince: number | null = null;
  private lastFired = -Infinity;

  constructor(
    private holdMs = 500,
    private cooldownMs = 2000,
  ) {}

  /** Feed one frame; returns true on the frame the gesture fires. */
  update(raised: boolean, now: number): boolean {
    if (!raised) {
      this.upSince = null;
      return false;
    }
    this.upSince ??= now;
    if (now - this.upSince >= this.holdMs && now - this.lastFired >= this.cooldownMs) {
      this.lastFired = now;
      this.upSince = null;
      return true;
    }
    return false;
  }
}

/**
 * Watches a camera stream for a raised hand, on the device. Uses its own hidden
 * video element so Camera Kit keeps the stream it was given.
 */
export async function watchForRaisedHand(stream: MediaStream, onRaise: () => void): Promise<() => void> {
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
  const fileset = await FilesetResolver.forVisionTasks(environment.mediapipe.wasmPath);
  const pose = await PoseLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: environment.mediapipe.poseModel, delegate: 'GPU' },
    runningMode: 'VIDEO',
    numPoses: 1,
  });
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  await video.play();
  const detector = new RaiseDetector();
  let stopped = false;
  let last = 0;
  const tick = () => {
    if (stopped) return;
    const now = performance.now();
    // About eight checks a second is plenty and leaves the phone for the mirror.
    if (now - last > 120 && video.readyState >= 2) {
      last = now;
      const res = pose.detectForVideo(video, now);
      if (detector.update(handRaised(res.landmarks[0]), now)) onRaise();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return () => {
    stopped = true;
    video.srcObject = null;
    pose.close();
  };
}

/** Calls `onIdle` after `ms` without a touch, key or raised hand; `poke` resets it. */
export function idleTimer(ms: number, onIdle: () => void) {
  let t = setTimeout(onIdle, ms);
  const poke = () => {
    clearTimeout(t);
    t = setTimeout(onIdle, ms);
  };
  const events = ['pointerdown', 'keydown', 'touchstart'] as const;
  for (const e of events) window.addEventListener(e, poke, { passive: true });
  return {
    poke,
    stop() {
      clearTimeout(t);
      for (const e of events) window.removeEventListener(e, poke);
    },
  };
}
