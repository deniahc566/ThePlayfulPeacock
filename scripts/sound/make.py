"""Cuts and levels the sounds in src/assets/sounds. Needs ffmpeg and numpy: python3 scripts/sound/make.py
Every recording is CC0 on Freesound (src/assets/sounds/CREDITS.md). right, wrong and the turning of the bottle are made here.
"""
import subprocess
import urllib.request
from pathlib import Path

import numpy as np

SR = 44100
OUT = Path(__file__).resolve().parents[2] / 'src/assets/sounds'
CDN = 'https://cdn.freesound.org/previews/'
# name: (preview file, start, end, fade in, fade out), in seconds
CUT = {
    'bell': ('685/685111_13673198-hq.mp3', None, None, 0, .5),
    'coin': ('485/485731_6150892-hq.mp3', .68, 1.9, .002, .3),
    'stamp': ('470/470710_9906084-hq.mp3', .48, .78, .004, .12),
    'boom': ('792/792520_15956618-hq.mp3', 0, 1.1, 0, .3),
    'hoof': ('175/175356_2861652-hq.mp3', .62, .98, .01, .1),
    'howl': ('399/399184_1032573-hq.mp3', .04, 2.7, .03, .9),
    'rooster': ('582/582624_8006819-hq.mp3', .48, 2.29, .02, .15),
    'cup': ('529/529816_10736948-hq.mp3', 0, 1.09, .01, .15),
    'horn': ('451/451697_612689-hq.mp3', .08, 1.0, .02, .08),
    'cheer': ('752/752708_9250976-hq.mp3', .1, 2.2, .05, .6),
}


def load(url):
    data = urllib.request.urlopen(url).read()
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], input=data, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def fade(a, i, o):
    a = a.copy()
    i, o = int(i * SR), int(o * SR)
    if i: a[:i] *= np.linspace(0, 1, i)
    if o: a[-o:] *= np.linspace(1, 0, o) ** 2
    return a


def loudest(a, n=int(.05 * SR)):
    k = len(a) // n
    return np.sqrt((a[:k * n].reshape(k, n) ** 2).mean(1)).max()


def save(name, a, level=-14):
    """Level by the loudest twentieth of a second, and round off what still sticks out."""
    a = a * (10 ** (level / 20) / loudest(a))
    a = np.where(np.abs(a) > .6, np.sign(a) * (.6 + .3 * np.tanh((np.abs(a) - .6) / .3)), a)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '64k', str(OUT / f'{name}.mp3')], input=a.astype(np.float32).tobytes(), check=True)


def bar(freq, length=.5):
    """One wooden bar, struck: a note, its fourth harmonic, and the knock of the mallet."""
    t = np.arange(int(length * SR)) / SR
    a = np.sin(2 * np.pi * freq * t) * np.exp(-t * 9) + .3 * np.sin(2 * np.pi * freq * 3.93 * t) * np.exp(-t * 28)
    knock = np.random.default_rng(1).normal(size=len(t)) * np.exp(-t * 400) * .25
    return fade(a + knock, .001, .1)


def notes(*played):
    out = np.zeros(int(1.0 * SR))
    for at, freq in played:
        n = bar(freq)
        i = int(at * SR)
        out[i:i + len(n)] += n
    return out[:int((played[-1][0] + .5) * SR)]


def turned(x, x1=.12, y1=.72, x2=.12, y2=1.0):
    """How far a spin has come: the cubic-bezier in play.css."""
    s = np.linspace(0, 1, 4001)
    return np.interp(x, 3 * (1 - s) ** 2 * s * x1 + 3 * (1 - s) * s ** 2 * x2 + s ** 3, 3 * (1 - s) ** 2 * s * y1 + 3 * (1 - s) * s ** 2 * y2 + s ** 3)


def bottle(slide, seconds=3.2, turns=3.5):
    """Glass sliding on wood, laid in short overlapping pieces. It slows with the bottle and swells twice a turn."""
    rng = np.random.default_rng(7)
    out = np.zeros(int(seconds * SR))
    body = slide[int(.3 * SR):int(.75 * SR)]
    size = int(.09 * SR)
    win = np.hanning(size)
    for at in range(0, len(out) - size, size // 4):
        x = at / len(out)
        speed = (turned(x + .002) - turned(x)) / .002
        if speed < .02: continue
        rate = .55 + .5 * min(1, speed / 3) ** .5
        start = rng.integers(0, len(body) - int(size * rate) - 2)
        grain = np.interp(start + np.arange(size) * rate, np.arange(len(body)), body)
        swell = .65 + .35 * np.cos(4 * np.pi * turns * turned(x))
        out[at:at + size] += grain * win * swell * min(1, speed / 3) ** .8
    return fade(out, .02, .1)


if __name__ == '__main__':
    for name, (key, a, b, i, o) in CUT.items():
        s = load(CDN + key)
        if a is None:  # from the first strike
            loud = np.flatnonzero(np.abs(s) > np.abs(s).max() * .2)[0]
            s = s[max(0, loud - 200):][:int(1.6 * SR)]
        else:
            s = s[int(a * SR):int(b * SR)]
        save(name, fade(s, i, o))
    save('right', notes((0, 587.3), (.11, 784.0)), -16)
    save('wrong', notes((0, 311.1), (.14, 233.1)), -16)
    save('bottle', bottle(load(CDN + '323/323419_4290188-hq.mp3')))
