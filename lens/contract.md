# Lens contract

Every garment Lens (`lens/shirt`, `lens/kurta`, `lens/dress`, `lens/trousers`) follows this contract.
The web app side lives in `web/src/app/mirror/` (`mirror.service.ts`, `snap-backend.ts`).

## Launch data

The app passes these `launchParams` with `session.applyLens(lens, { launchParams })`.
All values are short strings or numbers, well under Snap's 3 KB launch data limit.

| Name        | Type   | Values                                   | Notes |
|-------------|--------|------------------------------------------|-------|
| `sleeve`    | string | `none`, `short`, `elbow`, `full`         | Only the options the shape supports are ever sent (see below) |
| `length`    | string | `waist`, `hip`, `knee`, `ankle`          | Where the hem falls |
| `leg`       | string | `straight`, `wide`                       | Trousers only; other shapes get `straight` and ignore it |
| `baseColor` | string | `#rrggbb`                                | The garment's main colour. Use it to tint the plain grey garment while the cloth loads, and if `get_cloth` fails |
| `surface`   | string | `plain`, `pattern`, `graphic`            | How to use the fabric picture (below) |
| `tileCm`    | number | `0` or centimetres                       | For `pattern`: how many cm of real cloth one tile covers, so the print shows at its real size. `0` otherwise |

Options per shape (the app moves anything else to the nearest of these):

| Shape    | Sleeves              | Lengths     | Moves like cloth           |
|----------|----------------------|-------------|----------------------------|
| shirt    | short, full          | hip         | Hem                        |
| kurta    | short, elbow, full   | hip, knee   | Everything below the waist |
| dress    | none, short          | knee, ankle | Skirt                      |
| trousers | none                 | ankle       | Lower leg on the wide version |

## Remote API

One Remote API spec, its id set in `web/src/environments/environment.ts` as `snap.remoteApiSpecId`.
Only the Lens can start a request, and the app answers it on the phone. Nothing goes to our server.

### `get_cloth` (endpoint id `get_cloth`)

- Parameters: none.
- Call it once after the Lens starts.
- Success: `status: success`, `body` = the fabric picture (WebP, JPEG or PNG, at most 512 × 512 and 150 KB),
  `metadata.mime` = its type.
- No cloth: `status: notFound`, empty body.
- The answer is always the fabric of the **latest** garment the app put on, never an older one.

How to use the picture:

- `plain`: the main colour. Apply the Lens's own weave and fold detail on top.
- `pattern`: a seamless tile. Repeat it across the garment's UVs so that one tile covers `tileCm` centimetres.
- `graphic`: one picture of the chest print. Place it once on the chest; fill the rest of the garment with `baseColor`.

**If `get_cloth` fails or times out, show a plain grey garment tinted with `baseColor`.** Never show nothing.

### `report_status` (endpoint id `report_status`)

- Parameters: `body` = `none` | `partial` | `full`.
- Send it when body tracking changes: `none` (nobody in view), `partial` (part of the body is out of frame), `full`.
- The app shows "Step back so your whole body shows" until it gets `full`.

## Each Lens must

- Bind the garment to Body Mesh so it changes size with the wearer.
- Run cloth simulation on low-detail meshes (only the parts in the table above).
- Hide garment parts behind the arms with a body-shaped mask.
- Draw detected hair over the collar.
- Match garment light to the camera picture, with soft shadow at the neck and under the arms.
- Stay under 8 MB.
- Pass the five moves (turn, raise both arms, cross arms, walk, sit) with three people of different builds.
