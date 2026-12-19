// 方針の違うボット4種で遠征を遊ばせ、勝ちやすい戦い方が1つに偏っていないかを測る（測るだけ。ゲームは変えない）
//   node tools/botsim.mjs [回数=1000] [深さ=1,2,3,4]
// ゲーム本体の EXP / JOBS / ENEMIES / RULES を tools/expsim.mjs 経由でそのまま読む（今の決まり＝溜めは本人に+50%・最大3）。
// ボット：
//   トワ1人で受ける … 戦士1人を攻撃列、サムライ・魔女を補助列、神官を回復列。溜めが最大になるか、次の攻撃で倒れそうになるまで回さない
//   毎ターン回す     … 標準の並び。毎ターン回す
//   溜め優先         … 標準の並び。溜めが最大になるか、次の攻撃で倒れそうになるまで回さない
//   ランダム         … 標準の並び。毎ターン半々で回す
//   （参考）標準      … 標準の並び。tools/expsim.mjs の SMART（倒れそうなら回す・HPが半分を切ったら回す）
// 深さ5以上の決まりは expsim.mjs にまだ入っていない（深さ5〜7は深さ4と同じ数字になる）ので、深さ1〜4だけを測る。
// 注意：ボットの結果は、人が実際に遊んだ結果とは別物。偏りの「あたり」をつけるための数字として読む。
import { playRun, SMART, EXP } from './expsim.mjs';

const N = +(process.argv[2] || 1000);
const DEP = (process.argv[3] || '1,2,3,4').split(',').map(Number);
const P = (v) => (v * 100).toFixed(1);

// 次の敵の攻撃で、攻撃列の誰かが倒れるか（tools/formsolo.mjs と同じ読み方）
const lethal = (s) => {
  const g = s.grid, e = s.enemy, act = e.pattern[s.turn % e.pattern.length], front = [];
  for (let c = 0; c < s.cols; c++) if (g[0][c]) front.push(g[0][c]);
  if (!front.length) return true;
  if (!act.dmg || act.rule === 'mid') return false;
  const d = act.dmg * (act.hits || 1) * (act.vsStayed && s.turn >= 1 ? act.vsStayed : 1);
  return front.some((u) => u.hp <= d);
};
const WAIT = (s) => (s.ccap ? s.charge >= s.ccap || lethal(s) : SMART(s));
const ALWAYS = () => true;
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

const SOLO = [['warrior', 0, 0], ['samurai', 1, 0], ['witch', 1, 1], ['cleric', 2, 0]];
const BOTS = [
  { name: 'トワ1人で受ける', party: SOLO, pol: () => WAIT },
  { name: '毎ターン回す', party: EXP.party, pol: () => ALWAYS },
  { name: '溜め優先', party: EXP.party, pol: () => WAIT },
  { name: 'ランダム', party: EXP.party, pol: (seed) => { const r = rng(seed ^ 0x9e3779b9); return () => r() < 0.5; } },
  { name: '（参考）標準', party: EXP.party, pol: () => SMART },
];

const rows = [];
const t0 = Date.now();
for (const b of BOTS) {
  const row = { name: b.name, d: {} };
  for (const d of DEP) {
    let clear = 0, reached = 0, fallen = 0, turns = 0, battles = 0, wins = 0;
    for (let i = 1; i <= N; i++) {
      const seed = i * 7919;
      const r = playRun(seed, b.pol(seed), { onBattle: (x) => { battles++; turns += x.res.turns; if (x.res.win) wins++; } }, { size: 4, depth: d, party: b.party });
      if (r.clear) clear++;
      reached += r.reached || EXP.nodes; fallen += r.fallen;
    }
    row.d[d] = { clear: clear / N, reached: reached / N, fallen: fallen / N, turns: battles ? turns / battles : 0 };
  }
  rows.push(row);
}
const sec = ((Date.now() - t0) / 1000).toFixed(1);

// ---- 表 ----
const out = [];
out.push(`# ボット比較（各 ${N} 回・深さ ${DEP.join('/')}）`);
out.push('');
out.push('## 踏破率（%）');
out.push('| ボット | ' + DEP.map((d) => '深さ' + d).join(' | ') + ' |');
out.push('|---|' + DEP.map(() => '---:').join('|') + '|');
rows.forEach((r) => out.push(`| ${r.name} | ` + DEP.map((d) => P(r.d[d].clear)).join(' | ') + ' |'));
out.push('');
out.push('## 平均の到達地点（全' + EXP.nodes + '地点）／倒れた仲間の平均／1戦の平均ターン数');
out.push('| ボット | ' + DEP.map((d) => '深さ' + d).join(' | ') + ' |');
out.push('|---|' + DEP.map(() => '---').join('|') + '|');
rows.forEach((r) => out.push(`| ${r.name} | ` + DEP.map((d) => `${r.d[d].reached.toFixed(1)}／${r.d[d].fallen.toFixed(2)}人／${r.d[d].turns.toFixed(1)}T`).join(' | ') + ' |'));
out.push('');

// ---- 偏りの判定：深さごとに、いちばん高いボットと2番目の差。10pt以上なら「1つの戦い方に偏っている」
out.push('## 偏りの判定（4種の中で、1位と2位の差が10pt以上なら「偏り」）');
DEP.forEach((d) => {
  const four = rows.slice(0, 4).map((r) => [r.name, r.d[d].clear]).sort((a, b) => b[1] - a[1]);
  const gap = (four[0][1] - four[1][1]) * 100;
  out.push(`- 深さ${d}：1位 ${four[0][0]} ${P(four[0][1])}%、2位 ${four[1][0]} ${P(four[1][1])}%（差 ${gap.toFixed(1)}pt）→ ${gap >= 10 ? '偏りあり' : '偏りは小さい'}`);
});
out.push('');
out.push(`（計算 ${sec} 秒。ボットの結果は実際のプレイとは別物）`);

console.log(out.join('\n'));
