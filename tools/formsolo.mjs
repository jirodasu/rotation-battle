// 「戦士1人を攻撃列に置き、待って溜めてから回す」並び（2026-12-17 ユーザーの動画）がどれだけ強いか（測るだけ。ゲームは変えない）
//   ルール3つ（溜めも灯もなし／今のまま／本人の溜め+50%・灯なし）× 1人で前の集中（なし／×2）× 並び2つ × 遊び方2つ
//   集中×2：攻撃列が1人のとき「攻撃列の全員」への攻撃が2倍（2人分が1人に集まる）
//   node tools/formsolo.mjs [回数=2000]
import { playRun, SMART, EXP } from './expsim.mjs';
const N = +(process.argv[2] || 2000), DEP = [1, 2, 3, 4], P = (v) => (v * 100).toFixed(1);
const lethal = (s) => { const g = s.grid, e = s.enemy, act = e.pattern[s.turn % e.pattern.length], front = []; for (let c = 0; c < s.cols; c++) if (g[0][c]) front.push(g[0][c]); if (!front.length) return true; if (!act.dmg || act.rule === 'mid') return false; const d = act.dmg * (act.hits || 1) * (act.vsStayed && s.turn >= 1 ? act.vsStayed : 1); return front.some((u) => u.hp <= d); };
const WAIT = (s) => (s.ccap ? s.charge >= s.ccap || lethal(s) : SMART(s));
const FORMS = [['標準の並び', EXP.party], ['動画の並び', [['warrior', 0, 0], ['samurai', 1, 0], ['witch', 1, 1], ['cleric', 2, 0]]]];
const RULES = [['溜めも灯もなし', { charge: null, rot: null, combo: null }], ['今のまま', { charge: Object.assign({}, EXP.charge) }], ['本人の溜め+50%・灯なし', { charge: Object.assign({}, EXP.charge, { per: 0.5, unit: true }), combo: null }]];
for (const solo of [0, 2]) for (const [cn, co] of RULES) { console.log('\n## ' + cn + (solo ? '＋1人で前は×2' : ''));
  for (const [fn, party] of FORMS) for (const [pn, pol] of [['標準', SMART], ['最大まで待つ', WAIT]]) {
    const cells = DEP.map((d) => { let c = 0; for (let i = 1; i <= N; i++) if (playRun(i * 7919, pol, {}, Object.assign({ size: 4, depth: d, party, solo }, co)).clear) c++; return P(c / N); });
    console.log(fn + '・' + pn + '\t' + cells.join('\t')); } }
