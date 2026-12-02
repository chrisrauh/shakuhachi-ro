import { describe, it, expect } from 'vitest';
import { authHref, safeNextPath } from './auth-links';

const ORIGIN = 'https://shakuhachi.ro';

describe('safeNextPath', () => {
  it('keeps a path on this site, with its query', () => {
    expect(safeNextPath('/score/test?x=1', ORIGIN)).toBe('/score/test?x=1');
  });

  it('gives / when there is no next', () => {
    expect(safeNextPath(null, ORIGIN)).toBe('/');
    expect(safeNextPath('', ORIGIN)).toBe('/');
  });

  it('rejects other sites, in every spelling', () => {
    for (const raw of [
      'https://evil.example',
      '//evil.example',
      '/\\evil.example',
      '/\t/evil.example',
      'javascript:alert(1)',
    ]) {
      expect(safeNextPath(raw, ORIGIN)).toBe('/');
    }
  });
});

describe('authHref', () => {
  const at = (pathname: string, search = '') => ({
    origin: ORIGIN,
    pathname,
    search,
  });

  it('comes back to the current page', () => {
    expect(authHref('login', at('/score/test'))).toBe(
      '/login?next=%2Fscore%2Ftest',
    );
  });

  it('has no next from the home page', () => {
    expect(authHref('signup', at('/'))).toBe('/signup');
  });

  it('keeps next when switching between login and sign-up', () => {
    expect(authHref('signup', at('/login', '?next=%2Fabout'))).toBe(
      '/signup?next=%2Fabout',
    );
    expect(authHref('login', at('/signup', '?next=https://evil.example'))).toBe(
      '/login',
    );
  });
});
