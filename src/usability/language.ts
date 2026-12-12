import { useSyncExternalStore } from 'react';

type Language = 'en' | 'hi';
let language: Language = 'en';
try { if (localStorage.getItem('marketplace-language') === 'hi') language = 'hi'; } catch { /* Storage can be unavailable. */ }
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function useMarketLanguage() {
  const current = useSyncExternalStore(subscribe, () => language, () => 'en');
  return {
    language: current,
    t: (english: string, hindi: string) => current === 'hi' ? hindi : english,
    switchLanguage: () => {
      language = current === 'hi' ? 'en' : 'hi';
      try { localStorage.setItem('marketplace-language', language); } catch { /* Keep this session's preference. */ }
      listeners.forEach((listener) => listener());
    },
  };
}
