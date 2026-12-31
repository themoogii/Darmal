import {useSyncExternalStore} from "react";

// Day and night are one switch for the whole site. The choice stays in this
// browser; NIGHT_BOOT applies it before the first paint.
const KEY = "darmal-night";
const listeners = new Set<() => void>();
const isNight = () => document.documentElement.dataset.night === "on";

export const NIGHT_BOOT =
  `try{if(localStorage.getItem("${KEY}")==="on")document.documentElement.dataset.night="on"}catch(e){}`;

export function toggleNight() {
  const next = !isNight();
  if (next) document.documentElement.dataset.night = "on";
  else delete document.documentElement.dataset.night;
  try {localStorage.setItem(KEY, next ? "on" : "off");} catch { /* Storage may be blocked; the switch still works. */ }
  for (const notify of listeners) notify();
}

export function useNight(): boolean {
  return useSyncExternalStore(
    (notify) => {listeners.add(notify);return () => listeners.delete(notify);},
    isNight, () => false,
  );
}
