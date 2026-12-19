// Writes src/environments/environment.prod.ts from environment variables, so the
// hosting service's settings decide the API address and Snap ids. Run before `ng build`.
//
//   API_BASE                  the main API server, e.g. https://clofit.duckdns.org (AWS)
//   API_BACKUP                optional backup used when the main one is unreachable, e.g. https://clofit-api.onrender.com
//   CONSENT_VERSION           must match the API's CONSENT_VERSION
//   SNAP_API_TOKEN            Camera Kit production API token (public; limited to your domains by Snap)
//   SNAP_LENS_GROUP_ID
//   SNAP_REMOTE_API_SPEC_ID
//   SNAP_LENS_SHIRT, SNAP_LENS_KURTA, SNAP_LENS_DRESS, SNAP_LENS_TROUSERS
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const env = process.env;
const strict = process.argv.includes('--strict');

const config = {
  apiBases: [env.API_BASE, env.API_BACKUP].filter(Boolean).map((u) => u.replace(/\/+$/, '')),
  consentVersion: env.CONSENT_VERSION ?? '2026-12-19',
  snap: {
    apiToken: env.SNAP_API_TOKEN ?? '',
    lensGroupId: env.SNAP_LENS_GROUP_ID ?? '',
    remoteApiSpecId: env.SNAP_REMOTE_API_SPEC_ID ?? '',
    lensIds: {
      shirt: env.SNAP_LENS_SHIRT ?? '',
      kurta: env.SNAP_LENS_KURTA ?? '',
      dress: env.SNAP_LENS_DRESS ?? '',
      trousers: env.SNAP_LENS_TROUSERS ?? '',
    },
  },
  mediapipe: {
    wasmPath: '/mediapipe/wasm',
    segmenterModel:
      'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite',
    poseModel:
      'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
  },
};

const missing = [];
if (!config.apiBases.length || !config.apiBases.every((u) => /^https:\/\//.test(u))) missing.push('API_BASE (and API_BACKUP if set) as https:// addresses');
if (!config.apiBases.length) config.apiBases.push('');
for (const [k, v] of Object.entries({
  SNAP_API_TOKEN: config.snap.apiToken,
  SNAP_LENS_GROUP_ID: config.snap.lensGroupId,
  SNAP_REMOTE_API_SPEC_ID: config.snap.remoteApiSpecId,
  SNAP_LENS_SHIRT: config.snap.lensIds.shirt,
  SNAP_LENS_KURTA: config.snap.lensIds.kurta,
  SNAP_LENS_DRESS: config.snap.lensIds.dress,
  SNAP_LENS_TROUSERS: config.snap.lensIds.trousers,
})) {
  if (!v) missing.push(k);
}

if (missing.length) {
  const msg = `Production settings missing: ${missing.join(', ')}`;
  if (strict) {
    console.error(msg);
    process.exit(1);
  }
  console.warn(`${msg}\nBuilding anyway; the mirror will say it is not set up.`);
}

const out = fileURLToPath(new URL('../src/environments/environment.prod.ts', import.meta.url));
writeFileSync(out, `// Written by scripts/write-env.mjs at build time. Do not edit or commit.\nexport const environment = ${JSON.stringify(config, null, 2)};\n`);
console.log(`Wrote ${out}`);
