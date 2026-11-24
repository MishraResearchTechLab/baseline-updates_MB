/**
 * URL helpers for files under dashboard/public/.
 *
 * withBase() prefixes a path with import.meta.env.BASE_URL, which Vite fills from
 * VITE_BASE_PATH (vite.config.ts). The site is served at '/' locally and on Render,
 * and at '/baseline-updates/' on GitHub Pages. Without the prefix, JSON and image
 * requests 404 on Pages. Every fetch in store/dataStore.ts and every image in
 * IntroductionPage goes through withBase, directly or through scenarioDataUrl and
 * sensitivityTestDataUrl.
 *
 * isStaticDataMode() reads VITE_DATA_MODE, but no code calls it. Setting
 * VITE_DATA_MODE=api changes nothing; there is no API backend.
 */

/**
 * Prefix `path` with the deployment base. Accepts paths with or without a leading
 * slash: withBase('data/x.json') and withBase('/data/x.json') give the same URL.
 */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  // Drop one leading slash so base + path never produces '//'.
  const clean = path.replace(/^\//, '');
  return `${normalizedBase}${clean}`;
}

/** True unless VITE_DATA_MODE is 'api'. Unused: nothing in the load path calls it. */
export function isStaticDataMode(): boolean {
  const mode = import.meta.env.VITE_DATA_MODE;
  // Default static: this app has no FastAPI backend; all data is bundled JSON.
  return mode !== 'api';
}
