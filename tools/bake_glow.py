# Bakes the background glow for omarshawqi.dev so browsers do not blur it live.
#   images/glow-dark.webp, images/glow-light.webp : the aurora (conic gradient, 100px blur, saturate 155%)
# and prints radial-gradient stops that equal a blurred orb. usage: python tools/bake_glow.py .
import sys, numpy as np
from PIL import Image
S = sys.argv[1]
def kernel(s):
    x = np.arange(-int(s * 4), int(s * 4) + 1); k = np.exp(-x * x / (2 * s * s)); return k / k.sum()
def blur(a, s):
    k = kernel(s)
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), ax, a)
    return a
def aurora(cols, out):
    W, H, P, s = 216, 135, 25, 10          # 1/10 scale of a 2160 x 1350 layer, 250px of room for the blur
    y, x = np.mgrid[0:H, 0:W] + .5
    t = (np.arctan2(x - W * .5, -(y - H * .45)) / (2 * np.pi)) % 1 * 3
    c = np.array(cols, float); i = np.floor(t).astype(int).clip(0, 2); f = (t - i)[..., None]
    pre = c.copy(); pre[:, :3] *= c[:, 3:]
    img = np.pad(pre[i] * (1 - f) + pre[i + 1] * f, ((P, P), (P, P), (0, 0)))
    img = np.dstack([blur(img[..., k], s) for k in range(4)])
    a = img[..., 3:]; rgb = np.where(a > 1e-4, img[..., :3] / np.maximum(a, 1e-4), c[0, :3])
    q = 1.55; m = np.array([[.213, .715, .072]] * 3) * (1 - q) + np.eye(3) * q
    rgb = (rgb @ m.T).clip(0, 255)
    Image.fromarray(np.dstack([rgb, a * 255]).round().astype('uint8'), 'RGBA').save(S + '/images/' + out, 'WEBP', lossless=True, method=6)
def orb(w, b, end):
    n = w + int(5 * b); y, x = np.mgrid[0:n, 0:n] + .5 - n / 2; r = np.hypot(x, y)
    a = (1 - r / (end * w / 2 * 2 ** .5)).clip(0) * ((abs(x) < w / 2) & (abs(y) < w / 2))
    row = blur(a, b)[n // 2, n // 2:]
    return n, [(round(p), round(float(row[min(len(row) - 1, int(p / 100 * n / 2))]), 3)) for p in (0, 15, 30, 45, 60, 75, 88)]
aurora([[56,189,248,.20],[13,111,199,.16],[14,165,233,.16],[56,189,248,.20]], 'glow-dark.webp')
# light mode sits on a pale page, so its colours are stronger and lean to violet on one side
aurora([[40,170,245,.27],[99,102,241,.18],[14,165,233,.22],[40,170,245,.27]], 'glow-light.webp')
for w, b, e in ((600,50,.65),(500,80,.68),(380,70,.68),(320,80,.68),(250,60,.68),(300,40,.68)): print(w, b, *orb(w, b, e))
