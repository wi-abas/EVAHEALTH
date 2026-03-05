import { describe, expect, it, vi } from 'vitest';

import { MemoryStorage } from '../storage/repository';
import { CloudSession, SESSION_KEY } from './session';

function okJson(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200 });
}

describe('CloudSession', () => {
  it('signs in anonymously once and reuses the token', async () => {
    const fetchMock = vi.fn(async () => okJson({ access_token: 'a1', refresh_token: 'r1', expires_in: 3600 }));
    const s = new CloudSession(new MemoryStorage(), 'https://x.supabase.co', 'anon', fetchMock as never, () => 0);
    expect(await s.accessToken()).toBe('a1');
    expect(await s.accessToken()).toBe('a1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toContain('/auth/v1/signup');
  });

  it('refreshes an expired token', async () => {
    const storage = new MemoryStorage();
    await storage.setItem(SESSION_KEY, JSON.stringify({ accessToken: 'old', refreshToken: 'r1', expiresAt: 10 }));
    const fetchMock = vi.fn(async () => okJson({ access_token: 'new', refresh_token: 'r2', expires_in: 3600 }));
    const s = new CloudSession(storage, 'https://x', 'anon', fetchMock as never, () => 1000);
    expect(await s.accessToken()).toBe('new');
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toContain('grant_type=refresh_token');
  });

  it('falls back to a new anonymous session when refresh fails', async () => {
    const storage = new MemoryStorage();
    await storage.setItem(SESSION_KEY, JSON.stringify({ accessToken: 'old', refreshToken: 'bad', expiresAt: 0 }));
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 400 }))
      .mockResolvedValueOnce(okJson({ access_token: 'fresh', refresh_token: 'r', expires_in: 60 }));
    const s = new CloudSession(storage, 'https://x', 'anon', fetchMock as never, () => 1_000_000);
    expect(await s.accessToken()).toBe('fresh');
  });

  it('signs out by removing the stored session', async () => {
    const storage = new MemoryStorage();
    await storage.setItem(SESSION_KEY, '{}');
    await new CloudSession(storage, 'https://x', 'anon').signOut();
    expect(storage.map.has(SESSION_KEY)).toBe(false);
  });
});
