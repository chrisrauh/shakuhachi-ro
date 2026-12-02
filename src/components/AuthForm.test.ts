import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { AuthResult } from '../api/auth';
import { initAuthForm } from './AuthForm';

vi.mock('../api/auth', () => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
  onAuthReady: vi.fn(),
}));

const { signIn, signUp, onAuthReady } = await import('../api/auth');

function render(mode: 'login' | 'signup', search = '?next=%2Fscore%2Ftest') {
  document.body.innerHTML = `
    <form id="auth-form" data-mode="${mode}">
      <input id="auth-email" value="a@example.com" />
      <input id="auth-password" value="secret1" />
      <p id="auth-error" hidden></p>
      <button id="auth-submit"><span class="btn-text">Log In</span></button>
    </form>
    <p id="auth-status" hidden></p>
    <a id="auth-switch" href="/signup">Sign up</a>
  `;
  Object.defineProperty(window, 'location', {
    value: {
      origin: 'https://shakuhachi.ro',
      pathname: `/${mode}`,
      search,
      assign: vi.fn(),
      replace: vi.fn(),
    },
    writable: true,
  });
  initAuthForm();
}

async function submit() {
  document.getElementById('auth-form')!.dispatchEvent(new Event('submit'));
  await new Promise((resolve) => setTimeout(resolve));
}

const result = (r: Partial<AuthResult>) => ({
  user: null,
  session: null,
  error: null,
  ...r,
});

describe('AuthForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('goes to the next page after login', async () => {
    vi.mocked(signIn).mockResolvedValue(
      result({ session: {} as AuthResult['session'] }),
    );
    render('login');
    await submit();
    expect(signIn).toHaveBeenCalledWith('a@example.com', 'secret1');
    expect(window.location.assign).toHaveBeenCalledWith('/score/test');
  });

  it('goes to / when next points to another site', async () => {
    vi.mocked(signIn).mockResolvedValue(
      result({ session: {} as AuthResult['session'] }),
    );
    render('login', '?next=https://evil.example');
    await submit();
    expect(window.location.assign).toHaveBeenCalledWith('/');
  });

  it('shows the error and stays on the page when login fails', async () => {
    vi.mocked(signIn).mockResolvedValue(
      result({ error: { message: 'Invalid login' } as AuthResult['error'] }),
    );
    render('login');
    await submit();
    const error = document.getElementById('auth-error')!;
    expect(error.hidden).toBe(false);
    expect(error.textContent).toBe('Invalid login');
    expect(
      (document.getElementById('auth-submit') as HTMLButtonElement).disabled,
    ).toBe(false);
    expect(window.location.assign).not.toHaveBeenCalled();
  });

  it('asks to confirm the email when sign-up gives no session', async () => {
    vi.mocked(signUp).mockResolvedValue(result({}));
    render('signup');
    await submit();
    expect(document.getElementById('auth-form')!.hidden).toBe(true);
    expect(document.getElementById('auth-status')!.hidden).toBe(false);
    expect(window.location.assign).not.toHaveBeenCalled();
  });

  it('leaves at once when the user is already logged in', () => {
    vi.mocked(onAuthReady).mockImplementation((callback) => {
      callback({ id: 'u1' } as Parameters<typeof callback>[0]);
      return { unsubscribe: () => {} };
    });
    render('login');
    expect(window.location.replace).toHaveBeenCalledWith('/score/test');
  });

  it('keeps next on the link to the other form', () => {
    render('login');
    expect(document.getElementById('auth-switch')!.getAttribute('href')).toBe(
      '/signup?next=%2Fscore%2Ftest',
    );
  });
});
