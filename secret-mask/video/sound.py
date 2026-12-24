"""python sound.py cues.json out.wav: makes the soundtrack from the video's cue list.

Everything is synthesised here. 120 beats a minute, and a bar starts on every cut.
While a secret is being typed the music is muffled, as if someone put a hand over it.
"""
import json
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

RATE = 48_000
BEAT = 0.5
FIRST_BAR = 3.0  # the first cut
PUNCHLINE = (15.95, 17.0)  # the drums stop until the code turns out to be code
END = 21.0  # the last chord rings from here
rng = np.random.default_rng(7)

# One chord a bar, as MIDI notes: bass first.
CHORDS = [(38, 57, 60, 65, 69), (43, 55, 59, 65, 69), (36, 55, 59, 64, 67), (45, 55, 60, 64, 67)]


def hertz(note):
    return 440 * 2 ** ((note - 69) / 12)


def seconds(length):
    return np.arange(int(length * RATE)) / RATE


def filtered(sound, kind, cutoff):
    return sosfilt(butter(2, cutoff, kind, fs=RATE, output="sos"), sound, axis=0)


def noise(length):
    return rng.uniform(-1, 1, int(length * RATE))


def place(track, sound, at, gain=1.0, pan=0.0):
    """Adds a sound to a stereo track. pan runs from -1 (left) to 1 (right)."""
    start = int(at * RATE)
    if start < 0 or start >= len(track):
        return
    part = sound[: len(track) - start]
    sides = np.array([np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)]) * np.sqrt(2)
    track[start : start + len(part)] += part[:, None] * sides * gain


# Instruments

def kick():
    t = seconds(0.32)
    return np.sin(2 * np.pi * (48 * t + 9 * (1 - np.exp(-t * 28)))) * np.exp(-t * 13)


def clap():
    t = seconds(0.2)
    bursts = sum(np.exp(-np.abs(t - d) * 260) * (t >= d) for d in (0, 0.011, 0.022))
    return filtered(noise(0.2), "bandpass", (900, 3800)) * (bursts * 0.5 + np.exp(-t * 26) * 0.6)


def hat():
    return filtered(noise(0.06), "highpass", 7500) * np.exp(-seconds(0.06) * 80)


def bass(note, length):
    t = seconds(length)
    f = hertz(note)
    tone = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
    return tone * np.minimum(1, t / 0.006) * np.exp(-t * 3) * np.minimum(1, (length - t) / 0.03)


def electric_piano(note, length):
    t = seconds(length)
    f = hertz(note)
    bell = 1.3 * np.exp(-t * 5) * np.sin(2 * np.pi * f * 2 * t)
    return np.sin(2 * np.pi * f * t + bell) * np.minimum(1, t / 0.004) * np.exp(-t * 2.2) * np.minimum(1, (length - t) / 0.05)


# Sounds for what happens on screen

def key(at):
    """A soft keyboard click, never quite the same twice."""
    length = 0.07
    t = seconds(length)
    pitch = rng.uniform(0.9, 1.12)
    click = filtered(noise(length), "bandpass", (1700 * pitch, 5200 * pitch)) * np.exp(-t * 170)
    thock = np.sin(2 * np.pi * 235 * pitch * t) * np.exp(-t * 75)
    return click * 0.9 + thock * 0.45


def space(at):
    t = seconds(0.1)
    return np.sin(2 * np.pi * 150 * t) * np.exp(-t * 48) * 0.8 + filtered(noise(0.1), "bandpass", (900, 3000)) * np.exp(-t * 120) * 0.7


def press_enter(at):
    t = seconds(0.14)
    return np.sin(2 * np.pi * 120 * t) * np.exp(-t * 34) + filtered(noise(0.14), "bandpass", (1100, 4200)) * np.exp(-t * 95)


def paste(at):
    second = np.concatenate([np.zeros(int(0.045 * RATE)), press_enter(at)])
    second[: int(0.07 * RATE)] += key(at)
    return second


def hush(at):
    """A quick 'shh'."""
    t = seconds(0.42)
    shape = np.minimum(1, t / 0.05) * np.exp(-np.maximum(0, t - 0.1) * 13)
    return filtered(noise(0.42), "bandpass", (2600, 7200)) * shape


def reveal(at):
    """Two rising notes."""
    sound = np.zeros(int(0.6 * RATE))
    for note, wait in ((79, 0), (84, 0.09)):
        t = seconds(0.45)
        start = int(wait * RATE)
        sound[start : start + len(t)] += np.sin(2 * np.pi * hertz(note) * t) * np.exp(-t * 9) * np.minimum(1, t / 0.003)
    return sound


def pop(at):
    t = seconds(0.12)
    return np.sin(2 * np.pi * (420 * t + 1900 * t**2)) * np.exp(-t * 34) * np.minimum(1, t / 0.003)


def whoosh(length=0.42):
    """Rises until the cut, where the dots have covered the scene."""
    t = seconds(length)
    rise = (t / length) ** 2.4 * np.minimum(1, (length - t) / 0.03)
    low, high = filtered(noise(length), "bandpass", (350, 1300)), filtered(noise(length), "bandpass", (1500, 6000))
    return (low * (1 - t / length) + high * (t / length)) * rise


EFFECTS = {
    "key": (key, 0.3), "space": (space, 0.3), "enter": (press_enter, 0.42), "paste": (paste, 0.5),
    "hush": (hush, 0.62), "reveal": (reveal, 0.26), "pop": (pop, 0.4), "done": (pop, 0.4),
}


def effects(cues, total):
    track = np.zeros((total, 2))
    for cue in cues:
        kind, at = cue["kind"], cue["at"]
        if kind == "cut":
            place(track, whoosh(), at - 0.42, 0.75)
            continue
        make, gain = EFFECTS[kind]
        pan = rng.uniform(-0.25, 0.25) if kind == "key" else 0
        place(track, make(at), at, gain, pan)
    return track


def music(total):
    track = np.zeros((total, 2))
    add_intro(track)
    bars = int((END - FIRST_BAR) / (4 * BEAT))
    for bar in range(bars):
        add_bar(track, FIRST_BAR + bar * 4 * BEAT, CHORDS[bar % 4])
    last = CHORDS[2]
    place(track, bass(last[0], 2.4), END, 0.5)
    place(track, kick(), END, 0.8)
    for i, note in enumerate((*last[1:], 74)):
        place(track, electric_piano(note, 2.4), END + i * 0.03, 0.15, (i - 2) * 0.25)
    return track


def add_intro(track):
    """Bass and hats alone, then a pickup into the first cut."""
    for at, note in ((0, 45), (1, 45), (1.75, 43), (2, 43)):
        place(track, bass(note, 0.45), at, 0.42)
        place(track, kick(), at, 0.6)
    for at in np.arange(0.5, 3, BEAT):
        place(track, hat(), at, 0.2, 0.3)
    for at in (2.5, 2.75):
        place(track, clap(), at, 0.3)


def is_silent(at):
    return PUNCHLINE[0] - 0.02 <= at < PUNCHLINE[1] - 0.02


def add_bar(track, start, chord):
    root, *notes = chord
    drums = [(kick(), (0, 1.5, 2), 0.85, 0), (clap(), (1, 3), 0.36, 0), (hat(), np.arange(0.5, 4), 0.26, 0.3), (hat(), np.arange(0, 4), 0.12, -0.3)]
    for sound, beats, gain, pan in drums:
        for beat in beats:
            if not is_silent(start + beat * BEAT):
                place(track, sound, start + beat * BEAT, gain, pan)
    for beat, step, length in ((0, 0, 0.6), (1.5, 0, 0.3), (2, 12, 0.24), (2.5, 0, 0.4), (3.5, 7, 0.24)):
        if not is_silent(start + beat * BEAT):
            place(track, bass(root + step, length), start + beat * BEAT, 0.42)
    for beat, length in ((0, 0.9), (1.5, 0.5), (2.75, 0.6)):
        if is_silent(start + beat * BEAT):
            continue
        for i, note in enumerate(notes):
            place(track, electric_piano(note, length), start + beat * BEAT, 0.12, (i - 1.5) * 0.35)


def muffle(track, spans):
    """Fades between the music and a low-passed copy of it."""
    t = np.arange(len(track)) / RATE
    amount = np.zeros(len(track))
    for start, end in spans:
        amount = np.maximum(amount, np.clip((t - start) / 0.06, 0, 1) * np.clip((end - t) / 0.08 + 1, 0, 1))
    quiet = filtered(filtered(track, "lowpass", 260), "lowpass", 260) * 0.8
    return track * (1 - amount[:, None]) + quiet * amount[:, None]


def main(cue_file, out_file):
    with open(cue_file) as file:
        plan = json.load(file)
    total = int(plan["duration"] * RATE)
    mix = muffle(music(total), plan["muffled"]) * 0.62 + effects(plan["cues"], total)
    fade = np.clip((plan["duration"] - np.arange(total) / RATE) / 0.5, 0, 1)[:, None]
    mix = np.tanh(mix * 1.1) * fade
    mix = mix / np.abs(mix).max() * 0.89
    wavfile.write(out_file, RATE, (mix * 32767).astype(np.int16))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("Usage: python sound.py cues.json out.wav")
    main(*sys.argv[1:])
