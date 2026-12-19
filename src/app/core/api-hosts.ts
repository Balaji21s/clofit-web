/**
 * Picks which API server to use: the first (AWS) while it answers, the next (Render)
 * when it does not. Both servers share one database, so either can answer any request.
 *
 * A server counts as down when it cannot be reached, does not answer in time, or its
 * proxy answers 502/503/504. It is skipped for `downMs`, then tried again.
 *
 * Requests that change something are not sent twice on their own, because the first
 * server may have done the change before the connection failed: the server is marked
 * down and the user's next tap goes to the other one. Pass `retry: true` only for
 * requests that are safe to repeat (reads, logging in, order requests with a requestId).
 */

/** Statuses from a proxy whose app is not running. A 500 is an app error: the other server would give the same. */
const HOST_DOWN = new Set([502, 503, 504]);

export interface HostOptions {
  /** How long a failed server is skipped. */
  downMs?: number;
  /** How long to wait for a server to start answering. */
  timeoutMs?: number;
  now?: () => number;
  fetchFn?: (url: string, init: RequestInit) => Promise<Response>;
}

export class ApiHosts {
  private readonly downUntil = new Map<string, number>();
  private readonly downMs: number;
  private readonly timeoutMs: number;
  private readonly now: () => number;
  private readonly fetchFn: (url: string, init: RequestInit) => Promise<Response>;

  constructor(
    readonly bases: readonly string[],
    opts: HostOptions = {},
  ) {
    if (!bases.length) throw new Error('No API address set');
    this.downMs = opts.downMs ?? 60_000;
    this.timeoutMs = opts.timeoutMs ?? 10_000;
    this.now = opts.now ?? Date.now;
    this.fetchFn = opts.fetchFn ?? ((url, init) => fetch(url, init));
  }

  /** The server to use now: the first one that has not failed recently. */
  current(): string {
    return this.order()[0]!;
  }

  private isUp(base: string): boolean {
    return (this.downUntil.get(base) ?? 0) <= this.now();
  }

  /** Working servers first, in the order given; then the failed ones, in case they are back. */
  private order(): string[] {
    return [...this.bases.filter((b) => this.isUp(b)), ...this.bases.filter((b) => !this.isUp(b))];
  }

  markDown(base: string) {
    this.downUntil.set(base, this.now() + this.downMs);
  }

  async fetch(path: string, init: RequestInit, opts: { retry: boolean; timeoutMs?: number }): Promise<Response> {
    const hosts = opts.retry ? this.order() : [this.current()];
    let lastError: unknown = new Error('No API server answered');
    for (const [i, base] of hosts.entries()) {
      const last = i === hosts.length - 1;
      const ctrl = new AbortController();
      // Only the wait for the first answer is timed: a streamed reply may go on longer.
      const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? this.timeoutMs);
      try {
        const res = await this.fetchFn(base + path, { ...init, signal: ctrl.signal });
        clearTimeout(timer);
        if (!HOST_DOWN.has(res.status)) {
          this.downUntil.delete(base);
          return res;
        }
        this.markDown(base);
        if (last) return res;
      } catch (e) {
        clearTimeout(timer);
        this.markDown(base);
        lastError = e;
        if (last) throw e;
      }
    }
    throw lastError;
  }
}
