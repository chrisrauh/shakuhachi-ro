import { describe, expect, it } from 'vitest';
import { createGitHubApi } from './api.ts';
import type { Item } from './items.ts';

interface Call {
  url: string;
  init: RequestInit;
}
function fake(responses: { status?: number; body: unknown; link?: string }[]) {
  const calls: Call[] = [];
  const fetchFn = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const r = responses[calls.length - 1];
    const headers: Record<string, string> = r.link ? { link: r.link } : {};
    return new Response(JSON.stringify(r.body), {
      status: r.status ?? 200,
      headers,
    });
  }) as unknown as typeof fetch;
  return { calls, fetchFn };
}
const item = (kind: Item['kind']): Item => ({
  kind,
  apiUrl: 'https://api.github.com/x/1',
  htmlUrl: 'https://github.com/x/1',
});

describe('createGitHubApi', () => {
  it('getBody reads body and gives empty string for null', async () => {
    const { fetchFn } = fake([{ body: { body: null } }]);
    expect(await createGitHubApi('t', fetchFn).getBody(item('issue'))).toBe('');
  });

  it('setBody uses PATCH for an issue and PUT for a review', async () => {
    const { calls, fetchFn } = fake([{ body: {} }, { body: {} }]);
    const api = createGitHubApi('t', fetchFn);
    await api.setBody(item('issue'), 'a');
    await api.setBody(item('review'), 'b');
    expect(calls[0].init.method).toBe('PATCH');
    expect(JSON.parse(calls[0].init.body as string)).toEqual({ body: 'a' });
    expect(calls[1].init.method).toBe('PUT');
    expect(JSON.parse(calls[1].init.body as string)).toEqual({ body: 'b' });
  });

  it('reads and writes the description of a milestone', async () => {
    const { calls, fetchFn } = fake([
      { body: { body: 'no', description: 'd' } },
      { body: {} },
    ]);
    const api = createGitHubApi('t', fetchFn);
    expect(await api.getBody(item('milestone'))).toBe('d');
    await api.setBody(item('milestone'), 'e');
    expect(calls[1].init.method).toBe('PATCH');
    expect(JSON.parse(calls[1].init.body as string)).toEqual({
      description: 'e',
    });
  });

  it('sends the token and the API headers', async () => {
    const { calls, fetchFn } = fake([{ body: { body: 'x' } }]);
    await createGitHubApi('t', fetchFn).getBody(item('pull'));
    const h = calls[0].init.headers as Record<string, string>;
    expect(h.Authorization).toBe('Bearer t');
    expect(h.Accept).toBe('application/vnd.github+json');
    expect(h['X-GitHub-Api-Version']).toBe('2022-11-28');
  });

  it('throws with status and URL on an error, without the token', async () => {
    const { fetchFn } = fake([{ status: 403, body: { message: 'no' } }]);
    const err = await createGitHubApi('secret-token', fetchFn)
      .getBody(item('issue'))
      .catch((e) => e as Error);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toContain('403');
    expect((err as Error).message).toContain('https://api.github.com/x/1');
    expect((err as Error).message).not.toContain('secret-token');
  });

  it('getAll follows the next link', async () => {
    const { calls, fetchFn } = fake([
      {
        body: [1, 2],
        link: '<https://api.github.com/l?page=2>; rel="next", <https://api.github.com/l?page=3>; rel="last"',
      },
      { body: [3] },
    ]);
    expect(
      await createGitHubApi('t', fetchFn).getAll<number>(
        'https://api.github.com/l',
      ),
    ).toEqual([1, 2, 3]);
    expect(calls[1].url).toBe('https://api.github.com/l?page=2');
  });
});
