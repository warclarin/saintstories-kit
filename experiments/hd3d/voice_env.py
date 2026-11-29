"""Mouth envelope for hd3d characters: loudness (how open) and a rough mouth shape per video frame, from a voice WAV.

usage: python voice_env.py <voice.wav> <out.json> [--fps 30] [--start S] [--end S]

open  : 0..1 per frame (RMS in dB, gated below the noise floor, normalised to the loud end of the clip, fast attack /
        slower release like real lips)
shape : one letter per frame, from the spectral centroid of voiced frames:
        'e' wide (bright vowels: ee, eh, s), 'a' open (ah), 'o' round (oo, oh, w), '-' closed/silent
Lips lead the sound by about one frame on screen, so the player samples a little ahead (hd3d does that).
"""
import json, sys, wave
import numpy as np

def main():
    a = sys.argv[1:]
    src, out = a[0], a[1]
    opt = {a[i]: float(a[i + 1]) for i in range(2, len(a) - 1, 2)}
    fps = opt.get('--fps', 30.0)
    with wave.open(src, 'rb') as w:
        sr, n, ch, sw = w.getframerate(), w.getnframes(), w.getnchannels(), w.getsampwidth()
        raw = w.readframes(n)
    dt = {1: np.int8, 2: np.int16, 4: np.int32}[sw]
    x = np.frombuffer(raw, dtype=dt).astype(np.float32)
    x = x.reshape(-1, ch).mean(axis=1) / float(np.iinfo(dt).max)
    s0 = int(opt.get('--start', 0) * sr); s1 = int(opt.get('--end', len(x) / sr) * sr)
    x = x[s0:s1]
    hop = sr / fps
    win = int(sr * 0.04)
    frames = int(len(x) / hop)
    rms, cen = np.zeros(frames), np.zeros(frames)
    hann = np.hanning(win)
    freqs = np.fft.rfftfreq(win, 1 / sr)
    for i in range(frames):
        c = int(i * hop + hop / 2); seg = x[max(0, c - win // 2): c - win // 2 + win]
        if len(seg) < win: seg = np.pad(seg, (0, win - len(seg)))
        rms[i] = np.sqrt(np.mean(seg ** 2) + 1e-12)
        sp = np.abs(np.fft.rfft(seg * hann)); band = (freqs > 150) & (freqs < 5000)
        cen[i] = (sp[band] * freqs[band]).sum() / (sp[band].sum() + 1e-9)
    db = 20 * np.log10(rms)
    floor, top = np.percentile(db, 20) + 6, np.percentile(db, 97)
    level = np.clip((db - floor) / max(6.0, top - floor), 0, 1)
    # syllables: compare each frame with the local average (~0.3 s) so the mouth closes between syllables instead of
    # staying open through a loud phrase
    k = max(3, int(fps * 0.3)) | 1; avg = np.convolve(np.pad(db, k // 2, mode='edge'), np.ones(k) / k, mode='valid')
    syl = np.clip(0.5 + (db - avg) / 10, 0, 1)
    o = np.where(level > 0.05, level ** 0.7 * (0.3 + 0.7 * syl), 0)
    sm = np.zeros_like(o)   # fast attack (lips open quickly), slower release
    for i in range(len(o)):
        p = sm[i - 1] if i else 0
        sm[i] = p + (o[i] - p) * (0.9 if o[i] > p else 0.6)
    voiced = sm > 0.12
    lo, hi = (np.percentile(cen[voiced], 30), np.percentile(cen[voiced], 75)) if voiced.any() else (900, 1800)
    shape = ''.join('-' if not v else ('e' if c > hi else 'o' if c < lo else 'a') for v, c in zip(voiced, cen))
    json.dump({'fps': fps, 'open': [round(float(v), 2) for v in sm], 'shape': shape}, open(out, 'w'))
    print(f'{src}: {frames} frames, voiced {voiced.mean():.0%}, shapes e/a/o = {shape.count("e")}/{shape.count("a")}/{shape.count("o")}')

if __name__ == '__main__':
    main()
