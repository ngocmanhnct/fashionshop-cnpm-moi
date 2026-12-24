/** Nền trang trí của trang đăng nhập: các hình tròn tím mờ ở 4 góc và 1 ngôi sao (index.css). */
function AuthBackdrop() {
  return (
    <div className="auth-backdrop" aria-hidden="true">
      <span className="auth-orb auth-orb-top-left-back" />
      <span className="auth-orb auth-orb-top-left" />
      <span className="auth-orb auth-orb-top-right" />
      <span className="auth-orb auth-orb-bottom-left" />
      <span className="auth-orb auth-orb-bottom-right-back" />
      <span className="auth-orb auth-orb-bottom-right" />
      <svg className="auth-star" viewBox="0 0 48 48">
        <path d="M24 0c2 15 9 22 24 24-15 2-22 9-24 24-2-15-9-22-24-24C15 22 22 15 24 0Z" />
      </svg>
    </div>
  );
}

export default AuthBackdrop;
