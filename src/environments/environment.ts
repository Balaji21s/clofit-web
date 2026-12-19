/**
 * Fill these in from the Camera Kit portal (https://camera-kit.snapchat.com) once
 * Snap has set up your app. Until then the mirror shows a clear "not set up" message.
 *
 * The Camera Kit API token is meant to be public in a web app: Snap limits it to
 * the app's own web addresses (portal > your app > allowed domains).
 */
export const environment = {
  /** Where the Express API runs. */
  /** API servers in order of preference: AWS first, Render as the backup. */
  apiBases: ['http://localhost:3000'],
  /** Must match CONSENT_VERSION on the server. */
  consentVersion: '2026-12-19',
  snap: {
    apiToken: '',
    lensGroupId: '',
    /** The Remote API spec id that serves get_cloth (see lens/contract.md). */
    remoteApiSpecId: '',
    /** One Lens per garment shape. */
    lensIds: {
      shirt: '',
      kurta: '',
      dress: '',
      trousers: '',
    },
  },
  mediapipe: {
    /** Copied from node_modules at build time (angular.json assets). */
    wasmPath: '/mediapipe/wasm',
    segmenterModel:
      'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite',
    poseModel:
      'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
  },
};
