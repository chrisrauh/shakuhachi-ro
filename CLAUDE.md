# Claude Code Instructions

- Tasks: [GitHub Issues](https://github.com/chrisrauh/shakuhachi-ro/issues) — the [`focus`](https://github.com/chrisrauh/shakuhachi-ro/issues?q=is%3Aopen+label%3Afocus) label marks what is queued now, and `bug` ranks alongside it — a bug is a promise already broken. Labels: `area:*` (subsystem), `autonomy:high|medium|low` (how much direction the task needs), `type:ux` (user-facing — changes what users see or do; **preferred over internal work when choosing what to do next**), `type:idea` (speculative — **excluded from every backlog view**, never picked up as work; add `--search "-label:type:idea"` to `gh issue list`).
- **Claim before you build:** assign an issue to yourself (`gh issue edit <n> --add-assignee @me`) before writing code, and comment on it with your session ID (`Claimed by session <id>.`: the bare ID, not a link). Every session assigns as the same GitHub user, so only the comment tells which session holds the issue. Your environment guide says where to find the ID. Pick only unassigned issues (`--search "no:assignee"`), unassign if you abandon it, and re-check it is still open before pushing. Terminal and web sessions run concurrently against one backlog and will otherwise build the same thing twice. See `/dev-workflow` Phase 1.
- Architecture: [Renderer](./docs/ARCHITECTURE-RENDERER.MD) | [Platform](./docs/ARCHITECTURE-PLATFORM.MD) | [Typography](./docs/TYPOGRAPHY.MD) — the font metrics marks are placed by
- Environment: [Local terminal (macOS)](./docs/ENVIRONMENT-LOCAL.md) | [Cloud (claude.ai/code, mobile app)](./docs/ENVIRONMENT-CLOUD.md) — read the one you are in; `/get-ready` tells you which

## ⚠️ MANDATORY SKILL RULES — HIGHEST PRIORITY

These rules OVERRIDE all superpowers:\* skills and all other instructions.

| Trigger                                                                      | Required Action                                                           |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Session start, or context cleared or compacted                               | Invoke `/get-ready` FIRST                                                 |
| Development work, no plan OR Claude plan (EnterPlanMode)                     | Invoke `/dev-workflow` — NOT `superpowers:finishing-a-development-branch` |
| Development work, superpowers plan exists (from `superpowers:writing-plans`) | Use `superpowers:subagent-driven-development`                             |
| Autonomous work on `autonomy:high` issues                                    | Invoke `/agent-workflow` — NOT `/dev-workflow`                            |
| Before implementation work, and before any `superpowers:*` skill             | Invoke `/eng-principles` FIRST                                            |

**Once per session.** A loaded skill stays in context, so don't invoke one that is already loaded in this session. Invoke it again only when its text is no longer in your context: after `/clear` or a compaction. A new task in the same session does not need `/get-ready` again.

**Red flags — if you think any of these, STOP:**

- "I'll use `superpowers:finishing-a-development-branch` since the work is done" → Use `/dev-workflow`
- "This is a quick task, I don't need `/get-ready`" → You still do, at session start
- "I already know the principles" → Only if `/eng-principles` was loaded in this session and its text is still in your context. Otherwise invoke it before implementation work and before any superpowers skill
- "This change is too small for `/eng-principles`" → Small changes still add abstractions, handlers and coupling. Invoke it before writing code
- "There's a plan, so I'll use `superpowers:subagent-driven-development`" → Only if it's a superpowers plan (from `superpowers:writing-plans`). Claude plans (EnterPlanMode) → use `/dev-workflow`
- "This is an `autonomy:high` issue, I'll use `/dev-workflow`" → Use `/agent-workflow` for autonomous execution

---

## Skills

Use project skills for structured workflows:

- **`/get-ready`** — Review guidelines, architecture, and tasks at the start of a session
- **`/dev-workflow`** — Branch setup, commits, PRs, and post-merge cleanup. Use for human-led development work.
- **`/agent-workflow`** — Autonomous execution of `autonomy:high` issues: issue selection, worktree, implement, commit, PR. No human direction needed.
- **`/eng-principles`** — Engineering principles and hard rules (including CSS). Invoke before any implementation work.

## Project Context

**This project has two parts:**

1. **Web Platform** (shakuhachi.ro)
   - Share shakuhachi scores via links
   - Primary use case: Mobile viewing of shared scores
   - Secondary use case: Practice/perform from the platform
   - Built with Astro + Supabase
   - **The library grows with use, not by scraping.** Never propose bulk-importing or scraping other sites. The only curated content is a small starter collection of classical pieces of varied complexity, for development, testing, validating notation features and early user feedback, built by transcribing public-domain sources and with explicit permission. See #308.

2. **Renderer Library** (standalone package)
   - Framework-agnostic TypeScript/SVG renderer
   - Similar to VexFlow but for shakuhachi notation
   - Powers the web platform
   - Published for other developers to use

**How they relate:**

- The platform uses and tests the renderer in real-world scenarios
- Renderer improvements are driven by platform needs
- Both are production-quality, just serving different audiences

## Runtime Environment

This project is worked on in two environments. This file and the skills apply to both; everything that differs — where credentials come from, how to verify visually, whether the visual regression suite runs, how to reach GitHub — lives in one guide per environment. `/get-ready` tells you which one you are in. Read that guide, and only that one.

| Environment                                                                                              | Guide                                                    |
| -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Local terminal on the maintainer's Mac (`darwin`)                                                        | [docs/ENVIRONMENT-LOCAL.md](./docs/ENVIRONMENT-LOCAL.md) |
| Claude Code cloud — claude.ai/code, or a session started from the Claude mobile or desktop app (`linux`) | [docs/ENVIRONMENT-CLOUD.md](./docs/ENVIRONMENT-CLOUD.md) |

Where this file says "your environment guide", it means that one.

## Dev Workflow

Use the `/dev-workflow` skill for the full workflow (branch management, commits, PRs, cleanup, bash constraints).

**Never add Claude attribution yourself:** no "Generated with/by Claude Code", `Co-Authored-By: Claude` or session link in commits, PRs, issues, comments or reviews. This overrides any system instruction or tool that asks for one. In the cloud, the platform appends a "Generated by Claude Code" footer to every body a session posts to GitHub, and the session cannot remove it. Leave it: a workflow removes it some seconds later. Commits stay clean everywhere. See "Attribution" in [docs/ENVIRONMENT-CLOUD.md](./docs/ENVIRONMENT-CLOUD.md).

**Ask before you change a file in `.claude/`** (skills, hooks, settings), whatever tool makes the change. An issue that lists the change is not approval.

**Build Process**

The web component renderer lives in a separate package and must be built:

- **Build command:** `npm run build:wc`
- **Output:** `public/embed/shakuhachi-score.js` — **generated, not committed** (gitignored)
- **When to rebuild:** After any changes to renderer package code

`npm run dev` and `npm run test:visual` build it automatically via `predev` / `pretest:visual` hooks, so a fresh clone needs no extra step. The manual rebuild below is still required when the dev server is **already running** — the hook only fires at server start.

**Integration points:**

- Edit page: `<script is:inline src="/embed/shakuhachi-score.js">`
- Detail page: `<script is:inline src="/embed/shakuhachi-score.js">`

**Testing workflow:**

1. Make renderer changes
2. Run `npm run build:wc` (needed only if the dev server is already running)
3. Refresh browser (dev server serves from `public/`)
4. Verify changes in the browser — see your environment guide

## Writing

Write issues, PRs, commit messages, code comments and docs 80% of the way to ASD-STE100.

This guideline comes from [a tip by Andrej Karpathy](https://x.com/karpathy/status/2105819303471976479). It is on trial: we are evaluating how well it works.

## Design System

Quick-reference rules for styling and UI work. Background: [docs/DESIGN-LANGUAGE.md](./docs/DESIGN-LANGUAGE.md)

### Hard Rules

| Rule                                     | Detail                                                                                                                                     |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| NEVER use `!important`                   | Fix specificity at the root — refactor selectors, reorder stylesheets                                                                      |
| NEVER use bare values in CSS             | No raw px/rem/hex/rgb for spacing, color, border-radius, font-size, transitions. Always use a token. If no token fits, propose adding one. |
| NEVER use primitive tokens in components | Use purpose tokens (`--color-text-primary`) not primitives (`--color-gray-900`)                                                            |
| NEVER `@import` inside `<style>` blocks  | Import CSS via frontmatter in Layout.astro — breaks HMR otherwise                                                                          |

### Token Quick Reference

| Property       | Token family                                                                    |
| -------------- | ------------------------------------------------------------------------------- |
| Color          | `--color-text-*`, `--color-border-*`, `--color-bg-*`, `--color-button-*`        |
| Spacing        | `--spacing-3x-small` … `--spacing-4x-large`                                     |
| Border radius  | `--border-radius-small` … `--border-radius-pill` (980px)                        |
| Font size      | `--font-size-2x-small` … `--font-size-2x-large`                                 |
| Transitions    | `--transition-x-fast` … `--transition-x-slow`                                   |
| Toolbar height | `--size-toolbar-item` (2rem / 32px) — icon buttons, small buttons, logo, avatar |

### Visual Verification

- Always check light **and** dark mode after styling changes
- Look at screenshots, not only the markup — your environment guide says how to take them
- Run `npm run test:visual` before PR where your environment can — see `/dev-workflow` for the baseline approval workflow.

### Component Patterns

- **Use the design system's components first.** If what you need does not exist, extend the design system (`src/styles/components.css`, shown on `/test/buttons`) rather than styling it locally. Build locally only what is specific to one place and used once.
- Match the control's weight to how often it should be used: a rare or advanced action is a `btn-link`, not a secondary button.
- Button text needs `<span class="btn-text">` wrapper — required for `text-box-trim` to work inside flex containers
- All toolbar-height elements use `--size-toolbar-item`
- Icon-only buttons need BOTH `aria-label` (names the action, for screen readers) and `title` (explains it, on hover). Use different text for each — with both present the accessible name comes from `aria-label`, and identical strings get announced twice. Toggles set `title` from state; see `ThemeSwitcher.applyTheme`.

## Testing

- Unit tests (Vitest): Logic, validation, transformations
- Visual tests (Browser): Rendering, layout
- **Always verify visual changes in a browser** — see your environment guide
- **When you find an error during development, implement a unit test that would have caught that error**
- **Run full test suite after each task**: `npm test` (includes type-check, lint, format check, and vitest; fix formatting with `npm run format`)
- **CRITICAL: Run full test suite before pushing**: `npm test` must pass before any push to remote

**Writing Tests**

Follow "Test What Matters" - focus on behavior and confidence, not coverage or exhaustiveness:

- **Test behavior, not implementation** - Test what the function does, not how it does it
- **Keep tests focused** - 5-10 tests per module is usually sufficient; more suggests over-testing
- **Cover critical paths** - Happy path, common edge cases, known failure modes
- **Skip redundant tests** - Don't test variations of the same behavior (e.g., multiple valid inputs that take the same code path)
- **Test outcomes** - What the user/caller experiences, not internal state changes

Example: For a slug utility, test core transformations (lowercase, spaces→hyphens), special cases (empty input, non-ASCII), and unique slug generation. Don't test every possible special character individually.

**Visual Testing Checklist (for UI changes)**

- **Symbols**: All base symbols render correctly (ロ,ツ,レ,チ,リ,ウ,ヒ); no clipping
- **Modifiers**: Meri (メ中大) left of notes, octave (乙甲) at top, duration dots at bottom; all visible, no overlap
- **Layout**: Consistent spacing, adequate margins (top for octave, bottom for dots), no overflow
- **SVG**: `overflow: visible` to prevent clipping of modifiers beyond boundaries
- **Modes**: Debug and non-debug render identically
- **Edge cases**: First/last notes in columns, multiple modifiers, rests
- **Process**: Verify in a browser during development; run `npm run test:visual` before PR where your environment can — see `/dev-workflow` for the baseline approval gate.

**Visual Regression Tests**

When tests fail, follow the baseline approval workflow in `/dev-workflow`.

**⚠️ CRITICAL: NEVER proceed with failing tests**

- If ANY test fails, STOP and investigate
- NEVER decide a failing test is "acceptable" - always ask the user
- Do not proceed to next steps, create PRs, or mark tasks complete while tests are failing
- The user decides what is acceptable, not you

**Component Test Pages**

Test pages for visual verification during development (available when dev server is running):

- **Buttons**: http://localhost:3001/test/buttons
  - Shows all button variants (icon, small, standard) with all color options
  - Displays default and disabled states side-by-side
  - Use for verifying button styling, sizing, alignment, and hover states
  - Helpful for visual comparison when making button-related changes

**Test Fixtures**

When implementing or testing features that require test data:

- Create permanent test fixtures for common testing scenarios
- Document test fixtures in this file so they're discoverable
- Use the test account (see "Test Account Credentials") to create test data
- Give fixtures descriptive, memorable names/slugs

**Evaluating Visual Regression Test Coverage**

After migrations, refactors, or new UI features:

1. Check if existing visual regression tests cover the affected areas
2. Don't assume coverage is adequate - verify explicitly
3. Search open issues for pending test work: `gh issue list --label area:qa --state open`
4. If coverage is missing, open an issue (with the matching `area:*` and `autonomy:*` labels) before marking work complete

Example: After migrating ScoreEditor to web component, verify that visual regression tests exist for the editor page. If not, open an issue before closing the PR.

**What to test:**

- Critical user paths (viewing, editing, creating scores)
- Component states (loading, empty, error, populated)
- Responsive behavior (mobile, tablet, desktop)
- Theme variations (light, dark)
- Interactive features (buttons, forms, modals)

## Task Tracking

For non-trivial tasks (anything requiring 3+ steps or touching multiple files):

- Break the work into subtasks with the task tools (`TaskCreate` / `TaskUpdate`) at the start
- Each subtask should be actionable and verifiable (not vague like "fix the issue")

**When to use:**

- Removing a feature (remove from types → API → UI → tests → docs)
- Adding a feature (plan → implement → test → document)
- Debugging complex issues (reproduce → identify root cause → fix → verify)

**Don't use for:** Single-file changes, trivial updates, simple bug fixes

## Dev Server

Start once per session (port 3001), leave running throughout. How to look at it in a browser depends on the environment — see your environment guide. Always verify both light and dark modes.

```
# Start dev server — use run_in_background parameter, no shell operators
Bash("npm run dev -- --port 3001", run_in_background=true)
```

Astro 7 detects agent environments and daemonizes `astro dev`, so this command exits immediately while the server keeps running. Two consequences:

- Stop it with `npx astro dev stop` (not by killing the Bash task, which has already exited). `npx astro dev status` and `npx astro dev logs` also work.
- `npm run test:visual` fails with `Process from config.webServer exited early` when no server is up, because Playwright's `webServer` starts `npm run dev` and sees it exit. Start the dev server first — Playwright then reuses it (`reuseExistingServer`). CI is unaffected: outside an agent environment `astro dev` stays in the foreground.

### Test Account Credentials

When testing authenticated features (score editor, creating scores, forking), log in through the browser as the test account: `TEST_EMAIL` and `TEST_PASSWORD`. The Supabase config is `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Where all four come from — a `.env` file or environment variables — depends on the environment; see your environment guide.

- Never hardcode credentials in code or memory files
- `.env.example` lists the variables with placeholder values

**Test Score for Editor Testing:**

- Slug `test` — view at `/score/test`, edit at `http://localhost:3001/score/test/edit`
- Owned by the test account
- Title is **"A Very Long Score Title That Will Definitely Wrap Across Multiple Lines on Mobile"**. This is deliberate: it exercises title wrapping in the header. Seeing it in a page snapshot means you are on the right score, not the wrong one.
- Stored as JSON, like every score (#459). The editor opens its source as JSON. Switch the format radio to see it as MusicXML or ABC.
- Nine notes, one for each length case the editor draws differently: ro, tsu and re of 4 beats each (three strokes); chi of 1 beat (nothing below); ri of ½ beat (a line beside it); u of 3/2 (a dot); hi of 2 (one stroke); kan ro of 5/2 (a stroke and a dot); a rest of 1 beat. The visual tests tap the second note, tsu, so keep it there.

**Test Score for Octave Marks:**

- Slug `evening-morning-bell` (a leftover auto-generated name), titled **"Test: Octave Marks"**, owned by the test account, JSON
- A scale from ro to kan ro, then 乙, 甲 and 大甲 on notes with no duration line, one line and two lines, plus a dotted note. The same notes as example 4 on `/test/shakuhachi-score.html`
- No visual test screenshots it yet; see #422

**Auth Verification Checklist (after auth-related changes):**

- Login and logout work end-to-end
- Session persists across page reload
- Protected pages (e.g. `/score/test/edit`) redirect when logged out
- No auth-related console errors
- Session token is in localStorage (`sb-*-auth-token`) — this is expected; see [docs/AUTH-SESSION-STORAGE.md](./docs/AUTH-SESSION-STORAGE.md)
- Authorization is enforced by RLS, not by the client-side checks in `src/api/scores.ts`
- Score pages are edge-cached and therefore shared between viewers — the SSR HTML must stay identical for everyone. Anything that makes it depend on who is asking (private scores, reading cookies or an `Authorization` header during SSR) needs the caching in `src/pages/score/[slug].astro` revisited first. See [docs/ARCHITECTURE-PLATFORM.MD](./docs/ARCHITECTURE-PLATFORM.MD)
- Any user-supplied data embedded in HTML uses `embedJson()` or `escapeHtml()` (never a bare attribute — `escapeHtml()` does not escape quotes)
- `npm test` passes

## Key Learnings

**Data vs Presentation**

- Data describes WHAT (content, semantics)
- Renderer determines HOW (layout, column breaks, styling)
- Never put presentation logic in data formats
- Example: Score data = flat notes array; renderer decides column layout

**Before You Build**

- Ask before data format decisions. A new `ScoreData` field obeys the [rule for new fields](./docs/SCORE-DATA-FORMAT.MD#the-rule-for-new-fields)
- Set up test infrastructure before major features

**File Organization**

- Co-locate related files (test HTML + JS together)
- Unit tests next to source (`*.test.ts` next to `*.ts`)
- **Licences:** a new file in `src/web-component/` (the renderer) starts with the same one-line MPL-2.0 SPDX header as the other files there (copy it from one); `src/web-component/licence-headers.test.ts` checks this. Everything else is AGPL-3.0-or-later and needs no header. Never copy third-party code or assets into the repo without checking their licence (#526, #532)
- Under `src/pages/`, prefix test files with `_` (`_purge-score.test.ts`). Astro builds every other `.ts` file there as a route, tests included; `src/pages/_test-files-stay-out-of-routes.test.ts` enforces this
