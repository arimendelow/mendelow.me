#!/usr/bin/env python3
"""Builds the Sulis cover's night twin (sulis-cover-night.webp) from sulis-cover.jpg.

A deterministic grade: no image model touches the picture. The photo is darkened toward blue, and the logo and tagline,
found by their three flat colours, are only dimmed a little. Run: python3 scripts/grade-sulis-night.py   (needs numpy, Pillow)
"""
import os
import numpy as np
from PIL import Image, ImageFilter

A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "assets")
LOGO_BOX = (60, 90, 640, 560)  # x0, y0, x1, y1 around the logo and tagline
LOGO_COLOURS = [(255, 255, 255), (255, 179, 64), (4, 155, 220)]
NEAR = 60                      # how far a pixel may sit from a logo colour
PHOTO_GAIN = (0.50, 0.56, 0.66)
LOGO_GAIN = 0.94

day = Image.open(os.path.join(A, "sulis-cover.jpg")).convert("RGB")
rgb = np.asarray(day).astype(np.float32)
distance = np.min([np.linalg.norm(rgb - np.array(c, np.float32), axis=2) for c in LOGO_COLOURS], axis=0)
mask = np.zeros(distance.shape, np.uint8)
x0, y0, x1, y1 = LOGO_BOX
mask[y0:y1, x0:x1] = np.where(distance[y0:y1, x0:x1] < NEAR, 255, 0)
# Opening drops specks of the photo that happen to match; the blur keeps the letters' edges smooth.
soft = Image.fromarray(mask).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(0.8))
m = np.asarray(soft).astype(np.float32)[..., None] / 255
night = rgb * np.array(PHOTO_GAIN, np.float32) * (1 - m) + rgb * LOGO_GAIN * m
Image.fromarray(np.clip(night + 0.5, 0, 255).astype(np.uint8)).save(os.path.join(A, "sulis-cover-night.webp"), quality=84, method=6)
