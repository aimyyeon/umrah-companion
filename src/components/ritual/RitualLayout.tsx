import { NavLink, Outlet } from 'react-router-dom';
import { Footprints, Landmark, Sparkles } from 'lucide-react';
import { useT } from '../../lib/i18n';

const modeClass = ({ isActive }: { isActive: boolean }) =>
  [
    'tap-target flex items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-colors sm:text-sm',
    isActive ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
  ].join(' ');

export function RitualLayout() {
  const { t } = useT();

  return (
    <div>
      <nav
        aria-label={t('Ritual guide mode', 'Mod panduan ibadah')}
        className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-surface p-1.5"
      >
        <NavLink to="/ritual" end className={modeClass}>
          <Footprints aria-hidden="true" size={16} />
          <span className="truncate">{t('Umrah', 'Umrah')}</span>
        </NavLink>
        <NavLink to="/ritual/solat-sunat" className={modeClass}>
          <Sparkles aria-hidden="true" size={16} />
          <span className="truncate">{t('Solat Sunat', 'Solat Sunat')}</span>
        </NavLink>
        <NavLink to="/ritual/rawdah" className={modeClass}>
          <Landmark aria-hidden="true" size={16} />
          <span className="truncate">{t('Rawdah', 'Raudhah')}</span>
        </NavLink>
      </nav>

      <Outlet />
    </div>
  );
}

export default RitualLayout;
