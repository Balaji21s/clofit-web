import { Injectable, inject } from '@angular/core';
import { COLOR_WORDS, deltaE } from '../shared/color';
import { ApiService } from './api.service';
import type { Garment, Rack } from './models';

/** Caches one shop's rack and fabric pictures for the visit. */
@Injectable({ providedIn: 'root' })
export class RackService {
  private api = inject(ApiService);
  private racks = new Map<string, Promise<Rack>>();
  private fabrics = new Map<string, Promise<Blob>>();

  rack(token: string, fresh = false): Promise<Rack> {
    if (fresh || !this.racks.has(token)) {
      const p = this.api.rack(token);
      p.catch(() => this.racks.delete(token));
      this.racks.set(token, p);
    }
    return this.racks.get(token)!;
  }

  fabric(g: Garment): Promise<Blob> {
    if (!this.fabrics.has(g.id)) {
      const p = this.api.fabric(g);
      p.catch(() => this.fabrics.delete(g.id));
      this.fabrics.set(g.id, p);
    }
    return this.fabrics.get(g.id)!;
  }

  clear() {
    this.racks.clear();
    this.fabrics.clear();
  }
}

/** "Indigo kurta" from a colour and a shape, as a first name the owner can change. */
export function suggestName(hex: string, shape: string): string {
  let best = 'Blue', dist = Infinity;
  for (const [word, h] of Object.entries(COLOR_WORDS)) {
    if (word === 'gray') continue;
    const d = deltaE(hex, h);
    if (d < dist) {
      dist = d;
      best = word;
    }
  }
  const noun = { shirt: 'shirt', kurta: 'kurta', dress: 'dress', trousers: 'trousers' }[shape] ?? 'item';
  return `${best[0]!.toUpperCase()}${best.slice(1)} ${noun}`;
}
