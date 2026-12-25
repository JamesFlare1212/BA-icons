import json
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image


@lru_cache(128)
def weights(size, output, scale):
    edges = (np.arange(output + 1) - output / 2) / scale + size / 2
    coverage = np.clip(edges[:, None] - np.arange(size), 0, 1)
    return (np.diff(coverage, axis=0) * scale).astype('f')


def sample(image, width, height):
    y, x, _ = image.shape
    scale = min(width / x, height / y)
    rows = weights(y, height, scale) @ image.reshape(y, -1)
    return rows.reshape(height, x, 4).transpose(2, 0, 1) @ weights(x, width, scale).T


def load(file):
    with Image.open(Path(sys.argv[1]) / file) as image:
        pixels = np.array(image.convert('RGBA'), dtype=np.float32)
    pixels[:, :, :3] *= pixels[:, :, 3:] / 255
    return pixels


def compare(a, b, width):
    left, right = load(a), load(b)
    result = []
    for scale in [1, 2]:
        w, h = width * scale, 24 * scale
        delta = sample(left, w, h) - sample(right, w, h)
        black = np.abs(delta[:3])
        white = np.abs(delta[:3] - delta[3:])
        result.append(int((np.maximum(black, white).max(axis=0) >= 32).sum()))
    return result


json.dump([compare(*pair) for pair in json.load(sys.stdin)], sys.stdout)
