import { describe, expect, it } from 'vitest';
import { ApiHosts } from './api-hosts';

const AWS = 'https://api.aws.test';
const RENDER = 'https://api.render.test';

/** A fake network: each server either answers with a status, refuses, or never answers. */
function setup(state: Record<string, number | 'refuse' | 'hang'>, timeoutMs = 20) {
  let clock = 1_000;
  const calls: string[] = [];
  const hosts = new ApiHosts([AWS, RENDER], {
    downMs: 60_000,
    timeoutMs,
    now: () => clock,
    fetchFn: (url, init) => {
      calls.push(url);
      const s = state[new URL(url).origin]!;
      if (s === 'refuse') return Promise.reject(new TypeError('Failed to fetch'));
      if (s === 'hang')
        return new Promise((_, reject) => init.signal!.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))));
      return Promise.resolve(new Response(s === 204 ? null : '{}', { status: s }));
    },
  });
  return { hosts, calls, tick: (ms: number) => (clock += ms) };
}

describe('ApiHosts: AWS first, Render when AWS is unreachable', () => {
  it('uses AWS while it answers', async () => {
    const { hosts, calls } = setup({ [AWS]: 200, [RENDER]: 200 });
    expect((await hosts.fetch('/rack/x', {}, { retry: true })).status).toBe(200);
    expect(calls).toEqual([`${AWS}/rack/x`]);
    expect(hosts.current()).toBe(AWS);
  });

  it('moves a read to Render when AWS cannot be reached, and keeps using Render for a while', async () => {
    const { hosts, calls } = setup({ [AWS]: 'refuse', [RENDER]: 200 });
    expect((await hosts.fetch('/rack/x', {}, { retry: true })).status).toBe(200);
    expect(calls).toEqual([`${AWS}/rack/x`, `${RENDER}/rack/x`]);
    await hosts.fetch('/looks', {}, { retry: true });
    expect(calls.at(-1)).toBe(`${RENDER}/looks`);
    expect(hosts.current()).toBe(RENDER);
  });

  it('goes back to AWS after the wait', async () => {
    const { hosts, tick } = setup({ [AWS]: 'refuse', [RENDER]: 200 });
    await hosts.fetch('/looks', {}, { retry: true });
    tick(60_001);
    expect(hosts.current()).toBe(AWS);
  });

  it('moves on when AWS does not answer in time', async () => {
    const { hosts, calls } = setup({ [AWS]: 'hang', [RENDER]: 200 });
    expect((await hosts.fetch('/looks', {}, { retry: true })).status).toBe(200);
    expect(calls).toEqual([`${AWS}/looks`, `${RENDER}/looks`]);
  });

  it('treats 502, 503 and 504 from the proxy as down', async () => {
    for (const status of [502, 503, 504]) {
      const { hosts, calls } = setup({ [AWS]: status, [RENDER]: 200 });
      expect((await hosts.fetch('/looks', {}, { retry: true })).status).toBe(200);
      expect(calls).toHaveLength(2);
    }
  });

  it('does not move on for app answers such as 400, 401, 404 or 500', async () => {
    for (const status of [400, 401, 404, 500]) {
      const { hosts, calls } = setup({ [AWS]: status, [RENDER]: 200 });
      expect((await hosts.fetch('/looks', {}, { retry: true })).status).toBe(status);
      expect(calls).toHaveLength(1);
      expect(hosts.current()).toBe(AWS);
    }
  });

  it('never sends a change twice: it fails once, then the next tap goes to Render', async () => {
    const { hosts, calls } = setup({ [AWS]: 'refuse', [RENDER]: 201 });
    await expect(hosts.fetch('/garments', { method: 'POST' }, { retry: false })).rejects.toThrow();
    expect(calls).toEqual([`${AWS}/garments`]);
    expect((await hosts.fetch('/garments', { method: 'POST' }, { retry: false })).status).toBe(201);
    expect(calls.at(-1)).toBe(`${RENDER}/garments`);
  });

  it('when both are down, gives the last error so the app can say it is offline', async () => {
    const { hosts } = setup({ [AWS]: 'refuse', [RENDER]: 'refuse' });
    await expect(hosts.fetch('/looks', {}, { retry: true })).rejects.toThrow('Failed to fetch');
  });

  it('works with one server only', async () => {
    const one = new ApiHosts(['http://localhost:3000'], { fetchFn: async () => new Response('{}', { status: 200 }) });
    expect((await one.fetch('/looks', {}, { retry: true })).status).toBe(200);
  });
});
