// 標準の隊の、深さごとの踏破率（v5.10.91 から。測るだけ）：node tools/depthrate.mjs [標準の回数=3000] [名人の回数=300]
//   標準：次の攻撃で倒れそうなとき・弱ったときに回す人（SMART）＋報酬を考えて選ぶ（THINK）。名人：10手先までの全通りから、いちばん良い手順を選ぶ
import { playRun, SMART, THINK, EXP } from './expsim.mjs';
const N = +(process.argv[2] || 3000), M = +(process.argv[3] || 300), P = (v) => (v * 100).toFixed(1);
function row(pol, d, n, over) {
  let c = 0, f = 0; const reach = [0, 0, 0], pass = [0, 0, 0], lose = {}; let last = null;
  for (let i = 1; i <= n; i++) {
    const r = playRun(i * 7919, pol, Object.assign({}, THINK, { onBattle: (x) => { last = x; } }), Object.assign({ size: 4, depth: d }, over)); if (r.clear) c++; else lose[last.base] = (lose[last.base] || 0) + 1; f += r.fallen;
    EXP.chiefs.forEach((cs, k) => { const from = k ? EXP.chiefs[k - 1] : 0; if (r.reached > from) { reach[k]++; if (r.clear || r.reached > cs) pass[k]++; } });
  }
  return { r: P(c / n), ch: pass.map((p, k) => (reach[k] ? P(p / reach[k]) : '—')), f: (f / n).toFixed(2), se: P(1.96 * Math.sqrt(c / n * (1 - c / n) / n)), top: Object.entries(lose).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ' ' + P(v / Math.max(1, n - c)) + '%').join('・') };
}
for (const [lab, over] of [['回転レリックは初めの4種', {}], ['レリックは全部解放', { relicAll: true }]]) for (const [k, pol, n] of [['標準', SMART, N], ['名人', 'plan', M]]) {
  if (!n) continue; console.log('== ' + lab + '・' + k + '（各' + n + '回）');
  for (let d = 1; d <= 5; d++) { const x = row(pol, d, n, over); console.log('深さ' + d + '  踏破率 ' + x.r + '%（±' + x.se + '）　章の突破 ' + x.ch.join(' / ') + '　倒れ ' + x.f + '人　負けた相手 ' + x.top); }
}
