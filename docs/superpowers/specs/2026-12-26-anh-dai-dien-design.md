# Ảnh đại diện của tài khoản

Ngày 26/12/2026. Khách hàng và quản trị viên đặt được ảnh đại diện; trước đó 2 web chỉ hiện chữ cái đầu của tên.

## Phạm vi

- Ai cũng chỉ đổi, gỡ ảnh của chính mình. Quản trị viên thấy ảnh của khách ở danh sách và chi tiết khách hàng, không sửa được.
- Phần đánh giá sản phẩm không hiện ảnh: tên khách ở đó đang rút gọn để giữ riêng tư.

## Lưu trữ

Ảnh nằm trong MongoDB, collection `account_avatar` (`_id` là mã tài khoản), không lưu ra ổ đĩa hay dịch vụ ngoài: không cần thêm volume, sửa Caddy hay thêm secret, và `mongodump` mỗi đêm sao lưu luôn. Ảnh tách khỏi `account` vì gần như API nào cũng đọc `account`. `account.avatarKey` giữ mã của ảnh đang dùng để dựng địa chỉ mà không phải đọc `account_avatar`; 2 nơi ghi trong cùng 1 giao dịch.

## API

| API | Quyền | Ghi chú |
| :-- | :-- | :-- |
| `PUT /api/auth/me/avatar` | Đăng nhập | Body là nội dung ảnh (JPEG, PNG, WebP), tối đa 500 KB. Loại ảnh xác định bằng các byte đầu, không tin `Content-Type`. Trả về tài khoản |
| `DELETE /api/auth/me/avatar` | Đăng nhập | Chưa có ảnh vẫn thành công. Trả về tài khoản |
| `GET /api/avatars/:key` | Công khai | Thẻ `<img>` không gửi được token. `key` ngẫu nhiên 16 byte, đổi mỗi lần đặt ảnh: không dò được theo mã tài khoản, trình duyệt giữ ảnh lâu dài mà không bị ảnh cũ |

`avatarUrl` (đường dẫn, hoặc null) có trong thông tin tài khoản và trong API khách hàng của quản trị. Lỗi: `AVATAR_INVALID` (400), `AVATAR_TOO_LARGE` (413), `AVATAR_NOT_FOUND` (404).

## Hai web

- `services/avatarImage.js`: cắt theo ô đã chọn, thu về tối đa 320×320, xuất JPEG. Ảnh điện thoại vài MB vẫn dùng được, thông tin kèm theo ảnh (vị trí chụp) bị bỏ.
- `components/Avatar.jsx`: hiện ảnh; chưa có ảnh hoặc ảnh lỗi thì hiện chữ cái đầu của tên.
- `components/AvatarActions.jsx`: nút đổi, gỡ ảnh, không phụ thuộc nút Lưu của form.
- `components/AvatarCropDialog.jsx`: khung cắt mở ra sau khi chọn ảnh: kéo hoặc phím mũi tên để dời, thanh trượt để phóng to (tối đa 4 lần), lưu lỗi thì giữ nguyên ô cắt. Trang quản trị mở khung này chồng lên hộp hồ sơ nên `Modal.jsx` (cả 2 web) chỉ cho hộp trên cùng nhận Esc.
- Cửa hàng: trang hồ sơ, menu tài khoản, thanh trên cùng. Quản trị: hộp hồ sơ, thanh trên cùng, danh sách và chi tiết khách hàng.
