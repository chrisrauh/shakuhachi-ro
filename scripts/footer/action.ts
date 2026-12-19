// The entry point of the GitHub Action that removes the tool footer.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createGitHubApi } from './api.ts';
import { cleanItem, itemFromEvent } from './items.ts';
import type { BodyApi, CleanResult } from './items.ts';

/** Clean the item of one event. Always writes. Logs the URL of the item. */
export async function runAction(
  eventName: string,
  payload: unknown,
  api: BodyApi,
  log: (line: string) => void,
): Promise<CleanResult | 'ignored'> {
  const item = itemFromEvent(eventName, payload);
  if (!item) {
    log(`No item for event ${eventName}. Ignored.`);
    return 'ignored';
  }
  const result = await cleanItem(api, item, true);
  log(
    result === 'changed'
      ? `Removed the footer: ${item.htmlUrl}`
      : `No footer to remove: ${item.htmlUrl}`,
  );
  return result;
}

async function main(): Promise<void> {
  const eventName = process.env.GITHUB_EVENT_NAME;
  const eventPath = process.env.GITHUB_EVENT_PATH;
  const token = process.env.GITHUB_TOKEN;
  if (!eventName)
    throw new Error('Missing environment variable GITHUB_EVENT_NAME');
  if (!eventPath)
    throw new Error('Missing environment variable GITHUB_EVENT_PATH');
  if (!token) throw new Error('Missing environment variable GITHUB_TOKEN');
  const payload = JSON.parse(readFileSync(eventPath, 'utf8'));
  await runAction(eventName, payload, createGitHubApi(token), console.log);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
