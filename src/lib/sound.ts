/**
 * Jiggicons sounds, behind one on/off preference kept on this device.
 * Sounds play only for direct pointer actions and for "Clear day.", never on hover,
 * never for keyboard shortcuts, so they stay a confirmation and don't become noise.
 */
import { playSound, type JiggiconData } from "jiggicons";

const KEY = "clairday.sound";
const VOLUME = 0.5;
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return (localStorage.getItem(KEY) ?? localStorage.getItem("clearday.sound")) !== "off";
  } catch {
    return true;
  }
}

export const soundStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    const onStorage = (e: StorageEvent) => e.key === KEY && fn();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(fn);
      window.removeEventListener("storage", onStorage);
    };
  },
  getSnapshot: read,
  getServerSnapshot: () => true,
  set(on: boolean) {
    try {
      localStorage.setItem(KEY, on ? "on" : "off");
    } catch {
      // Not saved on this device; the toggle still works until the tab closes.
    }
    listeners.forEach((fn) => fn());
  },
};

/** Plays an icon's sound if sounds are on. */
export function cue(icon: JiggiconData) {
  if (read()) playSound(icon, { volume: VOLUME });
}
