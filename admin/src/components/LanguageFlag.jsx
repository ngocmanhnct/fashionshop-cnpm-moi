import { useId } from 'react';

/** Cờ Việt Nam. Vẽ bằng SVG vì Windows không có biểu tượng cảm xúc hình cờ. */
function VietnamFlag() {
  return (
    <svg className="flag" viewBox="0 0 30 20" aria-hidden="true">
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
    <svg
      className="flag"
      viewBox="0 0 60 30"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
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

const FLAGS = { vi: VietnamFlag, en: BritishFlag };

/** Lá cờ của 1 ngôn ngữ, chỉ để trang trí: nơi dùng phải tự kèm tên ngôn ngữ. */
function LanguageFlag({ language }) {
  const Flag = FLAGS[language];
  return <Flag />;
}

export default LanguageFlag;
