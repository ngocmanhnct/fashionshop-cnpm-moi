# Website bán hàng có tích hợp học máy trong gợi ý mua hàng và phân nhóm khách hàng

- **Đồ án môn Các công nghệ phần mềm mới**, HCMUTE, ngành Công nghệ phần mềm
- **Sinh viên:** Đoàn Ngọc Mạnh (23110124)
- **Mã nguồn:** https://github.com/ngocmanhnct/fashionshop-cnpm-moi

Website thương mại điện tử (danh mục sản phẩm H&M, trước 04/12/2026 là Tiki) tích hợp học máy cho hai bài toán:
- **Gợi ý mua hàng:** hybrid, kết hợp gợi ý theo nội dung, sản phẩm hay mua cùng, khảo sát sở thích lần đầu, loại hàng quan tâm và bán chạy/đang bán chạy; cập nhật gần thời gian thực theo hành vi của khách (trang chủ có hàng "Vì bạn vừa xem"). Khi đủ dữ liệu (từ 5.000 lượt mua trúng ứng viên trong 5 tuần), mô hình xếp hạng học máy (gradient boosting) thay công thức.
- **Phân nhóm khách hàng:** K-Means trên R, F, M, chọn K bằng Elbow và Silhouette.

| Thành phần | Công nghệ | Thư mục |
|---|---|---|
| Backend API | Express 5 (TypeScript), Mongoose | `api/` |
| Cửa hàng (web cho khách) | React + Vite, hệ thống giao diện ở `docs/he-thong-giao-dien.md` | `frontend/` |
| Trang quản trị (web riêng) | React + Vite | `admin/` |
| Dịch vụ học máy | FastAPI (Python, uv) | `ml-service/` |
| Cơ sở dữ liệu | MongoDB 8.0 (replica set) | Lược đồ: `api/src/modules/*/*.model.ts` |
| Triển khai | Docker Compose, GitHub Actions, Caddy | `deploy/staging/`, `.github/workflows/` |
| Tài liệu | Đặc tả, coding convention, hệ thống giao diện, Postman | `docs/` |

## 1. Môi trường triển khai thực tế

- **Staging:** https://fashionshop-staging.eastasia.cloudapp.azure.com. Trang quản trị ở cùng tên miền, cổng 8443. Mỗi lần merge vào `main`, CI tự build và deploy lên đây. Từ 14/12/2026 máy ảo chỉ bật khi demo để giữ credit Azure, nên lúc máy tắt trang không mở được và job "Deploy staging" báo lỗi kết nối SSH (xem bảng nợ kỹ thuật).
- **Giám sát:** UptimeRobot (gói miễn phí) kiểm tra `/actuator/health` (phải có `"status":"UP"`) và trang chủ staging mỗi 5 phút, gửi email khi lỗi. Trang trạng thái công khai: https://stats.uptimerobot.com/hOhfzy7MHT.
- **Sao lưu và rollback:** staging tự sao lưu CSDL mỗi đêm (giữ 7 bản); quay về bản cũ bằng workflow "Rollback staging" trong tab Actions. Hướng dẫn khôi phục: [deploy/staging/README.md](deploy/staging/README.md).
- **Tài khoản test:** tài khoản quản trị viên và tài khoản khách hàng mẫu được gửi riêng cho giảng viên. Mật khẩu không ghi trong repository để đảm bảo 0 secret bị lộ.
- **Thanh toán:** VNPay môi trường test (từ 17/12/2026 là `sandbox.vnpaytest.vn`, PR #216; thẻ test của VNPay, không trừ tiền thật).

## 2. Hướng dẫn chạy máy nội bộ

**Yêu cầu:** Docker Desktop, Node.js 22 trở lên, Python và [uv](https://docs.astral.sh/uv/).

```powershell
# 1. Cấu hình: tạo .env từ mẫu rồi điền JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
#    (VNPAY_* chỉ cần khi thử thanh toán)
copy .env.example .env

# 2. Cơ sở dữ liệu (MongoDB trong Docker, cổng 27018)
docker compose up -d --wait mongo

# 3. Backend (cổng 8080). Không tự đọc .env: nạp biến vào terminal trước.
#    Lần chạy đầu tự nạp 8.712 sản phẩm mẫu (khoảng 15 giây) và tạo tài khoản admin
cd api
npm ci
Get-Content ..\.env | Where-Object { $_ -match '^\w+=' } | ForEach-Object { $k, $v = $_ -split '=', 2; Set-Item "env:$k" $v }
npm run dev

# 4. Dịch vụ học máy (terminal khác)
cd ml-service
uv run fastapi dev app/main.py

# 5. Cửa hàng (terminal khác): http://localhost:5173
cd frontend
npm install
npm run dev

# 6. Trang quản trị (terminal khác): http://localhost:5174, đăng nhập bằng ADMIN_EMAIL, ADMIN_PASSWORD.
#    Ảnh sản phẩm lấy từ cửa hàng nên bước 5 cũng phải đang chạy
cd admin
npm install
npm run dev
```

**Chạy cả cụm bằng Docker (không cần cài Node, uv):** sau bước 1, chạy `docker compose up -d --build --wait` ở gốc repo, mở cửa hàng ở http://localhost:3000, trang quản trị ở http://localhost:3001 (backend ở cổng 8080). Tắt backend, ml-service đang chạy trên máy trước để không trùng cổng.

**Dữ liệu mẫu cho trang quản trị:** chạy bằng Docker thì lần đầu backend tự nạp 28 khách, 253 đơn hàng, đánh giá, mã giảm giá và lượt gợi ý (`api/seed/demo-data.json.gz`), ngày tháng dời tới gần hôm chạy. Chỉ nạp khi CSDL chưa có khách hay đơn nào; đặt `DEMO_SEED_ENABLED=false` trong `.env` để tắt. Các khách này không đăng nhập được. Đã chạy dự án từ trước và muốn có dữ liệu này thì phải xóa CSDL cũ (`docker compose down -v`, mất toàn bộ dữ liệu đang có).

**Dữ liệu khách mô phỏng (để thấy gợi ý và phân nhóm):** trong `ml-service/`, đặt `SIM_DEMO_PASSWORD` rồi chạy `uv run python -m app.simulation`: sinh khoảng 300 khách `@mophong.test` và 6 tài khoản demo (`demo.vip`, `demo.tietkiem`, `demo.ngungmua`, `demo.chixem`, `demo.khaosat`, `demo.moi`). Chi tiết ở [ml-service/README.md](ml-service/README.md).

**Kiểm thử:**
- Backend: `npx vitest run` trong `api/` (tự bật MongoDB tạm; `npm run test:coverage` kèm độ phủ).
- ML service: `uv run pytest` trong `ml-service/`.
- Hai web: `npm test` trong `frontend/` và trong `admin/` (Vitest, không cần backend; `npm run test:coverage` kèm độ phủ).
- Đầu cuối (E2E): sau `docker compose up -d --build --wait`, chạy `npm run test:e2e` trong `frontend/` (Playwright: đăng nhập, giỏ hàng, đặt hàng) và trong `admin/` (chặn sai vai trò, đổi trạng thái đơn; cách đặt biến admin xem `docs/coding-convention.md` Mục 2.6).
- API: import `docs/postman/fashion-shop.postman_collection.json` vào Postman.

**Lỗi hay gặp:**
- MongoDB trong Docker dùng cổng 27018, không đụng MongoDB cài sẵn trên Windows (27017). MongoDB cài sẵn không dùng được cho dự án nếu chưa bật replica set.
- Muốn nạp lại dữ liệu mẫu từ đầu: `docker compose down -v`, sau đó làm lại bước 2 và 3. Lệnh này xóa dữ liệu local.

## 3. Danh mục nợ kỹ thuật (Technical Debt)

| Vị trí / Mô-đun | Vấn đề hiện tại | Rủi ro | Kế hoạch xử lý |
|---|---|---|---|
| Ảnh sản phẩm | 4.191/4.212 sản phẩm mẫu H&M có ảnh thật (1 ảnh mỗi sản phẩm, màu bán nhiều nhất, `frontend/public/anh-hm/`); 21 sản phẩm còn lại và mọi biến thể màu khác dùng chung ảnh đó hoặc ảnh minh họa theo danh mục. 4.500 sản phẩm của 9 thương hiệu khác đều có 1 ảnh thật (`frontend/public/anh-myntra/`), mỗi sản phẩm 1 màu | Ảnh có thể không khớp màu của biến thể khách đang chọn | Khi bán thật, admin nhập ảnh riêng cho từng sản phẩm (đã có ô ảnh trong trang quản trị sản phẩm) |
| SonarQube Cloud | Cổng chất lượng mới chỉ để báo cáo, chưa chặn merge | Lỗi mới có thể lọt vào `main` nếu không đọc kết quả | Vẫn bắt buộc đọc kết quả trước khi merge; bật chặn merge khi dự án có nhiều người cùng làm |
| Phiên đăng nhập | JWT sống 24 giờ, chưa có refresh token (NFR-03) | Token lộ thì dùng được đến hết hạn | Ngoài phạm vi đồ án; ghi vào hướng phát triển |
| Chống dò mật khẩu | Bộ đếm đăng nhập sai (5 lần/15 phút thì khóa 15 phút) nằm trong bộ nhớ backend | Khởi động lại backend là mất bộ đếm; chạy từ 2 bản backend trở lên thì mỗi bản đếm riêng | Hiện chỉ chạy 1 bản nên đủ; khi mở rộng thì chuyển bộ đếm vào CSDL hoặc Redis |
| Danh mục sản phẩm mẫu | 8.712 sản phẩm: 4.212 của H&M ([data/hm/](data/hm/README.md)), 4.500 của 9 thương hiệu khác ([data/myntra/](data/myntra/README.md)). Tên bằng tiếng Anh, mô tả H&M cũng vậy; giá, cỡ, tồn kho là số sinh thêm; ảnh thuộc về H&M, Myntra và các hãng | Khách Việt đọc khó hơn; giá không phải giá thật của hãng; dữ liệu và ảnh chỉ được dùng để học tập | Khi bán thật, admin nhập tên, mô tả tiếng Việt, giá và ảnh riêng qua trang quản trị (không cần sửa code) |
| Hạ tầng staging | Máy ảo Azure for Students 4 GB, chạy bằng credit có hạn (khoảng 1,5 USD mỗi ngày nếu chạy liên tục, còn ít). Từ 14/12/2026 máy chỉ bật khi demo | Lúc máy tắt: trang staging không mở được, job "Deploy staging" sau mỗi merge báo lỗi SSH (lỗi hạ tầng, không phải lỗi code), VNPay không gọi được IPN. Hết credit thì Azure dừng hẳn | Bật máy và chạy lại job "Deploy staging" trước buổi demo; tắt lại sau đó. 2 phương án dự phòng (chạy trên máy cá nhân + Cloudflare Tunnel, hoặc AWS EC2) ở [deploy/du-phong/](deploy/du-phong/README.md) |
| Dữ liệu học máy | Số đo chính lấy trên dữ liệu giao dịch thật H&M (Kaggle, `data/hm/`): 10 gợi ý đầu, kết hợp mô hình xếp hạng với món khách mua gần đây, trúng 20,9% so với 11,9% của bán chạy 7 ngày (tính mọi món khách mua trong tuần kiểm tra, kể cả mua lại). Website không gợi ý lại món đã mua; nếu chỉ tính sản phẩm mới, mô hình xếp hạng trúng 15,7% so với 10,3% (toàn bộ khách) và 14,5% so với 12,9% trên nhóm giày, túi, phụ kiện. Hai cách tính dùng tập khách khác nhau nên không so trực tiếp. Với phân nhóm, nhóm khách VIP mua lại 79,4% so với 10,2% của nhóm đã lâu không mua. Mô hình xếp hạng chỉ dùng khi cửa hàng có từ 5.000 lượt mua trúng ứng viên trong 5 tuần (ít hơn thì kém công thức, đo trên H&M), nên website demo với dữ liệu mô phỏng (300 khách) dùng công thức hybrid. Cửa hàng chưa có khách thật nên chưa đo được tỷ lệ bấm gợi ý (CTR) trên khách thật; thử nghiệm A/B cần hàng trăm khách mỗi nhóm nên để ở hướng phát triển | Số đo trên H&M (quần áo của một hãng) có thể khác hành vi khách của cửa hàng này | Khi có khách thật: đọc CTR ở trang quản trị; mô hình xếp hạng tự dùng khi đủ dữ liệu; thử nghiệm A/B ở hướng phát triển |
