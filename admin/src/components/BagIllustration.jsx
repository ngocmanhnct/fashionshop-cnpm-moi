const LEAVES = [-62, -34, 34, 62];

/** Hình túi mua sắm cho khối chưa có dữ liệu, chỉ để trang trí. */
function BagIllustration() {
  return (
    <svg className="bag-illustration" viewBox="0 0 260 180" aria-hidden="true">
      <ellipse className="bag-shadow" cx="130" cy="168" rx="112" ry="6" />
      {LEAVES.map((angle) => (
        <path
          key={angle}
          className="bag-leaf"
          d="M130 168C104 130 106 84 130 58C154 84 156 130 130 168Z"
          transform={`translate(${angle > 0 ? 34 : -34} 0) rotate(${angle} 130 168)`}
        />
      ))}
      <path className="bag-handle is-back" d="M122 62V44a20 20 0 0 1 40 0v18" />
      <path className="bag-side" d="M164 54h22l12 114h-34Z" />
      <path className="bag-front" d="M78 54h86v114H68Z" />
      <path className="bag-handle" d="M100 70V44a20 20 0 0 1 40 0v26" />
      <path className="bag-star" d="M40 44l3.5 9.5L53 57l-9.5 3.5L40 70l-3.5-9.5L27 57l9.5-3.5Z" />
      <path
        className="bag-star"
        d="M214 18l2.5 6.5L223 27l-6.5 2.5L214 36l-2.5-6.5L205 27l6.5-2.5Z"
      />
    </svg>
  );
}

export default BagIllustration;
