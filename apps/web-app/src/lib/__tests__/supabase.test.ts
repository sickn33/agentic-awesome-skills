// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('public community counts', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('VITE_SUPABASE_URL', 'https://feed.example.invalid/project');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'public-fixture');
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('only reads public columns without forwarding browser credentials or the catalog URL', async () => {
    const { readCommunityCounts } = await import('../supabase');
    const rows = [{ skill_id: 'sample', star_count: 7 }];
    const { signal } = new AbortController();
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(rows));
    await expect(readCommunityCounts(signal)).resolves.toEqual(rows);
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(String(url)).toBe('https://feed.example.invalid/project/rest/v1/skill_stars?select=skill_id%2Cstar_count');
    expect(options).toEqual({
      method: 'GET', signal, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
      headers: { apikey: 'public-fixture', Authorization: 'Bearer public-fixture', 'Accept-Profile': 'public' },
    });
  });

  it('rejects a failed response without treating the response body as a count', async () => {
    const { readCommunityCounts } = await import('../supabase');
    vi.mocked(fetch).mockResolvedValueOnce(Response.json([{ skill_id: 'sample', star_count: 7 }], { status: 503 }));
    await expect(readCommunityCounts(new AbortController().signal)).rejects.toThrow('Community counts unavailable');
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
