"""Test script dựng bộ sản phẩm mẫu 9 thương hiệu từ dữ liệu Myntra, và chính tệp mẫu đã commit."""

import csv
import json
from collections import Counter
from pathlib import Path

import pytest

from scripts.build_hm_catalog import COLOR_TIER, SIZE_TIER
from scripts.build_myntra_catalog import (
    BRANDS,
    NAME_RULES,
    PER_BRAND,
    TYPES,
    Item,
    brand_of,
    build,
    clean_name,
    color_vi,
    describe,
    kind_of,
    load_items,
    main,
    number_duplicates,
    price_of,
    spread,
)

REPO_ROOT = Path(__file__).resolve().parents[2]
NIKE = next(b for b in BRANDS if b.name == "Nike")
BENETTON = next(b for b in BRANDS if b.name == "United Colors of Benetton")


def row(item_id, name, kind="Tshirts", gender="Men", colour="Black", usage="Casual", year="2012"):
    return {
        "id": str(item_id),
        "gender": gender,
        "articleType": kind,
        "baseColour": colour,
        "year": year,
        "usage": usage,
        "productDisplayName": name,
    }


def test_brand_of_matches_whole_words_at_the_start():
    assert brand_of("ADIDAS Originals Men Black T-shirt").name == "Adidas"
    assert brand_of("United  Colors of Benetton Women Blue Top") is BENETTON
    assert brand_of("Arrow Woman Tyra Purple Shirt").name == "Arrow"
    assert brand_of("Arrowhead Men Shirt") is None
    assert brand_of("Men Nike T-shirt") is None


def test_kind_of_maps_type_and_gender_to_shop_categories():
    assert kind_of("Tshirts", "Men", "Nike Men T-shirt").category == "Áo thun nam"
    assert kind_of("Sports Shoes", "Women", "Nike Women Shoe").category == "Giày thể thao nữ"
    assert kind_of("Backpacks", "Unisex", "Nike Unisex Backpack").category == "Balo thời trang"
    assert kind_of("Dresses", "Women", "Benetton Women Dress").category == "Váy đầm nữ"


def test_kind_of_skips_children_unknown_types_and_wrong_gender():
    assert kind_of("Tshirts", "Boys", "Nike Boys T-shirt") is None
    assert kind_of("Watches", "Men", "Nike Men Watch") is None
    assert kind_of("Dresses", "Men", "Nike Men Dress") is None
    # Tên ghi "Kids" dù cột giới tính ghi Men/Unisex: vẫn là đồ trẻ em.
    assert kind_of("Socks", "Unisex", "Nike Kids Pack of 3 Socks") is None
    # Giày ghi "Unisex" không rõ vào danh mục nam hay nữ nên bỏ; nón, vớ thì xếp vào đồ nam.
    assert kind_of("Sports Shoes", "Unisex", "Puma Unisex Shoes") is None
    assert kind_of("Caps", "Unisex", "Nike Unisex Cap").category == "Nón nam"


@pytest.mark.parametrize(
    ("article_type", "gender", "name", "category"),
    [
        ("Heels", "Women", "Catwalk Women Black Heels", "Giày cao gót nữ"),
        ("Heels", "Women", "Catwalk Women Black Flats", "Sandal nữ"),
        ("Heels", "Women", "Catwalk Women Tan Wedges", "Giày đế xuồng nữ"),
        ("Flats", "Women", "Catwalk Women Black Casual Shoes", "Giày búp bê nữ"),
        ("Flats", "Women", "Puma Women Black Sandals", "Sandal nữ"),
        ("Sandals", "Men", "Puma Men Black Slippers", "Dép nam"),
        ("Sandals", "Men", "Adidas Men Wedge Brown Sandals", "Sandal nam"),
        ("Casual Shoes", "Men", "Nike Men Black Casual Shoes", "Giày thể thao nam"),
        ("Handbags", "Women", "Baggit Women Red Sling Bag", "Túi đeo chéo nữ"),
        ("Handbags", "Women", "Puma Women Red Shopper Bag", "Túi tote nữ"),
        ("Handbags", "Women", "Baggit Women Red Handbag", "Túi xách nữ"),
        ("Clutches", "Women", "Baggit Women Red Purse", "Ví nữ"),
        # Nhãn không khớp tên, hoặc nhóm lẫn nhiều kiểu giày mà tên không nói rõ: bỏ.
        ("Flip Flops", "Men", "Wrangler Men Solid White Shirts", None),
        ("Heels", "Women", "Catwalk Women Blue Casual Shoes", None),
        ("Heels", "Women", "Catwalk Women White Heeled Shoes", None),
        ("Casual Shoes", "Men", "Arrow Men Black Casual Shoes", None),
        ("Casual Shoes", "Women", "Nike Women Black Casual Shoes", None),
    ],
)
def test_kind_of_reads_the_name_when_the_label_is_too_broad(article_type, gender, name, category):
    kind = kind_of(article_type, gender, name)
    assert (kind and kind.category) == category


def test_clean_name_fixes_brand_spelling_and_plurals():
    adidas = brand_of("adidas x")
    assert clean_name("ADIDAS  Men Black Tshirts", adidas) == "Adidas Men Black T-shirt"
    assert clean_name("Nike Men Blue T-Shirts", NIKE) == "Nike Men Blue T-shirt"
    assert clean_name("United Colors of Benetton Women White Handbags", BENETTON) == (
        "Benetton Women White Handbag"
    )
    assert clean_name("Nike Men Zoom Black Sports Shoes", NIKE) == (
        "Nike Men Zoom Black Sports Shoes"
    )


def test_description_only_uses_facts_from_the_data():
    kind = kind_of("Sports Shoes", "Men", "Nike Men Shoes")
    assert describe(kind, "Men", "Đen", "Sports") == (
        "Giày thể thao nam màu đen, hợp chơi thể thao, tập gym."
    )
    cap = kind_of("Caps", "Unisex", "Nike Unisex Cap")
    assert describe(cap, "Unisex", "Nhiều màu", "") == "Nón nhiều màu, nam nữ đều dùng được."


def test_colors_use_the_names_already_in_the_shop():
    assert color_vi("Navy Blue") == "Xanh navy"
    assert color_vi("Maroon") == "Đỏ đậm"
    assert color_vi("") == color_vi("Multi") == "Nhiều màu"


def test_price_is_stable_and_ends_with_9000():
    price = price_of(123, "Giày thể thao nam", NIKE)
    assert price == price_of(123, "Giày thể thao nam", NIKE)
    assert price % 10_000 == 9_000
    assert price > price_of(123, "Vớ nam", NIKE)


def test_every_category_has_a_price_range():
    kinds = [*TYPES.values(), *(kind for rules in NAME_RULES.values() for _, kind in rules)]
    assert all(price_of(1, kind.category, NIKE) > 0 for kind in kinds)


def test_spread_takes_from_every_category_in_turn():
    groups = {"A": [1, 2, 3, 4], "B": [11], "C": [21, 22]}
    assert spread(groups, 5) == [1, 21, 11, 2, 22]
    assert spread(groups, 99) == [1, 21, 11, 2, 22, 3, 4]


def test_number_duplicates_adds_the_code_to_every_repeated_name():
    items = [
        Item(1, NIKE, "Nike Men Cap", "Nón nam", "", "Đen", "2012"),
        Item(2, NIKE, "Nike men cap", "Nón nam", "", "Đen", "2012"),
        Item(3, NIKE, "Nike Men Belt", "Thắt lưng nam", "", "Đen", "2012"),
    ]
    assert [i.name for i in number_duplicates(items)] == [
        "Nike Men Cap 1",
        "Nike men cap 2",
        "Nike Men Belt",
    ]


def test_build_makes_variants_by_size_and_alternates_brands():
    rows = [
        row(1, "Nike Men Black Tshirts"),
        row(2, "Nike Men Blue Tshirts", colour="Blue"),
        row(3, "Baggit Women Red Handbag", "Handbags", "Women", "Red"),
        row(4, "Baggit Women Pink Handbag", "Handbags", "Women", "Pink"),
        row(5, "Nike Boys Tshirts", gender="Boys"),
    ]
    items = load_items(rows)
    assert [i.id for i in items] == [1, 2, 3, 4]
    products = build(items, per_brand=2, brands=[NIKE, brand_of("Baggit x")])
    assert [p["brand"] for p in products] == ["Nike", "Baggit", "Nike", "Baggit"]
    shirt = next(p for p in products if p["myntraId"] == 1)
    assert (shirt["variationName1"], shirt["variationName2"]) == (COLOR_TIER, SIZE_TIER)
    assert [v["skuCode"] for v in shirt["variants"]] == ["MT1-S", "MT1-M", "MT1-L", "MT1-XL"]
    assert {v["option1Value"] for v in shirt["variants"]} == {"Đen"}
    assert shirt["imageUrls"] == ["/anh-myntra/1.webp"]
    bag = next(p for p in products if p["myntraId"] == 3)
    assert (bag["variationName1"], bag["variationName2"]) == (None, None)
    assert [v["skuCode"] for v in bag["variants"]] == ["MT3"]
    assert bag["variants"][0]["option1Value"] is None


def test_build_prefers_distinct_names_and_reports_a_shortage():
    rows = [row(i, "Nike Men Black Tshirts") for i in range(1, 4)]
    rows += [row(9, "Nike Men Swoosh Red Tshirts", colour="Red")]
    products = build(load_items(rows), per_brand=2, brands=[NIKE])
    assert {p["myntraId"] for p in products} == {3, 9}
    with pytest.raises(ValueError, match="Nike.*4.*5"):
        build(load_items(rows), per_brand=5, brands=[NIKE])


def test_main_writes_json(tmp_path):
    raw = tmp_path / "san-pham.csv"
    rows = [row(n, f"{b.name} Men Cap {n}", "Caps") for n, b in enumerate(BRANDS, start=1)]
    with raw.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    out = tmp_path / "ra" / "myntra.json"
    assert main(["--raw", str(raw), "--per-brand", "1"], out=out) == 0
    text = out.read_text(encoding="utf-8")
    data = json.loads(text)
    assert [p["brand"] for p in data["products"]] == [b.name for b in BRANDS]
    assert "Myntra" in data["source"]
    # Đúng định dạng Prettier (CI kiểm tra cả api/seed): danh sách 1 ảnh nằm trên 1 dòng.
    assert '      "imageUrls": ["/anh-myntra/1.webp"],\n' in text


# ---- Tệp mẫu đã commit ----


@pytest.fixture(scope="module")
def seeds():
    folder = REPO_ROOT / "api" / "seed"
    return {
        name: json.loads((folder / f"{name}-catalog.json").read_text(encoding="utf-8"))["products"]
        for name in ("hm", "myntra")
    }


def test_seed_has_nine_brands_with_500_products_each(seeds):
    assert len(BRANDS) == 9
    assert Counter(p["brand"] for p in seeds["myntra"]) == {b.name: PER_BRAND for b in BRANDS}
    assert PER_BRAND == 500


def test_seed_only_uses_categories_the_shop_already_has(seeds):
    known = {p["category"] for p in seeds["hm"]}
    assert {p["category"] for p in seeds["myntra"]} <= known


def test_seed_skus_are_unique_and_never_clash_with_hm(seeds):
    skus = [v["skuCode"] for name in seeds for p in seeds[name] for v in p["variants"]]
    assert len(skus) == len(set(skus))


def test_seed_names_are_unique_within_a_brand(seeds):
    names = Counter((p["brand"], p["name"].casefold()) for p in seeds["myntra"])
    assert [n for n, count in names.items() if count > 1] == []


def test_every_seed_product_has_its_photo(seeds):
    public = REPO_ROOT / "frontend" / "public"
    urls = [url for p in seeds["myntra"] for url in p["imageUrls"]]
    assert len(urls) == len(seeds["myntra"])
    assert [u for u in urls if not (public / u.lstrip("/")).is_file()] == []
    # Không để thừa ảnh không sản phẩm nào dùng: mỗi ảnh đều nằm trong image Docker của cửa hàng.
    assert {f"/anh-myntra/{f.name}" for f in (public / "anh-myntra").iterdir()} == set(urls)


def test_neighbouring_seed_products_are_from_different_brands(seeds):
    """Mã sản phẩm theo thứ tự tệp: xếp xen kẽ thì "Mới nhất" và "Phổ biến" hiện đủ thương hiệu."""
    brands = [p["brand"] for p in seeds["myntra"]]
    assert all(len(set(brands[i : i + 9])) == 9 for i in range(0, len(brands), 9))
