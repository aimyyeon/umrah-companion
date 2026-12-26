import { NavLink } from 'react-router-dom';
import { Footprints, Heart, Landmark, ScrollText, ShoppingBag, type LucideIcon } from 'lucide-react';
import { useT } from '../lib/i18n';

interface NavItem {
  to: string;
  labelEn: string;
  labelMs: string;
  icon: LucideIcon;
}

const ITEMS: NavItem[] = [
  { to: '/ritual', labelEn: 'Ritual', labelMs: 'Ibadah', icon: Footprints },
  { to: '/duas', labelEn: 'My Duas', labelMs: 'Doa Saya', icon: Heart },
  { to: '/rules', labelEn: 'Rules', labelMs: 'Hukum', icon: ScrollText },
  { to: '/history', labelEn: 'Seerah', labelMs: 'Sirah', icon: Landmark },
  { to: '/souvenirs', labelEn: 'Souvenirs', labelMs: 'Oleh-oleh', icon: ShoppingBag },
];

/**
 * Fixed 5-tab bottom navigation. Every tab is a >= 48px touch target and sits
 * within thumb reach for one-handed use inside the mosque or around town.
 */
export function BottomNav() {
  const { isMs, t } = useT();

  return (
    <nav
      aria-label={t('Primary', 'Navigasi utama')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/85"
    >
      <ul className="safe-bottom mx-auto grid max-w-lg grid-cols-5">
        {ITEMS.map(({ to, labelEn, labelMs, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) =>
                [
                  'tap-target relative flex h-full min-h-[60px] flex-col items-center justify-center gap-0.5 px-0.5 pb-1.5 pt-2 text-[10.5px] font-medium transition-colors sm:text-[11px]',
                  isActive ? 'text-accent' : 'text-muted hover:text-fg',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden="true"
                    className={[
                      'absolute top-0 h-0.5 w-8 rounded-b-full transition-opacity',
                      isActive ? 'bg-accent opacity-100' : 'opacity-0',
                    ].join(' ')}
                  />
                  <Icon aria-hidden="true" size={21} strokeWidth={isActive ? 2.4 : 1.9} />
                  <span className="max-w-full truncate">{isMs ? labelMs : labelEn}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default BottomNav;
