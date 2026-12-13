// 溜め（試作 ?charge・2026-12-13）の釣り合いを見る自動プレイ（指示書 B1。数値は変えない・観測だけ）
//   node tools/chargesim.mjs [回数=300]
//   比べるもの：本編（気力あり）と溜め（気力なし）を、同じ「標準」の遊び方（危ないときに回す）と、溜めを使う遊び方2つで
//   出すもの：踏破率・倒れた人数／遠征・1戦のターン数・回す割合・回したときの溜めの分布・「回さない」が続いた長さの分布・突入技の回数／戦
import { playRun, SMART, CHSTAT, EXP } from './expsim.mjs';
const N = +(process.argv[2] || 300), CH = { per: 0.5, cap: 3 };
// 溜めを使う遊び方：GREEDY＝溜めが最大になるまでは、誰かが倒れる見込みのときだけ回す（最大なら標準どおり）。EAGER＝溜めが最大になったらすぐ回す（危ないときも回す）
const koSoon = (s) => { const g = s.grid, e = s.enemy, act = e.pattern[s.turn % e.pattern.length]; const front = []; for (let c = 0; c < s.cols; c++) if (g[0][c]) front.push(g[0][c]); if (!front.length) return true; if (!act.dmg || act.rule === 'mid') return false; const d = act.dmg * (act.hits || 1) * (act.vsStayed ? act.vsStayed : 1); return act.rule === 'all' ? front.some((u) => u.hp <= act.dmg) : front.reduce((a, b) => (b.hp < a.hp ? b : a)).hp <= d; };
const GREEDY = (s) => (s.charge < s.ccap ? koSoon(s) : SMART(s));
const EAGER = (s) => (s.charge >= s.ccap ? true : SMART(s));
function run(label, policy, over) {
  Object.assign(CHSTAT, { on: true, rotAt: [0, 0, 0, 0], streak: {}, entries: 0, turns: 0, battles: 0, rots: 0, stays: 0 });
  let clear = 0, fallen = 0;
  for (let i = 0; i < N; i++) { const r = playRun(1000 + i, policy, {}, over); if (r.clear) clear++; fallen += r.fallen || 0; }
  const S = CHSTAT, dec = S.rots + S.stays, st = Object.entries(S.streak).map(([k, v]) => [+k, v]).sort((a, b) => a[0] - b[0]), stN = st.reduce((a, [, v]) => a + v, 0);
  const pct = (x) => (100 * x).toFixed(1) + '%';
  console.log(label.padEnd(22), '踏破', pct(clear / N), '　倒れ', (fallen / N).toFixed(2) + '人', '　ターン／戦', (S.turns / S.battles).toFixed(2), '　回す割合', pct(S.rots / dec), '　突入技／戦', (S.entries / S.battles).toFixed(2));
  console.log(' '.repeat(22), '回したときの溜め 0/1/2/3：', S.rotAt.map((v) => pct(v / (S.rots || 1))).join(' / '), '　「回さない」の連続（回すまで）：', st.slice(0, 6).map(([k, v]) => k + '回 ' + pct(v / stN)).join('・') + (st.length > 6 ? '・7回以上 ' + pct(st.filter(([k]) => k >= 7).reduce((a, [, v]) => a + v, 0) / stN) : ''));
  S.on = false;
}
console.log('回数', N, '　溜め', JSON.stringify(CH), '　本編の気力', JSON.stringify(EXP.rot));
run('気力（以前の本編）・標準', SMART, { charge: null });
run('溜め・標準', SMART, { charge: CH });
run('溜め・最大まで待つ', GREEDY, { charge: CH });
run('溜め・最大ですぐ回す', EAGER, { charge: CH });
run('気力（以前の本編）・毎ターン回す', () => true, { charge: null });
run('溜め・毎ターン回す', () => true, { charge: CH });
run('溜め・回さない', () => false, { charge: CH });
