import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { User } from '@supabase/supabase-js';
import { getInitials } from './AuthComponents';

describe('getInitials', () => {
  it('returns first two characters of local part, uppercased', () => {
    expect(getInitials('chris@example.com')).toBe('CH');
  });

  it('works with dots in local part', () => {
    expect(getInitials('john.doe@example.com')).toBe('JO');
  });

  it('works with plus-sign aliases', () => {
    expect(getInitials('chris+test@rauh.net')).toBe('CH');
  });

  it('returns single character when local part has only one character', () => {
    expect(getInitials('j@example.com')).toBe('J');
  });

  it('returns ? when local part is empty', () => {
    expect(getInitials('@example.com')).toBe('?');
  });

  it('returns ? for empty string', () => {
    expect(getInitials('')).toBe('?');
  });
});

// vi.mock must be at top level — not inside beforeEach — for Vitest hoisting to work
vi.mock('../api/auth', () => ({
  signOut: vi.fn(),
}));

const INITIALS_HINT_KEY = 'shakuhachi-auth-initials';

describe('AuthWidget avatar render', () => {
  const FIXTURE_HTML = `
    <div id="test-auth-widget">
      <a id="auth-login" class="btn btn-small btn-primary" href="/login">
        <span class="btn-text">Log In</span>
      </a>
      <a id="auth-signup" class="btn btn-small btn-neutral" href="/signup">
        <span class="btn-text">Sign Up</span>
      </a>
      <button id="auth-avatar" class="btn btn-icon auth-avatar-btn" hidden
        aria-label="Account menu" aria-expanded="false" aria-haspopup="menu">
        <span class="btn-text" id="auth-initials"></span>
      </button>
    </div>
  `;

  beforeEach(() => {
    document.body.innerHTML = FIXTURE_HTML;
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renders avatar button with initials when user is set', async () => {
    const { AuthWidget } = await import('./AuthComponents');
    const widget = new AuthWidget('test-auth-widget');
    widget.setUser({ email: 'chris@example.com' } as unknown as User);

    const avatarBtn = document.getElementById(
      'auth-avatar',
    ) as HTMLButtonElement;
    const loginBtn = document.getElementById('auth-login') as HTMLAnchorElement;
    const signupBtn = document.getElementById(
      'auth-signup',
    ) as HTMLButtonElement;
    expect(avatarBtn.hidden).toBe(false);
    expect(loginBtn.hidden).toBe(true);
    expect(signupBtn.hidden).toBe(true);
    expect(document.getElementById('auth-initials')!.textContent).toBe('CH');
  });

  it('does not render avatar button when no user is set', async () => {
    const { AuthWidget } = await import('./AuthComponents');
    const widget = new AuthWidget('test-auth-widget');
    widget.setUser(null);

    const avatarBtn = document.getElementById(
      'auth-avatar',
    ) as HTMLButtonElement;
    const loginBtn = document.getElementById('auth-login') as HTMLAnchorElement;
    const signupBtn = document.getElementById(
      'auth-signup',
    ) as HTMLButtonElement;
    expect(avatarBtn.hidden).toBe(true);
    expect(loginBtn.hidden).toBe(false);
    expect(signupBtn.hidden).toBe(false);
  });

  it('renders speculative disabled avatar on construction when hint is present', async () => {
    localStorage.setItem(INITIALS_HINT_KEY, 'CR');
    const { AuthWidget } = await import('./AuthComponents');
    new AuthWidget('test-auth-widget');

    const avatarBtn = document.getElementById(
      'auth-avatar',
    ) as HTMLButtonElement;
    expect(avatarBtn.hidden).toBe(false);
    expect(avatarBtn.disabled).toBe(true);
    expect(document.getElementById('auth-initials')!.textContent).toBe('CR');
  });

  it('leaves SSR buttons intact on construction when no hint is present', async () => {
    document.body.innerHTML = FIXTURE_HTML;

    const { AuthWidget } = await import('./AuthComponents');
    new AuthWidget('test-auth-widget');

    const avatarBtn = document.getElementById(
      'auth-avatar',
    ) as HTMLButtonElement;
    const loginBtn = document.getElementById('auth-login') as HTMLAnchorElement;
    const signupBtn = document.getElementById(
      'auth-signup',
    ) as HTMLButtonElement;
    expect(loginBtn.hidden).toBe(false);
    expect(signupBtn.hidden).toBe(false);
    expect(avatarBtn.hidden).toBe(true);
  });

  it('links to login and sign-up pages that come back to this page', async () => {
    window.history.replaceState(null, '', '/score/test');
    const { AuthWidget } = await import('./AuthComponents');
    new AuthWidget('test-auth-widget');

    const href = (id: string) =>
      document.getElementById(id)!.getAttribute('href');
    expect(href('auth-login')).toBe('/login?next=%2Fscore%2Ftest');
    expect(href('auth-signup')).toBe('/signup?next=%2Fscore%2Ftest');
    window.history.replaceState(null, '', '/');
  });

  it('shows the login links again when auth-change reports a logout', async () => {
    const { AuthWidget } = await import('./AuthComponents');
    const widget = new AuthWidget('test-auth-widget');
    widget.setUser({ email: 'chris@example.com' } as unknown as User);

    window.dispatchEvent(new CustomEvent('auth-change', { detail: null }));

    expect(document.getElementById('auth-avatar')!.hidden).toBe(true);
    expect(document.getElementById('auth-login')!.hidden).toBe(false);
  });

  it('writes initials hint to localStorage when setUser is called with a user', async () => {
    const { AuthWidget } = await import('./AuthComponents');
    const widget = new AuthWidget('test-auth-widget');
    widget.setUser({ email: 'chris@example.com' } as unknown as User);

    expect(localStorage.getItem(INITIALS_HINT_KEY)).toBe('CH');
  });

  it('removes initials hint from localStorage when setUser is called with null', async () => {
    localStorage.setItem(INITIALS_HINT_KEY, 'CR');
    const { AuthWidget } = await import('./AuthComponents');
    const widget = new AuthWidget('test-auth-widget');
    widget.setUser(null);

    expect(localStorage.getItem(INITIALS_HINT_KEY)).toBeNull();
  });

  it('degrades gracefully when localStorage throws', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    const { AuthWidget } = await import('./AuthComponents');

    expect(() => new AuthWidget('test-auth-widget')).not.toThrow();

    vi.restoreAllMocks();
  });
});
