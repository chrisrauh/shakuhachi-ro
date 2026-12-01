// SPDX-License-Identifier: MPL-2.0

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// The renderer is MPL-2.0 and the rest of the repository is
// AGPL-3.0-or-later. The header on the first line of each renderer file is
// what marks the boundary, and it stays with a file that is copied alone
// (#526).
const HEADER = 'SPDX-License-Identifier: MPL-2.0';

describe('src/web-component', () => {
  it('starts every file with the MPL-2.0 header', () => {
    const missing = readdirSync(__dirname, {
      recursive: true,
      withFileTypes: true,
    })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
      .filter(
        (path) => !readFileSync(path, 'utf8').split('\n')[0].includes(HEADER),
      );
    expect(missing).toEqual([]);
  });
});
