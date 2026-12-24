/** Các dải sóng tím nhạt phía sau nội dung quản trị, chỉ để trang trí. */
function PageBackdrop() {
  return (
    <div className="page-backdrop" aria-hidden="true">
      <svg className="page-wave-top" viewBox="0 0 800 160" preserveAspectRatio="none">
        <path d="M0 160C140 150 230 110 330 60S520 10 560 0H800C740 90 560 70 440 110S200 165 0 160Z" />
      </svg>
      <svg className="page-wave-bottom" viewBox="0 0 600 260" preserveAspectRatio="none">
        <path d="M0 30C120 20 150 110 230 150S400 180 600 260H0Z" />
        <path d="M0 110C110 100 170 190 260 210S380 240 420 260H0Z" />
      </svg>
    </div>
  );
}

export default PageBackdrop;
