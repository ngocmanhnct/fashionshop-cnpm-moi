# Kế hoạch tách trang quản trị thành web riêng

> **For agentic workers:** REQUIRED SUB-SKILL: Use tllq-workflow:itz-subagent-driven-development (recommended) or tllq-workflow:itz-executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `frontend/` chỉ còn shop, `admin/` là web quản trị độc lập, 2 web chạy riêng và dùng chung `api/`.

**Architecture:** Dựng `admin/` từ các file quản trị của `frontend/` (chuyển) và các file dùng chung (chép), rồi mới gỡ phần quản trị khỏi shop. Mỗi web tự kiểm tra vai trò trong `AuthProvider`. Cuối cùng nối vào Docker, Caddy, CI, tài liệu.

**Tech Stack:** React 19, Vite 8, react-router 8, axios, Vitest 5, Playwright, Nginx, Caddy, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-24-tach-web-quan-tri-design.md`

## Global Constraints

- Không import chéo giữa `frontend/` và `admin/`, không tạo gói dùng chung.
- Không đổi API: đường dẫn, JSON, mã lỗi giữ nguyên.
- Cổng: dev 5173/5174, Docker 3000/3001, staging 443/8443, demo 8088/8089.
- Thông báo ở shop: "Tài khoản quản trị không dùng được ở cửa hàng. Vui lòng đăng nhập ở trang quản trị."
- Thông báo ở web quản trị: "Tài khoản này không có quyền quản trị."
- CSS dùng biến ở `:root`, không viết mã màu trực tiếp. Chú thích, thông báo viết tiếng Việt.
- `.sh` là LF, `.bat` là CRLF. Trên Windows chạy Prettier với `--end-of-line auto` (Git đổi CRLF lúc checkout).
- Mốc trước khi tách: `frontend/` 63 file test, 491 ca, đều qua.

---

### Task 1: Dựng `admin/` chạy được, có đủ test

**Files:**
- Create (chép cấu hình): `admin/{package.json,package-lock.json,.gitignore,.dockerignore,.prettierrc.json,eslint.config.js,vite.config.js,index.html,Dockerfile,nginx.conf,README.md}`, `admin/public/favicon.png`
- Create (chuyển): 14 trang `frontend/src/pages/admin/*` → `admin/src/pages/`, component và service chỉ quản trị dùng
- Create (chép): 21 file dùng chung, `Modal`, `ConfirmDialog`, `Toast`, `ThemeSwitch`, `AuthCard`, `AuthField`, `ProfilePage`, `theme.js`, `useTheme`, `usePressRipple`, provider `Auth`, `Confirm`, `Toast`
- Create (mới): `admin/src/{main.jsx,App.jsx}`, `components/{Layout,AccountMenu}.jsx`, `pages/{LoginPage,NotFoundPage}.jsx`, `services/{accountRole,authApi,returnPath,shopUrl}.js`
- Test: `admin/tests/**`

**Interfaces:**
- Produces: `assertRole(account)` ném lỗi dạng `{ response: { status: 403, data: { detail } } }`; `shopUrl(path)`; `imageUrl(url)`; `landingPath(from)`; route không có tiền tố `/admin`; `npm test`, `npm run build`, `npm run test:e2e`.

- [ ] **Bước 1: Viết test cho phần mới (chưa có code nên phải đỏ)**

```js
// admin/tests/services/shopUrl.test.js
it('ảnh trong thư mục public của shop thì ghép địa chỉ shop, địa chỉ đầy đủ giữ nguyên', () => {
  expect(imageUrl('/anh-hm/0682238003.webp')).toBe('http://localhost:5173/anh-hm/0682238003.webp');
  expect(imageUrl('https://cdn.example/a.webp')).toBe('https://cdn.example/a.webp');
});
```

```jsx
// admin/tests/context/AuthProvider.test.jsx
it('tài khoản khách hàng đăng nhập thì báo không có quyền, không lưu token', async () => {
  vi.mocked(authApi.login).mockResolvedValue({ ...AUTH, account: { ...ACCOUNT, role: 'CUSTOMER' } });
  const { result } = renderAuth();
  await expect(act(() => result.current.login('khach@example.com', 'x'))).rejects.toMatchObject({
    response: { data: { detail: 'Tài khoản này không có quyền quản trị.' } },
  });
  expect(result.current.user).toBeNull();
  expect(getToken()).toBeNull();
});
```

Cùng file: token cũ của khách (`getMe` trả `CUSTOMER`) thì xóa token. `admin/tests/App.test.jsx`: mỗi route vẽ đúng tiêu đề trang, chưa đăng nhập thì tới `/login`.

- [ ] **Bước 2: Chép/chuyển file, đổi đường dẫn import và liên kết**

Trang: `'../../` → `'../`. Liên kết: `/admin/x` → `/x`, `/admin` → `/`, giữ nguyên `/api/admin/`.

- [ ] **Bước 3: Viết code mới**

```js
// admin/src/services/accountRole.js
const WRONG_ROLE = 'Tài khoản này không có quyền quản trị.';

export function assertRole(account) {
  if (account.role === 'ADMIN') return;
  const error = new Error(WRONG_ROLE);
  error.response = { status: 403, data: { detail: WRONG_ROLE } };
  throw error;
}
```

```js
// admin/src/services/shopUrl.js
const DEFAULT_URL = import.meta.env.DEV ? 'http://localhost:5173' : 'http://localhost:3000';
const SHOP_URL = (import.meta.env.VITE_SHOP_URL || DEFAULT_URL).replace(/\/+$/, '');

export function shopUrl(path) {
  return `${SHOP_URL}${path}`;
}

export function imageUrl(url) {
  return url.startsWith('/') ? shopUrl(url) : url;
}
```

`AuthProvider`: gọi `assertRole` trước `saveToken` lúc đăng nhập và trong `getMe().then(...)`; nhánh `catch` có sẵn đã xóa token khi 403.

- [ ] **Bước 4: CSS**

`admin/src/index.css`: bỏ mọi quy tắc cần class không xuất hiện trong `admin/src` (lọc bằng script theo class, soát lại tay), `--header-height: 71px`, trang đăng nhập không có ảnh người mẫu.

- [ ] **Bước 5: Kiểm tra** — trong `admin/`: `npx vitest run`, `npx eslint .`, `npx prettier --check --end-of-line auto .`, `npm run build`. Tất cả qua.

- [ ] **Bước 6: So giao diện** với ảnh chụp trước khi tách (sáng/tối, 1440px và 390px) trên cùng CSDL.

- [ ] **Bước 7: Commit** `feat(admin): web quản trị riêng trong admin/`

### Task 2: Gỡ phần quản trị khỏi `frontend/`

**Files:**
- Delete: `frontend/src/pages/admin/`, component, service, test chỉ quản trị dùng; `components/RequireCustomer.jsx`
- Modify: `App.jsx`, `Layout.jsx`, `HomeHero.jsx`, `AccountMenu.jsx`, `AccountLayout.jsx`, `ProductDetail.jsx`, `RecommendationGrid.jsx`, `useWishlist.js`, `CartProvider.jsx`, `SurveyPage.jsx`, `LoginPage.jsx`, `returnPath.js`, `AuthProvider.jsx`, `index.css`, test tương ứng
- Create: `frontend/src/services/accountRole.js`

**Interfaces:**
- Produces: `RequireLogin` là lớp chặn duy nhất của shop; `landingPath(from)`; `assertRole(account)` chỉ nhận `CUSTOMER`.

- [ ] **Bước 1: Viết test đỏ** trong `frontend/tests/context/AuthProvider.test.jsx`: admin đăng nhập thì lỗi có thông báo của shop, không lưu token; token admin cũ thì bị xóa. `returnPath.test.js`: `landingPath('/checkout')` là `/checkout`, `landingPath(undefined)` là `/`.
- [ ] **Bước 2: Sửa code**, `accountRole.js` giống bên `admin/` nhưng nhận `CUSTOMER` và dùng thông báo của shop.
- [ ] **Bước 3: Dò file, class CSS không còn dùng** bằng script import và script class, xóa phần do việc tách để lại. Giữ `App.css`.
- [ ] **Bước 4: Kiểm tra** — `npx vitest run`, `npx eslint .`, `npx prettier --check --end-of-line auto .`, `npm run build`; `grep -r "/api/admin" frontend/src` không ra gì; tổng số ca của 2 web từ 491 trở lên (trừ ca của hành vi đã bỏ).
- [ ] **Bước 5: Commit** `feat(frontend): bỏ trang quản trị khỏi shop`

### Task 3: E2E cho 2 web

**Files:**
- Move: `frontend/e2e/admin-order.spec.js` → `admin/e2e/admin-order.spec.js`
- Create: `admin/e2e/helpers.js`, `admin/playwright.config.js` (địa chỉ gốc `http://localhost:3001`)
- Modify: `frontend/e2e/helpers.js` (bỏ hàm chỉ test quản trị dùng)

- [ ] **Bước 1:** Sửa đường dẫn trong test: vào `/login`, sau đăng nhập URL kết thúc bằng `/`. Thêm ca: khách đăng nhập web quản trị thì thấy "Tài khoản này không có quyền quản trị."; bên shop thêm ca admin đăng nhập thì thấy thông báo của shop.
- [ ] **Bước 2:** Chạy cả 2 bộ trên hệ thống thật (backend cổng tạm, 2 web bản build). Tất cả qua.
- [ ] **Bước 3: Commit** `test(e2e): tách test E2E theo từng web`

### Task 4: Docker, CORS, Caddy, CI

**Files:**
- Modify: `docker-compose.yml`, `api/src/config/env.ts:19`, `deploy/staging/{docker-compose.yml,Caddyfile}`, `deploy/du-phong/may-ca-nhan/{docker-compose.yml,Caddyfile,chay-demo.bat}`, `.github/workflows/{ci,rollback}.yml`, `sonar-project.properties`, `.gitignore`

**Interfaces:**
- Consumes: build arg `VITE_API_BASE_URL`, `VITE_SHOP_URL` của `admin/Dockerfile` (Task 1).
- Produces: image `admin`, service `admin`.

- [ ] **Bước 1:** Compose máy dev: service `admin`, cổng `3001:80`; `CORS_ALLOWED_ORIGINS` thêm 5174, 3001. `env.ts`: mặc định `http://localhost:5173,http://localhost:5174`.
- [ ] **Bước 2:** Staging: Caddy mở `8443:8443` (TCP, UDP), khối `{$STAGING_DOMAIN}:8443`, header bảo mật đưa vào snippet dùng chung.
- [ ] **Bước 3:** Demo: Caddy cổng 8089, service `cloudflared-admin`, `chay-demo.bat` lấy 2 link.
- [ ] **Bước 4:** `ci.yml`: job "Admin (React + Vite)", build 4 image, E2E 2 web, SonarQube tải thêm độ phủ, deploy đẩy thêm image. `rollback.yml`: từ chối commit chưa có `admin/Dockerfile`, kiểm tra thêm image `admin`.
- [ ] **Bước 5: Kiểm tra** — `docker compose config -q` cho 3 file, `caddy validate` cho 2 Caddyfile, đọc YAML của 2 workflow bằng trình phân tích, `api/`: typecheck, ESLint, Vitest. Có Docker thì build image `admin` và chạy thử.
- [ ] **Bước 6: Commit** `ci: build, kiểm tra và deploy web quản trị riêng`

### Task 5: Tài liệu

**Files:** `CLAUDE.md`, `README.md`, `frontend/README.md`, `docs/{dac-ta-yeu-cau,coding-convention,he-thong-giao-dien,README}.md`, `deploy/staging/README.md`, `deploy/du-phong/README.md`

- [ ] **Bước 1:** Sửa cấu trúc, lệnh, địa chỉ, đường dẫn `/admin`, sơ đồ triển khai (Mục 11), việc làm tay (mở cổng 8443, thêm check bắt buộc).
- [ ] **Bước 2:** `git grep -n "/admin"` trong tài liệu: không còn chỗ nào nói trang quản trị nằm trong shop.
- [ ] **Bước 3: Commit** `docs: cập nhật tài liệu theo 2 web riêng`

### Task 6: Kiểm tra cuối

- [ ] Chạy lại toàn bộ: Vitest, ESLint, Prettier, build của 2 web; kiểm tra và test của `api/`; E2E 2 web.
- [ ] Đối chiếu từng mục "Xong khi" của spec, báo rõ mục nào chưa kiểm tra được trên máy này.
