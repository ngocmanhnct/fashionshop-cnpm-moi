// Hình vẽ trang trí của trang mã giảm giá. Màu lấy từ biến qua các lớp .art-* (index.css).

/** Vé trắng có dấu phần trăm, đặt trên nền tím. */
export function VoucherArt({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 150 130" aria-hidden="true" focusable="false">
      <g transform="rotate(-16 75 65)">
        <path
          className="art-ticket-shade"
          d="M24 34h102a10 10 0 0 1 10 10v10a12 12 0 0 0 0 24v10a10 10 0 0 1-10 10H24a10 10 0 0 1-10-10V78a12 12 0 0 0 0-24V44a10 10 0 0 1 10-10Z"
        />
        <path
          className="art-ticket"
          d="M24 28h102a10 10 0 0 1 10 10v10a12 12 0 0 0 0 24v10a10 10 0 0 1-10 10H24a10 10 0 0 1-10-10V72a12 12 0 0 0 0-24V38a10 10 0 0 1 10-10Z"
        />
        <g className="art-percent">
          <circle cx="58" cy="47" r="8" />
          <circle cx="92" cy="73" r="8" />
          <path d="M91 38 59 82" />
        </g>
      </g>
    </svg>
  );
}

/** Mèo ngồi ôm phiếu giảm giá. */
export function VoucherCatArt({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 240 190" aria-hidden="true" focusable="false">
      <g className="art-cloud">
        <circle cx="16" cy="84" r="12" />
        <path d="M24 176a26 26 0 0 1 4-51 34 34 0 0 1 50-20h84a34 34 0 0 1 38 28 23 23 0 0 1 12 43Z" />
      </g>
      <ellipse className="art-cat-shade" cx="121" cy="179" rx="66" ry="7" />
      <path className="art-cat-patch" d="M163 160c24 4 31-14 21-25-7-7-15 1-9 8 4 6-4 10-13 6Z" />
      <path
        className="art-cat"
        d="M86 112c-14 18-20 42-14 60 2 6 8 8 14 8h70c6 0 12-2 14-8 6-18 0-42-14-60Z"
      />
      <path className="art-cat" d="M74 60 78 12c1-5 6-6 10-3l30 24Z" />
      <path className="art-cat-patch" d="M168 60l-4-48c-1-5-6-6-10-3l-30 24Z" />
      <path className="art-cat-pink" d="M82 41l3-20 17 14ZM160 41l-3-20-17 14Z" />
      <path
        className="art-cat"
        d="M121 28c36 0 58 20 58 48s-24 46-58 46-58-18-58-46 22-48 58-48Z"
      />
      <path className="art-cat-patch" d="M127 28c30 2 50 18 52 42-20 2-46-12-52-42Z" />
      <path className="art-cat-patch" d="M108 29c-22 3-38 14-43 32 16 0 36-10 43-32Z" />
      <ellipse className="art-cat-pink" cx="80" cy="88" rx="9" ry="6" />
      <ellipse className="art-cat-pink" cx="162" cy="88" rx="9" ry="6" />
      <path
        className="art-cat-line"
        d="M86 78q8-10 17 0M139 78q8-10 17 0M111 91q5 6 10 0q5 6 10 0"
      />
      <path className="art-cat-nose" d="M117 84h8l-4 5Z" />
      <g transform="rotate(-6 122 134)">
        <rect className="art-front" x="90" y="114" width="64" height="40" rx="7" />
        <path className="art-shine" d="M97 114h22l-18 40h-4a7 7 0 0 1-7-7v-26a7 7 0 0 1 7-7Z" />
        <g className="art-percent is-light">
          <circle cx="115" cy="128" r="3.5" />
          <circle cx="130" cy="140" r="3.5" />
          <path d="M130 124l-15 20" />
        </g>
      </g>
      <g className="art-cat is-outlined">
        <ellipse cx="89" cy="138" rx="11" ry="9" />
        <ellipse cx="155" cy="131" rx="11" ry="9" />
        <ellipse cx="95" cy="172" rx="17" ry="11" />
        <ellipse cx="147" cy="172" rx="17" ry="11" />
      </g>
      <path className="art-ray" d="M199 40l-6 17M190 67v.1M216 47l-12 14M197 71v.1" />
    </svg>
  );
}
