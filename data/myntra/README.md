# Sản phẩm mẫu của 9 thương hiệu ngoài H&M (dữ liệu sàn Myntra)

Danh mục mẫu H&M (`data/hm/README.md`) chỉ có 1 thương hiệu. Từ 25/12/2026 cửa hàng có thêm bộ này:
9 thương hiệu, mỗi thương hiệu 500 sản phẩm (4.500 sản phẩm, 13.178 biến thể, 45 trong 55 danh mục
đang có), sản phẩm nào cũng có 1 ảnh thật.

| Thương hiệu | Chủ yếu bán |
| --- | --- |
| Nike, Adidas, Puma | Giày thể thao, dép, quần áo thể thao, balo, nón, vớ |
| United Colors of Benetton, Wrangler, Arrow | Áo thun, áo sơ mi, áo len, quần, thắt lưng |
| Baggit, Lino Perros | Túi xách, ví, thắt lưng nữ |
| Catwalk | Sandal, giày cao gót, giày đế xuồng nữ |

## Nguồn và điều kiện dùng

- Nguồn: "Fashion Product Images Dataset" của Param Aggarwal trên Kaggle (sản phẩm của sàn Myntra),
  <https://www.kaggle.com/datasets/paramaggarwal/fashion-product-images-dataset>.
- Người đăng ghi giấy phép MIT cho bộ dữ liệu. Ảnh và nhãn hiệu vẫn thuộc về Myntra và các hãng, người
  đăng không phải chủ của ảnh, nên ở đây **chỉ dùng để học tập và chấm đồ án**, không thương mại.
- Script tải từ 2 bản sao trên Hugging Face vì không cần tài khoản:
  `ashraq/fashion-product-images-small` (tên, loại hàng, màu, dịp dùng) và
  `ceyda/fashion-products-small` (ảnh 384 × 512). Hai bản sao không ghi giấy phép.
- Repo chỉ chứa kết quả: `api/seed/myntra-catalog.json` và `frontend/public/anh-myntra/` (32 MB). Dữ
  liệu gốc ở `data/myntra/raw/` nằm trong `.gitignore`. Bộ này tách riêng khỏi bộ H&M để gỡ dễ: xóa 2
  chỗ đó, hàm `addMoreBrands` và các test của nó; CSDL đã nạp thì ngừng bán các sản phẩm này.

## Cái gì thật, cái gì sinh thêm

- Lấy từ dữ liệu: tên (tiếng Anh, chỉ sửa cách viết), loại hàng, màu (dịch sang tên màu cửa hàng
  đang dùng), dịp dùng, ảnh. Thương hiệu suy ra từ đầu tên sản phẩm.
- Sinh thêm: giá (theo danh mục và phân khúc của thương hiệu, **không phải giá thật của hãng**), cỡ,
  tồn kho, mã SKU `MT<mã>-<cỡ>`, câu mô tả ngắn ghép từ loại hàng, màu, dịp dùng.
- 826 sản phẩm có số ở cuối tên (vd "Catwalk Women Black Heels 24070"): trong dữ liệu nhiều mẫu
  khác nhau trùng tên, thêm mã để phân biệt.

Cách chọn, quy tắc xếp danh mục, khoảng giá: đầu file và các bảng trong
`ml-service/scripts/build_myntra_catalog.py`. Nhãn loại hàng của giày, dép, túi trong dữ liệu lẫn
nhiều kiểu, nên quy tắc được chỉnh theo ảnh; sản phẩm sai ảnh hoặc sai nhãn nằm trong `SKIP_IDS`.

## Nạp vào cửa hàng

Backend tự nạp lúc khởi động (`addMoreBrands` trong `api/src/modules/catalog/seed.service.ts`), kể cả
CSDL đã có khách và đơn hàng; dữ liệu cũ giữ nguyên. Không nạp khi:

- CSDL đã có SKU của bộ này (mỗi CSDL chỉ nạp 1 lần, sửa hay ngừng bán sản phẩm nào thì giữ nguyên);
- CSDL không dùng danh mục H&M, hoặc có đặt `CATALOG_SEED_LOCATION`;
- `CATALOG_SEED_ENABLED=false`.

## Dựng lại

```powershell
# Ở gốc repo: tải bảng sản phẩm, ghi data/myntra/raw/san-pham.csv
uv run data/myntra/anh_myntra.py table

# Trong ml-service/: chọn sản phẩm, ghi api/seed/myntra-catalog.json
uv run python -m scripts.build_myntra_catalog

# Ở gốc repo: tải 597 MB ảnh gốc, dựng lại frontend/public/anh-myntra/ (đứt mạng thì chạy lại)
uv run data/myntra/anh_myntra.py images
```

CSDL đã nạp bộ này không tự cập nhật theo file mới.
