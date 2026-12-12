# v5.10.47 効果音を整える（2026-12-12。テストプレイの「効果音が不快」への対応）
#   測った結果：よく鳴る音（回す・騎士とサムライの攻撃・突入技・守り・噛みつき）に、耳に刺さる 2〜6kHz と、シャーという 8kHz 以上が多い。
#   スマホのスピーカーはこの帯域が強く出るので、いっそうキンキンする。逆に、とどめ・棍棒などは 200Hz 以下が9割で、スマホでは鳴らない。
#   作り直す前に、いまの音を整える（最短の手）：
#     刺さる音  … 3.5kHz を広く下げ、8kHz 以上を棚で下げ、9.5kHz で切る
#     低すぎる音 … 300Hz を足して、スマホで鳴る「胴」を作る（60Hz 未満は切る）
#     すべて    … 40Hz 未満を切り、終わりを 15ms で消す
#   大きさは、耳の感度で重みを付けた大きさ（K特性・いちばん大きい0.4秒）を、整える前と同じにそろえる（ゲームの g をそのまま使えるように）。ピークは -1dBFS まで
#   使い方：python3 tools/sndfix.py <元の snd フォルダ> <出力フォルダ>
import sys, os, subprocess, tempfile, numpy as np, wave
from scipy.signal import lfilter

HARSH = {'se_rotate', 'se_atk_knight', 'se_atk_samurai', 'se_atk_witch', 'se_entry_knight', 'se_entry_samurai', 'se_entry_witch', 'se_entry_archer', 'se_atk_archer', 'se_foe_bite', 'se_guard', 'se_finish'}
EXTRA = {'se_entry_samurai', 'se_foe_bite', 'se_guard', 'se_entry_knight'}   # 金属の音で、1段では刺さりが残った4つ：2.6kHz をさらに下げる
BASSY = {'se_smash', 'se_foe_club', 'se_atk_warrior', 'se_entry_warrior', 'se_entry_monk', 'se_stay', 'se_down', 'se_finish', 'se_hurt'}

def kweight(x, sr):   # ITU-R BS.1770 の K 特性（2段の双二次）
    f0, G, Q = 1681.974450955533, 3.999843853973347, 0.7071752369554196
    K = np.tan(np.pi * f0 / sr); Vh = 10 ** (G / 20); Vb = Vh ** 0.4996667741545416; a0 = 1 + K / Q + K * K
    b1 = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0]; a1 = [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]
    f0, Q = 38.13547087602444, 0.5003270373238773; K = np.tan(np.pi * f0 / sr)
    b2 = [1, -2, 1]; a2 = [1, 2 * (K * K - 1) / (1 + K / Q + K * K), (1 - K / Q + K * K) / (1 + K / Q + K * K)]
    return lfilter(b2, a2, lfilter(b1, a1, x))

def loud(x, sr):   # いちばん大きい 0.4 秒の K 特性の大きさ（dB）
    y = kweight(x, sr) ** 2; n = int(0.4 * sr)
    if len(y) <= n: return 10 * np.log10(y.mean() + 1e-12)
    c = np.convolve(y, np.ones(n) / n, mode='valid'); return 10 * np.log10(c.max() + 1e-12)

def read(p):
    w = wave.open(p); sr = w.getframerate(); ch = w.getnchannels(); sw = w.getsampwidth(); d = w.readframes(w.getnframes())
    x = np.frombuffer(d, dtype={2: np.int16, 4: np.int32}[sw]).astype(float) / (32768 if sw == 2 else 2 ** 31)
    if ch > 1: x = x.reshape(-1, ch).mean(1)
    return x, sr

def write(p, x, sr):
    w = wave.open(p, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()

def chain(name, dur):
    f = ['highpass=f=40']
    if name in HARSH: f += ['equalizer=f=3500:t=o:w=1.6:g=-6', 'highshelf=f=8000:g=-8', 'lowpass=f=9500']
    if name in EXTRA: f += ['equalizer=f=2600:t=o:w=1.2:g=-5', 'equalizer=f=450:t=o:w=1.0:g=3']
    if name in BASSY: f += ['highpass=f=60', 'equalizer=f=300:t=o:w=1.2:g=4']
    f += ['afade=t=out:st=%.3f:d=0.015' % max(0, dur - 0.015)]
    return ','.join(f)

src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
for fn in sorted(os.listdir(src)):
    if not (fn.startswith('se_') and fn.endswith('.wav')): continue
    name = fn[:-4]; x0, sr = read(os.path.join(src, fn)); L0 = loud(x0, sr)
    with tempfile.TemporaryDirectory() as td:
        o = os.path.join(td, 'o.wav')
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', os.path.join(src, fn), '-ac', '1', '-af', chain(name, len(x0) / sr), '-ar', str(sr), '-c:a', 'pcm_s16le', o], check=True)
        x1, _ = read(o)
    g = 10 ** ((L0 - loud(x1, sr)) / 20); x1 = x1 * g
    pk = np.abs(x1).max(); lim = 10 ** (-1 / 20)
    if pk > lim: x1 = x1 * (lim / pk)   # ピークを -1dBFS に（大きさは少し下がる）
    write(os.path.join(dst, fn), x1, sr)
    X0 = np.abs(np.fft.rfft(x0)) ** 2; X1 = np.abs(np.fft.rfft(x1)) ** 2; fq = np.fft.rfftfreq(len(x0), 1 / sr)
    band = lambda X, a, b: X[(fq > a) & (fq < b)].sum() / (X.sum() + 1e-12) * 100
    print('%-20s 大きさ %6.1f→%6.1f dB  2-6k %4.1f→%4.1f%%  8k+ %4.1f→%4.1f%%  200-400 %4.1f→%4.1f%%' % (name, L0, loud(x1, sr), band(X0, 2000, 6000), band(X1, 2000, 6000), band(X0, 8000, 1e9), band(X1, 8000, 1e9), band(X0, 200, 400), band(X1, 200, 400)))
