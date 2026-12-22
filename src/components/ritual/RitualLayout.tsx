import { NavLink, Outlet } from 'react-router-dom';
import { Footprints, Landmark } from 'lucide-react';
import { FocusUtilitiesBar } from './FocusUtilitiesBar';

const modeClass = ({ isActive }: { isActive: boolean }) =>
  [
    'tap-target flex items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors',
    isActive ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
  ].join(' ');

/**
 * Shared chrome for `/ritual` and `/ritual/rawdah`: the pinned Focus
 * Utilities bar (wake lock, font steppers, theme) plus the Umrah ↔ Rawdah
 * mode switch. Keeping it as a layout route means the wake lock survives
 * moving between the two ritual screens.
 */
export function RitualLayout() {
  return (
    <div>
      <FocusUtilitiesBar />

      <nav
        aria-label="Ritual guide mode"
        className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-surface p-1.5"
      >
        <NavLink to="/ritual" end className={modeClass}>
          <Footprints aria-hidden="true" size={17} />
          Umrah stages
        </NavLink>
        <NavLink to="/ritual/rawdah" className={modeClass}>
          <Landmark aria-hidden="true" size={17} />
          Rawdah guide
        </NavLink>
      </nav>

      <Outlet />
    </div>
  );
}

export default RitualLayout;
