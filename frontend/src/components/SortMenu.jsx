import { useEffect, useId, useRef, useState } from 'react';
import { SORT_OPTIONS } from '../services/productQuery';
import Icon from './Icon';

/**
 * Nút "Sắp xếp: ..." mở bảng chọn cách sắp xếp. Không dùng <select> vì bảng của trình duyệt không
 * theo được giao diện trang. Chọn xong, Esc hay bấm ra ngoài thì đóng.
 */
function SortMenu({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const current = SORT_OPTIONS.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointer);
    return () => document.removeEventListener('pointerdown', handlePointer);
  }, [open]);

  const closeAndFocus = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const select = (next) => {
    closeAndFocus();
    if (next !== value) onChange(next);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && open) closeAndFocus();
  };

  return (
    <div className="sort-menu" ref={rootRef} onKeyDown={handleKeyDown}>
      <button
        type="button"
        className={open ? 'sort-menu-toggle is-open' : 'sort-menu-toggle'}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        ref={buttonRef}
      >
        <Icon name="sort" size={18} />
        <span>Sắp xếp: {current?.label}</span>
        <Icon name="chevron" size={16} className="sort-menu-arrow" />
      </button>
      <ul id={panelId} className="sort-menu-panel" hidden={!open}>
        {SORT_OPTIONS.map((o) => (
          <li key={o.value}>
            <button type="button" aria-pressed={o.value === value} onClick={() => select(o.value)}>
              {o.label}
              {o.value === value && <Icon name="check" size={16} />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default SortMenu;
