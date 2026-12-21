import type { ElementType, HTMLAttributes, ReactNode } from 'react';

export interface ArabicTextProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  /** Element to render. Defaults to <p>. */
  as?: ElementType;
  /** Use the bold Amiri cut (700). */
  bold?: boolean;
}

/**
 * Renders Arabic text with the bundled Amiri font.
 *
 * Enforces `dir="rtl"` and `lang="ar"`, a minimum line-height of 2.1 so
 * tashkeel (diacritics) never clip, and a default size of 26px scaled by the
 * user's independent Arabic font-size setting.
 *
 * Guardrail: never pass generated or unverified religious text to this
 * component. Content must come from vetted `src/data/*.json` files.
 */
export function ArabicText({
  children,
  as: Tag = 'p',
  bold = false,
  className = '',
  ...rest
}: ArabicTextProps) {
  return (
    <Tag
      dir="rtl"
      lang="ar"
      className={`arabic-text ${bold ? 'font-bold' : 'font-normal'} ${className}`.trim()}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export default ArabicText;
