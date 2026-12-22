import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type EmergencyTab = 'taxi' | 'contacts' | 'docs';

interface EmergencyDrawerContextValue {
  open: boolean;
  activeTab: EmergencyTab;
  focusDocKind: 'rawdah_permit' | null;
  openDrawer: (tab?: EmergencyTab, options?: { focusDocKind?: 'rawdah_permit' | null }) => void;
  closeDrawer: () => void;
  setActiveTab: (tab: EmergencyTab) => void;
}

const EmergencyDrawerContext = createContext<EmergencyDrawerContextValue | null>(null);

export function EmergencyDrawerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<EmergencyTab>('taxi');
  const [focusDocKind, setFocusDocKind] = useState<'rawdah_permit' | null>(null);

  const openDrawer = useCallback(
    (tab: EmergencyTab = 'taxi', options?: { focusDocKind?: 'rawdah_permit' | null }) => {
      setActiveTab(tab);
      setFocusDocKind(options?.focusDocKind ?? null);
      setOpen(true);
    },
    [],
  );

  const closeDrawer = useCallback(() => {
    setOpen(false);
    setFocusDocKind(null);
  }, []);

  const value = useMemo(
    () => ({ open, activeTab, focusDocKind, openDrawer, closeDrawer, setActiveTab }),
    [open, activeTab, focusDocKind, openDrawer, closeDrawer],
  );

  return (
    <EmergencyDrawerContext.Provider value={value}>{children}</EmergencyDrawerContext.Provider>
  );
}

export function useEmergencyDrawer(): EmergencyDrawerContextValue {
  const ctx = useContext(EmergencyDrawerContext);
  if (!ctx) {
    throw new Error('useEmergencyDrawer must be used inside EmergencyDrawerProvider');
  }
  return ctx;
}
