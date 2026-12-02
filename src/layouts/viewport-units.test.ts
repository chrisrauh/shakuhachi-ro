import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

// On phones and tablets, 100vh is the height of the screen with the browser's
// toolbars hidden. While they show, a page sized with vh is taller than what
// you see, so a short page scrolls by the toolbar height (#537). dvh follows
// the toolbars. This checks the site's styles for vh.

const SRC = resolve(__dirname, '..');

function styleFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return styleFiles(path);
    return /\.(astro|css)$/.test(entry.name) ? [path] : [];
  });
}

describe('site styles', () => {
  it('size to the visible viewport with dvh, not vh', () => {
    const offenders = styleFiles(SRC).flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .map((line, i) => ({ line, at: `${relative(SRC, file)}:${i + 1}` }))
        .filter(({ line }) => /\d\s*vh\b/.test(line))
        .map(({ at }) => at),
    );

    expect(offenders).toEqual([]);
  });
});
