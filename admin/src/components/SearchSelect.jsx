import { useId, useLayoutEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { matchesSearch } from '../services/searchText';
import Icon from './Icon';

/**
 * Ô chọn có tìm nhanh, cho danh sách dài (danh mục, thương hiệu): bấm vào thì sổ cả danh sách, gõ chữ
 * thì danh sách lọc theo. Dùng trong SearchForm như một <select name defaultValue>: mã đang chọn nằm
 * ở input ẩn nên đọc được bằng FormData. allLabel là mục đầu danh sách, mang giá trị rỗng (không lọc).
 * Rời ô khi chưa chọn mục nào thì chữ gõ dở bị bỏ, ô hiện lại mục đang chọn.
 */
function SearchSelect({ name, label, allLabel, options, defaultValue = '' }) {
  const listId = useId();
  const listRef = useRef(null);
  const [value, setValue] = useState(String(defaultValue));
  const [isOpen, setIsOpen] = useState(false);
  // null: chưa gõ gì từ lúc mở, ô vẫn hiện tên mục đang chọn và danh sách còn đủ.
  const [query, setQuery] = useState(null);
  // Mục đang tô sáng. byMouse: tô vì rê chuột, khi đó không tự cuộn danh sách dưới con trỏ.
  const [active, setActive] = useState({ index: 0, byMouse: false });

  const choices = [
    { value: '', name: allLabel },
    ...options.map((option) => ({ value: String(option.id), name: option.name })),
  ];
  const selected = choices.find((choice) => choice.value === value) ?? choices[0];
  const shown = query?.trim()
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
    setQuery(null);
  };

  const choose = (choice) => {
    setValue(choice.value);
    close();
  };

  const handleClick = (event) => {
    if (!isOpen) {
      open();
      // Bôi đen tên đang hiện để gõ là thay luôn, không phải xóa trước.
      event.currentTarget.select();
    } else if (query === null) close();
  };

  const handleChange = (event) => {
    setQuery(event.target.value);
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
    } else if (event.key === 'Enter' && isOpen) {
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
      <input type="hidden" name={name} value={selected.value} />
      <input
        type="text"
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={hasList}
        aria-controls={hasList ? listId : undefined}
        aria-activedescendant={hasList ? optionId(active.index) : undefined}
        autoComplete="off"
        spellCheck={false}
        value={query ?? selected.name}
        onClick={handleClick}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBlur={close}
      />
      <Icon name="chevron" size={14} className="search-select-chevron" />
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
