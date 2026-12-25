import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useClickOutside } from '../hooks/useClickOutside';
import { LANGUAGES, setLanguage } from '../i18n';
import Icon from './Icon';

/** Cờ Việt Nam. Vẽ bằng SVG vì Windows không có biểu tượng cảm xúc hình cờ. */
function VietnamFlag() {
  return (
    <svg viewBox="0 0 30 20" aria-hidden="true">
      <path className="flag-vn" d="M0 0h30v20H0z" />
      <path
        className="flag-vn-star"
        d="m15 4 1.35 4.15h4.36l-3.53 2.56 1.35 4.15L15 12.29l-3.53 2.57 1.35-4.15-3.53-2.56h4.36z"
      />
    </svg>
  );
}

/** Cờ Anh. */
function BritishFlag() {
  const clipId = useId();
  return (
    <svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <clipPath id={clipId}>
        <path d="M30 15h30v15zv15H0zH0V0zV0h30z" />
      </clipPath>
      <path className="flag-uk" d="M0 0h60v30H0z" />
      <path className="flag-uk-white" strokeWidth="6" d="m0 0 60 30m0-30L0 30" />
      <path
        className="flag-uk-red"
        strokeWidth="4"
        clipPath={`url(#${clipId})`}
        d="m0 0 60 30m0-30L0 30"
      />
      <path className="flag-uk-white" strokeWidth="10" d="M30 0v30M0 15h60" />
      <path className="flag-uk-red" strokeWidth="6" d="M30 0v30M0 15h60" />
    </svg>
  );
}

// Tên ngôn ngữ viết bằng chính ngôn ngữ đó để người chưa đọc được chữ đang hiện vẫn tìm thấy; chỉ hiện khi rê
// chuột và cho trình đọc màn hình.
const FLAGS = {
  vi: { name: 'Tiếng Việt', Flag: VietnamFlag }, // eslint-disable-line no-restricted-syntax
  en: { name: 'English', Flag: BritishFlag },
};

/**
 * Nút chọn ngôn ngữ của trang quản trị, chỉ có hình cờ. Nút hiện cờ của ngôn ngữ đang dùng, bấm vào thì sổ
 * xuống cờ của mọi ngôn ngữ: cờ đang dùng ở trên cùng, các cờ khác ở dưới và mờ. Esc hay bấm ra ngoài thì đóng.
 */
function LanguageSwitch() {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const current = i18n.language;
  const others = LANGUAGES.filter((language) => language !== current);
  const { name: currentName, Flag: CurrentFlag } = FLAGS[current];
  const label = t('layout.language', { name: currentName });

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
        <CurrentFlag />
        <Icon name="chevron" size={14} className="language-chevron" />
      </button>
      <ul id={panelId} className="language-panel" hidden={!isOpen}>
        {[current, ...others].map((language) => {
          const { name, Flag } = FLAGS[language];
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
                <Flag />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default LanguageSwitch;
