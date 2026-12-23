# Bakes the backdrop's fade over the cream surface into static images, so the
# browser never filters a full-screen layer. Two files: the full painting for
# wide screens, and a tall strip through the left peaks for phones (a
# landscape image under object-cover on a portrait screen would only show a
# magnified corner).
#   python3 scripts/bake-background.py assets/background-source.jpg public/backgrounds
import sys
from pathlib import Path
from PIL import Image, ImageEnhance

src, out_dir = sys.argv[1], Path(sys.argv[2])

FADE = 0.7  # painting opacity over the page surface
SURFACE = (248, 247, 244)  # #f8f7f4
STRIP_ASPECT = 1 / 2.6  # width / height of the phone strip
STRIP_CENTER = 0.25  # strip centre, as a fraction of the source width

img = Image.open(src).convert("RGB")
img = ImageEnhance.Color(img).enhance(1.05)
img = Image.blend(Image.new("RGB", img.size, SURFACE), img, FADE)


def save(im: Image.Image, name: str) -> None:
    im.save(out_dir / name, "JPEG", quality=82, optimize=True, progressive=True)
    print(name, im.size)


save(img, "backdrop-wide.jpg")

w = round(img.height * STRIP_ASPECT)
left = max(0, min(img.width - w, round(img.width * STRIP_CENTER - w / 2)))
save(img.crop((left, 0, left + w, img.height)), "backdrop-phone.jpg")
