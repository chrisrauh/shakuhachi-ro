import { defineConfig } from 'vite';

/**
 * Vite configuration for building the embeddable shakuhachi-score web component
 *
 * Output: /public/embed/shakuhachi-score.js (IIFE format)
 * Usage: <script src="/embed/shakuhachi-score.js"></script>
 *
 * Built straight into `public/` — where the dev server, the visual suite
 * and `astro build` all read it from — and gitignored rather than committed.
 */
export default defineConfig({
  // outDir lives inside public/ — without this Vite would copy public/ into itself
  publicDir: false,
  build: {
    lib: {
      entry: 'src/web-component/ShakuhachiScore.ts',
      name: 'ShakuhachiScore',
      formats: ['iife'],
      fileName: () => 'shakuhachi-score.js',
    },
    outDir: 'public/embed',
    // The directory is wholly owned by this build — nothing else may live there
    emptyOutDir: true,
    // No `target`: the embed bundle takes Vite's default,
    // 'baseline-widely-available' (Baseline = supported across all core
    // browsers for 30 months). Deliberate — tracking that standard is a better
    // support policy for this bundle than a hand-pinned version list, which
    // goes stale unnoticed. The floor moves on Vite majors; check it then.
    rollupOptions: {
      external: [], // Bundle everything (no external dependencies)
      output: {
        // MPL-2.0 §3.2(a): whoever passes on the minified bundle must say where
        // its source is (MPL 2.0 FAQ, Q16). `postBanner`, not `banner`: the
        // minifier removes a `banner`, and this is added after it runs.
        postBanner:
          '/*! shakuhachi-score | MPL-2.0 | Source: https://github.com/chrisrauh/shakuhachi-ro/tree/main/src/web-component */',
      },
    },
  },
});
