// v5.10.73（2026-12-21 承認）：報酬「手当て」→「鍛錬」（全快なし・最大HP+3だけ）と、休息は呼び戻すだけ（呼び戻せないときは選べない）の前後を、隊×深さで比べる
//   node tools/tendsim.mjs [回数=2000]
import { playRun, SMART } from './expsim.mjs';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const SRC = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8');
const XSQ = [...SRC.slice(SRC.indexOf('const XSQ = ['), SRC.indexOf('const XDEPTH')).matchAll(/name: '([^']+)'[^\n]*?party: (\[\[[^\n]*?\]\])/g)].map((m) => ({ name: m[1], party: JSON.parse(m[2].replace(/'/g, '"')) }));
const n = +process.argv[2] || 2000, P = (v) => (v * 100).toFixed(1);
// 地点の選び方：HPの平均が6割を切ったら休む（以前の遊び方に近い）、ほかは戦闘。新しい規則では休めないときは戦闘
// 報酬：HPが6割を切っていたら手当て/鍛錬、ほかは決まった順で
const st = { node: (t, s, R, x) => { const av = x.members.reduce((a, m) => a + m.hp / m.max, 0) / x.members.length; return x.members.length < x.party || av < 0.6 ? 'rest' : 'battle'; },
  reward: (tags, x) => { const hp = x.members.reduce((a, m) => a + m.hp, 0), mx = x.members.reduce((a, m) => a + m.max, 0); if (hp / mx < 0.6) return 'heal'; const o = tags.filter((t) => t !== 'heal'); return o[(x.members.length * 7 + hp * 13) % o.length]; } };
const OLD = { healFull: true, restRecallOnly: false }, NEW = { healFull: false, restRecallOnly: true };
console.log(['隊', '深さ', 'いま', '新しい規則', '差', '休息/遠征 いま→新'].join('\t'));
for (const sq of [{ name: '標準の隊', party: null }].concat(XSQ.filter((x) => x.name !== '標準の隊'))) for (const d of [1, 2, 3, 4]) {
  const r = [OLD, NEW].map((o) => { let c = 0, rs = 0; for (let i = 1; i <= n; i++) { const x = playRun(i * 7919, SMART, st, Object.assign({ size: 4, depth: d }, sq.party ? { party: sq.party } : {}, o)); if (x.clear) c++; rs += x.rests; } return [c / n, rs / n]; });
  console.log([sq.name, d, P(r[0][0]) + '%', P(r[1][0]) + '%', ((r[1][0] - r[0][0]) * 100).toFixed(1) + 'pt', r[0][1].toFixed(2) + '→' + r[1][1].toFixed(2)].join('\t'));
}
