import { afterEach, describe, expect, it, vi } from 'vitest';

const load = async (env: Record<string, string>): Promise<typeof import('../../../src/game/ui/online')> => {
  vi.resetModules();
  vi.unstubAllEnvs();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import('../../../src/game/ui/online');
};
const view = { name: 'Mark', outCode: undefined, missions: [{ id: 'm1', title: 'Laying Plans' }] };

afterEach(() => vi.unstubAllEnvs());

describe('the online switches', () => {
  it('with no address shows the card and nothing else', async () => {
    const o = await load({});
    expect(o.onlineOn()).toBe(false);
    expect(o.boardOn()).toBe(false);
    expect(o.viewOnline(view)).toContain('Coming in the next expansion');
    expect(o.viewOnline(view)).not.toContain('data-action');
  });

  it('with the address alone offers live rooms and keeps the board shut: the free plan', async () => {
    const o = await load({ VITE_ONLINE_API: 'https://rooms.example.workers.dev' });
    expect(o.onlineOn()).toBe(true);
    expect(o.boardOn()).toBe(false);
    const html = o.viewOnline(view);
    expect(html).toContain('A live room shows a first name to the players in it.');
    expect(html).toContain('data-action="online-join"');
    expect(html).toContain('<h4>The online board</h4><p class="muted">Coming in the next expansion.</p>');
    expect(html).not.toContain('online-board');
    expect(html).not.toContain('online-send');
    expect(html).not.toContain('a commander and a score');
  });

  it('with the board switch too offers the board', async () => {
    const o = await load({ VITE_ONLINE_API: 'https://rooms.example.workers.dev', VITE_ONLINE_BOARD: 'on' });
    expect(o.boardOn()).toBe(true);
    const html = o.viewOnline(view);
    expect(html).toContain('data-action="online-board"');
    expect(html).toContain('The online board shows a first name, a commander and a score.');
  });

  it('the board switch alone turns nothing on', async () => {
    const o = await load({ VITE_ONLINE_BOARD: 'on' });
    expect(o.onlineOn()).toBe(false);
    expect(o.boardOn()).toBe(false);
  });

  it('takes only an https address, or this machine while developing', async () => {
    expect((await load({ VITE_ONLINE_API: 'http://rooms.example.workers.dev' })).onlineOn()).toBe(false);
    expect((await load({ VITE_ONLINE_API: 'http://localhost:8787' })).onlineOn()).toBe(true);
  });
});
