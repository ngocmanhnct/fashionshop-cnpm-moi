# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow>=11", "pyarrow>=18", "requests>=2.32"]
# ///
"""Tải bảng sản phẩm và ảnh của bộ mẫu 9 thương hiệu (myntra-catalog.json).

Dữ liệu gốc là bộ "Fashion Product Images Dataset" trên Kaggle (xem README.md cùng thư mục). Ở đây
tải từ 2 bản sao trên Hugging Face vì không cần tài khoản: bản của `ashraq` có đủ chữ (tên, loại
hàng, màu...) nhưng ảnh quá nhỏ, bản của `ceyda` có ảnh 384 × 512. Hai bản ghim theo mã phiên bản
nên chạy lại lúc nào cũng ra cùng dữ liệu.

Chạy ở gốc repo (uv tự cài thư viện vào môi trường tạm, không đụng ml-service):

    uv run data/myntra/anh_myntra.py table    # ghi data/myntra/raw/san-pham.csv (vài giây)
    # rồi trong ml-service/: uv run python -m scripts.build_myntra_catalog
    uv run data/myntra/anh_myntra.py images   # tải 597 MB ảnh gốc, dựng frontend/public/anh-myntra/

Các tùy chọn --catalog, --raw, --out (đặt trước tên lệnh) đổi tệp danh mục, thư mục dữ liệu gốc, thư
mục ảnh thu nhỏ. Tải theo đoạn, nối tiếp phần đã có: đứt mạng thì chạy lại là tải tiếp.

Ảnh thu vào khung vuông và nén y như ảnh H&M (dùng chung hàm của data/hm/anh_hm.py). Thư mục
anh-myntra được dựng lại toàn bộ mỗi lần chạy: đừng sửa tay ở đó.
"""

import argparse
import csv
import hashlib
import io
import json
import shutil
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pyarrow.parquet as pq
import requests

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "data" / "hm"))
from anh_hm import QUALITY, SIZE, to_square

CATALOG = REPO_ROOT / "api" / "seed" / "myntra-catalog.json"
RAW_DIR = REPO_ROOT / "data" / "myntra" / "raw"
OUT_DIR = REPO_ROOT / "frontend" / "public" / "anh-myntra"
TABLE_FILE = "san-pham.csv"

HUB = "https://huggingface.co/datasets/{repo}/resolve/{revision}/data/"
TEXT_URL = HUB.format(
    repo="ashraq/fashion-product-images-small", revision="3859c76db2f6f3d3b9a3863345e3ccdbff75879d"
)
TEXT_FILES = (
    "train-00000-of-00002-6cff4c59f91661c3.parquet",
    "train-00001-of-00002-bb459e5ac5f01e71.parquet",
)
IMAGE_URL = HUB.format(
    repo="ceyda/fashion-products-small", revision="ef520080129df6ec7fda0df347b5f7eacdf0dc1c"
)
# Tên tệp ảnh → SHA-256.
IMAGE_FILES = {
    "train-00000-of-00002-357f4cbabe1a8ea6.parquet": (
        "4389468f041f8fe4843bce834d7e2eb3fa74a885ccf1e34e54d641ae3aa2d96f"
    ),
    "train-00001-of-00002-cbe936f1880f5e72.parquet": (
        "60201feec28a8bd290dc98828041d799d674ecdd748705289448258972349068"
    ),
}
COLUMNS = ("id", "gender", "articleType", "baseColour", "year", "usage", "productDisplayName")
CHUNK = 4 * 1024 * 1024
ATTEMPTS = 30
WORKERS = 6


def file_size(url: str) -> int:
    response = requests.head(url, allow_redirects=True, timeout=60)
    response.raise_for_status()
    return int(response.headers["Content-Length"])


def fetch_range(url: str, start: int, end: int) -> bytes:
    """Đọc các byte [start, end) của tệp; lỗi mạng thì chờ rồi thử lại."""
    for attempt in range(ATTEMPTS):
        try:
            response = requests.get(
                url, headers={"Range": f"bytes={start}-{end - 1}"}, timeout=(20, 60)
            )
            response.raise_for_status()
            if len(response.content) == end - start:
                return response.content
        except requests.RequestException as ex:
            print(f"  lỗi mạng, thử lại: {type(ex).__name__}", file=sys.stderr)
        time.sleep(min(10, 1 + attempt))
    sys.exit(f"Không tải được {url}. Kiểm tra mạng rồi chạy lại, phần đã tải vẫn còn.")


class RemoteFile(io.RawIOBase):
    """Tệp trên mạng đọc theo khoảng byte: pyarrow chỉ tải các cột cần dùng, không tải cả tệp."""

    def __init__(self, url: str):
        super().__init__()
        self.url, self.size, self.position = url, file_size(url), 0

    def readable(self) -> bool:
        return True

    def seekable(self) -> bool:
        return True

    def tell(self) -> int:
        return self.position

    def seek(self, offset: int, whence: int = io.SEEK_SET) -> int:
        self.position = offset + {io.SEEK_SET: 0, io.SEEK_CUR: self.position}.get(whence, self.size)
        return self.position

    def read(self, count: int = -1) -> bytes:
        end = self.size if count < 0 else min(self.size, self.position + count)
        if end <= self.position:
            return b""
        data = fetch_range(self.url, self.position, end)
        self.position = end
        return data


def table_command(args: argparse.Namespace) -> int:
    """Ghi các cột chữ của những sản phẩm có ảnh ra CSV."""
    with_image: set[int] = set()
    for name in IMAGE_FILES:
        ids = pq.read_table(RemoteFile(IMAGE_URL + name), columns=["id"])["id"].to_pylist()
        with_image.update(int(i) for i in ids)
    rows = []
    for name in TEXT_FILES:
        rows += pq.read_table(RemoteFile(TEXT_URL + name), columns=list(COLUMNS)).to_pylist()
    rows = [r for r in rows if r["id"] in with_image]
    args.raw.mkdir(parents=True, exist_ok=True)
    target = args.raw / TABLE_FILE
    with target.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    print(f"Đã ghi {len(rows)} sản phẩm có ảnh vào {target}")
    return 0


def download(name: str, folder: Path) -> Path:
    """Tải 1 tệp ảnh gốc vào `folder` (bỏ qua nếu đã có), kiểm tra SHA-256."""
    target = folder / name
    if target.is_file():
        return target
    url, partial = IMAGE_URL + name, folder / f"{name}.part"
    size = file_size(url)
    with partial.open("ab") as f:
        while (start := f.tell()) < size:
            f.write(fetch_range(url, start, min(size, start + CHUNK)))
            print(f"  {name}: {f.tell() / 1e6:.0f}/{size / 1e6:.0f} MB", flush=True)
    with partial.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != IMAGE_FILES[name]:
            partial.unlink()
            sys.exit(f"{name} tải về không đúng nội dung, đã xóa. Chạy lại để tải từ đầu.")
    return partial.rename(target)


def images_command(args: argparse.Namespace) -> int:
    """Dựng ảnh WebP cho mọi sản phẩm trong danh mục."""
    from PIL import Image

    products = json.loads(args.catalog.read_text(encoding="utf-8"))["products"]
    wanted = {p["myntraId"] for p in products}
    args.raw.mkdir(parents=True, exist_ok=True)
    sources = [download(name, args.raw) for name in IMAGE_FILES]
    if args.out.exists():
        shutil.rmtree(args.out)
    args.out.mkdir(parents=True)

    def save(item: tuple[int, bytes]) -> int:
        item_id, data = item
        with Image.open(io.BytesIO(data)) as opened:
            image = to_square(opened.convert("RGB"), SIZE)
        target = args.out / f"{item_id}.webp"
        image.save(target, "WEBP", quality=QUALITY, method=6)
        return target.stat().st_size

    count = total_bytes = 0
    with ThreadPoolExecutor(WORKERS) as pool:
        for source in sources:
            file = pq.ParquetFile(source)
            for group in range(file.metadata.num_row_groups):
                table = file.read_row_group(group, columns=["id", "image"])
                chosen = (
                    (int(i), image.as_py()["bytes"])
                    for i, image in zip(table["id"].to_pylist(), table["image"], strict=True)
                    if int(i) in wanted
                )
                for size in pool.map(save, chosen):
                    count, total_bytes = count + 1, total_bytes + size
                print(f"  {count}/{len(wanted)} ảnh", flush=True)
    print(f"{count}/{len(wanted)} sản phẩm có ảnh, {total_bytes / 1e6:.1f} MB trong {args.out}")
    return 0 if count == len(wanted) else 1


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--catalog", type=Path, default=CATALOG, help="tệp danh mục mẫu")
    parser.add_argument("--raw", type=Path, default=RAW_DIR, help="thư mục dữ liệu gốc")
    parser.add_argument("--out", type=Path, default=OUT_DIR, help="thư mục ảnh thu nhỏ")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("table", help="tải bảng sản phẩm")
    commands.add_parser("images", help="tải ảnh gốc, dựng ảnh thu nhỏ")
    args = parser.parse_args()
    return {"table": table_command, "images": images_command}[args.command](args)


if __name__ == "__main__":
    raise SystemExit(main())
