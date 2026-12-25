import Icon from './Icon';

/** 2 túi mua sắm, dùng chung màu với các hình vẽ .art-* khác. */
function ShoppingBags() {
  return (
    <svg className="shop-banner-art" viewBox="0 0 330 200" aria-hidden="true" focusable="false">
      <ellipse className="shop-bag-shadow" cx="190" cy="184" rx="130" ry="9" />
      <path className="art-handle is-pale" d="M228 72V50a19 19 0 0 1 38 0v22" />
      <path className="shop-bag-pale-side" d="M286 62h12l12 122h-20Z" />
      <path className="shop-bag-pale" d="M206 62h80l8 122h-96Z" />
      <path className="art-handle is-pale" d="M218 82V54a19 19 0 0 1 38 0v28" />
      <path className="art-handle" d="M128 56V36a25 25 0 0 1 50 0v20" />
      <path className="art-side" d="M194 46h16l16 138h-24Z" />
      <path className="art-front" d="M96 46h98l10 138H80Z" />
      <path className="art-shine" d="M96 46h32l-14 138H80Z" />
      <path className="art-handle" d="M116 70V38a25 25 0 0 1 50 0v32" />
      <path
        className="art-heart"
        d="M142 144s-20-12-20-26a11 11 0 0 1 20-6.500 11 11 0 0 1 20 6.500c0 14-20 26-20 26Z"
      />
      <path className="art-spark" d="M34 72l5 14 14 5-14 5-5 14-5-14-14-5 14-5Z" />
      <path
        className="art-spark"
        d="M70 28l3.500 9 9 3.500-9 3.500-3.500 9-3.500-9-9-3.500 9-3.500Z"
      />
    </svg>
  );
}

/**
 * Ô mở đầu trang danh sách sản phẩm. Đang tìm theo từ khóa thì chỉ hiện tiêu đề kết quả để danh
 * sách nằm gần đầu trang hơn. onStart: bấm "Mua sắm ngay" (cuộn tới danh sách).
 */
function ShopBanner({ keyword, onStart }) {
  if (keyword) {
    return (
      <header className="shop-banner is-compact">
        <h1>Kết quả tìm kiếm cho “{keyword}”</h1>
      </header>
    );
  }
  return (
    <header className="shop-banner">
      <div className="shop-banner-text">
        <h1>
          Sản phẩm <br />
          thời trang hot nhất
        </h1>
        <p>Phong cách dẫn đầu xu hướng</p>
        <button type="button" className="btn shop-banner-cta" onClick={onStart}>
          Mua sắm ngay
          <Icon name="arrow" size={18} />
        </button>
      </div>
      <ShoppingBags />
    </header>
  );
}

export default ShopBanner;
