# Claude Code Cloud — Environment Guide

Applies when running in the **Claude Code cloud** environment: claude.ai/code on the web, and sessions started from the Claude mobile or desktop app (they run in the same Linux container). On the maintainer's Mac, read [ENVIRONMENT-LOCAL.md](./ENVIRONMENT-LOCAL.md) instead — nothing in this file applies there.

`CLAUDE.md` and the skills are environment-neutral. Where they say "your environment guide", this is it.

## Identifying this environment

The platform is `linux`, and the system prompt contains an injected task block:

```
**chrisrauh/shakuhachi-ro**: Develop on branch `claude/study-guidelines-YxAzk`
```

The branch always starts with `claude/` but the suffix changes every session. Use it exactly as specified — never reuse or invent a branch name.

## At a glance

| Need                  | Cloud                                                                    |
| --------------------- | ------------------------------------------------------------------------ |
| Supabase, test login  | Environment variables — **there is no `.env`, and don't create one**     |
| GitHub reads          | `gh api repos/chrisrauh/shakuhachi-ro/...` (repository-scoped only)      |
| GitHub writes         | `gh api` (REST); bodies get a footer — see "Attribution"                 |
| Visual verification   | Playwright script driving `/opt/pw-browsers/chromium`, through the proxy |
| `npm run test:visual` | Cannot run — leave it for the local environment                          |
| Branch                | The injected `claude/...` branch, no worktree                            |

## Credentials

The environment sets `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `TEST_EMAIL` and `TEST_PASSWORD` as process environment variables. Vite reads `VITE_*` from the environment, so `npm run dev` reaches the real Supabase with no setup. Instructions elsewhere to `source .env`, symlink `.env` into a worktree, or copy `.env.example` do not apply here.

- Check that they are set by name only: `env | cut -d= -f1 | grep -E "VITE|TEST_"`. Printing values, or even a prefix of them, is blocked by the permission classifier.
- Scripts read them as `process.env.TEST_EMAIL` / `process.env.TEST_PASSWORD`. Never log them.

## GitHub

- **Use `gh api` (REST) for reads and writes.** The GitHub MCP tools (`mcp__github__*`) were retired from the cloud environment. GitHub GraphQL is refused, so `gh` commands that use it (`gh pr`, `gh issue`, `gh repo view`, `gh search`) fail. The token in `GH_TOKEN` is a placeholder; the proxy adds the real credentials. Translate the skills' `gh` commands:

  | Skill says                                     | Use                                                                                                                                                       |
  | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `gh issue list --search "label:focus,bug ..."` | `gh api "repos/chrisrauh/shakuhachi-ro/issues?state=open&labels=focus"` (once per label — `labels=a,b` is AND), then drop PRs and `type:idea` with `--jq` |
  | `gh issue view <n>`                            | `gh api repos/chrisrauh/shakuhachi-ro/issues/<n>`                                                                                                         |
  | `gh issue edit <n> --add-assignee @me`         | `gh api repos/chrisrauh/shakuhachi-ro/issues/<n>/assignees -f 'assignees[]=chrisrauh'`                                                                    |
  | `gh issue edit <n> --remove-assignee @me`      | `gh api -X DELETE repos/chrisrauh/shakuhachi-ro/issues/<n>/assignees -f 'assignees[]=chrisrauh'`                                                          |
  | `gh issue create`                              | `gh api repos/chrisrauh/shakuhachi-ro/issues -f title='...' -F body=@tmp/issue-body.md -f 'labels[]=...'`                                                 |
  | `gh issue close <n> --comment "..."`           | Comment (below), then `gh api -X PATCH repos/chrisrauh/shakuhachi-ro/issues/<n> -f state=closed -f state_reason=completed`                                |
  | Comment on an issue or PR                      | `gh api repos/chrisrauh/shakuhachi-ro/issues/<n>/comments -F body=@tmp/comment.md`                                                                        |
  | `gh pr create`                                 | `gh api repos/chrisrauh/shakuhachi-ro/pulls -f title='...' -f head=<branch> -f base=main -F body=@tmp/pr-body.md`                                         |
  | CI status of a commit                          | `gh api repos/chrisrauh/shakuhachi-ro/commits/<sha>/check-runs`                                                                                           |

  Write each body to a file in `tmp/` (gitignored) with the Write tool and pass it with `-F body=@<file>`. `-F` reads the file when the value starts with `@`. `search/issues` is rejected ("sessions are bound to their configured repositories").

- **Session ID for the claim comment:** `get_session` (claude-code-remote MCP server, no arguments) returns it as `ccr.id`, for example `session_01RR28q9yJqF3koFRKfqoeRD`. `$CLAUDE_CODE_REMOTE_SESSION_ID` holds the same ID with the prefix `cse_` in place of `session_`. Use the `session_` form: it is the one the session tools take. `$CLAUDE_CODE_SESSION_ID` is a different ID, local to the container.

- **Pushing to `main` is blocked** — returns HTTP 403. Only `claude/`-prefixed branches are writable.

## Visual verification

chrome-devtools-mcp cannot start Chrome here (no Chrome install, and it runs as root). Drive the pre-installed Chromium with a short Playwright script, kept in your scratchpad, not the repo:

```js
import { chromium } from '/home/user/shakuhachi-ro/node_modules/playwright/index.mjs';

const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium',
  // Proxy HTTPS only: the agent proxy accepts CONNECT tunnels and nothing else,
  // so plain-HTTP localhost must go direct
  args: [
    '--proxy-server=https=' + process.env.HTTPS_PROXY.replace('http://', ''),
  ],
});
const page = await browser.newPage({
  viewport: { width: 1280, height: 800 },
  colorScheme: 'dark',
  ignoreHTTPSErrors: true, // the proxy re-signs TLS with its own CA
});
await page.goto('http://localhost:3001/score/test', {
  waitUntil: 'networkidle',
});
await page.screenshot({ path: '<scratchpad>/detail-dark.png', fullPage: true });
await browser.close();
```

Without the proxy flag, every client-side Supabase call fails with `TypeError: Failed to fetch` and the page shows its error state. Server-rendered content still appears, so the page can look half right. With `proxy: { server }` instead of the flag, Chromium also routes `localhost` through the proxy, which rejects it. A few `ERR_TOO_MANY_RETRIES` console errors remain: hosts the network policy blocks. The one that matters is Google Fonts: see "Fonts" below.

- **Fonts:** the network policy blocks Google Fonts, so the notation is not drawn in Noto Sans JP. Chromium uses a system font instead (WenQuanYi Zen Hei), with no error on the page. Layout and colour checks still work, but anything that depends on where a glyph's ink is, such as how a mark or a line sits against a note, measures the wrong font (#507). For those checks, serve the fonts from npm. The registry is not blocked. Download the package once, into your scratchpad:

  ```bash
  npm pack @fontsource/noto-sans-jp@5.1.0
  ```

  Unpack it (`tar xzf fontsource-noto-sans-jp-5.1.0.tgz`), then answer the Google Fonts request with its CSS before `page.goto`:

  ```js
  import { readFileSync } from 'node:fs';

  const PKG = '<scratchpad>/package'; // the unpacked npm package
  // 400 for notes, 500 for octave and meri/kari marks
  const css = ['400', '500']
    .map((w) => readFileSync(`${PKG}/${w}.css`, 'utf8'))
    .join('\n')
    .replaceAll('./files/', 'http://localhost:3001/__font/');
  await page.route(/fonts\.googleapis\.com/, (r) =>
    r.fulfill({ contentType: 'text/css', body: css }),
  );
  await page.route(/\/__font\//, (r) =>
    r.fulfill({
      contentType: 'font/woff2',
      body: readFileSync(
        `${PKG}/files/${r.request().url().split('/__font/')[1]}`,
      ),
    }),
  );
  ```

  The `/__font/` URLs never reach the dev server: the route answers them. The serif notation font works the same way, from `@fontsource/noto-serif-jp`. To check that a weight loaded, evaluate `(await document.fonts.load('500 12px "Noto Sans JP"', '乙')).length > 0` in the page. `document.fonts.check` alone returns false for a weight that no text has used yet. On the deploy preview, register these two routes after the `'**/*'` route below: Playwright tries the last route registered first.

- **Light and dark:** set `colorScheme` per page. View the PNGs with the Read tool.
- **Logged-out layout of owner-only pages:** the edit page redirects logged-out visitors to the score page on the client. To keep it in place, answer that navigation with an empty response: `await page.route('http://localhost:3001/score/test', (r) => r.fulfill({ status: 204 }))`. Aborting the request instead leaves an error page.
- **Signed in, on the PR's deploy preview** (`https://deploy-preview-<n>--shakuhachi-ro.netlify.app`, from Netlify's comment on the PR): signing in works there, so owner-only flows such as saving from the editor can be tested end to end. Loading a remote site through the proxy, Chromium fails many requests with `ERR_TOO_MANY_RETRIES`. Let Playwright fetch every request instead, with retries:

  ```js
  const browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium',
    proxy: { server: process.env.HTTPS_PROXY }, // no localhost here
  });
  const page = await browser.newPage({ ignoreHTTPSErrors: true });
  await page.route('**/*', async (route) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(route.request().url())) {
      return route.abort(); // blocked by the network policy
    }
    for (let attempt = 1; ; attempt++) {
      try {
        return await route.fulfill({ response: await route.fetch() });
      } catch (error) {
        if (attempt === 4) throw error;
      }
    }
  });
  ```

  Before `browser.close()`, call `await page.unrouteAll({ behavior: 'ignoreErrors' })`, or requests still in flight crash the script. Sign in on `/login` (`#auth-email`, `#auth-password`, `#auth-submit`) with `TEST_EMAIL` and `TEST_PASSWORD`. Put back anything you change on the shared test scores.

- **Before/after:** capture "before" by running the same script with your changes stashed (`git stash`, then `git stash pop`), against the same running dev server. Check the "before" images actually loaded — a failed fetch makes the comparison meaningless.

## Visual regression suite

**`npm run test:visual` cannot run.** The baselines are macOS-only (`*-darwin.png`) and the Playwright-pinned browser build is not installed. Say so in the PR test plan and leave it for the local environment.

## Stop hook

A stop hook runs whenever you end a turn. It blocks if there are uncommitted changes, untracked files or unpushed commits, and asks you to commit and push.

- This can fire while `/dev-workflow` is waiting at its review gate. Pushing to the `claude/...` branch does not open a PR, so commit, push, and tell the user it happened before their review — a follow-up commit can still change anything.
- Work you are told to hold back (e.g. "commit it after #312 merges") cannot sit in the working tree. Save it with `git diff > <scratchpad>/name.patch`, restore the tree, and `git apply` it later. The scratchpad is outside the repo, so the hook ignores it.

## Attribution

**Commits stay free of Claude attribution.** The cloud environment adds it on its own. Each source has a fix:

| Source                                                                                                                         | What handles it                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| The system prompt asks for `Co-Authored-By` and a session link                                                                 | The `attribution` setting in `.claude/settings.json` turns those instructions off, and `CLAUDE.md` forbids them |
| The container commits as `Claude <noreply@anthropic.com>`, so GitHub's squash merge adds `Co-authored-by: Claude` (#451, #455) | Environment variables of the cloud environment set the session owner's identity (below)                         |
| The container signs each commit with a platform key that GitHub does not know, so GitHub shows it as "Unverified"              | An environment variable turns off commit signing (below)                                                        |
| Any of the above that gets into a PR's commits anyway                                                                          | CI's "No Claude attribution" step fails the required `test` check, so the PR cannot merge                       |

A session that starts in a parent folder (one with more than one repository) does not read `.claude/settings.json`. `CLAUDE.md` still loads, so its rule applies.

**Bodies posted to GitHub get a footer, and a workflow removes it.** The cloud appends `_Generated by [Claude Code](https://claude.ai/code)_` to every body a session sends with `gh api`: PR and issue descriptions and comments, on create and on edit. A session cannot remove it: an edit adds it again (tested on #528). The workflow `.github/workflows/strip-tool-footer.yml` removes the footer and the `---` line above it some seconds after each post to an issue, PR, comment, review or milestone (#541). The code and its tests are in `scripts/footer/`, copied from `chrisrauh/rhetorica-game`.

- Do not add the footer yourself, and do not try to remove it from the session.
- The footer is visible for some seconds after each post, and email notifications keep it.
- For PRs, the workflow uses the `pull_request` event. GitHub blocks `pull_request_target` in public repositories by default (#543). Thus, the workflow does not clean a PR from a fork.
- To remove the footer from old posts, run `node scripts/footer/cleanup.ts` (a dry run), then add `--write`. Run it from the local terminal only. In a cloud session, the proxy adds the footer again to each edit that the script makes (#543).
- Sessions on the local terminal do not get the footer.

### Git identity and signing

During a session, the platform writes `/root/.gitconfig` with the identity `Claude <noreply@anthropic.com>` and signing with its own key. A setup script with `git config --global` cannot change this. Environment variables come before that file. Set these in each cloud environment that you use (claude.ai, the environment's settings), with your own name and email:

```
GIT_AUTHOR_NAME=Your Name
GIT_AUTHOR_EMAIL=you@example.com
GIT_COMMITTER_NAME=Your Name
GIT_COMMITTER_EMAIL=you@example.com
GIT_CONFIG_PARAMETERS="'commit.gpgsign=false'"
```

- Type the double quotes around `GIT_CONFIG_PARAMETERS`. The settings page removes a pair of quotes around the whole value, and git needs the single quotes that stay. With no quotes, each git command fails with `bogus format in GIT_CONFIG_PARAMETERS`.
- Commits are then unsigned, so GitHub shows them as "Unverified". A commit signed with the platform key also shows "Unverified".
- A session reads the variables when it starts, and again when its machine restarts or is rebuilt.
- To check: `git var GIT_AUTHOR_IDENT` shows the identity, and `git config --show-origin commit.gpgsign` shows `command line:	false`.

## Workflow differences from the skills

- **Branch** (`/dev-workflow` Phase 1, `/agent-workflow` Phase 2): use the branch from the injected task, not `feature/<name>`, and no worktree. Create it from current `main`: `git fetch --prune origin`, then `git checkout -B <branch-from-task> origin/main`. `--prune` removes the local copy of a remote branch that GitHub deleted after its merge. Without it, a stale `origin/<branch-from-task>` makes the branch look like it still holds merged commits, and the push looks like it needs force. It does not. Fetch all of `origin`: with a branch name, `--prune` prunes only that branch.
- **Push + PR**: push (`git push -u origin <branch-from-task>`), then create the PR with `gh api` (see "GitHub" above). Its body gets the footer (see "Attribution" above).
- **Cleanup** (`/dev-workflow` Phase 4, `/agent-workflow`): run only `git checkout main` and `git pull`; skip both delete steps. The GitHub proxy drops `git push origin --delete` ("remote end hung up"), and the local branch is reset by the next task's `git checkout -B` anyway. GitHub deletes the remote branch itself on merge (the repository's "Automatically delete head branches" setting).
- **After a merge**: the next piece of work restarts the same branch name from `origin/main`; never stack new commits on merged history.
- **Images in PRs**: visual PRs need before/after images — see Phase 3 in `/dev-workflow` for the commit-and-link method. Capture them with the Playwright script above.
