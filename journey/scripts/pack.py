"""Build 24 fps WebP packs from credited stills and optional documentary frames.

The optional directory contains AVFoundation-extracted jpgs named by shot.
Each file stores a four-byte signature, a count, and little-endian WebP offsets.
"""
import argparse
import io
import json
import math
import random
import struct
import wave
from array import array
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageEnhance

FPS = 24
CHUNK = 24
STEPS = (
    [('city', 76), ('mist', 38), ('valley', 72), ('valley-trail', 65), ('floral', 56)],
    [('khonoma', 72), ('weaving', 72), ('city-close', 58), ('kisama', 18), ('rengma', 60)],
    [('cemetery', 74), ('city-street', 64), ('dusk', 100)],
)
FALLBACK = {'mist': 'city', 'floral': 'valley-trail'}
DOCUMENTARY = [('mist', 38), ('valley', 72), ('floral', 56)]
ROOT = Path(__file__).resolve().parents[1] / 'public' / 'media'


@lru_cache
def still(key):
    return Image.open(ROOT / 'stills' / f'{key}.webp').convert('RGB')


def picture(key, index, count, size, footage):
    path = footage / f'{key}-{index}.jpg' if footage else None
    if path and key in ('mist', 'valley', 'floral') and path.exists():
        with Image.open(path) as frame:
            return frame.convert('RGB').resize(size, Image.Resampling.LANCZOS)
    source = still('dusk-city' if key == 'dusk' else FALLBACK.get(key, key))
    sw, sh = source.size
    ar = size[0] / size[1]
    view_w, view_h = min(sw, sh * ar), min(sh, sw / ar)
    u = index / max(1, count - 1)
    ease = u * u * (3 - 2 * u)
    zoom = 1 + 0.068 * (ease if key != 'dusk' else 1 - ease)
    view_w, view_h = view_w / zoom, view_h / zoom
    x = (sw - view_w) * (0.5 + 0.17 * math.sin(u * math.pi))
    y = (sh - view_h) * (0.47 if key == 'weaving' else 0.5)
    result = source.resize(size, Image.Resampling.LANCZOS, (x, y, x + view_w, y + view_h))
    if key != 'dusk':
        return result
    result = ImageEnhance.Color(result).enhance(0.54)
    intensity = 0.88 - 0.29 * ease
    ramps = [tuple(round(v * intensity * t) for v in range(256)) for t in (0.69, 0.82, 1.0)]
    return result.point(sum(ramps, ()))


def encode_still(image, quality):
    buff = io.BytesIO()
    image.save(buff, 'WEBP', quality=quality, method=1)
    return buff.getvalue()


def write_pack(path, images):
    offsets = [0]
    for image in images:
        offsets.append(offsets[-1] + len(image))
    path.write_bytes(b'KBH1' + struct.pack(f'<{len(offsets)+1}I', len(images), *offsets) + b''.join(images))


def create_variant(key, size, quality, footage):
    target = ROOT / 'film' / key
    target.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=6) as pool:
        for label, count in DOCUMENTARY:
            if footage and not all((footage / f'{label}-{i}.jpg').exists() for i in range(count)):
                raise FileNotFoundError(f'Incomplete documentary shot: {label}')
            for section, first in enumerate(range(0, count, CHUNK)):
                task = [(label, i, count, size, footage) for i in range(first, min(first + CHUNK, count))]
                images = [encode_still(frame, quality) for frame in pool.map(lambda args: picture(*args), task)]
                write_pack(target / f'{label}-{section}.kbh', images)


def create_audio(name, freqs, amount, seed):
    rng = random.Random(seed)
    rate, duration = 24000, 12
    output = array('h')
    drift = 0
    for i in range(rate * duration):
        t = i / rate
        drift = 0.982 * drift + 0.018 * rng.uniform(-1, 1)
        swell = 0.48 + 0.25 * math.sin(t * math.tau / duration)
        tone = sum(math.sin(t * math.tau * f) / (n + 2) for n, f in enumerate(freqs))
        edge = min(1, t * 2, (duration - t) * 2)
        left = max(-1, min(1, (0.34 * drift * swell + amount * tone) * edge))
        right = max(-1, min(1, (0.30 * drift * swell + amount * tone * 0.91) * edge))
        output.extend((int(left * 32767), int(right * 32767)))
    with wave.open(str(ROOT / f'{name}.wav'), 'wb') as audio:
        audio.setparams((2, 2, rate, 0, 'NONE', 'not compressed'))
        audio.writeframes(output.tobytes())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--footage', type=Path)
    args = parser.parse_args()
    poster_dir = ROOT / 'posters'
    poster_dir.mkdir(exist_ok=True)
    for chapter in STEPS:
        for key, count in chapter:
            image = picture(key, 0, count, (1280, 720), args.footage)
            image.save(poster_dir / f'{key}.webp', 'WEBP', quality=88)
    picture('dusk', 99, 100, (1280, 720), args.footage).save(poster_dir / 'night.webp', 'WEBP', quality=88)
    (ROOT / 'film').mkdir(exist_ok=True)
    (ROOT / 'film' / 'manifest.json').write_text(json.dumps({
        'fps': FPS, 'chunk': CHUNK, 'shots': STEPS,
        'documentary': bool(args.footage and (args.footage / 'mist-0.jpg').exists()),
    }))
    create_audio('land', [48, 64, 96], 0.031, 72)
    create_audio('people', [51, 68, 85], 0.048, 22)
    create_audio('spirit', [42, 56, 84], 0.036, 58)
    create_variant('720', (1280, 720), 59, args.footage)
    create_variant('1080', (1920, 1080), 57, args.footage)


if __name__ == '__main__':
    main()
