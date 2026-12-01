/** The pages that hold the login and sign-up forms. */
const AUTH_PAGES = { login: '/login', signup: '/signup' } as const;

export type AuthMode = keyof typeof AUTH_PAGES;

type PageLocation = Pick<Location, 'origin' | 'pathname' | 'search'>;

/**
 * The page to go to after login, from the `next` query parameter.
 * Accepts only a page on this site. Anything else gives `/`, so a link
 * cannot send a user to another site after login (an open redirect).
 */
export function safeNextPath(raw: string | null, origin: string): string {
  if (!raw?.startsWith('/')) return '/';
  // Parse instead of matching the text: the URL parser ignores tabs and
  // newlines and reads `\` as `/`, so `/\t/evil.example` is `//evil.example`
  const url = new URL(raw, origin);
  if (url.origin !== origin) return '/';
  return url.pathname + url.search + url.hash;
}

/**
 * Link to the login or sign-up page that comes back to the current page.
 * On the login and sign-up pages themselves, it keeps their `next`.
 */
export function authHref(mode: AuthMode, location: PageLocation): string {
  const onAuthPage = Object.values(AUTH_PAGES).some(
    (path) => path === location.pathname,
  );
  const next = onAuthPage
    ? safeNextPath(
        new URLSearchParams(location.search).get('next'),
        location.origin,
      )
    : location.pathname + location.search;
  return next === '/'
    ? AUTH_PAGES[mode]
    : `${AUTH_PAGES[mode]}?next=${encodeURIComponent(next)}`;
}
