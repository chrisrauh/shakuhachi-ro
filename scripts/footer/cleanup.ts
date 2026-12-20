// One-off cleanup of the tool footer in old posts.
// Run: node scripts/footer/cleanup.ts [--write]. Without --write it only lists what would change.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { createGitHubApi } from './api.ts';
import type { GitHubApi } from './api.ts';
import { stripToolFooter } from './footer.ts';
import { cleanItem } from './items.ts';
import type { Item } from './items.ts';

const REPO = 'chrisrauh/shakuhachi-ro';

export interface Listed {
  item: Item;
  body: string;
}

interface Post {
  url: string;
  html_url: string;
  body: string | null;
}
interface IssuePost extends Post {
  number: number;
  pull_request?: unknown;
}
interface MilestonePost {
  url: string;
  html_url: string;
  description: string | null;
}
interface ReviewPost {
  id: number;
  html_url: string;
  body: string | null;
}

/** Every issue, pull request, comment, review comment, review and milestone of the repository. */
export async function listRepoItems(
  api: GitHubApi,
  repo: string,
): Promise<Listed[]> {
  const base = `https://api.github.com/repos/${repo}`;
  const out: Listed[] = [];
  const pulls: { number: number; apiUrl: string }[] = [];

  for (const i of await api.getAll<IssuePost>(
    `${base}/issues?state=all&per_page=100`,
  )) {
    if (i.pull_request) {
      const apiUrl = `${base}/pulls/${i.number}`;
      pulls.push({ number: i.number, apiUrl });
      out.push({
        item: { kind: 'pull', apiUrl, htmlUrl: i.html_url },
        body: i.body ?? '',
      });
    } else {
      out.push({
        item: { kind: 'issue', apiUrl: i.url, htmlUrl: i.html_url },
        body: i.body ?? '',
      });
    }
  }
  for (const c of await api.getAll<Post>(
    `${base}/issues/comments?per_page=100`,
  )) {
    out.push({
      item: { kind: 'issue_comment', apiUrl: c.url, htmlUrl: c.html_url },
      body: c.body ?? '',
    });
  }
  for (const c of await api.getAll<Post>(
    `${base}/pulls/comments?per_page=100`,
  )) {
    out.push({
      item: { kind: 'review_comment', apiUrl: c.url, htmlUrl: c.html_url },
      body: c.body ?? '',
    });
  }
  for (const p of pulls) {
    for (const r of await api.getAll<ReviewPost>(
      `${base}/pulls/${p.number}/reviews?per_page=100`,
    )) {
      out.push({
        item: {
          kind: 'review',
          apiUrl: `${p.apiUrl}/reviews/${r.id}`,
          htmlUrl: r.html_url,
        },
        body: r.body ?? '',
      });
    }
  }
  for (const m of await api.getAll<MilestonePost>(
    `${base}/milestones?state=all&per_page=100`,
  )) {
    out.push({
      item: { kind: 'milestone', apiUrl: m.url, htmlUrl: m.html_url },
      body: m.description ?? '',
    });
  }
  return out;
}

/** Clean each listed item that has a footer. One failure does not stop the others. */
export async function runCleanup(
  api: GitHubApi,
  listed: Listed[],
  write: boolean,
  log: (line: string) => void,
): Promise<{ changed: Item[]; failed: { item: Item; error: string }[] }> {
  const changed: Item[] = [];
  const failed: { item: Item; error: string }[] = [];
  for (const { item, body } of listed) {
    if (stripToolFooter(body) === body) continue;
    try {
      const result = await cleanItem(api, item, write);
      if (result === 'clean') continue;
      changed.push(item);
      log(`${result} ${item.kind} ${item.htmlUrl}`);
    } catch (e) {
      failed.push({ item, error: e instanceof Error ? e.message : String(e) });
    }
  }
  return { changed, failed };
}

function getToken(): string {
  const env = process.env.GH_TOKEN;
  if (env) return env;
  return execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim();
}

async function main() {
  const write = process.argv.includes('--write');
  const api = createGitHubApi(getToken());
  const listed = await listRepoItems(api, REPO);
  console.log(
    `Read ${listed.length} items. ${write ? 'Writing.' : 'Dry run, nothing is written.'}`,
  );
  const { changed, failed } = await runCleanup(api, listed, write, console.log);
  for (const f of failed)
    console.log(`failed ${f.item.kind} ${f.item.htmlUrl}: ${f.error}`);
  console.log(
    `${write ? 'changed' : 'would change'} ${changed.length}, failed ${failed.length}`,
  );
  if (failed.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main();
