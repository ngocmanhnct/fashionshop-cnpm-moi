import { useEffect } from 'react';

/** Gọi onOutside khi bấm ra ngoài phần tử của ref; chỉ nghe trong lúc active (bảng nhỏ đang mở). */
export function useClickOutside(ref, active, onOutside) {
  useEffect(() => {
    if (!active) return undefined;
    const handlePointer = (event) => {
      if (!ref.current?.contains(event.target)) onOutside();
    };
    document.addEventListener('pointerdown', handlePointer);
    return () => document.removeEventListener('pointerdown', handlePointer);
  }, [ref, active, onOutside]);
}
