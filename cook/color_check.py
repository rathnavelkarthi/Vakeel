import sys
import numpy as np
from PIL import Image


def cells(path: str, grid: int = 4) -> np.ndarray:
    img = Image.open(path).convert("RGB").resize((256, 160)).convert("HSV")
    hsv = np.asarray(img).astype(float) / 255.0
    h, w = hsv.shape[:2]
    out = []
    for y in range(grid):
        for x in range(grid):
            c = hsv[
                y * h // grid : (y + 1) * h // grid,
                x * w // grid : (x + 1) * w // grid,
            ]
            out.append((c[..., 1].mean(), c[..., 2].mean()))
    return np.array(out)


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("usage: python cook/color_check.py <ref> <render>")
        sys.exit(1)
    ref_img = Image.open(sys.argv[1])
    rnd_img = Image.open(sys.argv[2])
    print(f"ref={ref_img.size} render={rnd_img.size}")
    d = cells(sys.argv[2]) - cells(sys.argv[1])
    for name, col in (("saturation", 0), ("brightness", 1)):
        worst = d[np.abs(d[:, col]).argmax(), col]
        print(f"{name}: mean delta {d[:, col].mean():+.3f}, worst cell {worst:+.3f}")
