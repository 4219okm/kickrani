"""Photographed skies (Poly Haven, CC0) -> the strips the game's sky wears (js/skyphoto.js).

    python3 -I tools/sky.py <folder with the 4k .hdr files> [name ...]

Each strip: 4096 x 1024, the sun in the middle, from 2 degrees under the horizon (bottom) to straight up (top), brightness evened
out between the skies and coded as sRGB with RANGE as white. Needs numpy and Pillow."""
import sys, os, numpy as np
from PIL import Image
RANGE = 6.
# name: file, where its sun is (azimuth from the picture's left edge, deg), gain, saturation
SKIES = {
    'day': ('kloofendal_48d_partly_cloudy_puresky', 214.2, .95, 1.),
    'gold': ('evening_road_01_puresky', 214.8, .42, 1.12),
    'dusk': ('industrial_sunset_02_puresky', 215.9, .42, 1.),
    'after': ('belfast_sunset_puresky', 217.6, .17, 1.15),
    'dawn': ('kloppenheim_06_puresky', 220.3, .5, 1.08),
    'grey': ('overcast_soil_puresky', 168., .27, 1.),
}

def load(p):   # Radiance RGBE, run-length coded
    b = open(p, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); s = b[i:j].split(); h, w = int(s[1]), int(s[3])
    raw = np.frombuffer(b, np.uint8)[j + 1:]; d = raw.tobytes(); out = np.empty((h, w, 4), np.uint8); p = 0
    for y in range(h):
        assert d[p] == 2 and d[p + 1] == 2; p += 4
        for c in range(4):
            x, row = 0, out[y, :, c]
            while x < w:
                n = d[p]; p += 1
                if n > 128: n -= 128; row[x:x + n] = d[p]; p += 1
                else: row[x:x + n] = raw[p:p + n]; p += n
                x += n
    return out[..., :3].astype(np.float32) * (np.ldexp(1., out[..., 3].astype(int) - 136) * (out[..., 3] > 0)).astype(np.float32)[..., None]

def strip(name, src, dst):
    f, az, gain, sat = SKIES[name]; a = np.clip(load(os.path.join(src, f + '_4k.hdr' if os.path.exists(os.path.join(src, f + '_4k.hdr')) else f + '.hdr')), 0, 300); h, w, _ = a.shape
    a = np.roll(a, int(round(w / 2 - az / 360 * w)), 1)[:int(round(h * 92 / 180))] * gain
    l = (a @ np.array([.2126, .7152, .0722], np.float32))[..., None]; a = np.maximum(l + (a - l) * sat, 0)
    a = np.stack([np.asarray(Image.fromarray(np.minimum(a[..., c], RANGE * 1.5)).resize((4096, 1024), Image.LANCZOS)) for c in range(3)], -1)
    v = np.clip(a / RANGE, 0, 1); v = np.where(v <= .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055) * 255 + np.random.default_rng(1).uniform(-.5, .5, a.shape)
    out = os.path.join(dst, name + '.jpg'); Image.fromarray(np.clip(np.round(v), 0, 255).astype(np.uint8)).save(out, quality=93, subsampling=0, optimize=True)
    lo, hi = [int(1024 * (1 - (e + 2) / 92)) for e in (1, 7)]
    print(name, os.path.getsize(out), 'horizon', np.round(a[hi:lo].mean((0, 1)), 3).tolist(), 'toward the sun', np.round(a[hi:lo, 1600:2500].mean((0, 1)), 3).tolist(), 'median', round(float(np.median(a @ np.array([.2126, .7152, .0722]))), 3))

if __name__ == '__main__':
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sky')
    for n in sys.argv[2:] or SKIES: strip(n, sys.argv[1], dst)
