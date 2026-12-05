import json, math
import numpy as np
idx = __import__('os').path.join(__import__('os').path.dirname(__file__), '..', 'index.html')
s = open(idx, encoding='utf8').read()
i = s.index('window.MIMU_ART = ') + len('window.MIMU_ART = '); j = s.index('\n', i); A = json.loads(s[i:j].rstrip().rstrip(';'))
H = A['rigs']['human']; idle = H['idle']['m']
def M(v, k=0): a, b, c, d, e, f = v[k*6:k*6+6]; return np.array([[a, c, e], [b, d, f], [0, 0, 1.0]])
def parent(p):
    if p in ('', '^Character'): return None
    if '/' in p: return p.rsplit('/', 1)[0]
    return '^Character'
parts = sorted(idle.keys(), key=lambda p: (0 if parent(p) is None else p.count('/') + 1))
W0 = {p: M(idle[p]) for p in parts}
L0 = {p: (W0[p] if parent(p) is None else np.linalg.inv(W0[parent(p)]) @ W0[p]) for p in parts}
def interp(keys, t):
    if t <= keys[0][0]: return keys[0][1:]
    for a, b in zip(keys, keys[1:]):
        if a[0] <= t <= b[0]:
            u = (t - a[0]) / (b[0] - a[0]) if b[0] > a[0] else 0
            ez = b[4] if len(b) > 4 else 'smooth'   # 次のキーへのつなぎ方（v5.10.22）：in＝加速（振り下ろし）、out＝減速（ためて止まる）、lin＝一定、smooth＝ゆっくり動き出してゆっくり止まる
            u = u * u if ez == 'in' else 1 - (1 - u) ** 2 if ez == 'out' else u if ez == 'lin' else u * u * (3 - 2 * u)
            return [a[k] + (b[k] - a[k]) * u for k in (1, 2, 3)]
    return keys[-1][1:]
def bake(J, char):
    bb = A['chars'][char]['bb']; unit = (bb[3] - bb[1]) / 100.0
    dur = J['dur']; n = int(round(dur * 30)) + 1; m = {p: [] for p in parts}
    for k in range(n):
        t = dur * k / (n - 1); W = {}
        for p in parts:
            keys = J['keys'].get(p); rot, dx, dy = interp(keys, t) if keys else (0, 0, 0)
            th = math.radians(rot); R = np.array([[math.cos(th), -math.sin(th), 0], [math.sin(th), math.cos(th), 0], [0, 0, 1]])
            L = L0[p].copy(); lin = R @ np.array([[L[0, 0], L[0, 1], 0], [L[1, 0], L[1, 1], 0], [0, 0, 1]])
            Ln = np.array([[lin[0, 0], lin[0, 1], L[0, 2] - dx * unit], [lin[1, 0], lin[1, 1], L[1, 2] - dy * unit], [0, 0, 1]])
            W[p] = Ln if parent(p) is None else W[parent(p)] @ Ln
            w = W[p]; m[p] += [round(w[0, 0], 3), round(w[1, 0], 3), round(w[0, 1], 3), round(w[1, 1], 3), round(w[0, 2], 3), round(w[1, 2], 3)]
    lab = {p: [[round(t / dur, 4), l] for t, l in v] for p, v in J['lab'].items()}
    return {'dur': dur, 'n': n, 'm': {p: m[p] for p in idle.keys()}, 'lab': lab, 'act': {}, 'hit': round(J['hit'] / dur, 4)}
out = {}
for f, char in [('towa-entry', 'warrior'), ('kasugai-guard', 'knight'), ('ori-bless', 'cleric'), ('samurai-iai', 'samurai'), ('witch-thunder', 'witch'), ('archer-rapid', 'archer'), ('monk-shout', 'monk')]:
    J = json.load(open(__import__('os').path.join(__import__('os').path.dirname(__file__), 'motions', '%s.json' % f), encoding='utf8')); out[J['name']] = bake(J, char)
ins = ''.join('"%s":%s,' % (k, json.dumps(v, ensure_ascii=False, separators=(',', ':'))) for k, v in out.items())
anchor = '{"rigs":{"human":{'
assert s.count(anchor) == 1
def drop(s, k):   # すでに焼いてある同じ名前の動きは取り除いてから入れ直す（v5.10.22）
    key = '"%s":{"dur"' % k; i0 = s.find(key)
    if i0 < 0: return s
    d = 0; i = i0 + len(key) - len('{"dur"')
    while True:
        ch = s[i]
        if ch == '{': d += 1
        elif ch == '}':
            d -= 1
            if d == 0: break
        i += 1
    return s[:i0] + s[i + 2:]   # 後ろの , も取る
for k in out: s = drop(s, k)
open(idx, 'w', encoding='utf8').write(s.replace(anchor, anchor + ins, 1))
# 確認：rest（t=0）が idle と一致するか
print({k: max(abs(a - b) for a, b in zip(v['m']['Body/Front hand/Front item'][:6], idle['Body/Front hand/Front item'][:6])) for k, v in out.items()})
