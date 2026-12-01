import { onAuthReady, signIn, signUp } from '../api/auth';
import { authHref, safeNextPath, type AuthMode } from '../utils/auth-links';

const BUSY_LABEL: Record<AuthMode, string> = {
  login: 'Logging in...',
  signup: 'Signing up...',
};

/**
 * Wires up the form rendered by AuthForm.astro, on /login and /signup.
 * After login or sign-up it goes to the page in `?next=`.
 */
export function initAuthForm(): void {
  const form = byId<HTMLFormElement>('auth-form');
  const email = byId<HTMLInputElement>('auth-email');
  const password = byId<HTMLInputElement>('auth-password');
  const error = byId<HTMLElement>('auth-error');
  const status = byId<HTMLElement>('auth-status');
  const submit = byId<HTMLButtonElement>('auth-submit');
  const submitText = submit.querySelector<HTMLElement>('.btn-text');
  const switchLink = byId<HTMLAnchorElement>('auth-switch');
  if (!submitText) throw new Error('AuthForm: #auth-submit has no .btn-text');

  const mode = form.dataset.mode as AuthMode;
  const idleLabel = submitText.textContent ?? '';
  const next = safeNextPath(
    new URLSearchParams(window.location.search).get('next'),
    window.location.origin,
  );

  switchLink.href = authHref(
    mode === 'login' ? 'signup' : 'login',
    window.location,
  );

  // Already logged in, e.g. from a bookmark: nothing to do here
  onAuthReady((user) => {
    if (user) window.location.replace(next);
  });

  const showError = (message: string) => {
    error.textContent = message;
    error.hidden = false;
    submit.disabled = false;
    submitText.textContent = idleLabel;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.hidden = true;
    submit.disabled = true;
    submitText.textContent = BUSY_LABEL[mode];

    try {
      const result =
        mode === 'login'
          ? await signIn(email.value, password.value)
          : await signUp(email.value, password.value);

      if (result.error) {
        showError(result.error.message);
      } else if (!result.session) {
        // Sign-up made the account, but the project wants the email
        // confirmed before the first login
        form.hidden = true;
        status.hidden = false;
      } else {
        window.location.assign(next);
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'An error occurred');
    }
  });
}

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`AuthForm: #${id} not found`);
  return el as T;
}
