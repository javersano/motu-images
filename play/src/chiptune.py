"""8-bit ("pixelated") versions of public-domain piano pieces.

Reads scores from music21's corpus and renders them with two old-console
voices: a 25% pulse wave for the right hand and a stepped triangle for the
left. Writes MP3s to art/music/.
"""
import os, subprocess
import numpy as np
from music21 import corpus

SR = 32000
OUT = '/home/claude/play/art/music'

PIECES = [
    # (corpus path, file name, title, composer, quarter notes per minute)
    ('bach/bwv846.mxl', 'bach-prelude-c-8bit', 'Prelude in C major, BWV 846', 'Johann Sebastian Bach', 60),
    ('chopin/mazurka06-2.krn', 'chopin-mazurka-6-2-8bit', 'Mazurka in C-sharp minor, Op. 6 No. 2', 'Frédéric Chopin', 112),
    ('joplin/maple_leaf_rag.mxl', 'joplin-maple-leaf-8bit', 'Maple Leaf Rag', 'Scott Joplin', 84),
]


def pulse(phase, duty=0.25):
    return np.where((phase % 1.0) < duty, 1.0, -1.0)


def triangle(phase):
    tri = 4 * np.abs((phase % 1.0) - 0.5) - 1
    return np.round(tri * 7.5) / 7.5          # 4-bit steps, like the old consoles


def note_wave(freq, dur, voice):
    n = int(dur * SR)
    t = np.arange(n) / SR
    vib = np.where(t > 0.25, 1 + 0.004 * np.sin(2 * np.pi * 5.5 * t), 1.0)
    phase = np.cumsum(freq * vib / SR)
    wave = pulse(phase) if voice == 0 else triangle(phase)
    env = np.minimum(1, t / 0.004)                                  # attack
    env *= 0.55 + 0.45 * np.exp(-t / 0.12)                          # decay to sustain
    rel = int(0.03 * SR)
    if n > rel:
        env[-rel:] *= np.linspace(1, 0, rel)                        # release
    return wave * env


def render(path, bpm):
    score = corpus.parse(path)
    parts = [p.stripTies() for p in score.parts]
    # the higher part sings on the pulse voice, the rest on the triangle
    def mean_pitch(p):
        ps = [x.pitch.midi for n in p.flatten().notes for x in (n.notes if n.isChord else [n])]
        return np.mean(ps) if ps else 0
    order = sorted(range(len(parts)), key=lambda i: -mean_pitch(parts[i]))
    sec = 60.0 / bpm
    total = max(p.highestTime for p in parts) * sec + 2
    mix = np.zeros(int(total * SR))
    for rank, i in enumerate(order):
        voice = 0 if rank == 0 else 1
        gain = 0.16 if voice == 0 else 0.22
        for n in parts[i].flatten().notes:
            dur = max(n.quarterLength, 0.125) * sec * 0.95
            start = int(n.offset * sec * SR)
            pitches = n.pitches
            for p in pitches:
                w = note_wave(p.frequency, dur, voice) * gain / max(1, len(pitches) ** 0.5)
                end = min(len(mix), start + len(w))
                mix[start:end] += w[:end - start]
    # a short, soft echo so it sits back in the page
    d = int(0.18 * SR)
    mix[d:] += 0.18 * mix[:-d]
    mix /= np.abs(mix).max() / 0.7
    return mix


def encode(mix, name):
    pcm = (mix * 32767).astype(np.int16).tobytes()
    tmp = f'{OUT}/{name}.part.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0',
                    '-c:a', 'libmp3lame', '-b:a', '96k', tmp], input=pcm, check=True)
    os.replace(tmp, f'{OUT}/{name}.mp3')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for path, name, title, composer, bpm in PIECES:
        mix = render(path, bpm)
        encode(mix, name)
        print(name, round(len(mix) / SR), 's', os.path.getsize(f'{OUT}/{name}.mp3') // 1024, 'KB')
