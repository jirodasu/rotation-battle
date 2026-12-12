# BGMのループのつなぎ目を、途切れずに回る形に作り直す（v5.10.48）
#   使い方：python3 tools/bgmloop.py <元のmp3のフォルダ> <出力フォルダ>
#   やること（曲の中身は変えない）：
#     1 拍の長さを音の立ち上がりの周期から求める
#     2 曲の頭のフェード（約2秒）の後 A と、終わりのフェード（約8秒）の前 B を、B-A が小節の整数倍で、直前の響きがいちばん似ている所に選ぶ
#     3 B の直前 OV 秒を、A の直前 OV 秒へ等パワーで重ねて移す（B で A に飛んでも、音がつながる）
#     4 B の後ろに A からの続きを少し付けて mp3 にする。ゲームは loopStart=A, loopEnd=B で回す
#   出力：<出力フォルダ>/bgm_*.mp3 と loops.json（A・B の秒）
import sys, os, json, subprocess, numpy as np
from scipy.signal import stft

SR, OV, PAD = 44100, 1.5, 0.4
NAMES = ['battle', 'boss', 'choice', 'talk', 'title']   # 結末の曲はループしないので触らない


def dec(p):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()


def enc(x, p):
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k', p],
                   input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)


def feats(x):
    m = x.mean(axis=1)
    f, t, Z = stft(m, SR, nperseg=2048, noverlap=2048 - 512)
    S = np.log1p(np.abs(Z) * 50)
    flux = np.maximum(0, np.diff(S, axis=1)).sum(axis=0); flux = np.concatenate([[0], flux])
    # 帯域を24本にまとめた響き（調・和音・楽器の手がかり）
    edges = np.geomspace(60, 8000, 25); band = np.stack([S[(f >= a) & (f < b)].mean(axis=0) for a, b in zip(edges[:-1], edges[1:])])
    return flux, band, SR / 512


def beat(flux, fps):
    o = flux - flux.mean(); ac = np.correlate(o, o, 'full')[len(o) - 1:]
    lo, hi = int(fps * 60 / 180), int(fps * 60 / 60)
    w = np.arange(lo, hi); sc = ac[lo:hi] * np.exp(-0.5 * (np.log2(60 * fps / w / 110)) ** 2)   # 110 BPM 付近を少し優先
    return w[np.argmax(sc)] / fps


def pick(x):
    n = len(x) / SR; flux, band, fps = feats(x); spb = beat(flux, fps); bar = 4 * spb
    win = int(4 * fps)
    def vec(sec):   # sec の前1.5秒・後2.5秒の響きと立ち上がり
        i = int((sec - 1.5) * fps); b = band[:, i:i + win]; o = flux[i:i + win]
        return np.concatenate([(b - b.mean()).ravel() / (b.std() + 1e-9), 2 * (o - o.mean()) / (o.std() + 1e-9)])
    best = None
    for A in np.arange(2.6 + OV + 1.5, 14, 0.02):
        va = vec(A - OV)
        for k in range(1, 400):
            B = A + k * bar
            if B > n - 8.3: break
            if B < n - 20: continue
            for d in (-0.02, 0, 0.02):
                vb = vec(B + d - OV); c = float(np.dot(va, vb) / len(va))
                if best is None or c > best[0]: best = (c, A, B + d)
    c, A, B = best
    # 立ち上がりの波形で、つなぎ目の位置を数ミリ秒単位で合わせる
    m = x.mean(axis=1); ia, ib, w, sh = int((A - OV) * SR), int((B - OV) * SR), int(OV * SR), int(0.03 * SR)
    ea = np.abs(m[ia:ia + w]); r = [np.dot(ea, np.abs(m[ib + s:ib + s + w])) for s in range(-sh, sh + 1, 16)]
    B += (np.argmax(r) * 16 - sh) / SR
    return A, B, spb, c


def build(x, A, B):
    ia, ib, w = int(round(A * SR)), int(round(B * SR)), int(OV * SR)
    y = x[:ib].copy(); th = np.linspace(0, np.pi / 2, w)[:, None]
    y[ib - w:ib] = x[ib - w:ib] * np.cos(th) + x[ia - w:ia] * np.sin(th)
    return np.concatenate([y, x[ia:ia + int(PAD * SR)]]), ia, ib


if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True); out = {}
    for nm in NAMES:
        x = dec(os.path.join(src, 'bgm_' + nm + '.mp3'))
        A, B, spb, c = pick(x); y, ia, ib = build(x, A, B)
        enc(y, os.path.join(dst, 'bgm_' + nm + '.mp3'))
        out[nm] = {'ls': round(ia / SR, 6), 'le': round(ib / SR, 6), 'bpm': round(float(60 / spb), 1), 'match': round(c, 3), 'dur': round(len(x) / SR, 2)}
        print(nm, out[nm])
    json.dump(out, open(os.path.join(dst, 'loops.json'), 'w'), indent=1)
