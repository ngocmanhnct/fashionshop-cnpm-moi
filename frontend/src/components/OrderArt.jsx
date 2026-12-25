// Hình vẽ trang trí của trang đơn hàng. Màu lấy từ biến qua các lớp .art-* nên tự đổi theo giao
// diện sáng, tối.

/** Túi mua sắm tím; sparkle thêm vài ngôi sao xung quanh. */
export function BagArt({ className = '', sparkle = true }) {
  return (
    <svg
      className={className}
      viewBox={sparkle ? '0 0 140 110' : '26 4 88 104'}
      aria-hidden="true"
      focusable="false"
    >
      <path className="art-handle" d="M58 40V28a16 16 0 0 1 32 0v12" />
      <path className="art-side" d="M94 36h10l8 68H98Z" />
      <path className="art-front" d="M38 36h58l6 68H30Z" />
      <path className="art-shine" d="M38 36h20l-10 68H30Z" />
      <path className="art-handle" d="M51 50V28a16 16 0 0 1 32 0v22" />
      <path
        className="art-heart"
        d="M67 88s-11-6.5-11-14a6 6 0 0 1 11-3.5A6 6 0 0 1 78 74c0 7.5-11 14-11 14Z"
      />
      {sparkle && (
        <>
          <path className="art-spark" d="M14 44l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" />
          <path className="art-spark" d="M122 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" />
          <path
            className="art-spark is-warm"
            d="M127 62l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5Z"
          />
        </>
      )}
    </svg>
  );
}

/** Thùng hàng giao tới. */
export function BoxArt({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 170 120" aria-hidden="true" focusable="false">
      <path className="art-ray" d="M14 74h14M18 48l13 6M32 26l9 11" />
      <path className="art-box-top" d="M52 40l50-20 58 16-50 22Z" />
      <path className="art-box-left" d="M52 40l58 18v62H52Z" />
      <path className="art-box-right" d="M160 36l-50 22v62h50Z" />
      <path className="art-box-tape" d="M74 31l58 17-10 4.5L64 35.5Z" />
      <path className="art-box-tape" d="M72 46l14 4.5v20l-14-4Z" />
    </svg>
  );
}
