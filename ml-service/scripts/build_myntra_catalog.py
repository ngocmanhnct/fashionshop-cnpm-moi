"""Dựng bộ sản phẩm mẫu của 9 thương hiệu ngoài H&M, từ dữ liệu sàn Myntra (Kaggle).

Vì sao: danh mục mẫu H&M (build_hm_catalog.py) chỉ có 1 thương hiệu, nên bộ lọc thương hiệu, câu khảo
sát mua "theo thương hiệu" và phần gợi ý theo thương hiệu không có gì để chọn. Bộ này thêm 9 thương
hiệu, mỗi thương hiệu PER_BRAND (500) sản phẩm có ảnh thật, ghi ra tệp riêng
api/seed/myntra-catalog.json nên không đụng tới bộ H&M (đơn hàng mẫu nối theo SKU của bộ đó). Nguồn,
giấy phép, cách tải dữ liệu gốc: data/myntra/README.md.

Cách chọn và ánh xạ:
- 9 thương hiệu này là các thương hiệu có từ 500 sản phẩm người lớn hợp với danh mục của cửa hàng.
  Thương hiệu suy ra từ đầu tên sản phẩm (dữ liệu không có cột thương hiệu).
- 1 dòng dữ liệu = 1 sản phẩm = 1 màu. Loại hàng (articleType) đổi sang danh mục đang có của cửa hàng
  (TYPES). Riêng giày, dép, túi thì nhãn đó lẫn nhiều kiểu nên xét chữ trong tên (NAME_RULES).
- Mỗi thương hiệu lấy lần lượt từng danh mục (spread) nên có đủ loại hàng, không dồn vào loại nhiều
  nhất. Ưu tiên tên chưa trùng, rồi mẫu mới hơn. Tên vẫn trùng thì thêm mã mẫu ở cuối.
- Các thương hiệu xếp xen kẽ trong tệp: mã sản phẩm tăng theo thứ tự tệp, nên "Mới nhất" và "Phổ
  biến" hiện đủ thương hiệu.
- Tên giữ tiếng Anh như dữ liệu (chỉ sửa cách viết). Dữ liệu không có mô tả, giá, cỡ, tồn kho: mô tả
  ghép từ loại hàng, màu, dịp dùng có trong dữ liệu; giá sinh theo danh mục và phân khúc của thương
  hiệu; cỡ và tồn kho theo cùng cách với bộ H&M.

Chạy trong ml-service/ (sau khi tải bảng sản phẩm, xem data/myntra/README.md):
    uv run python -m scripts.build_myntra_catalog
Không sửa tay tệp JSON: sửa script rồi chạy lại, sau đó dựng lại ảnh.
"""

import argparse
import csv
import hashlib
import json
import re
import sys
from collections import Counter, defaultdict
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, replace
from pathlib import Path

from scripts.build_hm_catalog import COLOR_TIER, MAX_STOCK, SIZE_TIER, sizes_of

REPO_ROOT = Path(__file__).resolve().parents[2]
RAW_FILE = REPO_ROOT / "data" / "myntra" / "raw" / "san-pham.csv"
OUT_FILE = REPO_ROOT / "api" / "seed" / "myntra-catalog.json"
# Ảnh do data/myntra/anh_myntra.py dựng, tên tệp = mã sản phẩm trong dữ liệu.
IMAGE_URL_PREFIX = "/anh-myntra/"
SOURCE = (
    "Fashion Product Images Dataset (Kaggle, Param Aggarwal), sản phẩm của sàn Myntra; người đăng ghi "
    "giấy phép MIT, ảnh và nhãn hiệu thuộc về Myntra và các hãng. Chỉ dùng để học tập, chấm đồ án. "
    "Tên, loại hàng, màu, dịp dùng, ảnh lấy từ dữ liệu; giá, cỡ, tồn kho, câu mô tả sinh thêm."
)
PER_BRAND = 500


@dataclass(frozen=True)
class Brand:
    """1 thương hiệu của bộ mẫu.

    name: tên trong cửa hàng. prefix: chữ đứng đầu tên sản phẩm trong dữ liệu (chữ thường). label:
    cách ghi trong tên sản phẩm. price_factor: hệ số giá so với khoảng giá chung của danh mục.
    """

    name: str
    prefix: str
    price_factor: float
    label: str


BRANDS = (
    Brand("Nike", "nike", 1.2, "Nike"),
    Brand("Adidas", "adidas", 1.15, "Adidas"),
    Brand("Puma", "puma", 1.0, "Puma"),
    # Tên đầy đủ quá dài cho thẻ sản phẩm: trong tên sản phẩm chỉ ghi "Benetton".
    Brand("United Colors of Benetton", "united colors of benetton", 0.95, "Benetton"),
    Brand("Wrangler", "wrangler", 0.9, "Wrangler"),
    Brand("Arrow", "arrow", 0.95, "Arrow"),
    Brand("Baggit", "baggit", 0.6, "Baggit"),
    Brand("Lino Perros", "lino perros", 0.75, "Lino Perros"),
    Brand("Catwalk", "catwalk", 0.6, "Catwalk"),
)


@dataclass(frozen=True)
class Kind:
    """Ánh xạ 1 loại hàng sang danh mục của cửa hàng.

    category: tên danh mục; "{g}" thay bằng "nam"/"nữ". noun: cách gọi trong câu mô tả. gender: chỉ
    nhận giới tính này (None = cả hai). unisex_as_men: hàng ghi Unisex thì xếp vào danh mục nam.
    """

    category: str
    noun: str
    gender: str | None = None
    unisex_as_men: bool = False


GENDER_VI = {"Men": "nam", "Women": "nữ"}

# Loại hàng của dữ liệu → danh mục của cửa hàng. Loại không có ở đây và ở NAME_RULES thì bỏ (đồng hồ,
# nước hoa, quà tặng, mũ bơi...).
TYPES: dict[str, Kind] = {
    "Tshirts": Kind("Áo thun {g}", "Áo thun"),
    "Tops": Kind("Áo thun {g}", "Áo kiểu"),
    "Shirts": Kind("Áo sơ mi {g}", "Áo sơ mi"),
    "Tunics": Kind("Áo sơ mi {g}", "Áo kiểu dáng dài"),
    "Sweaters": Kind("Áo len, áo nỉ {g}", "Áo len"),
    "Sweatshirts": Kind("Áo len, áo nỉ {g}", "Áo nỉ"),
    "Jackets": Kind("Áo khoác {g}", "Áo khoác"),
    "Jeans": Kind("Quần dài {g}", "Quần jean"),
    "Trousers": Kind("Quần dài {g}", "Quần dài"),
    "Track Pants": Kind("Quần dài {g}", "Quần thể thao"),
    "Leggings": Kind("Quần dài {g}", "Quần legging"),
    "Jeggings": Kind("Quần dài {g}", "Quần legging jean"),
    "Capris": Kind("Quần dài {g}", "Quần lửng"),
    "Shorts": Kind("Quần short {g}", "Quần short"),
    "Dresses": Kind("Váy đầm nữ", "Váy đầm", gender="nữ"),
    "Jumpsuit": Kind("Váy đầm nữ", "Áo liền quần", gender="nữ"),
    "Skirts": Kind("Chân váy nữ", "Chân váy", gender="nữ"),
    "Formal Shoes": Kind("Giày tây nam", "Giày tây", gender="nam"),
    "Laptop Bag": Kind("Túi xách nam", "Túi đựng laptop", gender="nam", unisex_as_men=True),
    "Messenger Bag": Kind("Túi đeo chéo {g}", "Túi đeo chéo", unisex_as_men=True),
    "Wallets": Kind("Ví {g}", "Ví"),
    "Belts": Kind("Thắt lưng {g}", "Thắt lưng"),
    "Caps": Kind("Nón {g}", "Nón", unisex_as_men=True),
    "Socks": Kind("Vớ {g}", "Vớ", unisex_as_men=True),
    # Danh mục dùng chung, không chia nam nữ.
    "Backpacks": Kind("Balo thời trang", "Balo"),
    "Duffel Bag": Kind("Túi đựng đồ du lịch", "Túi du lịch"),
    "Sunglasses": Kind("Kính mát", "Kính mát"),
    "Scarves": Kind("Khăn", "Khăn"),
    "Mufflers": Kind("Khăn", "Khăn choàng"),
    "Gloves": Kind("Găng tay", "Găng tay"),
    "Headband": Kind("Phụ kiện tóc", "Băng đô"),
}

_SNEAKER = Kind("Giày thể thao {g}", "Giày thể thao")
_BOOTS = Kind("Giày boots {g}", "Giày boots")
_SANDAL = Kind("Sandal {g}", "Sandal")
_SLIPPER = Kind("Dép {g}", "Dép")
_WEDGE = Kind("Giày đế xuồng nữ", "Giày đế xuồng", gender="nữ")
_BALLERINA = Kind("Giày búp bê nữ", "Giày búp bê", gender="nữ")
_HEELS = Kind("Giày cao gót nữ", "Giày cao gót", gender="nữ")
_SLIPPER_WORDS = "flip flop|slipper|slide"

# Loại hàng có nhãn quá rộng: mẫu chữ trong tên (biểu thức chính quy) khớp đầu tiên quyết định, không
# mẫu nào khớp thì bỏ. Đặt theo ảnh thật: "Heels" của Catwalk có hơn 200 đôi sandal đế bằng (tên ghi
# "Flats"), "Casual Shoes" chỉ của nam 3 hãng thể thao mới toàn sneaker.
NAME_RULES: dict[str, tuple[tuple[str, Kind], ...]] = {
    "Heels": (
        ("wedge", _WEDGE),
        ("flat|sandal", _SANDAL),
        ("ballerina", _BALLERINA),
        # "Heeled Shoes" là sneaker đế xuồng nên không khớp.
        (r"heels?\b|stiletto|pump|peep", _HEELS),
    ),
    "Flats": (
        ("boot", _BOOTS),
        ("sandal", _SANDAL),
        (_SLIPPER_WORDS, _SLIPPER),
        ("ballerina|shoe", _BALLERINA),
    ),
    "Sandals": ((_SLIPPER_WORDS, _SLIPPER), ("sandal|floater", _SANDAL)),
    "Sports Sandals": ((_SLIPPER_WORDS, _SLIPPER), ("sandal|floater", _SANDAL)),
    "Flip Flops": ((_SLIPPER_WORDS, _SLIPPER),),
    # Tên chỉ có "Boot" ở nhóm này là giày đá bóng.
    "Sports Shoes": (("sports boot", _BOOTS), ("", _SNEAKER)),
    "Casual Shoes": (
        ("boot", _BOOTS),
        ("^(nike|adidas|puma) ", Kind("Giày thể thao nam", "Giày thể thao", gender="nam")),
    ),
    "Handbags": (
        ("sling", Kind("Túi đeo chéo {g}", "Túi đeo chéo")),
        ("tote|shopper", Kind("Túi tote nữ", "Túi tote", gender="nữ")),
        ("", Kind("Túi xách {g}", "Túi xách")),
    ),
    "Clutches": (
        ("clutch", Kind("Túi xách nữ", "Túi cầm tay", gender="nữ")),
        ("purse|wallet", Kind("Ví nữ", "Ví cầm tay", gender="nữ")),
    ),
}

_CHILDREN = re.compile(r"\b(kids?|boys?|girls?|junior|infant)\b", re.IGNORECASE)

# Mã bỏ hẳn sau khi xem ảnh của toàn bộ sản phẩm được chọn.
SKIP_IDS = frozenset(
    {
        # Ảnh là của sản phẩm khác (vd ảnh đồ lót gắn cho áo polo).
        *(1165, 31225, 35467),
        # Nhãn sai: áo sơ mi ghi áo thun, cả bộ đồ ghi quần, balo ghi túi laptop.
        *(5112, 20156, 2226, 11123),
        # Giày buộc dây, giày lười lẫn trong giày búp bê và sandal.
        *(17668, 19030, 19031, 2882, 2889, 6302),
        # Giày cổ lửng, giày đi thuyền ghi giày thể thao.
        *(43878, 43879, 9121),
        # Túi nhỏ có dây đeo ghi là ví.
        *(38443, 47364, 47401, 47402),
        # Ảnh gốc chỉ 150 × 200, hiện to bị mờ.
        *(3043, 6338, 32176, 32177, 33232, 33322, 36834),
        # Tên chỉ có "Arrow Sport".
        33292,
    }
)

# Màu của dữ liệu → tên màu đang dùng trong cửa hàng (COLOR_VI của bộ H&M), để lọc và tìm theo màu
# gom được hàng của mọi thương hiệu.
COLORS = {
    "Black": "Đen",
    "White": "Trắng",
    "Off White": "Trắng ngà",
    "Cream": "Trắng ngà",
    "Grey": "Xám",
    "Grey Melange": "Xám nhạt",
    "Charcoal": "Xám đậm",
    "Silver": "Bạc",
    "Metallic": "Bạc",
    "Steel": "Bạc",
    "Beige": "Be",
    "Khaki": "Be đậm",
    "Taupe": "Be xám",
    "Mushroom Brown": "Be xám",
    "Tan": "Nâu vàng",
    "Brown": "Nâu",
    "Coffee Brown": "Nâu đậm",
    "Gold": "Vàng kim",
    "Bronze": "Đồng",
    "Copper": "Đồng",
    "Red": "Đỏ",
    "Maroon": "Đỏ đậm",
    "Burgundy": "Đỏ đậm",
    "Pink": "Hồng",
    "Magenta": "Hồng đậm",
    "Peach": "Cam nhạt",
    "Orange": "Cam",
    "Rust": "Cam đậm",
    "Yellow": "Vàng",
    "Mustard": "Vàng đậm",
    "Green": "Xanh lá",
    "Sea Green": "Xanh lá",
    "Lime Green": "Xanh lá nhạt",
    "Fluorescent Green": "Xanh lá nhạt",
    "Olive": "Kaki xanh",
    "Blue": "Xanh dương",
    "Navy Blue": "Xanh navy",
    "Turquoise Blue": "Xanh ngọc",
    "Teal": "Xanh ngọc đậm",
    "Purple": "Tím",
    "Lavender": "Tím nhạt",
    "Mauve": "Tím nhạt",
}
MULTI_COLOR = "Nhiều màu"

# Dịp dùng của dữ liệu → câu trong mô tả, dùng đúng chữ của câu khảo sát "Dùng vào dịp nào".
USAGE_VI = {
    "Casual": "hợp đi chơi, dạo phố",
    "Sports": "hợp chơi thể thao, tập gym",
    "Formal": "hợp đi làm, công sở",
    "Smart Casual": "hợp đi làm và đi chơi",
    "Party": "hợp dự tiệc",
}

# Khoảng giá chung (nghìn đồng) theo đầu tên danh mục, nhân với price_factor của thương hiệu.
PRICE_RANGES = {
    "Áo thun": (350, 850),
    "Áo sơ mi": (600, 1300),
    "Áo len": (750, 1600),
    "Áo khoác": (1100, 2600),
    "Quần dài": (700, 1500),
    "Quần short": (450, 950),
    "Váy đầm": (800, 1700),
    "Chân váy": (550, 1100),
    "Giày thể thao": (1300, 3000),
    "Giày tây": (1300, 2600),
    "Giày cao gót": (650, 1500),
    "Giày đế xuồng": (650, 1400),
    "Giày búp bê": (500, 1100),
    "Giày boots": (1100, 2400),
    "Sandal": (450, 1200),
    "Dép": (300, 750),
    "Túi xách": (800, 2100),
    "Túi tote": (600, 1400),
    "Túi đeo chéo": (550, 1300),
    "Túi đựng đồ du lịch": (800, 1700),
    "Balo": (650, 1500),
    "Ví": (350, 950),
    "Thắt lưng": (350, 900),
    "Nón": (250, 600),
    "Vớ": (90, 250),
    "Kính mát": (600, 1800),
    "Khăn": (250, 700),
    "Găng tay": (250, 600),
    "Phụ kiện tóc": (90, 250),
}


@dataclass(frozen=True)
class Item:
    """1 sản phẩm chọn được từ dữ liệu, đã đổi sang danh mục, màu, tên của cửa hàng."""

    id: int
    brand: Brand
    name: str
    category: str
    description: str
    color: str
    year: str


def brand_of(name: str) -> Brand | None:
    """Thương hiệu đứng đầu tên sản phẩm (nguyên từ); None nếu không thuộc BRANDS."""
    text = " ".join((name or "").split()).lower() + " "
    return next((b for b in BRANDS if text.startswith(b.prefix + " ")), None)


def kind_of(article_type: str, gender: str, name: str) -> Kind | None:
    """Danh mục (đã thay nam/nữ) và cách gọi của 1 sản phẩm; None nếu là đồ trẻ em, cửa hàng không
    bán loại đó hoặc không rõ thuộc danh mục nào."""
    if gender not in ("Men", "Women", "Unisex") or _CHILDREN.search(name):
        return None
    if article_type in NAME_RULES:
        kind = next((k for p, k in NAME_RULES[article_type] if re.search(p, name.lower())), None)
    else:
        kind = TYPES.get(article_type)
    if kind is None:
        return None
    g = GENDER_VI.get(gender) or ("nam" if kind.unisex_as_men else None)
    if kind.gender is not None and g != kind.gender:
        return None
    if "{g}" in kind.category:
        if g is None:
            return None
        kind = replace(kind, category=kind.category.replace("{g}", g))
    return kind


def color_vi(name: str) -> str:
    """Tên màu của cửa hàng; dữ liệu không ghi màu hoặc ghi "Multi" thì là nhiều màu."""
    return COLORS.get((name or "").strip(), MULTI_COLOR)


_TSHIRT = re.compile(r"\bt-?shirts?\b", re.IGNORECASE)
_PLURALS = re.compile(
    r"\b(Shirt|Sweater|Sweatshirt|Jacket|Top|Dress|Skirt|Handbag|Bag|Backpack|Wallet|Belt|Cap)(?:e?s)\b"
)


def clean_name(name: str, brand: Brand) -> str:
    """Gộp khoảng trắng, viết lại thương hiệu ("ADIDAS" → "Adidas"), đổi tên loại hàng số nhiều về số
    ít ("Tshirts" → "T-shirt"); giày, vớ, quần giữ số nhiều."""
    rest = " ".join((name or "").split())[len(brand.prefix) :].strip()
    rest = _PLURALS.sub(r"\1", _TSHIRT.sub("T-shirt", rest))
    return f"{brand.label} {rest}".strip()


def describe(kind: Kind, gender: str, color: str, usage: str) -> str:
    """Câu mô tả ngắn, chỉ dùng thông tin có trong dữ liệu. Không nhắc lại thương hiệu: trang sản
    phẩm đã ghi, nhắc thêm thì phần gợi ý theo nội dung càng nghiêng về hàng cùng hãng."""
    who = f" {GENDER_VI[gender]}" if gender in GENDER_VI else ""
    hue = color.lower() if color == MULTI_COLOR else f"màu {color.lower()}"
    parts = [f"{kind.noun}{who} {hue}"]
    if gender == "Unisex":
        parts.append("nam nữ đều dùng được")
    if usage in USAGE_VI:
        parts.append(USAGE_VI[usage])
    return ", ".join(parts) + "."


def _fraction(text: str) -> float:
    """Số giả ngẫu nhiên trong [0, 1), cố định theo `text`."""
    return int.from_bytes(hashlib.sha256(text.encode()).digest()[:4], "big") / 2**32


def price_of(item_id: int, category: str, brand: Brand) -> int:
    """Giá (VNĐ) sinh theo danh mục và thương hiệu, cố định theo mã, dạng "…9.000"."""
    low, high = next(r for prefix, r in PRICE_RANGES.items() if category.startswith(prefix))
    value = (low + (high - low) * _fraction(f"MT{item_id}/gia")) * 1000 * brand.price_factor
    return max(1, round(value / 10_000)) * 10_000 - 1_000


def stock_of(item_id: int, size: str | None) -> int:
    """Tồn kho giả 0..MAX_STOCK, cố định theo mã và cỡ (cùng cách với bộ H&M)."""
    return int(_fraction(f"MT{item_id}/{size or ''}") * (MAX_STOCK + 1))


def load_items(rows: Iterable[dict[str, str]]) -> list[Item]:
    """Các sản phẩm thuộc BRANDS và danh mục của cửa hàng, theo thứ tự dữ liệu."""
    items = []
    for row in rows:
        raw_name = " ".join(row["productDisplayName"].split())
        brand = None if int(row["id"]) in SKIP_IDS else brand_of(raw_name)
        kind = kind_of(row["articleType"], row["gender"], raw_name) if brand else None
        if brand is None or kind is None:
            continue
        color = color_vi(row["baseColour"])
        items.append(
            Item(
                id=int(row["id"]),
                brand=brand,
                name=clean_name(raw_name, brand),
                category=kind.category,
                description=describe(kind, row["gender"], color, row["usage"]),
                color=color,
                year=row["year"],
            )
        )
    return items


def spread[T](groups: dict[str, Sequence[T]], limit: int) -> list[T]:
    """Lấy lần lượt mỗi nhóm 1 phần tử (nhóm đông trước) tới khi đủ `limit` hoặc hết."""
    ordered = sorted(groups, key=lambda name: (-len(groups[name]), name))
    longest = max((len(g) for g in groups.values()), default=0)
    turns = (groups[name][i] for i in range(longest) for name in ordered if i < len(groups[name]))
    return [item for item, _ in zip(turns, range(limit), strict=False)]


def _repeats_a_word(name: str) -> bool:
    words = name.casefold().split()
    return len(words) != len(set(words))


def select(items: Iterable[Item], limit: int) -> list[Item]:
    """`limit` sản phẩm của 1 thương hiệu: trải đều danh mục, hết tên khác nhau mới lấy tên trùng."""
    ranked = sorted(items, key=lambda i: (_repeats_a_word(i.name), -float(i.year or 0), -i.id))
    first: dict[str, list[Item]] = defaultdict(list)
    again: dict[str, list[Item]] = defaultdict(list)
    seen: set[str] = set()
    for item in ranked:
        key = item.name.casefold()
        (again if key in seen else first)[item.category].append(item)
        seen.add(key)
    picked = spread(first, limit)
    return picked + spread(again, limit - len(picked))


def number_duplicates(items: Sequence[Item]) -> list[Item]:
    """Tên trùng nhau trong danh sách thì thêm mã mẫu ở cuối, để phân biệt khi tìm và quản lý."""
    count = Counter(i.name.casefold() for i in items)
    return [
        replace(i, name=f"{i.name} {i.id}") if count[i.name.casefold()] > 1 else i for i in items
    ]


def to_product(item: Item) -> dict:
    """1 sản phẩm của tệp mẫu. Có cỡ: tầng "Màu sắc" (1 màu) × "Kích cỡ"; không cỡ: không phân loại,
    đúng 1 biến thể (như bộ H&M và admin tự nhập, BR-05)."""
    sizes = sizes_of(item.category)
    price = price_of(item.id, item.category, item.brand)
    return {
        "myntraId": item.id,
        "category": item.category,
        "brand": item.brand.name,
        "name": item.name,
        "description": item.description,
        "imageUrls": [f"{IMAGE_URL_PREFIX}{item.id}.webp"],
        "variationName1": COLOR_TIER if sizes else None,
        "variationName2": SIZE_TIER if sizes else None,
        "variants": [
            {
                "option1Value": item.color if sizes else None,
                "option2Value": size,
                "price": price,
                "stock": stock_of(item.id, size),
                "skuCode": f"MT{item.id}" + (f"-{size}" if size else ""),
            }
            for size in sizes or (None,)
        ],
    }


def build(
    items: Iterable[Item], per_brand: int = PER_BRAND, brands: Sequence[Brand] = BRANDS
) -> list[dict]:
    """`per_brand` sản phẩm mỗi thương hiệu, các thương hiệu xen kẽ nhau. Báo lỗi nếu không đủ."""
    by_brand: dict[Brand, list[Item]] = defaultdict(list)
    for item in items:
        by_brand[item.brand].append(item)
    columns = []
    for brand in brands:
        picked = select(by_brand[brand], per_brand)
        if len(picked) < per_brand:
            raise ValueError(f"{brand.name} chỉ có {len(picked)} sản phẩm, cần {per_brand}")
        columns.append(number_duplicates(picked))
    return [to_product(item) for turn in zip(*columns, strict=True) for item in turn]


def to_json(products: list[dict]) -> str:
    """Nội dung tệp mẫu, đúng định dạng Prettier vì CI kiểm tra cả api/seed: chỉ khác `json.dumps` ở
    chỗ danh sách 1 ảnh nằm trên 1 dòng."""
    text = json.dumps({"source": SOURCE, "products": products}, ensure_ascii=False, indent=2)
    return re.sub(r'"imageUrls": \[\s+("[^"]+")\s+\]', r'"imageUrls": [\1]', text) + "\n"


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--raw", type=Path, default=RAW_FILE, help="bảng sản phẩm đã tải (CSV)")
    parser.add_argument("--per-brand", type=int, default=PER_BRAND, help="số sản phẩm mỗi hiệu")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None, out: Path = OUT_FILE) -> int:
    """Tệp ghi ra cố định trong repo (không nhận từ dòng lệnh); `out` chỉ để kiểm thử."""
    args = parse_args(sys.argv[1:] if argv is None else argv)
    with args.raw.open(encoding="utf-8", newline="") as f:
        items = load_items(csv.DictReader(f))
    products = build(items, args.per_brand)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(to_json(products), encoding="utf-8")
    print(f"Đã ghi {len(products)} sản phẩm vào {out}")
    for brand in BRANDS:
        own = Counter(p["category"] for p in products if p["brand"] == brand.name)
        print(f"  {brand.name}: " + ", ".join(f"{c} {n}" for c, n in own.most_common()))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
