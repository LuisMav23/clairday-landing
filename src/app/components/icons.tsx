/**
 * Icons. Clearday uses Jiggicons (jiggicons-react) wherever the free set has the right glyph:
 * Clock, Calendar, Download, Upload, Bell. The glyphs below aren't in the free 80, so they are
 * drawn on the same 24px grid with the same 1.5 stroke and round caps, so the two sets match.
 */
import type { ReactNode } from "react";

function Glyph({ size = 18, className, children }: { size?: number; className?: string; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {children}
    </svg>
  );
}

export function PlusIcon({ className, size }: { className?: string; size?: number }) {
  return (
    <Glyph size={size} className={className}>
      <path d="M12 5v14M5 12h14" />
    </Glyph>
  );
}

export function XIcon({ size }: { size?: number }) {
  return (
    <Glyph size={size}>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </Glyph>
  );
}

export function ChevronIcon({ open }: { open: boolean }) {
  return (
    <Glyph size={16} className={`transition-transform duration-150 ${open ? "rotate-90" : ""}`}>
      <path d="M9 5.5l6.5 6.5L9 18.5" />
    </Glyph>
  );
}

export function RepeatIcon({ size = 14 }: { size?: number }) {
  return (
    <Glyph size={size}>
      <path d="M4 11V9.5A3.5 3.5 0 017.5 6H19M16 3l3 3-3 3M20 13v1.5a3.5 3.5 0 01-3.5 3.5H5M8 21l-3-3 3-3" />
    </Glyph>
  );
}
