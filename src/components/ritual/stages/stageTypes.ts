import type { Profile } from '../../../context/SettingsContext';
import type { RitualRecord } from '../../../db/dexieDb';

/** Shared props for the seven linear stage views. */
export interface StageProps {
  record: RitualRecord;
  profile: Profile;
}
