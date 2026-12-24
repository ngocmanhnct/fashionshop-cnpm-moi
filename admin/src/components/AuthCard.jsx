/**
 * Thẻ trắng của trang đăng nhập: tiêu đề rồi tới form truyền qua children.
 */
function AuthCard({ title, children }) {
  return (
    <div className="auth-card">
      <h1>{title}</h1>
      {children}
    </div>
  );
}

export default AuthCard;
