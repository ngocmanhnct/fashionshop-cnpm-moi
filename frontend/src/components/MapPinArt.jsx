/** Hình vẽ ghim vị trí trên tấm bản đồ gấp. Màu lấy từ biến qua các lớp .art-* (index.css). */
function MapPinArt({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 160 130" aria-hidden="true" focusable="false">
      <path className="art-map" d="M30 70l32 8-18 38L4 92Z" />
      <path className="art-map is-dark" d="M62 78l36-8 14 42-36 14-32-10Z" />
      <path className="art-map" d="M98 70l32 6 26 34-44 2Z" />
      <path className="art-pin-shade" d="M78 96c12-4 26-3 30 1s-14 8-30-1Z" />
      <path
        className="art-front"
        fillRule="evenodd"
        d="M78 96S46 62 46 38a32 32 0 0 1 64 0c0 24-32 58-32 58Zm0-42a16 16 0 1 0 0-32 16 16 0 0 0 0 32Z"
      />
      <path
        className="art-shine"
        d="M78 6a32 32 0 0 0-32 32c0 24 32 58 32 58S56 60 56 38A24 32 0 0 1 78 6Z"
      />
      <path className="art-ray is-warm" d="M126 36l9-7M129 49l11 1" />
    </svg>
  );
}

export default MapPinArt;
