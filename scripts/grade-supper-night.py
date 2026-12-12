#!/usr/bin/env python3
"""Builds the supper illustration's dusk twin (supper-night-{768,1152,1536}.{webp,avif}) from art/supper/supper-master.png.

A deterministic photographic grade modeled on scripts/grade-night.py: no image model touches the illustration.
The sunset sky outside the window grades into blue hour with a faint dusk horizon, the kitchen drops into cozy
evening ambient light, and the brass pendant lamp, under-hood stove light, and glowing agents keep warm pools of light.
Run from anywhere: python3 scripts/grade-supper-night.py   (needs numpy, opencv-python, Pillow and ImageMagick `magick`)
"""
import hashlib
import json
import math
import os
import subprocess
import cv2
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = os.path.join(ROOT, "art", "supper", "supper-master.png")
ASSETS = os.path.join(ROOT, "public", "assets")
WIDTHS = (768, 1152, 1536)


def s2l(u: float) -> float:
    return u / 12.92 if u <= 0.04045 else ((u + 0.055) / 1.055) ** 2.4


def l2s(u: float) -> float:
    u = max(0.0, min(1.0, u))
    return u * 12.92 if u <= 0.0031308 else 1.055 * (u ** (1.0 / 2.4)) - 0.055


def channel_lut(gain: float, floor: float = 0.0, shoulder: float = 0.0, gamma: float = 1.0) -> list[int]:
    lut = []
    for i in range(256):
        lin = s2l(i / 255.0)
        if gamma != 1.0:
            lin = lin ** gamma
        lin = lin * gain
        if shoulder > 0.0:
            lin = lin * (1.0 + shoulder * 0.45) / (1.0 + shoulder * lin)
        lin = lin + floor
        lut.append(max(0, min(255, round(l2s(lin) * 255.0))))
    return lut


def apply_rgb_grade(img: Image.Image, gains: tuple[float, float, float], floor: tuple[float, float, float], shoulder: float = 0.0, gamma: float = 1.0) -> Image.Image:
    r, g, b = img.split()
    r = r.point(channel_lut(gains[0], floor[0], shoulder, gamma))
    g = g.point(channel_lut(gains[1], floor[1], shoulder, gamma))
    b = b.point(channel_lut(gains[2], floor[2], shoulder, gamma))
    return Image.merge("RGB", (r, g, b))


# The four exterior panes inside the wooden frame, (x0, y0, x1, y1) in sub-pixel edges measured off supper-master.png's
# luminance profiles: the frame's inner edges, both mullions and the sill.
PANES = ((319.0, 75.0, 728.5, 215.5), (743.0, 75.0, 1125.0, 215.5), (319.0, 227.0, 728.5, 383.0), (743.0, 227.0, 1125.0, 383.0))


def _poly(m: "np.ndarray", pts: list[tuple[int, int]]) -> None:
    cv2.fillPoly(m, [np.array(pts, np.int32)], 1)


# Everything indoors that stands in front of the glass, each as a generous outer bound (maybe indoors) and a core
# (surely indoors). GrabCut finds the true edge between them; `soft` is the edge's feather in pixels, wider for the
# out-of-focus plant.
def _lamp(m, core):
    rx, ry, rim = (88, 84, 5) if core else (106, 100, 14)
    cv2.ellipse(m, (374, 151), (rx, ry), 0, 180, 360, 1, -1)
    cv2.ellipse(m, (374, 151), (rx, rim), 0, 0, 360, 1, -1)


def _figure(m, core):
    if core:
        cv2.ellipse(m, (573, 274), (42, 50), -12, 0, 360, 1, -1)
        _poly(m, [(590, 318), (618, 322), (660, 345), (688, 372), (698, 392), (566, 392), (574, 362), (585, 345)])
    else:
        cv2.ellipse(m, (573, 274), (60, 66), -12, 0, 360, 1, -1)
        _poly(m, [(556, 332), (632, 300), (690, 325), (722, 360), (736, 392), (540, 392), (548, 350)])


def _bottle(m, core):
    cv2.rectangle(m, (354, 352), (362, 392), 1, -1) if core else cv2.rectangle(m, (344, 341), (372, 392), 1, -1)


def _tray(m, core):
    if core:
        for cx, cy, rx, ry in ((945, 366, 42, 11), (942, 354, 10, 5), (1045, 367, 46, 11), (1044, 355, 10, 5)):
            cv2.ellipse(m, (cx, cy), (rx, ry), 0, 0, 360, 1, -1)
        cv2.rectangle(m, (872, 380), (1120, 396), 1, -1)
    else:
        _poly(m, [(880, 352), (925, 338), (1065, 338), (1132, 350), (1132, 396), (856, 396), (856, 366)])


def _plant(m, core):
    if core:
        cv2.ellipse(m, (1090, 326), (16, 20), 0, 0, 360, 1, -1)
        cv2.rectangle(m, (1072, 352), (1104, 372), 1, -1)
    else:
        _poly(m, [(1030, 296), (1058, 276), (1112, 280), (1132, 296), (1132, 392), (1030, 392)])


INDOOR = ((_lamp, 0.9), (_figure, 0.9), (_bottle, 0.8), (_tray, 0.9), (_plant, 2.4))


def _guided(guide: "np.ndarray", p: "np.ndarray", r: int, eps: float) -> "np.ndarray":
    box = lambda x: cv2.boxFilter(x, -1, (2 * r + 1, 2 * r + 1))
    mi, mp = box(guide), box(p)
    a = (box(guide * p) - mi * mp) / (box(guide * guide) - mi * mi + eps)
    return box(a) * guide + box(mp - a * mi)


def build_window_mask(img: Image.Image) -> Image.Image:
    """The outdoors seen through the glass: the four panes, anti-aliased at their sub-pixel edges, less every indoor
    thing in front of them, each cut out with GrabCut and its edge softened along the picture's own edges."""
    rgb = np.asarray(img.convert("RGB"))
    bgr = np.ascontiguousarray(rgb[:, :, ::-1])
    h, w = rgb.shape[:2]
    xs, ys = np.arange(w), np.arange(h)
    pane = np.zeros((h, w), np.float32)
    for x0, y0, x1, y1 in PANES:
        cover_x = np.clip(np.minimum(xs + 1, x1) - np.maximum(xs, x0), 0, 1)
        cover_y = np.clip(np.minimum(ys + 1, y1) - np.maximum(ys, y0), 0, 1)
        pane = np.maximum(pane, np.outer(cover_y, cover_x).astype(np.float32))

    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0
    indoor = np.zeros((h, w), np.float32)
    cv2.setRNGSeed(20261211)
    for shape, soft in INDOOR:
        outer = np.zeros((h, w), np.uint8)
        core = np.zeros((h, w), np.uint8)
        shape(outer, False)
        shape(core, True)
        oy, ox = np.nonzero(outer)
        x0, x1 = max(int(ox.min()) - 24, 0), min(int(ox.max()) + 24, w)
        y0, y1 = max(int(oy.min()) - 24, 0), min(int(oy.max()) + 24, h)
        labels = np.full((y1 - y0, x1 - x0), cv2.GC_BGD, np.uint8)
        labels[outer[y0:y1, x0:x1] > 0] = cv2.GC_PR_FGD
        labels[core[y0:y1, x0:x1] > 0] = cv2.GC_FGD
        cv2.grabCut(bgr[y0:y1, x0:x1].copy(), labels, None, np.zeros((1, 65)), np.zeros((1, 65)), 10, cv2.GC_INIT_WITH_MASK)
        cut = np.zeros((h, w), np.float32)
        cut[y0:y1, x0:x1] = np.isin(labels, (cv2.GC_FGD, cv2.GC_PR_FGD))
        edge = np.clip(_guided(gray, cut, 2 if soft < 1.5 else 5, 2e-3), 0.0, 1.0)
        indoor = np.maximum(indoor, cv2.GaussianBlur(edge, (0, 0), soft * 0.6))

    outdoor = pane * (1.0 - indoor)
    return Image.fromarray(np.clip(outdoor * 255.0 + 0.5, 0, 255).astype(np.uint8), "L")


def build_spatial_masks(w: int, h: int) -> tuple[Image.Image, Image.Image, Image.Image]:
    """Computes smooth low-res light-pool, twilight-horizon, and vignette masks, then upscales with bicubic filtering."""
    sw, sh = w // 4, h // 4
    light_px = bytearray(sw * sh)
    horizon_px = bytearray(sw * sh)
    vig_px = bytearray(sw * sh)

    # Practical light sources in full-res coordinates: (cx, cy, rx, ry, weight, power)
    pools = [
        (374.0, 152.0, 180.0, 145.0, 1.00, 1.4),  # brass pendant bulb & underside
        (420.0, 470.0, 420.0, 330.0, 0.82, 1.35), # warm dining table & both figures
        (995.0, 560.0, 260.0, 300.0, 0.78, 1.45), # amber waiter carrying risotto
        (1410.0, 410.0, 330.0, 340.0, 0.90, 1.35),# under-hood stove light, copper pot & teal chef
        (780.0, 740.0, 480.0, 260.0, 0.34, 1.5),  # warm wood floor bounce
    ]

    for sy in range(sh):
        y = (sy + 0.5) * 4.0
        # Dusk horizon glow band around y=245..295 inside the window
        hd = abs(y - 262.0) / 58.0
        hval = max(0.0, 1.0 - hd) ** 1.6
        # Sky upper darkening above y=215
        ny = (y - h * 0.46) / (h * 0.62)
        for sx in range(sw):
            x = (sx + 0.5) * 4.0
            idx = sy * sw + sx

            # Combine practical light pools smoothly (screen-like sum)
            lv = 0.0
            for cx, cy, rx, ry, weight, power in pools:
                d = math.hypot((x - cx) / rx, (y - cy) / ry)
                if d < 1.0:
                    c = weight * ((1.0 - d) ** power)
                    lv = 1.0 - (1.0 - lv) * (1.0 - c)
            light_px[idx] = max(0, min(255, round(lv * 255.0)))

            # Horizontal taper for dusk afterglow centered near the sunset ridge (x=805)
            hx = max(0.0, 1.0 - abs(x - 805.0) / 420.0) ** 1.2
            horizon_px[idx] = max(0, min(255, round(hval * hx * 255.0)))

            # Soft dark-mode edge vignette
            nx = (x - w * 0.5) / (w * 0.55)
            r = math.hypot(nx, ny)
            v = 1.0 - 0.32 * (max(0.0, min(1.0, (r - 0.58) / 0.72)) ** 1.6)
            vig_px[idx] = max(0, min(255, round(v * 255.0)))

    light = Image.frombytes("L", (sw, sh), bytes(light_px)).resize((w, h), Image.BICUBIC)
    horizon = Image.frombytes("L", (sw, sh), bytes(horizon_px)).resize((w, h), Image.BICUBIC)
    vig = Image.frombytes("L", (sw, sh), bytes(vig_px)).resize((w, h), Image.BICUBIC)
    return light, horizon, vig


def grade_supper(src: Image.Image) -> Image.Image:
    w, h = src.size

    # 1. Evening interior ambient shadows (rich cool-neutral twilight room)
    ambient = apply_rgb_grade(
        src,
        gains=(0.28, 0.30, 0.36),
        floor=(0.0015, 0.0032, 0.0062),
        shoulder=0.18,
        gamma=1.08,
    )

    # 2. Warm tungsten pools under the pendant lamp, stove hood, and glowing agents
    lit = apply_rgb_grade(
        src,
        gains=(0.86, 0.75, 0.62),
        floor=(0.0010, 0.0012, 0.0016),
        shoulder=0.42,
        gamma=1.0,
    )

    # 3. Blue-hour twilight exterior through the window panes
    # Desaturate the bright orange sunset slightly into luminance-driven deep twilight navy
    gray = src.convert("L").convert("RGB")
    navy_mono = apply_rgb_grade(
        gray,
        gains=(0.075, 0.175, 0.36),
        floor=(0.0012, 0.0055, 0.0155),
        gamma=1.22,
    )
    cool_col = apply_rgb_grade(
        src,
        gains=(0.12, 0.21, 0.42),
        floor=(0.0010, 0.0045, 0.0130),
        gamma=1.20,
    )
    outdoor_base = Image.blend(cool_col, navy_mono, 0.68)

    # Subtle dusk amber-violet afterglow right above the distant ridge
    dusk_glow = apply_rgb_grade(
        src,
        gains=(0.34, 0.19, 0.28),
        floor=(0.008, 0.004, 0.012),
        gamma=1.12,
    )

    light_mask, horizon_mask, vig_mask = build_spatial_masks(w, h)
    window_mask = build_window_mask(src)

    outdoor = Image.composite(dusk_glow, outdoor_base, horizon_mask)
    interior = Image.composite(lit, ambient, light_mask)
    scene = Image.composite(outdoor, interior, window_mask)

    # Apply gentle edge vignette
    black = Image.new("RGB", (w, h), (4, 8, 6))
    scene = Image.composite(scene, black, vig_mask)
    return scene


def main() -> None:
    src = Image.open(SRC).convert("RGB")
    graded = grade_supper(src)

    # ImageMagick encodes the AVIFs from a lossless copy of the grade, which never outlives the run.
    tmp_png = os.path.join(ASSETS, ".supper-night-work.png")
    try:
        graded.save(tmp_png, "PNG")
        for width in WIDTHS:
            height = round(graded.height * width / graded.width)
            webp_out = os.path.join(ASSETS, f"supper-night-{width}.webp")
            avif_out = os.path.join(ASSETS, f"supper-night-{width}.avif")
            resized = graded.resize((width, height), Image.LANCZOS)
            resized.save(webp_out, "WEBP", quality=84, method=6)
            subprocess.run(
                ["magick", tmp_png, "-resize", f"{width}x{height}!", "-quality", "62", "-strip", avif_out],
                check=True,
            )
    finally:
        if os.path.exists(tmp_png):
            os.remove(tmp_png)

    print(json.dumps({
        "source_sha256": hashlib.sha256(open(SRC, "rb").read()).hexdigest(),
        "outputs": [f"supper-night-{w}.{ext}" for w in WIDTHS for ext in ("webp", "avif")],
    }))


if __name__ == "__main__":
    main()
