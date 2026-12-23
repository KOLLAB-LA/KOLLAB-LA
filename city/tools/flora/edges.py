"""Spreads leaf and petal colours into the see-through part of a cut-out picture, so edges never look dark.
usage: edges.py in.png out.(png|webp) size(0 = keep) [quality]"""
import sys
import numpy as np
from PIL import Image

src, dst, size, q = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]) if len(sys.argv) > 4 else 86
im = Image.open(src).convert('RGBA')
if size and size != im.width:
    im = im.resize((size, size * im.height // im.width), Image.LANCZOS)
a = np.asarray(im).astype(np.float32)
rgb, al = a[..., :3], a[..., 3:4] / 255
if al.min() < 1:
    out, w = rgb * al, al.copy()
    acc, wt = out.copy(), w.copy()
    k = 1
    while k < im.width:  # pull colours outwards in growing steps
        small = Image.fromarray((np.clip(wt[..., 0], 0, 1) * 255).astype(np.uint8)).resize((max(1, im.width // k), max(1, im.height // k)), Image.BOX)
        s = np.asarray(small.resize(im.size, Image.BILINEAR)).astype(np.float32)[..., None] / 255
        c = np.stack([np.asarray(Image.fromarray(acc[..., i], 'F').resize(small.size, Image.BOX).resize(im.size, Image.BILINEAR)) for i in range(3)], -1)
        need = np.clip(1 - wt, 0, 1)
        ok = s > 1e-3
        fill = np.where(ok, np.clip(c / np.maximum(s, 1e-3), 0, 255), 0)
        acc = np.where((wt < 0.6) & ok, fill, np.where(wt >= 0.6, acc / np.maximum(wt, 1e-3), acc))
        wt = np.where((wt >= 0.6) | ok, 1.0, wt)
        if wt.min() >= 1:
            break
        k *= 2
    rgb = np.where(al > 0.6, rgb, acc)
out = np.concatenate([np.clip(rgb, 0, 255), al * 255], -1).astype(np.uint8)
o = Image.fromarray(out, 'RGBA')
if al.min() >= 1:
    o = o.convert('RGB')
o.save(dst, **({'quality': q, 'method': 6, 'exact': True} if dst.endswith('webp') else {}))
