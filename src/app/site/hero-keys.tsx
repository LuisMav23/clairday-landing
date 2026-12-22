"use client";

import { useSyncExternalStore } from "react";

/**
 * Which of ⌃ ⇧ Space are held down, shared by the hero's line "Press ⌃⇧Space" and the Quick Entry
 * demo, so both light up together: on the real keys, and in the intro that presses them on load.
 */
export type Held = { ctrl: boolean; shift: boolean; space: boolean };
export const NONE: Held = { ctrl: false, shift: false, space: false };

let now = NONE;
const subs = new Set<() => void>();
export const heldKeys = {
  get: () => now,
  set(next: Held | ((h: Held) => Held)) {
    now = typeof next === "function" ? next(now) : next;
    subs.forEach((fn) => fn());
  },
  subscribe(fn: () => void) {
    subs.add(fn);
    return () => void subs.delete(fn);
  },
};

export const useHeld = () => useSyncExternalStore(heldKeys.subscribe, heldKeys.get, () => NONE);

/** The keys in the hero's line. */
export function HeroKeys() {
  const held = useHeld();
  const k = (down: boolean) => (down ? "is-down" : undefined);
  return (
    <>
      <kbd className={k(held.ctrl)}>⌃</kbd>
      <kbd className={k(held.shift)}>⇧</kbd>
      <kbd className={k(held.space)}>Space</kbd>
    </>
  );
}
