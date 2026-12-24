import { useCallback, useSyncExternalStore } from 'react';

/** Màn hình có khớp câu truy vấn CSS không (jsdom thiếu matchMedia: coi như không khớp). */
export function useMediaQuery(query) {
  const subscribe = useCallback(
    (listener) => {
      const media = window.matchMedia?.(query);
      media?.addEventListener?.('change', listener);
      return () => media?.removeEventListener?.('change', listener);
    },
    [query]
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(query)?.matches ?? false);
}
