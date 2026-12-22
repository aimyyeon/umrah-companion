import { NavLink, Outlet } from 'react-router-dom';
import { Footprints, Landmark } from 'lucide-react';
import { FocusUtilitiesBar } from './FocusUtilitiesBar';
import { useT } from '../../lib/i18n';

const modeClass = ({ isActive }: { isActive: boolean }) =>
  [
    'tap-target flex items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors',
    isActive ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
  ].join(' ');

export function RitualLayout() {
  const { t } = useT();

  return (
    <div>
      <FocusUtilitiesBar />

      <nav
        aria-label={t('Ritual guide mode', 'Mod panduan ibadah')}
        className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-surface p-1.5"
      >
        <NavLink to="/ritual" end className={modeClass}>
          <Footprints aria-hidden="true" size={17} />
          {t('Umrah stages', 'Tahap Umrah')}
        </NavLink>
        <NavLink to="/ritual/rawdah" className={modeClass}>
          <Landmark aria-hidden="true" size={17} />
          {t('Rawdah guide', 'Panduan Raudhah')}
        </NavLink>
      </nav>

      <Outlet />
    </div>
  );
}

export default RitualLayout;
