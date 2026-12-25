import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useClickOutside } from '../hooks/useClickOutside';
import { LANGUAGES, setLanguage } from '../i18n';
import { LANGUAGE_NAMES } from '../services/languageNames';
import Icon from './Icon';
import LanguageFlag from './LanguageFlag';

/**
 * Nút chọn ngôn ngữ ở trang đăng nhập, chỉ có hình cờ (sau khi đăng nhập thì chọn ở SettingsMenu). Nút hiện
 * cờ của ngôn ngữ đang dùng, bấm vào thì sổ xuống cờ của mọi ngôn ngữ: cờ đang dùng ở trên cùng, các cờ khác
 * ở dưới và mờ. Esc hay bấm ra ngoài thì đóng.
 */
function LanguageSwitch() {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const current = i18n.language;
  const others = LANGUAGES.filter((language) => language !== current);
  const label = t('layout.language', { name: LANGUAGE_NAMES[current] });

  useClickOutside(rootRef, isOpen, () => setIsOpen(false));

  const closeAndRefocus = () => {
    buttonRef.current?.focus();
    setIsOpen(false);
  };
  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && isOpen) closeAndRefocus();
  };
  const choose = (language) => {
    if (language !== current) setLanguage(language);
    closeAndRefocus();
  };

  return (
    <div className="language-switch" ref={rootRef} onKeyDown={handleKeyDown}>
      <button
        type="button"
        className={isOpen ? 'icon-link language-toggle is-open' : 'icon-link language-toggle'}
        aria-label={label}
        title={label}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen(!isOpen)}
        ref={buttonRef}
      >
        <LanguageFlag language={current} />
        <Icon name="chevron" size={14} className="language-chevron" />
      </button>
      <ul id={panelId} className="language-panel" hidden={!isOpen}>
        {[current, ...others].map((language) => {
          const name = LANGUAGE_NAMES[language];
          return (
            <li key={language}>
              <button
                type="button"
                lang={language}
                aria-label={name}
                title={name}
                aria-current={language === current ? 'true' : undefined}
                onClick={() => choose(language)}
              >
                <LanguageFlag language={language} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default LanguageSwitch;
