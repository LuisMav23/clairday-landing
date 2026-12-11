/**
 * The landing page's sounds: the same Jiggicons cues the Mac app uses (add → send,
 * complete → toggle-left, "Clear day." → weather-moon), so the page sounds like the product.
 * They play only in answer to something the visitor did in the demo, never on load,
 * hover or scroll. One switch in the demo turns them off, remembered on this device.
 */
import { playSound, type JiggiconData } from "jiggicons";

const KEY = "clairday.site.sound";
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export const siteSound = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  getSnapshot: read,
  getServerSnapshot: () => true,
  set(on: boolean) {
    try {
      localStorage.setItem(KEY, on ? "on" : "off");
    } catch {
      // Not saved; the switch still works until the tab closes.
    }
    listeners.forEach((fn) => fn());
  },
};

/** Frequent cues (add, complete) play softer than the one signature cue. */
export const SOFT = 0.32;
export const FULL = 0.5;

export function cue(icon: JiggiconData, volume = SOFT, force = false) {
  if (!force && !read()) return;
  playSound(icon, { volume, overlap: true }).catch(() => {
    // The browser can refuse audio before a gesture; silence is the right fallback.
  });
}
