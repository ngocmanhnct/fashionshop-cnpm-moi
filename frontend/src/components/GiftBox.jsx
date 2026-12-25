/** Hình hộp quà thắt nơ. Màu lấy từ các lớp .gift-* (index.css), khối chứa nó có thể đổi lại. */
function GiftBox() {
  return (
    <svg className="gift-box" viewBox="0 0 150 130" aria-hidden="true" focusable="false">
      <path className="gift-side" d="M22 58h106v62a6 6 0 0 1-6 6H28a6 6 0 0 1-6-6V58Z" />
      <path className="gift-lid" d="M18 38h114a5 5 0 0 1 5 5v17H13V43a5 5 0 0 1 5-5Z" />
      <path className="gift-ribbon" d="M66 38h18v88H66z" />
      <path
        className="gift-bow"
        d="M75 38C62 10 34 4 30 18s22 22 45 20Zm0 0c13-28 41-34 45-20S98 40 75 38Z"
      />
      <path className="gift-knot" d="M67 28h16v13H67z" />
    </svg>
  );
}

export default GiftBox;
