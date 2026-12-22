import { useEffect, useRef, useState } from 'react';

const DEFAULT_INPUT_CLASS =
  'w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none';

export interface AutoSaveInputProps {
  id: string;
  /** Persisted value (e.g. from the ritual record). */
  value: string;
  /** Called with the latest draft after the debounce, or immediately on unmount. */
  onSave: (next: string) => Promise<unknown> | void;
  placeholder?: string;
  maxLength?: number;
  className?: string;
  delayMs?: number;
}

/**
 * Text input that auto-saves its draft after a short debounce and flushes any
 * pending keystrokes on unmount, so a locked phone never loses the note.
 */
export function AutoSaveInput({
  id,
  value,
  onSave,
  placeholder,
  maxLength,
  className = '',
  delayMs = 400,
}: AutoSaveInputProps) {
  const [draft, setDraft] = useState(value);

  const draftRef = useRef(value);
  const dirtyRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const onSaveRef = useRef(onSave);
  const lastPropRef = useRef(value);
  const mountedRef = useRef(true);

  onSaveRef.current = onSave;

  // Adopt external changes (e.g. a reset) only when there are no unsaved keystrokes.
  useEffect(() => {
    if (value === lastPropRef.current) return;
    lastPropRef.current = value;
    if (dirtyRef.current) return;
    draftRef.current = value;
    setDraft(value);
  }, [value]);

  const flush = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!dirtyRef.current) return;
    dirtyRef.current = false;
    const next = draftRef.current;
    void Promise.resolve(onSaveRef.current(next)).catch((error) => {
      console.error('[ritual] note auto-save failed:', error);
      if (mountedRef.current) dirtyRef.current = true;
    });
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (dirtyRef.current) {
        dirtyRef.current = false;
        const next = draftRef.current;
        void Promise.resolve(onSaveRef.current(next)).catch((error) => {
          console.error('[ritual] final note save failed:', error);
        });
      }
    };
  }, []);

  const handleChange = (next: string) => {
    dirtyRef.current = true;
    draftRef.current = next;
    setDraft(next);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(flush, delayMs);
  };

  return (
    <input
      id={id}
      type="text"
      value={draft}
      onChange={(e) => handleChange(e.target.value)}
      placeholder={placeholder}
      maxLength={maxLength}
      autoComplete="off"
      className={className || DEFAULT_INPUT_CLASS}
    />
  );
}

export default AutoSaveInput;
