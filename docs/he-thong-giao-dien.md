# Hệ thống giao diện

Hai web (cửa hàng `frontend/`, trang quản trị `admin/`) không dùng thư viện UI và cùng một hệ thống
giao diện. Toàn bộ màu, chữ, bo góc, đổ bóng, tốc độ chuyển động khai bằng biến CSS (design token) ở
`:root` đầu `src/index.css` của từng web. Đổi giao diện là đổi biến (ở cả 2 file), không sửa từng quy
tắc. Đường dẫn dưới đây tính từ `frontend/src/`, trừ mục Quản trị tính từ `admin/src/`.

Hướng thiết kế: **Tím** (23/12/2026, theo ảnh mẫu ở `docs/plan-giao-dien-trang-chu.md`, thay hướng
"Bento" ngày 10/12). Nền trắng ngả tím, khối trắng bo góc vừa, tiêu đề chữ không chân đậm. Màu theo
quy tắc "1 màu chính, 1 màu nhấn": tím chàm cho mọi thao tác và cho khối gợi ý học máy, hồng đỏ chỉ
dành cho thứ cần nổi (nhãn "Mới", số trên giỏ hàng, trái tim đang chọn, ưu đãi); còn lại là trắng,
xám tím, chữ tím than và nền be ấm cho bộ sưu tập Thu Đông.

## Màu

| Biến | Giá trị | Dùng cho |
| --- | --- | --- |
| `--bg` | `#faf9ff` | Nền trang (trắng ngả tím) |
| `--surface` | `#ffffff` | Khối, thẻ, bảng, ô nhập |
| `--surface-muted` | `#f2f0fa` | Nền ảnh sản phẩm, tiêu đề bảng, nút hết hàng |
| `--text` | `#17143a` | Chữ chính (tím than), cũng là màu giá tiền (`--price`) |
| `--muted` | `#5d5a78` | Chữ phụ |
| `--border` | `#e5e2f2` | Viền |
| `--primary` | `#4c35d0` | Nút chính, liên kết, ô mở đầu trang chủ (tím chàm) |
| `--primary-hover` | `#3c28ab` | Nút chính khi rê chuột |
| `--primary-soft` | `#ece9ff` | Khối gợi ý riêng (`.personal-block`), nút "Thêm vào giỏ", mục đang chọn, lý do gợi ý |
| `--accent`, `--on-accent` | `#e11d48`, `#ffffff` | Điểm nhấn hồng đỏ: nhãn "Mới", số trên giỏ hàng, tim đang chọn; chữ trên nền này |
| `--accent-soft`, `--accent-text` | `#fff0f3`, `#be123c` | Nền dải ưu đãi, liên kết "Khảo sát sở thích"; chữ nhỏ màu nhấn (đạt 4,5:1) |
| `--warm`, `--warm-strong` | `#f3e9dc`, `#e0c7a3` | Be ấm: ô Thu Đông, nơ hộp quà |
| `--star` | `#f59e0b` | Sao đánh giá |
| `--deep` | `#1a1446` | Đầu dải thông báo, chân trang, menu quản trị (tím than) |
| `--on-deep`, `--on-deep-muted` | `#f1efff`, `#bab4e6` | Chữ trên nền tím than |
| `--danger`, `--success-*`, `--error-*`, `--warning-*` | | Thông báo lỗi, thành công, cảnh báo |

### Giao diện tối

Khối `:root[data-theme='dark']` ngay dưới `:root` ghi đè các biến trên, không có quy tắc CSS riêng cho
từng trang. Thêm biến màu mới thì khai cả 2 khối.

| Biến | Giá trị tối | Ghi chú |
| --- | --- | --- |
| `--bg` | `#0b0a18` | Nền trang |
| `--deep`, `--header-bg`, `--field-bg`, `--block-soft` | `#121126` | Nền phụ: thanh trên cùng, chân trang, ô nhập, khối gợi ý riêng |
| `--surface` | `#211f3d` | Thẻ, khối |
| `--surface-muted` | `#29264a` | Thẻ phụ, ô tìm |
| `--primary` | `#a78bfa` | Chữ, biểu tượng, viền tím |
| `--primary-fill` | `#7045e8` | Nền tím có chữ trắng (nút chính, ô lớn) |
| `--text`, `--muted` | `#f8f7ff`, `#b7b2cc` | Chữ chính, chữ phụ |
| `--border` | `#393451` | Viền |
| `--accent`, `--on-accent` | `#e94b78`, `#1a0610` | Nhãn, số trên giỏ; chữ tối vì chữ trắng nhỏ không đủ 4,5:1 |

- Nền tím có chữ trắng luôn dùng `--primary-fill`, chữ và biểu tượng tím dùng `--primary`. Ở giao diện
  sáng 2 biến bằng nhau nên dùng nhầm chỉ lộ ra ở giao diện tối. Nút trắng trên nền tím dùng `--on-primary`.
- Công tắc `components/ThemeSwitch.jsx` nằm ngoài cùng bên phải thanh trên cùng của cửa hàng, ở trang đăng nhập, đăng ký
  thì ở góc phải trên. Trang quản trị chọn trong bảng cài đặt (dòng dưới). Chưa bấm thì theo cài đặt của máy, bấm rồi thì nhớ trong `localStorage` (`services/theme.js`).
- Bảng cài đặt của trang quản trị `components/SettingsMenu.jsx`: nút bánh răng ở chân menu mở bảng có 2 hàng, tên
  bên trái, nút gạt bên phải: Ngôn ngữ (cờ kèm mã VI, EN, nấc đang dùng nền tím) và Giao diện (công tắc `ThemeSwitch.jsx`).
  Bấm là đổi ngay và bảng vẫn mở; Esc, bấm ra ngoài hay sang trang khác thì đóng. Bảng mở lên trên nút, menu thu nhỏ thì mở sang bên cạnh.
- Trang đăng nhập quản trị không có menu nên dùng nút `components/LanguageSwitch.jsx`, ngay bên trái công tắc sáng/tối, chỉ
  có hình cờ, không kèm chữ: cờ của ngôn ngữ đang dùng và mũi tên. Bấm vào thì sổ xuống cờ của mọi ngôn ngữ, cờ đang dùng
  ở trên cùng, các cờ khác ở dưới và mờ. Cờ vẽ bằng SVG vì Windows không có biểu tượng cảm xúc hình cờ; màu cờ là các
  biến `--flag-*`, giống nhau ở 2 giao diện.
- `index.html` có đoạn script đặt `data-theme` trước khi trang vẽ, dùng chung khóa với `services/theme.js`.
- Ảnh H&M dính sẵn nền trắng nên vẫn là khung sáng trong thẻ tối, chỉ hạ độ sáng 10% (`--photo-filter`).

## Chữ

- Tiêu đề (`h1`–`h3`, logo): **Plus Jakarta Sans** 600/700/800 (`--font-heading`, đậm 800,
  giãn chữ âm nhẹ), có dấu tiếng Việt.
- Nội dung: **Be Vietnam Pro** 400/500/600 (`--font-body`), phông làm riêng cho tiếng Việt.
- Cả 2 tự lưu trữ qua gói `@fontsource/plus-jakarta-sans`, `@fontsource/be-vietnam-pro` (import
  trong `main.jsx`), không gọi Google Fonts.
- Cỡ chữ nền 15px, dòng 1.6. Nhãn nhỏ phía trên tiêu đề dùng lớp `.eyebrow` (chữ hoa, giãn chữ,
  màu tím).

## Bo góc, đổ bóng

`--radius` 14px (thẻ, khối), `--radius-lg` 20px (khối lớn: ô mở đầu, khối gợi ý, chân trang),
`--radius-sm` 10px (ô nhập), `--radius-pill` (nút, nhãn, mục menu). Thẻ không viền, chỉ đổ bóng
nhạt: `--shadow-soft` cho khối đứng yên, `--shadow-card` cho thẻ khi rê chuột.

## Bố cục

- **Thanh trên cùng** (`components/Layout.jsx`, dính trên đầu khi cuộn): dải thông báo miễn phí vận
  chuyển (`PromoBar.jsx`, nút ✕ ẩn trong phiên), thanh chính (logo, ô tìm, Đơn hàng, Giỏ hàng,
  "Xin chào, <tên>"; quản trị viên thấy Quản trị thay các lối tắt mua hàng, khách chưa đăng
  nhập thấy Giỏ hàng, Đăng nhập, Đăng ký). Vạch dọc `.header-divider` ngăn ô tìm, Đơn hàng, Giỏ hàng. Bấm lời chào thì mở bảng
  Hồ sơ, Yêu thích, Ưu đãi, Sổ địa chỉ, Đăng xuất (`AccountMenu.jsx`); đăng xuất thì hỏi lại trước. Từ 961 đến 1160px, khi đã đăng nhập, các
  lối tắt chỉ còn biểu tượng. Ẩn dải thông báo thì `--header-height` giảm 36px (`.is-promo-hidden`).
- **Danh mục** gom thành 9 nhóm theo từ đầu tên (`services/categoryGroups.js`), dùng ở bảng lọc trang sản
  phẩm và ngăn kéo. Thêm danh mục có từ đầu mới thì thêm vào `CATEGORY_GROUPS`, không thì vào nhóm Phụ kiện.
- **Màn hình dưới 960px**: danh mục và lối tắt tài khoản nằm trong ngăn kéo trượt từ trái, mở
  bằng nút ☰; ô tìm xuống dòng riêng; trên thanh chỉ còn biểu tượng giỏ hàng.
- **Chân trang**: tím than, bo 2 góc trên, mảng cong tím ở góc phải, 4 cột (giới thiệu, mua sắm, giao
  hàng và thanh toán, dự án) và dòng bản quyền. Tên liên kết ở đây cố ý khác các liên kết trên thanh
  trên cùng để test E2E tìm theo tên không bị trùng.
- **Thẻ sản phẩm** (`components/ProductCard.jsx`): ảnh và chữ là 1 liên kết; nút trái tim và nút "Thêm
  vào giỏ" nằm cạnh, không lồng trong liên kết. "Thêm vào giỏ" mở hộp chọn phân loại
  (`QuickAddDialog.jsx`), với sản phẩm gợi ý thì ghi 1 lượt bấm. Quản trị viên không thấy 2 nút.
- **Trang chủ** (`pages/HomePage.jsx`): phần mở đầu (`HomeHero.jsx`: ô tím lớn có 1 bộ đồ, 2 ô nhỏ),
  dải ưu đãi, dải nhắc đánh giá, hàng 7 thẻ danh mục (mở cả nhóm: `categoryId=1,2,3`), khối "Vì bạn
  vừa xem" và "Gợi ý cho bạn" trên nền tím nhạt (`.personal-block`, phần học máy), sản phẩm nổi bật
  đổi danh sách bằng 3 nút (`FeaturedProducts.jsx`), lời mời khảo sát và 3 cam kết, bộ sưu tập (dẫn tới
  danh sách theo danh mục), 3 bước cách gợi ý hoạt động. Khối 1 hàng 5 thẻ dùng lớp `.five-up`. Ảnh ở
  `public/anh-trang-chu/`, nguồn và cách dựng ở `data/anh-trang-chu/`.
- **Khối nội dung ở mọi trang**: nền trắng, đổ bóng nhẹ `--shadow-soft`, không viền; viền mảnh chỉ dùng
  cho ô nhập, ô chọn và bảng nằm trong khối khác. Khối cần nổi nhất trang dùng `--deep-gradient` (tím than
  sang tím chàm): ô mở đầu, lời mời khảo sát, đầu thẻ khảo sát, trang 404, ô doanh thu.
- **Trang tài khoản** (`components/AccountLayout.jsx`): hồ sơ, đơn hàng, địa chỉ, yêu thích, ưu đãi dùng
  chung menu bên trái, dưới menu là khối mời mua sắm; dưới 960px menu thành 1 hàng vuốt ngang, khối mời ẩn đi.
  Tên mục cố ý khác các liên kết trên thanh trên cùng.
- **Hồ sơ cá nhân** (`pages/ProfilePage.jsx`): thẻ thông tin mặc định chỉ xem, bấm "Chỉnh sửa thông tin" mới hiện
  ô nhập; thẻ đổi mật khẩu bên cạnh, dải nhắc bảo mật ở dưới; dưới 1160px xếp 1 cột. Ô nhập dùng chung với
  trang đăng ký (`AuthField`, `BirthdateField`, `GenderField`).
- **Ảnh đại diện** (cả 2 web): `Avatar.jsx` hiện ảnh tròn, chưa có ảnh thì chữ cái đầu của tên trên nền
  `--deep-gradient`; `AvatarActions.jsx` là nút đổi, gỡ ảnh; `AvatarCropDialog.jsx` là khung cắt mở ra sau khi chọn ảnh.
- **Sổ địa chỉ** (`pages/AddressesPage.jsx`): mỗi địa chỉ 1 thẻ (`AddressCard.jsx`), địa chỉ mặc định có viền
  tím, nhãn và hình vẽ (`MapPinArt.jsx`); thêm, sửa trong hộp thoại (`AddressDialog.jsx`). Chưa có địa chỉ thì
  chỉ còn khối mời thêm; dưới 640px ẩn hình vẽ, nút xuống dưới địa chỉ.
- **Mã của tôi** (`pages/OffersPage.jsx`): mỗi mã 1 tấm vé (`VoucherTicket.jsx`) có nút sao chép; dưới
  cùng là khối mời theo dõi khuyến mãi có hình mèo (`VoucherArt.jsx`), rộng và cao bằng 1 vé. Dưới 720px nửa phải
  của vé xuống dưới.
- **Đơn hàng của tôi** (`pages/OrdersPage.jsx`): ô tiêu đề có hình vẽ (`OrderArt.jsx`), hàng thẻ lọc kèm số đơn
  (`services/orderTabs.js`, lưu ở `?tab=`), danh sách đơn (`OrderCard.jsx`: bấm vào hàng để mở, đóng ảnh sản
  phẩm đã mua; đơn đầu trang mở sẵn), chuyển trang bằng nút số (`PageNumbers.jsx`). Thẻ có số lượng bằng 0 thì
  ẩn, trừ "Tất cả" và thẻ đang xem. "Chờ đánh giá" đếm theo sản phẩm, không theo đơn.
- **Chi tiết đơn hàng** (`pages/OrderDetailPage.jsx`): tiến trình đơn (`OrderTimeline.jsx`; chỉ mốc đặt hàng và
  mốc hiện tại có giờ vì CSDL không lưu giờ từng lần đổi trạng thái), sản phẩm bên trái, giao hàng, thanh toán,
  tổng chi phí bên phải (`OrderContent.jsx`), thanh nút hủy đơn, thanh toán ở cuối; dưới 1160px xếp 1 cột.
- **Đăng nhập, đăng ký, quên mật khẩu** (`components/AuthLayout.jsx`): trọn màn hình, không có
  đầu trang và chân trang (bấm tên cửa hàng để về trang chủ); ảnh người mẫu (`public/anh-dang-nhap/`), khẩu hiệu bên trái, thẻ form bên phải; dưới 1200px chỉ
  còn thẻ form. Ô nhập `AuthField.jsx` có biểu tượng, nhãn nằm trong ô và thu nhỏ lên trên khi có chữ, nút
  hiện mật khẩu. Giới tính là nút tròn (radio), ngày sinh gõ dạng dd/mm/yyyy (`BirthdateField.jsx`), mật khẩu sai báo
  ngay khi gõ (`services/registerForm.js`). Nút Google, Facebook, Apple (`SocialLogin.jsx`) chỉ báo chưa
  hỗ trợ vì backend chưa có. "Ghi nhớ đăng nhập"
  chọn nơi lưu token: `localStorage` hoặc `sessionStorage` (mất khi đóng tab).
- **Trạng thái trống, không tìm thấy** (`components/EmptyState.jsx`): biểu tượng trong vòng tròn tím nhạt,
  lời giải thích và 1 nút dẫn đi tiếp.
- **Danh sách sản phẩm** (`pages/ProductsPage.jsx`): ô mở đầu có hình túi mua sắm (`ShopBanner.jsx`; đang tìm theo
  từ khóa thì thu gọn còn tiêu đề kết quả), bảng lọc bên trái (`ProductFilters.jsx`) cuộn theo trang vì dài hơn màn
  hình, dưới là khối mời xem ưu đãi. Bấm nhóm danh mục thì lọc cả nhóm và mở danh mục con, bấm lại thì bỏ
  (`CategoryFilter.jsx`). Thanh kéo giá tới 5 triệu, kéo hết bên phải là không giới hạn (`PriceRangeForm.jsx`). Số
  sản phẩm đang hiện, nút "Khảo sát sở thích" và nút sắp xếp (`SortMenu.jsx`) nằm trên danh sách; chuyển trang bằng nút số. Dưới 960px
  bảng lọc thu sau nút "Bộ lọc".
- **Chi tiết sản phẩm, giỏ hàng**: ảnh sản phẩm và khối tạm tính đứng yên khi
  cuộn trên màn hình rộng (`position: sticky`, cách đầu trang `--header-height`).
- **Đăng nhập quản trị** (`admin/src/pages/LoginPage.jsx`): trọn màn hình, logo và tên cửa hàng ở trên, thẻ form
  ở giữa, nền là các hình tròn tím mờ ở 4 góc (`AuthBackdrop.jsx`), nút đăng nhập dùng `--button-gradient`.
- **Quản trị** (web riêng `admin/`): menu nền tím than sát mép trái, cao hết màn hình, đứng yên khi cuộn
  (`components/Sidebar.jsx`, danh sách mục ở `services/adminMenu.js`), trên cùng là ảnh logo ngang
  `admin/public/logo-ngang.webp` bo góc, cách mép menu 12px, không kèm chữ.
  Nhóm nhiều mục (Cửa hàng, Bán hàng, Khách hàng) có biểu tượng và mũi tên đóng mở, lúc đầu mở hết; nhóm
  chỉ có 1 mục là liên kết thẳng. Tên mục không trùng tên nhóm; tên dài thì menu hiện chữ ngắn (`menuLabel`).
  Chân menu và nền trang có sóng tím trang trí (`components/PageBackdrop.jsx`). Chân menu có nút cài đặt bên trái,
  nút thu nhỏ bên phải (khi thu nhỏ thì xếp dọc, cài đặt ở trên). Thu nhỏ thì menu còn cột biểu tượng: logo đổi sang biểu tượng vuông `favicon.png`, rê chuột hiện tên, mục con bật ra
  bên cạnh (chỉ các mục, không kèm tên nhóm); lựa chọn nhớ trong `localStorage` (`services/sidebarState.js`). Dưới 960px menu thành ngăn kéo
  trượt từ trái, mở bằng nút trên thanh trên cùng, chân menu chỉ còn nút cài đặt. Thanh trên cùng có dải sóng và nét vẽ thời trang mờ để trang trí (`components/HeaderArt.jsx`, màu nét `--header-drawing`), dưới 960px chỉ còn sóng. Chân trang (`.site-footer` trong `components/Layout.jsx`) nền `--deep` cùng tông menu, cao bằng thanh trên cùng (`--header-height`), đúng 1 dòng bản quyền căn giữa, luôn ở cuối trang. Trang 404 phủ kín phần giữa thanh trên cùng và chân trang, nền `--not-found-gradient` chuyển dọc từ thanh trên cùng qua các sắc tím tới màu chân trang, chữ ở chính giữa, không có nút. Trên nội dung có đúng 1 dòng vị trí "nhóm › mục › trang con" (`components/AdminLayout.jsx`);
  mục là liên kết về danh sách, nên trang con không đặt thêm liên kết quay lại. Tên trang con khai ở `child`,
  `children` trong `services/adminMenu.js`.
- **Hồ sơ quản trị** (`components/ProfileDialog.jsx` của `admin/`): hộp thoại mở từ bảng tài khoản trên thanh trên cùng, ngay
  trên trang đang xem, không có trang riêng. Rộng 1000px, cao 800px (màn hình nhỏ hơn thì co theo, dưới 768px cao theo nội
  dung). Hồ sơ và đổi mật khẩu chung 1 form: nút Lưu chỉ gửi phần có thay đổi rồi đóng hộp, báo bằng toast; nút Hủy trả các ô
  về như đã lưu. Chưa sửa gì thì 2 nút bị khóa. Ô nhập có biểu tượng bên trái, ô mật khẩu có nút hiện, ẩn
  (`components/IconField.jsx`); ô bắt buộc có dấu sao đỏ, email chỉ xem. Nút dùng tím sáng `--violet-fill`, bo góc `--radius-sm`.
- **Bảng điều khiển** (`pages/DashboardPage.jsx`): trang duy nhất có tiêu đề lớn thay cho dòng vị trí. Hàng ô số
  liệu có biểu tượng tròn (`StatTile.jsx`, màu theo `tone`), ô doanh thu nền tím; cạnh số là mức tăng giảm so
  với khoảng liền trước cùng số ngày (`Trend.jsx`), "—" khi kỳ trước không có số liệu. Doanh thu theo ngày là đường
  (`RevenueChart.jsx`), ô chọn trên biểu đồ chỉ thu gọn biểu đồ. Đơn theo trạng thái là vòng tròn
  (`StatusDonut.jsx`), màu ở biến `--chart-*` cùng tông với nhãn `.status`, luôn có chú giải kèm số vì không chỉ dựa vào màu.
- **Phân nhóm khách hàng** (`pages/SegmentPage.jsx`): ô mở đầu nền `--deep-gradient` có tiêu đề, thông tin lần huấn
  luyện và hình vẽ (`SegmentArt.jsx`), hàng 4 ô số liệu, mỗi nhóm 1 thẻ, cuối trang là cách hệ thống phân nhóm. Màu
  từng nhóm khai 1 chỗ ở `.segment-vip`, `.segment-loyal`... (`segmentClass`), dùng chung cho thẻ và nhãn
  `SegmentBadge.jsx` nên 1 nhóm cùng màu ở mọi trang. Thanh màu trong thẻ là tỷ lệ doanh thu. Hàng 4 thẻ, dưới 1700px
  còn 2, dưới 720px còn 1; thẻ "Chưa phân nhóm" lấp phần trống của hàng cuối vì số nhóm thay đổi (3 đến 6).
- **Bảng danh sách quản trị**: cột đầu là STT (lớp `.stt`), đếm nối tiếp qua các trang bằng `rowNumber`; mỗi
  trang 20 dòng (`PAGE_SIZE`, `services/paging.js`), chuyển trang bằng `Pagination.jsx` (nút mũi tên,
  ô số trang gõ được rồi nhấn Enter). Nút sửa, xóa là biểu
  tượng cây bút, thùng rác (`components/RowAction.jsx`), tên nút nằm ở `aria-label` và hiện khi rê chuột.
- **Thanh công cụ trên bảng danh sách** (`.list-toolbar`): 1 hàng gồm các ô lọc rộng bằng nhau, nút kính lúp để tìm,
  nút cây chổi đặt lại bộ lọc về mặc định (3 phần này ở `components/SearchForm.jsx`), rồi nút thêm nằm cuối
  hàng, tách khỏi phần lọc. Mọi điều kiện lọc (trạng thái đơn, nhóm khách,
  còn bán hay không) đều là ô chọn, không dùng hàng nút hay ô đánh dấu. Mọi ô chọn
  để lọc, kể cả ô chọn số ngày trên biểu đồ, dùng `components/SearchSelect.jsx`: bấm vào thì sổ ra danh sách
  cao tối đa 8 dòng, mũi tên và hiệu ứng giống menu tài khoản, nền ô giữ màu ô nhập; danh sách dài (danh mục, thương hiệu) gõ chữ được để lọc, không cần dấu, còn ô chỉ
  có vài lựa chọn thì đặt `searchable={false}`.
- **Xem và sửa ở trang quản trị**: bảng danh sách chỉ để xem, không có ô nhập trong dòng. Bấm tên hoặc mã
  (sản phẩm, danh mục, thương hiệu, đơn, khách, mã giảm giá) mở hộp chi tiết chỉ xem
  (`DetailTrigger.jsx` mở `*DetailModal.jsx`, khung chung `DetailModal.jsx`). Nút cây bút để sửa: biểu mẫu dài
  mở trang riêng (`/products/:id`, `/vouchers/:id`, xử lý đơn `/orders/:id`), biểu mẫu ít ô mở hộp thoại (danh mục,
  thương hiệu `NameDialog.jsx`, biến thể `VariantDialog.jsx`). Không mở hộp thoại chồng lên hộp chi tiết.
- **Tiêu đề trang quản trị**: không hiện khi trùng dòng vị trí (`h1` có lớp `.visually-hidden` cho trình đọc màn
  hình), trừ trang phân nhóm có ô mở đầu; trang chi tiết đơn, khách, nhóm vẫn hiện vì tiêu đề cho biết đang xem mục nào. Nút lưu, tạo của biểu mẫu nằm bên phải (`.form-actions`), thẳng với cột Thao tác của bảng biến thể.

## Chuyển động

| Hiệu ứng | Ở đâu |
| --- | --- |
| Nội dung trang hiện dần, trượt nhẹ lên khi chuyển trang | `.page-transition` trong `Layout` (theo đường dẫn); web quản trị làm ở `AdminLayout`, chỉ cho phần nội dung, menu đứng yên |
| Gợn sóng tại điểm bấm | `hooks/usePressRipple.js`: 1 bộ lắng nghe chung cho `.btn`, `.chip`, `.icon-link`, `.product-card-link` |
| Nút lún nhẹ khi bấm, mũi tên trong nút chính nhích sang phải khi rê chuột | `.btn:active`, `.btn-primary .icon` |
| Thẻ sản phẩm nhấc lên, ảnh phóng nhẹ khi rê chuột; thẻ trong lưới hiện lần lượt | `.product-card`, `.product-grid > li` |
| Khối trang chủ hiện dần khi cuộn tới | `components/Reveal.jsx` (IntersectionObserver; không có thì hiện ngay) |
| Số trên giỏ hàng nảy lên khi thêm hàng, trái tim "Yêu thích" đập 1 nhịp | `.cart-badge` (vẽ lại theo `key`), `.wishlist-btn.is-liked` |

Người dùng bật "giảm chuyển động" trong hệ điều hành (`prefers-reduced-motion`) thì mọi hiệu ứng
tắt, khối hiện dần hiện ngay, không vẽ gợn sóng.

## Biểu tượng

`components/Icon.jsx`: các biểu tượng nét mảnh vẽ bằng SVG (danh sách ở đầu file). Biểu tượng luôn đi kèm chữ (hiện, hoặc ẩn cho trình đọc màn hình trên màn
hình hẹp), nên tự nó `aria-hidden`.

Logo trước chữ "Aura Boutique" (thanh trên cùng, chân trang, trang đăng nhập), logo của menu quản trị khi thu
nhỏ và biểu tượng trên tab trình duyệt dùng chung 1 ảnh `favicon.png`, mỗi web giữ 1 bản giống nhau trong `public/`.

## Khi thêm giao diện mới

- Dùng biến, không viết mã màu trực tiếp.
- Nút: `.btn` + `.btn-primary` (thao tác chính, 1 nút mỗi khối), `.btn-ghost` (phụ),
  `.btn-danger` (xóa, hủy); `.btn-lg` cho nút lớn ở trang chủ.
- Thao tác xong thì báo bằng `useToast()` (`components/Toast.jsx`: góc phải trên, tự tắt, mỗi lúc 1 thông
  báo), không in dòng thành công trong trang; hộp thoại thì đóng luôn. Lỗi vẫn hiện cạnh chỗ thao tác
  (`.alert-error`).
- Hỏi lại trước khi xóa, hủy, đăng xuất: `useConfirm()` (`components/ConfirmDialog.jsx`), không dùng
  `window.confirm`, `alert`. Thao tác xóa, hủy, dừng thì đặt `danger: true`. Hộp thoại có nội dung khác
  thì bọc trong `components/Modal.jsx` (khóa trang phía sau, Esc, bấm nền tối để đóng).
- Thanh cuộn của cả trang và khối bên trong ẩn sẵn bằng quy tắc `*` đầu `index.css`; chỉ bảng rộng ở trang
  quản trị, ô chọn, ô nhập nhiều dòng còn hiện. Không tự đặt `scrollbar-width` ở từng khối.
- Nhãn trạng thái (`.status`): 2 trạng thái khác nhau không dùng chung màu. Đơn hàng: chờ xử lý vàng, đang xử lý
  tím, đang giao xanh dương, đã giao xanh lá, đã hủy đỏ. Mã giảm giá: đang áp dụng xanh lá, chưa tới ngày
  xanh dương, hết hạn đỏ, hết lượt vàng, đã ngừng xám. Thêm trạng thái mới thì thêm màu riêng.
- Khối có tiêu đề: `.product-section` + `.section-header` (tiêu đề bên trái, liên kết "Xem tất cả"
  bên phải).
- Hiệu ứng mới đặt trong mục "Hiệu ứng" cuối `index.css` và phải tắt được bằng
  `prefers-reduced-motion`.
