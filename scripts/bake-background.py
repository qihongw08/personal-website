# Bakes the guohua background's look (water displacement, soft blur, 0.55 fade
# over the cream surface) into a static image, so the browser doesn't run an
# SVG filter on a full-screen layer.
#   python3 scripts/bake-background.py assets/background-source.jpg public/backgrounds/background-baked.jpg
import sys
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance
from scipy.ndimage import map_coordinates, zoom

src, dst = sys.argv[1], sys.argv[2]
W = 2560
D = 1440  # typical CSS display width the old SVG filter was tuned for
k = W / D

img = Image.open(src).convert("RGB")
H = round(img.height * W / img.width)
img = img.resize((W, H), Image.LANCZOS)
arr = np.asarray(img).astype(np.float32)

rng = np.random.default_rng(7)

def octave(fx, fy):
    gx, gy = max(2, int(W * fx) + 3), max(2, int(H * fy) + 3)
    grid = rng.uniform(-1, 1, (gy, gx)).astype(np.float32)
    up = zoom(grid, (H / (gy - 3) , W / (gx - 3)), order=3, mode="reflect")
    return up[:H, :W]

def fractal(fx, fy):
    return octave(fx, fy) + 0.5 * octave(fx * 2, fy * 2)

bfx, bfy = 0.011 / k, 0.008 / k
scale = 22 * k
# feTurbulence fractalNoise maps to colour (n+1)/2; displacement = scale*(C-0.5) = scale*n/2
nx = fractal(bfx, bfy) / 1.5
ny = fractal(bfx, bfy) / 1.5
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
sx = np.clip(xx + scale * nx / 2, 0, W - 1)
sy = np.clip(yy + scale * ny / 2, 0, H - 1)
out = np.stack([map_coordinates(arr[..., c], [sy, sx], order=1) for c in range(3)], -1)

res = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
res = res.filter(ImageFilter.GaussianBlur(1.0 * k))
res = ImageEnhance.Color(res).enhance(1.05)
# Composite at the old 0.55 opacity over the page surface (#f8f7f4)
surface = Image.new("RGB", res.size, (248, 247, 244))
res = Image.blend(surface, res, 0.55)
res.save(dst, "JPEG", quality=84, optimize=True, progressive=True)
print(res.size)
