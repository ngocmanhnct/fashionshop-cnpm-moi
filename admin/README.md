# admin: web quản trị

React 19 + Vite (JavaScript), `react-router` v8, `react-i18next` (tiếng Việt và tiếng Anh), gọi backend qua axios. Là mã nguồn riêng, không import gì từ `frontend/` (cửa hàng): phần giống nhau (`apiClient`, `Icon`, `format`...) mỗi web giữ 1 bản, sửa lỗi ở phần này thì xem bản bên kia có cần sửa không.

Chỉ tài khoản vai trò `ADMIN` đăng nhập được (`src/services/accountRole.js`); backend chặn thật ở `/api/admin/*`. Tài khoản quản trị đầu tiên do backend tạo từ `ADMIN_EMAIL`, `ADMIN_PASSWORD`.

## Cấu trúc `src/`

| Thư mục              | Nội dung                                                                                                                               |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `pages/`             | Mỗi tệp 1 trang: bảng điều khiển, sản phẩm, danh mục, thương hiệu, đơn hàng, khách hàng, phân nhóm, mã giảm giá, hiệu quả gợi ý, hồ sơ |
| `components/`        | `Layout` (thanh trên cùng), `AdminLayout` (menu trái), thành phần của các trang                                                        |
| `context/`, `hooks/` | Đăng nhập (`useAuth`), hộp hỏi lại (`useConfirm`), thông báo nổi (`useToast`)                                                          |
| `services/`          | Gọi API, menu quản trị (`adminMenu.js`), địa chỉ cửa hàng (`shopUrl.js`)                                                               |
| `locales/`           | Chữ tiếng Việt (`vi/`) và tiếng Anh (`en/`) hiện trên trang, đọc qua `i18n.js`; cách thêm chữ: `docs/coding-convention.md` Mục 2.7     |

## Lệnh (trong `admin/`)

```powershell
npm install
npm run dev              # http://localhost:5174, cần backend đang chạy
npx prettier --write .   # format
npx eslint .             # lint
npm test                 # Vitest (tests/), không cần backend
npm run test:coverage    # kèm độ phủ: coverage/index.html
npm run test:e2e         # Playwright (e2e/), cần cả cụm: docker compose up -d --build --wait
npm run build            # bản build vào dist/
```

## Biến lúc build

| Biến                | Dùng để                                                                                 | Mặc định                                                        |
| ------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `VITE_API_BASE_URL` | Địa chỉ backend                                                                         | `http://localhost:8080`                                         |
| `VITE_SHOP_URL`     | Địa chỉ cửa hàng: ảnh sản phẩm (nằm trong `frontend/public/`), liên kết "Quên mật khẩu" | `http://localhost:5173` khi `npm run dev`, bản build là `:3000` |

Ảnh sản phẩm không hiện khi chạy `npm run dev`: cửa hàng chưa chạy ở cổng 5173.
