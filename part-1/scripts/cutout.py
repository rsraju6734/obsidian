"""Cut garments out of studio photos with OpenCV GrabCut.

Usage:  python -P -E scripts/cutout.py assets-src/photos assets-src/cutouts
        python -P -E scripts/cutout.py assets-src/client assets-src/cutouts-client client
Each source has a hand-set box (fractions of the image) around the garment.
Output: <name>.png (RGBA), used by scripts/photo-garments.mjs for recolouring.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

# box (x, y, w, h) as fractions; min_l drops darker-than-fabric pixels (shadows, props)
# for white garments; erode tightens edges to remove backdrop halo; press (0..1) is a
# "steam press": edge-preserving smoothing that keeps big folds but removes small crinkles.
BOXES = {
    "tee": {"box": (0.15, 0.08, 0.7, 0.84), "min_l": 206, "erode": 4, "smooth_trim": True, "press": 0.6},
    "crew": {"box": (0.19, 0.04, 0.74, 0.94), "min_l": 190, "erode": 2, "press": 0.35},
    "bomber": {"box": (0.06, 0.09, 0.88, 0.84), "min_l": 0, "erode": 4, "press": 0.4},
    "denim": {"box": (0.54, 0.04, 0.45, 0.9), "min_l": 0, "erode": 4, "press": 0.25},
}
# Client-supplied product photos (assets-src/client). Boxes exclude mirrors, hands, other garments.
CLIENT_BOXES = {
    "black-hem-tee": {"box": (0.12, 0.315, 0.72, 0.68), "min_l": 0, "erode": 2,
                      "bg": [(0.84, 0.33, 0.16, 0.5), (0.765, 0.75, 0.235, 0.25), (0.785, 0.35, 0.215, 0.13), (0.0, 0.86, 0.22, 0.14), (0.42, 0.29, 0.1, 0.045)]},
    "white-motif-tee": {"box": (0.004, 0.19, 0.69, 0.69), "min_l": 0, "erode": 2,
                        "bg": [(0.0, 0.62, 0.075, 0.28), (0.655, 0.19, 0.06, 0.13)]},
    "spider-tee-white": {"box": (0.006, 0.07, 0.988, 0.925), "min_l": 0, "erode": 2},
    "spider-tee-black": {"box": (0.004, 0.17, 0.992, 0.79), "min_l": 0, "erode": 2},
    "pinstripe-shirt": {"box": (0.14, 0.13, 0.645, 0.7), "min_l": 0, "erode": 2},
    "wool-jacket": {"box": (0.15, 0.27, 0.74, 0.46), "min_l": 0, "erode": 2,
                    "bg": [(0.86, 0.27, 0.14, 0.48), (0.82, 0.24, 0.18, 0.1), (0.845, 0.29, 0.155, 0.21)], "drop_cool": True},
    "hoodie-sky": {"box": (0.05, 0.1, 0.9, 0.8), "min_l": 0, "erode": 5, "white_bg": 236},
    "hoodie-cream": {"box": (0.04, 0.11, 0.93, 0.75), "min_l": 0, "erode": 2, "white_bg": 247},
    "hoodie-grey": {"box": (0.1, 0.14, 0.8, 0.76), "min_l": 0, "erode": 2, "white_bg": 240},
    "varsity-maroon": {"box": (0.02, 0.06, 0.95, 0.89), "min_l": 0, "erode": 2,
                       "bg": [(0.6, 0.0, 0.4, 0.06), (0.42, 0.915, 0.16, 0.07), (0.86, 0.88, 0.14, 0.12)], "wall_tol": 13, "close": 21,
                       "fg": [(0.105, 0.36, 0.035, 0.38), (0.825, 0.36, 0.035, 0.38)]},
    "shirt-black": {"box": (0.28, 0.004, 0.52, 0.99), "min_l": 0, "erode": 2, "white_bg": 240},
    "tee-better-days": {"box": (0.12, 0.04, 0.71, 0.95), "min_l": 0, "erode": 2, "white_bg": 250},
    "varsity-black": {"box": (0.19, 0.003, 0.7, 0.993), "min_l": 0, "erode": 2, "white_bg": 246},
}
WORK = 1600  # grabcut working size (long edge)


def largest_component(mask):
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
    if n <= 1:
        return mask
    best = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    out = np.where(labels == best, 255, 0).astype(np.uint8)
    # fill interior holes
    inv = cv2.bitwise_not(out)
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(inv, 4)
    h, w = out.shape
    for i in range(1, n2):
        x, y, bw, bh, _a = st2[i]
        if x > 0 and y > 0 and x + bw < w and y + bh < h:
            out[lab2 == i] = 255
    return out


def cut(src: Path, dst: Path, box, min_l=0, erode=1, smooth_trim=False, press=0.0, bg=(), drop_cool=False, white_bg=0, fg=(), wall_tol=0, close=0):
    img = cv2.imread(str(src), cv2.IMREAD_COLOR)
    H, W = img.shape[:2]
    s = WORK / max(H, W)
    small = cv2.resize(img, (int(W * s), int(H * s)), interpolation=cv2.INTER_AREA)
    h, w = small.shape[:2]
    rect = (int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h))
    mask = np.zeros((h, w), np.uint8)
    bgd = np.zeros((1, 65), np.float64)
    fgd = np.zeros((1, 65), np.float64)
    if wall_tol:
        # Even-toned wall: flood from the border through pixels close to the wall's median colour.
        f = cv2.GaussianBlur(small, (5, 5), 0).astype(np.float32)
        border = np.concatenate([f[:6].reshape(-1, 3), f[:, :6].reshape(-1, 3), f[:, -6:].reshape(-1, 3)])
        wall = np.median(border, axis=0)
        near = (np.linalg.norm(f - wall, axis=2) < wall_tol).astype(np.uint8)
        n, lab = cv2.connectedComponents(near, connectivity=4)
        edge_labels = set(np.unique(np.concatenate([lab[0], lab[:, 0], lab[:, -1]]))) - {0}
        flood_fg = ~np.isin(lab, list(edge_labels))
        # Also run GrabCut (rect + sleeve cores); keep only pixels BOTH methods call garment.
        gc = np.zeros((h, w), np.uint8)
        cv2.grabCut(small, gc, rect, bgd, fgd, 8, cv2.GC_INIT_WITH_RECT)
        for (fx, fy, fw, fh) in fg:
            gc[int(fy * h) : int((fy + fh) * h), int(fx * w) : int((fx + fw) * w)] = cv2.GC_FGD
        cv2.grabCut(small, gc, None, bgd, fgd, 5, cv2.GC_INIT_WITH_MASK)
        gc_fg = (gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD)
        mask[:] = np.where(flood_fg & gc_fg, cv2.GC_FGD, cv2.GC_BGD)
        fg = ()
    elif white_bg:
        # Pure-white studio shot: flood the white backdrop in from the image border.
        # Crisper and more faithful than GrabCut for light garments on white.
        bgmask = (small.min(axis=2) >= white_bg).astype(np.uint8)
        n, lab = cv2.connectedComponents(bgmask, connectivity=4)
        border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        bgfill = np.isin(lab, list(border))
        mask[:] = np.where(bgfill, cv2.GC_BGD, cv2.GC_FGD)
    else:
        cv2.grabCut(small, mask, rect, bgd, fgd, 8, cv2.GC_INIT_WITH_RECT)
    for (fx, fy, fw, fh) in fg:
        # Hand-marked garment cores (e.g. white sleeves against a pale wall)
        mask[int(fy * h) : int((fy + fh) * h), int(fx * w) : int((fx + fw) * w)] = cv2.GC_FGD
    if fg and not bg:
        cv2.grabCut(small, mask, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
    if bg and wall_tol:
        for (bx, by, bw, bh) in bg:
            mask[int(by * h) : int((by + bh) * h), int(bx * w) : int((bx + bw) * w)] = cv2.GC_BGD
    elif bg:
        # Hand-marked background zones (mirrors, floor, props touching the garment): force and re-run.
        for (bx, by, bw, bh) in bg:
            mask[int(by * h) : int((by + bh) * h), int(bx * w) : int((bx + bw) * w)] = cv2.GC_BGD
        cv2.grabCut(small, mask, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
    fg = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    if min_l:
        lum = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
        fg[lum < min_l] = 0
    if drop_cool:
        # warm-toned garment: anything clearly bluish is background clutter
        b, _g, r = [small[:, :, i].astype(np.int16) for i in range(3)]
        fg[(b - r) > 6] = 0
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8), iterations=1)
    fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8), iterations=2)
    if close:
        # rebuild thin light details (e.g. white rib stripes) that matched the backdrop
        fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (close, close)))
    fg = largest_component(fg)
    if smooth_trim:
        # Backdrop paper and its soft shadows are smooth and backdrop-coloured; fabric has texture.
        # Peel smooth, backdrop-like pixels inward from the mask edge (never touches the interior).
        g = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY).astype(np.float32)
        mean = cv2.blur(g, (7, 7))
        std = np.sqrt(np.maximum(cv2.blur(g * g, (7, 7)) - mean * mean, 0))
        border = np.concatenate([g[:4].ravel(), g[-4:].ravel(), g[:, :4].ravel(), g[:, -4:].ravel()])
        bg_l = float(np.median(border))
        smooth_bg = (std < 1.6) & (np.abs(g - bg_l) < 6)
        for _ in range(40):
            edge = fg.astype(bool) & ~cv2.erode(fg, np.ones((3, 3), np.uint8)).astype(bool)
            peel = edge & smooth_bg
            if not peel.any():
                break
            fg[peel] = 0
        fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        fg = largest_component(fg)
    # upscale mask to full size with a soft, slightly eroded edge
    full = cv2.resize(fg, (W, H), interpolation=cv2.INTER_LINEAR)
    full = cv2.erode(full, np.ones((3, 3), np.uint8), iterations=erode)
    # Clean contour: blur the (upscaled, stair-stepped) mask, then re-sharpen it with a steep
    # curve. This yields a smooth anti-aliased edge instead of jagged steps.
    soft = cv2.GaussianBlur(full.astype(np.float32) / 255.0, (0, 0), 3.0)
    full = (np.clip((soft - 0.5) * 3.2 + 0.5, 0, 1) * 255).astype(np.uint8)
    if press > 0:
        # Steam press: smooth fine crinkles (edge-preserving), keep large folds and seams.
        pressed = cv2.bilateralFilter(img, d=0, sigmaColor=14 + 26 * press, sigmaSpace=6 + 10 * press)
        pressed = cv2.edgePreservingFilter(pressed, flags=cv2.RECURS_FILTER, sigma_s=20 + 40 * press, sigma_r=0.08 + 0.1 * press)
        img = cv2.addWeighted(pressed, 0.55 + 0.4 * press, img, 0.45 - 0.4 * press, 0)
        # restore a whisper of fabric grain so it never looks plastic
        noise = np.random.default_rng(3).normal(0, 1.6, img.shape).astype(np.float32)
        img = np.clip(img.astype(np.float32) + noise, 0, 255).astype(np.uint8)
    rgba = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA)
    rgba[:, :, 3] = full
    ys, xs = np.where(full > 8)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    rgba = rgba[y0 : y1 + 1, x0 : x1 + 1]
    cv2.imwrite(str(dst), rgba)
    print(dst.name, rgba.shape)


def main():
    src_dir, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
    out_dir.mkdir(parents=True, exist_ok=True)
    boxes = CLIENT_BOXES if len(sys.argv) > 3 and sys.argv[3] == "client" else BOXES
    for name, o in boxes.items():
        cut(src_dir / f"{name}.jpg", out_dir / f"{name}.png", o["box"], o["min_l"], o["erode"], o.get("smooth_trim", False), o.get("press", 0.0), o.get("bg", ()), o.get("drop_cool", False), o.get("white_bg", 0), o.get("fg", ()), o.get("wall_tol", 0), o.get("close", 0))


if __name__ == "__main__":
    main()
