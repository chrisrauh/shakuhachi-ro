// The items that can have a tool footer, and the step that cleans one.
import { stripToolFooter } from './footer.ts';

export type ItemKind =
  | 'issue'
  | 'pull'
  | 'issue_comment'
  | 'review_comment'
  | 'review'
  | 'milestone';
export interface Item {
  kind: ItemKind;
  apiUrl: string;
  htmlUrl: string;
}
export interface BodyApi {
  getBody(item: Item): Promise<string>;
  setBody(item: Item, body: string): Promise<void>;
}
export type CleanResult = 'clean' | 'changed' | 'would-change';

/** The item that an event is about, or null for an event that has none. */
export function itemFromEvent(eventName: string, payload: any): Item | null {
  switch (eventName) {
    case 'issues':
      return {
        kind: 'issue',
        apiUrl: payload.issue.url,
        htmlUrl: payload.issue.html_url,
      };
    case 'pull_request_target':
      return {
        kind: 'pull',
        apiUrl: payload.pull_request.url,
        htmlUrl: payload.pull_request.html_url,
      };
    case 'issue_comment':
      return {
        kind: 'issue_comment',
        apiUrl: payload.comment.url,
        htmlUrl: payload.comment.html_url,
      };
    case 'pull_request_review_comment':
      return {
        kind: 'review_comment',
        apiUrl: payload.comment.url,
        htmlUrl: payload.comment.html_url,
      };
    case 'pull_request_review':
      return {
        kind: 'review',
        apiUrl: `${payload.pull_request.url}/reviews/${payload.review.id}`,
        htmlUrl: payload.review.html_url,
      };
    case 'milestone':
      return {
        kind: 'milestone',
        apiUrl: payload.milestone.url,
        htmlUrl: payload.milestone.html_url,
      };
    default:
      return null;
  }
}

/** Read the body again, remove the footer, and write only if the text changed and write is true. */
export async function cleanItem(
  api: BodyApi,
  item: Item,
  write: boolean,
): Promise<CleanResult> {
  const body = await api.getBody(item);
  const stripped = stripToolFooter(body);
  if (stripped === body) return 'clean';
  if (!write) return 'would-change';
  await api.setBody(item, stripped);
  return 'changed';
}
