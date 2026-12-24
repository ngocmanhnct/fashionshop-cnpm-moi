# Tách trang quản trị thành web riêng

Ngày 24/12/2026. Hiện shop và trang quản trị là 1 ứng dụng React trong `frontend/`. Tách thành 2 mã nguồn, chạy thành 2 web, dùng chung backend `api/`.

## Quyết định đã chốt

| Câu hỏi | Chốt |
|---|---|
| Vị trí mã nguồn | Cùng repo. `frontend/` giữ tên, chỉ còn shop; thêm `admin/` cho web quản trị |
| Code dùng chung | Mỗi web giữ 1 bản riêng, không có gói `shared/`, không import chéo thư mục |
| Đường dẫn quản trị | Bỏ tiền tố `/admin`: `/`, `/products`, `/orders`... |
| Đăng nhập | Shop chỉ nhận `CUSTOMER`, web quản trị chỉ nhận `ADMIN`; phiên của 2 web tách nhau |
| Địa chỉ trên staging | Cùng tên miền, cổng riêng: `https://<STAGING_DOMAIN>:8443` |
| API | Không đổi đường dẫn, JSON, mã lỗi. `/api/admin/*` vẫn do `requireRole('ADMIN')` chặn |

## Địa chỉ

| Môi trường | Shop | Quản trị |
|---|---|---|
| `npm run dev` | http://localhost:5173 | http://localhost:5174 (`strictPort`) |
| Docker máy dev | http://localhost:3000 | http://localhost:3001 |
| Staging | `https://<STAGING_DOMAIN>` | `https://<STAGING_DOMAIN>:8443` |
| Demo dự phòng | http://localhost:8088 và link tunnel 1 | http://localhost:8089 và link tunnel 2 |

2 địa chỉ khác cổng hoặc khác tên miền là 2 origin, nên `localStorage` (token, giao diện sáng/tối) tự tách nhau, giữ nguyên tên khóa.

## Web quản trị `admin/`

Cùng công nghệ và cấu trúc với `frontend/`: React + Vite (JavaScript), `react-router`, axios, ESLint + Prettier, Vitest trong `tests/`, Playwright trong `e2e/`, Dockerfile 2 giai đoạn (Node build, Nginx phục vụ).

**Route**

| Đường dẫn | Trang |
|---|---|
| `/login` | Đăng nhập (trang duy nhất không cần đăng nhập) |
| `/` | Bảng điều khiển |
| `/products`, `/products/new`, `/products/:id` | Sản phẩm |
| `/categories`, `/brands` | Danh mục, thương hiệu |
| `/orders`, `/orders/:id` | Đơn hàng |
| `/customers`, `/customers/:id` | Khách hàng |
| `/segments`, `/segments/:code` | Phân nhóm |
| `/vouchers`, `/recommendations` | Mã giảm giá, hiệu quả gợi ý |
| `/profile` | Hồ sơ và đổi mật khẩu của admin |
| `*` | Trang 404 của web quản trị |

**Nguồn của từng phần**

- Chuyển hẳn từ `frontend/` (xóa bên shop): 14 trang trong `pages/admin/` (đặt thẳng vào `admin/src/pages/`), các component và service chỉ quản trị dùng (`AdminLayout`, `RequireAdmin`, `NamedResourceManager`, `VariantManager`, `VoucherForm`, `StatTile`, `adminMenu.js`, `dashboardApi.js`...).
- Chép thành bản riêng: 21 file cả 2 bên cùng dùng (`apiClient`, `format`, `errorMessage`, `useAuth`, `Icon`, `Pagination`, `OrderContent`...), provider `Auth`, `Confirm`, `Toast` cùng component của chúng, `ThemeSwitch`, `theme.js`, `ProfilePage`, `usePressRipple`.
- Không chép: giỏ hàng, yêu thích, khảo sát, gợi ý, `App.css` (không nơi nào import), thư mục ảnh `anh-*`.
- Viết mới: khung trang có thanh trên cùng (logo, lời chào mở bảng "Hồ sơ", "Đăng xuất", công tắc sáng/tối), trang đăng nhập gọn (không đăng ký, không đăng nhập Google), trang 404.

**CSS.** `admin/src/index.css` là bản sao đã bỏ các phần chỉ shop dùng. Vẫn dùng biến ở `:root`, không viết mã màu trực tiếp.

**Biến lúc build**

| Biến | Dùng để | Mặc định |
|---|---|---|
| `VITE_API_BASE_URL` | Gọi backend (như shop) | `http://localhost:8080` |
| `VITE_SHOP_URL` | Lấy ảnh sản phẩm, liên kết "Quên mật khẩu" | `http://localhost:5173` khi `npm run dev`, `http://localhost:3000` ở bản build |

Ảnh sản phẩm lưu dạng `/anh-hm/<mã>.webp`, nằm trong `frontend/public/` (34 MB). Web quản trị ghép `VITE_SHOP_URL` vào trước khi địa chỉ ảnh bắt đầu bằng `/`; địa chỉ đầy đủ `https://...` thì giữ nguyên.

## Shop `frontend/`

- Bỏ route `/admin/*`, nút "Quản trị" (thanh trên cùng, ngăn kéo, trang chủ) và các nhánh `role === 'ADMIN'` không còn xảy ra.
- `RequireCustomer` và `RequireLogin` gộp thành 1 vì shop chỉ còn 1 vai trò; `landingPath` chỉ còn: trang đang muốn vào, không có thì trang chủ.
- Sau khi tách, dò lại import: file nào shop không còn dùng thì xóa. `App.css` có sẵn từ trước, không thuộc việc này nên để nguyên.

## Đăng nhập theo vai trò

Kiểm tra trong `AuthProvider` của từng web, ở 2 chỗ:

1. **Lúc đăng nhập:** backend trả tài khoản sai vai trò thì không lưu token, báo lỗi ngay trên form.
   - Shop: "Tài khoản quản trị không dùng được ở cửa hàng. Vui lòng đăng nhập ở trang quản trị."
   - Quản trị: "Tài khoản này không có quyền quản trị."
2. **Lúc mở lại trang (`/api/auth/me`):** token còn hạn nhưng sai vai trò thì xóa token, coi như chưa đăng nhập. Cần cho phiên admin đã lưu ở shop từ trước khi tách.

Đây chỉ là tiện cho người dùng, lớp chặn thật vẫn ở backend. Admin quên mật khẩu thì dùng trang có sẵn của shop (`FRONTEND_URL` không đổi), đặt xong quay lại web quản trị đăng nhập.

## Backend

Chỉ đổi cấu hình `CORS_ALLOWED_ORIGINS`: thêm địa chỉ web quản trị ở cả 3 file compose, và thêm `http://localhost:5174` vào giá trị mặc định trong `api/src/config/env.ts`.

## Triển khai

- **`docker-compose.yml`:** thêm service `admin` (cổng 3001).
- **Staging:** thêm service `admin`; Caddy mở thêm cổng 8443 với khối `{$STAGING_DOMAIN}:8443`: `/api/*` sang `backend`, còn lại sang `admin`. Phần header bảo mật viết 1 lần, 2 khối cùng dùng. Image build với `VITE_API_BASE_URL=/`, `VITE_SHOP_URL=https://<STAGING_DOMAIN>`.
- **Demo dự phòng:** Caddy mở thêm cổng 8089, thêm 1 container tunnel. `chay-demo.bat` lấy và in 2 link, ghi cả 2 vào `link-demo.txt`. `VITE_SHOP_URL` lấy theo link shop nên mỗi lần chạy phải build lại phần JS của `admin`.
- **`ci.yml`:** thêm job "Admin (React + Vite)" giống job frontend; job "Docker images" giữ tên, build 4 image rồi chạy E2E của cả 2 web; job deploy cần thêm job admin, đẩy thêm image `admin`.
- **`rollback.yml`:** kiểm tra thêm image `admin`; commit chưa có `admin/Dockerfile` thì từ chối với thông báo rõ.
- **`sonar-project.properties`:** thêm `admin/src`, `admin/tests`, `admin/e2e` và file độ phủ. SonarQube có thể báo trùng code ở các file chép: chấp nhận, không loại trừ khỏi phép đo.

**Việc phải làm tay (người có quyền Azure và quản lý repo):**

1. Mở cổng TCP 8443 (Inbound rule) cho máy ảo staging, nên làm trước khi merge vào `main`. Chưa mở thì chỉ web quản trị không vào được từ ngoài, shop không bị ảnh hưởng.
2. Thêm job "Admin (React + Vite)" vào danh sách check bắt buộc của `main`.

## Kiểm thử

- Test Vitest của trang, component, service quản trị chuyển sang `admin/tests/`. Test của phần chép có ở cả 2 bên. Tổng số ca kiểm tra không được giảm, trừ ca của hành vi đã bỏ (nút "Quản trị", chuyển hướng admin trong shop).
- Test mới: từ chối sai vai trò lúc đăng nhập và lúc mở lại trang (cả 2 web), ghép địa chỉ ảnh, từng route của web quản trị vẽ đúng trang.
- E2E: `admin-order.spec.js` chuyển sang `admin/e2e/` (địa chỉ gốc :3001) kèm bản riêng của `helpers.js`; các file còn lại ở `frontend/e2e/`.
- So giao diện: chụp từng trang quản trị trước và sau khi tách, ở cả giao diện sáng và tối, màn hình rộng và hẹp.

## Tài liệu cần sửa

`CLAUDE.md`, `README.md`, `docs/dac-ta-yeu-cau.md` (đường dẫn `/admin`, Mục 11 và sơ đồ triển khai), `docs/coding-convention.md`, `docs/he-thong-giao-dien.md`, `deploy/staging/README.md`, `deploy/du-phong/README.md`.

## Xong khi

1. `docker compose up -d --build --wait` chạy đủ 5 container; shop ở :3000, quản trị ở :3001.
2. Shop không còn mã nguồn trang quản trị: `frontend/src` không gọi `/api/admin/`.
3. Không file nào trong `admin/` import từ `frontend/` và ngược lại.
4. Khách không đăng nhập được web quản trị, admin không đăng nhập được shop, thông báo đúng như trên.
5. Ảnh trong danh sách sản phẩm của web quản trị hiện đủ.
6. ESLint, Prettier, Vitest của 2 web, kiểm tra và test của `api/`, E2E của 2 web đều qua.

## Ngoài phạm vi

Thiết kế lại giao diện quản trị, thêm chức năng quản trị mới, tách `api/`, tên miền riêng cho web quản trị, nhiều cấp quyền admin.
