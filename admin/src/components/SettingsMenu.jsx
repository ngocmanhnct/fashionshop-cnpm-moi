import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { useClickOutside } from '../hooks/useClickOutside';
import { LANGUAGES, setLanguage } from '../i18n';
import { LANGUAGE_NAMES } from '../services/languageNames';
import Icon from './Icon';
import LanguageFlag from './LanguageFlag';
import ThemeSwitch from './ThemeSwitch';

/** Nút gạt chọn ngôn ngữ: mỗi nấc là lá cờ kèm mã ngôn ngữ, nấc đang dùng nền tím. */
function LanguageToggle({ value, labelledBy }) {
  const name = useId();
  return (
    <div className="language-toggle-group" role="radiogroup" aria-labelledby={labelledBy}>
      {LANGUAGES.map((language) => (
        <label key={language} title={LANGUAGE_NAMES[language]}>
          <input
            type="radio"
            name={name}
            value={language}
            lang={language}
            aria-label={LANGUAGE_NAMES[language]}
            checked={language === value}
            onChange={() => setLanguage(language)}
          />
          <LanguageFlag language={language} />
          <span aria-hidden="true">{language.toUpperCase()}</span>
        </label>
      ))}
    </div>
  );
}

/**
 * Nút cài đặt ở chân menu quản trị, bấm vào thì mở bảng có nút gạt ngôn ngữ và giao diện sáng/tối. Chọn
 * xong bảng vẫn mở để đổi tiếp; Esc, bấm ra ngoài hay sang trang khác thì đóng.
 *
 * tipProps: thuộc tính để rê chuột hiện tên nút (Sidebar quyết định cách hiện); onToggle: gọi mỗi lần bấm nút.
 */
function SettingsMenu({ tipProps, onToggle }) {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  // Bảng đang mở gắn với lượt chuyển trang lúc mở: sang trang khác là tự đóng.
  const [openedFor, setOpenedFor] = useState(null);
  const isOpen = openedFor === location.key;
  const panelId = useId();
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const close = () => setOpenedFor(null);

  useClickOutside(rootRef, isOpen, close);

  const handleKeyDown = (event) => {
    if (event.key !== 'Escape' || !isOpen) return;
    // Không để Sidebar nhận phím này: trên màn hình hẹp nó sẽ đóng luôn cả ngăn kéo.
    event.stopPropagation();
    buttonRef.current?.focus();
    close();
  };
  const handleClick = () => {
    onToggle();
    setOpenedFor(isOpen ? null : location.key);
  };

  return (
    <div className="settings-menu" ref={rootRef} onKeyDown={handleKeyDown}>
      <button
        type="button"
        className="sidebar-tool"
        aria-label={t('layout.settings.title')}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={handleClick}
        ref={buttonRef}
        {...tipProps}
      >
        <Icon name="settings" size={24} />
      </button>
      <div id={panelId} className="settings-panel" hidden={!isOpen}>
        <div className="settings-row">
          <span id={`${panelId}-language`}>{t('layout.settings.language')}</span>
          <LanguageToggle value={i18n.language} labelledBy={`${panelId}-language`} />
        </div>
        <div className="settings-row">
          <span>{t('layout.settings.theme')}</span>
          <ThemeSwitch />
        </div>
      </div>
    </div>
  );
}

export default SettingsMenu;
