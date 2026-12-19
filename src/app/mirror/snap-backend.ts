import { Injectable } from '@angular/core';
import type { CameraKit, CameraKitSession, Lens, LensPerformanceMeasurement, RemoteApiService } from '@snap/camera-kit';
import { environment } from '../../environments/environment';
import type { Shape } from '../shared/garment-spec';
import type { LaunchParams, LensRequests, MirrorBackend } from './mirror-backend';

const enc = new TextEncoder();

/** Camera Kit Web: one session, one Lens per garment shape, get_cloth answered over the Remote API. */
@Injectable()
export class SnapBackend implements MirrorBackend {
  readonly configured = !!(environment.snap.apiToken && environment.snap.lensGroupId && environment.snap.remoteApiSpecId);

  private kit?: CameraKit;
  private session?: CameraKitSession;
  private lenses = new Map<Shape, Lens>();
  private measurement?: LensPerformanceMeasurement;
  private requests?: LensRequests;

  private async boot(): Promise<CameraKit> {
    if (this.kit) return this.kit;
    // Loaded only when the mirror opens, so the first screens stay small.
    const ck = await import('@snap/camera-kit');
    const service: RemoteApiService = {
      apiSpecId: environment.snap.remoteApiSpecId,
      getRequestHandler: (request) => {
        if (request.endpointId === 'get_cloth') {
          return (reply) => {
            let cancelled = false;
            void (this.requests?.getCloth() ?? Promise.resolve(null)).then((cloth) => {
              if (cancelled) return;
              // No cloth: the Lens shows a plain grey garment.
              if (!cloth) reply({ status: 'notFound', metadata: {}, body: new ArrayBuffer(0) });
              else reply({ status: 'success', metadata: { mime: cloth.mime }, body: cloth.data });
            });
            return () => {
              cancelled = true;
            };
          };
        }
        if (request.endpointId === 'report_status') {
          return (reply) => {
            const body = request.parameters['body'];
            if (body === 'none' || body === 'partial' || body === 'full') this.requests?.reportStatus(body);
            reply({ status: 'success', metadata: {}, body: enc.encode('{}').buffer as ArrayBuffer });
          };
        }
        return undefined;
      },
    };
    this.kit = await ck.bootstrapCameraKit({ apiToken: environment.snap.apiToken }, (container) =>
      // Add ours to any Remote API services Camera Kit already has.
      container.provides(
        ck.Injectable(ck.remoteApiServicesFactory.token, [ck.remoteApiServicesFactory.token] as const, (existing: ReturnType<typeof ck.remoteApiServicesFactory>) => [
          ...existing,
          service,
        ]),
      ),
    );
    return this.kit;
  }

  async start(canvas: HTMLCanvasElement, source: MediaStream | HTMLImageElement, requests: LensRequests): Promise<void> {
    const ck = await import('@snap/camera-kit');
    const kit = await this.boot();
    this.requests = requests;
    this.session = await kit.createSession({ liveRenderTarget: canvas });
    const isCamera = source instanceof MediaStream;
    const src = isCamera ? ck.createMediaStreamSource(source, { cameraType: 'user' }) : ck.createImageSource(source);
    await this.session.setSource(src);
    // A mirror: flip the front camera so raising the right hand moves the right side.
    if (isCamera) await src.setTransform(ck.Transform2D.MirrorX);
    await this.session.play('live');
    this.measurement = this.session.metrics.beginMeasurement();
  }

  async applyLens(shape: Shape, launch: LaunchParams): Promise<void> {
    if (!this.kit || !this.session) throw new Error('Mirror is not started');
    const id = environment.snap.lensIds[shape];
    if (!id) throw new Error(`No Lens id set for ${shape}`);
    let lens = this.lenses.get(shape);
    if (!lens) {
      lens = await this.kit.lensRepository.loadLens(id, environment.snap.lensGroupId);
      this.lenses.set(shape, lens);
    }
    await this.session.applyLens(lens, { launchParams: launch });
  }

  fps(): number {
    if (!this.measurement) return 0;
    const fps = this.measurement.measure().avgFps;
    this.measurement.reset();
    return fps;
  }

  async stop(): Promise<void> {
    this.measurement?.end();
    this.measurement = undefined;
    const s = this.session;
    this.session = undefined;
    this.requests = undefined;
    if (s) {
      await s.removeLens().catch(() => undefined);
      await s.pause().catch(() => undefined);
      await s.destroy();
    }
  }
}
