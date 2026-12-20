// A small GitHub REST client. It never logs the token or the headers.
import type { BodyApi, Item } from './items.ts';

export interface GitHubApi extends BodyApi {
  getAll<T>(url: string): Promise<T[]>;
}

export function createGitHubApi(
  token: string,
  fetchFn: typeof fetch = fetch,
): GitHubApi {
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };

  async function request(
    url: string,
    method: string,
    body?: unknown,
  ): Promise<Response> {
    const r = await fetchFn(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!r.ok)
      throw new Error(`GitHub ${method} ${url} failed with status ${r.status}`);
    return r;
  }

  return {
    async getBody(item: Item) {
      const data = (await (await request(item.apiUrl, 'GET')).json()) as {
        body?: string | null;
        description?: string | null;
      };
      return (item.kind === 'milestone' ? data.description : data.body) ?? '';
    },
    async setBody(item: Item, body: string) {
      // A milestone keeps its text in the field description, not body.
      await request(
        item.apiUrl,
        item.kind === 'review' ? 'PUT' : 'PATCH',
        item.kind === 'milestone' ? { description: body } : { body },
      );
    },
    async getAll<T>(url: string) {
      const all: T[] = [];
      let next: string | null = url;
      while (next) {
        const r = await request(next, 'GET');
        all.push(...((await r.json()) as T[]));
        next =
          /<([^>]+)>;\s*rel="next"/.exec(r.headers.get('link') ?? '')?.[1] ??
          null;
      }
      return all;
    },
  };
}
