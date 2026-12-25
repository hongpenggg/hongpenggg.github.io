"""Build the site's WebP images from the originals in .github/assets (which stay untouched)."""

import json
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / ".github" / "assets"
OUT = ROOT / "src" / "assets"
WIDTHS = (720, 1440)

SCREENSHOTS = {
    "playground": "bbb_playground.jpeg",
    "phoenix": "ruby_phoenixes.jpeg",
    "echoes": "echoes.jpeg",
    "scentworld": "scentworld.jpeg",
    "consigliere": "il_consigliere.jpeg",
    "bbb": "bbb_website.jpeg",
    "arcana": "arcana.jpeg",
    "landing": "landing.jpeg",
}
PHONES = {"towok": "towok.jpeg", "traineffective": "traineffective.jpeg"}


def load(name: str) -> Image.Image:
    return ImageOps.exif_transpose(Image.open(SOURCE / name)).convert("RGB")


def without_home_indicator(image: Image.Image) -> Image.Image:
    return image.crop((0, 0, image.width, round(image.height * 0.97)))


def phone(image: Image.Image) -> Image.Image:
    image = without_home_indicator(image)
    # Only the middle of the frame is searched, so a stray pointer near an edge is ignored.
    left = image.width * 3 // 10
    middle = image.crop((left, 0, image.width - left, image.height))
    x0, y0, x1, y1 = middle.convert("L").point(lambda v: 255 if v > 24 else 0).getbbox()
    margin = round((y1 - y0) * 0.05)
    return image.crop(
        (left + x0 - margin, max(y0 - margin, 0), left + x1 + margin, min(y1 + margin, image.height))
    )


def fraction(image: Image.Image, left: float, top: float, width: float, ratio: float) -> Image.Image:
    x = round(image.width * left)
    y = round(image.height * top)
    w = round(image.width * width)
    return image.crop((x, y, x + w, y + round(w / ratio)))


def write(
    image: Image.Image, folder: str, name: str, manifest: dict, quality: int = 78, sizes: tuple = WIDTHS
) -> None:
    (OUT / folder).mkdir(parents=True, exist_ok=True)
    widths = sorted({min(width, image.width) for width in sizes})
    for width in widths:
        height = round(image.height * width / image.width)
        resized = image.resize((width, height), Image.Resampling.LANCZOS)
        # A fresh save without exif/icc arguments carries no metadata over.
        resized.info.clear()
        resized.save(OUT / folder / f"{name}-{width}.webp", "WEBP", quality=quality, method=6)
    largest = widths[-1]
    manifest[name] = {
        "widths": widths,
        "width": largest,
        "height": round(image.height * largest / image.width),
    }


def main() -> None:
    manifest: dict = {}
    for name, source in SCREENSHOTS.items():
        write(without_home_indicator(load(source)), "projects", name, manifest)
    for name, source in PHONES.items():
        write(phone(load(source)), "projects", name, manifest)
    write(fraction(load("troopdrop.jpg"), 0, 0.34, 1, 1.6), "projects", "troopdrop", manifest)
    # Foliage compresses badly, so the portrait gets smaller sizes and a lower quality.
    portrait = fraction(load("hongpeng.jpeg"), 0.17, 0.14, 0.58, 0.8)
    write(portrait, "portrait", "portrait", manifest, quality=52, sizes=(560, 1080))
    (OUT / "images.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()
