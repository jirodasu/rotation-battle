// 本人の溜めの比べ（2026-12-17・測るだけ。ゲームは変えない）
//   案：攻撃列で「回さない」を選ぶと、攻撃列の仲間に溜めが1つ（最大3）。回して一周し、次に攻撃列へ入ったときの最初の一撃で全部使う。
//       溜め1つ +50%。消えるのは倒れたときだけ。一巡りの灯（回転コンボ）は外す
//   今のまま（列の溜め＋灯）と比べる。遊び方3つ（標準＝危ないときに回す／溜めが最大まで待つ／毎ターン回す）
//   「判断の効き目」＝3つの遊び方の踏破率の差（大きいほど、遊び方で結果が変わる）
//   node tools/unitcharge.mjs [回数=1000] [深さ=1,2,3,4]
import { playRun, SMART, CHSTAT, EXP } from './expsim.mjs';
const N = +(process.argv[2] || 1000), DEP = (process.argv[3] || '1,2,3,4').split(',').map(Number), P = (v) => (v * 100).toFixed(1);
const lethal = (s) => {
  const g = s.grid, e = s.enemy, act = e.pattern[s.turn % e.pattern.length], front = [];
  for (let c = 0; c < s.cols; c++) if (g[0][c]) front.push(g[0][c]);
  if (!front.length) return true;
  if (!act.dmg || act.rule === 'mid') return false;
  const d = act.dmg * (act.hits || 1) * (act.vsStayed && s.turn >= 1 ? act.vsStayed : 1);
  return front.some((u) => u.hp <= d);
};
const WAIT = (s) => (s.ccap ? s.charge >= s.ccap || lethal(s) : SMART(s));
const EVERY = () => true;
const CFG = [
  ['今のまま（列の溜め+25%・上限3＋一巡りの灯）', { charge: Object.assign({}, EXP.charge) }],
  ['本人の溜め +50%（灯なし）', { charge: Object.assign({}, EXP.charge, { per: 0.5, unit: true }), combo: null }],
  ['参考：本人の溜め +25%（灯なし）', { charge: Object.assign({}, EXP.charge, { per: 0.25, unit: true }), combo: null }],
];
const POL = [['標準', SMART], ['最大まで待つ', WAIT], ['毎ターン回す', EVERY]];
console.log('回数', N, '　溜め', JSON.stringify(EXP.charge), '　灯', JSON.stringify(EXP.combo));
for (const [cn, co] of CFG) {
  console.log('\n## ' + cn);
  console.log(['遊び方', ...DEP.map((d) => '深さ' + d + '（踏破%／倒れ／1戦のターン）')].join('\t'));
  const clr = {};
  for (const [pn, pol] of POL) {
    const cells = DEP.map((d) => {
      CHSTAT.on = true; CHSTAT.turns = 0; CHSTAT.battles = 0;
      let c = 0, f = 0; for (let i = 1; i <= N; i++) { const r = playRun(i * 7919, pol, {}, Object.assign({ size: 4, depth: d }, co)); if (r.clear) c++; f += r.fallen || 0; }
      const t = CHSTAT.battles ? CHSTAT.turns / CHSTAT.battles : 0; CHSTAT.on = false;
      (clr[d] = clr[d] || []).push(c / N);
      return P(c / N) + '／' + (f / N).toFixed(2) + '／' + t.toFixed(1);
    });
    console.log([pn, ...cells].join('\t'));
  }
  console.log(['効き目（最大−最小）', ...DEP.map((d) => P(Math.max(...clr[d]) - Math.min(...clr[d])) + 'pt')].join('\t'));
}
