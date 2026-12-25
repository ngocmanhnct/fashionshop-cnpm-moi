import { useId, useLayoutEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { matchesSearch } from '../services/searchText';
import Icon from './Icon';

/**
 * Ô chọn để lọc: bấm vào thì sổ cả danh sách, gõ chữ thì danh sách lọc theo (danh mục, thương hiệu).
 * searchable={false} cho ô chỉ có vài lựa chọn: không gõ được, còn lại giống hệt. Dùng như một
 * <select defaultValue>: trong SearchForm thì đặt name, mã đang chọn nằm ở input ẩn nên đọc được bằng
 * FormData; ô đổi là có tác dụng ngay thì dùng onChange (nhận mã, kiểu chuỗi). allLabel (nếu có) là mục
 * đầu danh sách, mang giá trị rỗng (không lọc). Rời ô khi chưa chọn mục nào thì chữ gõ dở bị bỏ, ô hiện
 * lại mục đang chọn. Không đặt trong <label>: bấm chọn 1 mục sẽ bị tính là bấm vào ô và mở lại danh sách.
 */
function SearchSelect({
  name,
  label,
  allLabel,
  options,
  defaultValue = '',
  onChange,
  searchable = true,
}) {
  const listId = useId();
  const listRef = useRef(null);
  const [value, setValue] = useState(String(defaultValue));
  const [isOpen, setIsOpen] = useState(false);
  // Chữ đã gõ từ lúc mở; chưa gõ thì ô hiện tên mục đang chọn làm chữ gợi ý và danh sách còn đủ.
  const [query, setQuery] = useState('');
  // Mục đang tô sáng. byMouse: tô vì rê chuột, khi đó không tự cuộn danh sách dưới con trỏ.
  const [active, setActive] = useState({ index: 0, byMouse: false });

  const choices = [
    ...(allLabel ? [{ value: '', name: allLabel }] : []),
    ...options.map((option) => ({ value: String(option.id), name: option.name })),
  ];
  const selected = choices.find((choice) => choice.value === value) ?? choices[0];
  const shown = query.trim()
    ? choices.filter((choice) => choice.value && matchesSearch(choice.name, query))
    : choices;
  const hasList = isOpen && shown.length > 0;
  const optionId = (index) => `${listId}-${index}`;

  useLayoutEffect(() => {
    const list = listRef.current;
    const item = list?.children[active.index];
    if (!hasList || !item || active.byMouse) return;
    const bottom = item.offsetTop + item.offsetHeight;
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
    else if (bottom > list.scrollTop + list.clientHeight)
      list.scrollTop = bottom - list.clientHeight;
  }, [hasList, active]);

  const open = () => {
    setActive({ index: choices.indexOf(selected), byMouse: false });
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
    setQuery('');
  };

  const choose = (choice) => {
    setValue(choice.value);
    close();
    if (choice !== selected) onChange?.(choice.value);
  };

  const handleClick = () => {
    if (!isOpen) open();
    else if (!query) close();
  };

  const handleChange = (event) => {
    const typed = event.target.value;
    // Vừa chọn xong mà gõ tiếp: ô đang hiện tên mục đã chọn, chỉ lấy phần mới gõ.
    setQuery(isOpen ? typed : typed.replace(selected.name, ''));
    setActive({ index: 0, byMouse: false });
    setIsOpen(true);
  };

  const handleKeyDown = (event) => {
    // Bộ gõ đang ghép chữ: Enter, mũi tên lúc này là của bộ gõ.
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        open();
        return;
      }
      const next = active.index + (event.key === 'ArrowDown' ? 1 : -1);
      setActive({ index: Math.max(0, Math.min(next, shown.length - 1)), byMouse: false });
    } else if (event.key === ' ' && !searchable && !isOpen) {
      event.preventDefault();
      open();
    } else if (isOpen && (event.key === 'Enter' || (event.key === ' ' && !searchable))) {
      // Danh sách đang mở: Enter chỉ chọn mục, chưa gửi form.
      event.preventDefault();
      if (shown[active.index]) choose(shown[active.index]);
    } else if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      close();
    }
  };

  return (
    <div className={isOpen ? 'search-select is-open' : 'search-select'}>
      {name && <input type="hidden" name={name} value={selected.value} />}
      <div className="search-select-field">
        <input
          type="text"
          role="combobox"
          aria-label={label}
          aria-autocomplete={searchable ? 'list' : 'none'}
          aria-expanded={hasList}
          aria-controls={hasList ? listId : undefined}
          aria-activedescendant={hasList ? optionId(active.index) : undefined}
          autoComplete="off"
          spellCheck={false}
          readOnly={!searchable}
          placeholder={selected.name}
          value={isOpen && searchable ? query : selected.name}
          onClick={handleClick}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={close}
        />
        <Icon name="chevron" size={14} className="search-select-chevron" />
      </div>
      {hasList && (
        // Giữ con trỏ ở ô gõ khi bấm vào danh sách, nếu không ô mất focus và đóng trước khi kịp chọn.
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="search-select-list"
          ref={listRef}
          onMouseDown={(event) => event.preventDefault()}
        >
          {shown.map((choice, index) => (
            <li
              key={choice.value}
              id={optionId(index)}
              role="option"
              aria-selected={choice === selected}
              className={index === active.index ? 'is-active' : undefined}
              onMouseMove={() => {
                if (index !== active.index) setActive({ index, byMouse: true });
              }}
              onClick={() => choose(choice)}
            >
              {choice.name}
            </li>
          ))}
        </ul>
      )}
      {isOpen && !hasList && (
        <p role="status" className="search-select-list search-select-empty">
          {t('common.noMatch')}
        </p>
      )}
    </div>
  );
}

export default SearchSelect;
