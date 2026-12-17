// 溜めの上限の比べ（2026-12-17・測るだけ。ゲームは変えない）：今の溜め（上限3）・上限2・溜めなし（回すのに負担なし）
//   遊び方3つ（標準＝危ないときに回す／溜めが最大まで待つ／毎ターン回す）で、踏破率・倒れた数・戦闘のターン数を比べる
//   「判断の効き目」＝3つの遊び方の踏破率の差（大きいほど、遊び方で結果が変わる）
//   node tools/chargecap.mjs [回数=1000] [深さ=1,2,3,4]
import { playRun, SMART, CHSTAT, EXP } from './expsim.mjs';
const N = +(process.argv[2] || 1000), DEP = (process.argv[3] || '1,2,3,4').split(',').map(Number), P = (v) => (v * 100).toFixed(1);
// 前の列が次の攻撃で倒れるか（SMART と同じ読み方）
const lethal = (s) => {
  const g = s.grid, e = s.enemy, act = e.pattern[s.turn % e.pattern.length], front = [];
  for (let c = 0; c < s.cols; c++) if (g[0][c]) front.push(g[0][c]);
  if (!front.length) return true;
  if (!act.dmg || act.rule === 'mid') return false;
  const d = act.dmg * (act.hits || 1) * (act.vsStayed && s.turn >= 1 ? act.vsStayed : 1);
  return front.some((u) => u.hp <= d);
};
const WAIT = (s) => (s.ccap ? s.charge >= s.ccap || lethal(s) : SMART(s));   // 溜めが最大になるまで待つ（倒れるときだけ先に回す）
const EVERY = () => true;
const CFG = [
  ['今の溜め（上限3）', { charge: Object.assign({}, EXP.charge) }],
  ['溜めの上限2', { charge: Object.assign({}, EXP.charge, { cap: 2 }) }],
  ['溜めなし（回すのに負担なし）', { charge: null, rot: null }],
];
const POL = [['標準', SMART], ['最大まで待つ', WAIT], ['毎ターン回す', EVERY]];
console.log('回数', N, '　戦闘後の回復', EXP.afterHeal, '　溜め', JSON.stringify(EXP.charge));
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
