import {
  Book,
  Plus,
  Info,
  CircleHelp,
  SunMoon,
  LogIn,
  LogOut,
  User,
  UserPlus,
  SquarePen,
  Trash,
} from 'lucide';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { NotationFontSwitcher } from '../components/NotationFontSwitcher';
import { AuthWidget } from '../components/AuthComponents';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MobileMenu, type MenuItem } from '../components/MobileMenu';
import { onAuthReady, signOut } from '../api/auth';
import { getIconHTML } from './icons';
import { startNewScore } from './create-score-handler';
import { authHref } from './auth-links';
import type { User as SupabaseUser } from '@supabase/supabase-js';

export function buildNavItems(): MenuItem[] {
  return [
    {
      id: 'browse',
      label: 'Library',
      href: '/',
      icon: getIconHTML(Book),
    },
    {
      id: 'create',
      label: 'Create score',
      action: () => startNewScore(),
      icon: getIconHTML(Plus),
    },
  ];
}

export function buildAuthItems(user: SupabaseUser | null): MenuItem[] {
  return user
    ? [
        {
          id: 'account',
          label: user.email || 'Account',
          nonInteractive: true,
          icon: getIconHTML(User),
        },
        {
          id: 'logout',
          label: 'Log Out',
          action: async () => {
            await signOut();
          },
          icon: getIconHTML(LogOut),
        },
      ]
    : [
        {
          id: 'login',
          label: 'Log In',
          href: authHref('login', window.location),
          icon: getIconHTML(LogIn),
        },
        {
          id: 'signup',
          label: 'Sign Up',
          href: authHref('signup', window.location),
          icon: getIconHTML(UserPlus),
        },
      ];
}

export function buildUtilityItems(): MenuItem[] {
  const toggleTheme = () => {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme');
    html.setAttribute('data-theme', current === 'dark' ? 'light' : 'dark');
  };
  return [
    {
      id: 'theme',
      label: 'Toggle theme',
      action: toggleTheme,
      icon: getIconHTML(SunMoon),
    },
    {
      id: 'help',
      label: 'Help',
      href: '/help/notation-formats',
      icon: getIconHTML(CircleHelp),
    },
    {
      id: 'about',
      label: 'About',
      href: '/about',
      icon: getIconHTML(Info),
    },
  ];
}

function standardMenuBuilder(user: SupabaseUser | null): MenuItem[][] {
  return [buildNavItems(), buildAuthItems(user), buildUtilityItems()];
}

function scoreEditMenuBuilder(user: SupabaseUser | null): MenuItem[][] {
  let isOwner = false;
  try {
    const dataEl = document.getElementById('score-data');
    if (dataEl) {
      const score = JSON.parse(dataEl.textContent || '{}').score;
      isOwner = !!(user && score && user.id === score.user_id);
    }
  } catch {
    // fall through: isOwner stays false, standard nav shown
  }

  const extraItems: MenuItem[] = isOwner
    ? [
        {
          id: 'edit',
          label: 'Edit score',
          href: (document.getElementById('edit-btn') as HTMLAnchorElement)
            ?.href,
          icon: getIconHTML(SquarePen),
        },
        {
          id: 'delete',
          label: 'Delete score',
          action: () =>
            (
              document.getElementById('delete-btn') as HTMLButtonElement
            )?.click(),
          icon: getIconHTML(Trash),
        },
      ]
    : [];

  return [
    ...(extraItems.length > 0 ? [extraItems] : []),
    buildNavItems(),
    buildAuthItems(user),
    buildUtilityItems(),
  ];
}

const MENU_BUILDERS: Record<
  string,
  (user: SupabaseUser | null) => MenuItem[][]
> = {
  standard: standardMenuBuilder,
  'score-edit': scoreEditMenuBuilder,
};

// Assigned inside initHeader() — undefined until initHeader() runs. Do not call at module load time.
export let confirmDialog: ConfirmDialog;

export function initHeader(): void {
  new ThemeSwitcher();
  new NotationFontSwitcher();

  // Opt-in with ?tweak, so the panel does not cover pages during normal dev work
  if (
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).has('tweak')
  ) {
    import('../components/LetterSpacingControl').then(
      ({ LetterSpacingControl }) => {
        new LetterSpacingControl('letter-spacing-control');
      },
    );
  }

  confirmDialog = new ConfirmDialog();
  const authWidget = new AuthWidget('auth-widget');
  const mobileMenu = new MobileMenu('mobile-menu');

  const desktopCreateBtn = document.getElementById('desktop-create-btn');
  desktopCreateBtn?.addEventListener('click', () => startNewScore());

  const menuContainer = document.getElementById('mobile-menu');
  const menuType = menuContainer?.dataset.menuType ?? 'standard';
  const builder = MENU_BUILDERS[menuType] ?? standardMenuBuilder;

  onAuthReady((user) => {
    authWidget.setUser(user);
    mobileMenu.setItems(builder(user));
  });
}
