// 溜めの案（2026-12-14・測るだけ）：溜めで「回された仲間の、そのターンの最初の一撃」（突入技の上がる分も含む）を強くする。1つあたりの倍率と、補助を足す前／あとの違い
//   node tools/chargefirst.mjs [回数=1000] [深さ=1,2,3,4]
import { playRun, SMART, EXP } from './expsim.mjs';
const N = +(process.argv[2] || 1000), DEP = (process.argv[3] || '1,2,3,4').split(',').map(Number), P = (v) => (v * 100).toFixed(1) + '%';
const rate = (over) => { let c = 0, f = 0; for (let i = 1; i <= N; i++) { const r = playRun(i * 7919, SMART, {}, Object.assign({ size: 4 }, over)); if (r.clear) c++; f += r.fallen || 0; } return { c: c / N, f: f / N }; };
const rows = [['気力（回復30%・5.10.53まで）', { charge: null, afterHeal: 0.3 }], ['今の溜め（突入技の上がる分+50%）', { charge: { per: 0.5, cap: 3 } }]];
for (const order of ['pre', 'post']) for (const per of [0.1, 0.2, 0.3, 0.4, 0.5]) rows.push([(order === 'pre' ? '案・補助の前' : '案・補助のあと') + ' +' + Math.round(per * 100) + '%', { charge: { per, cap: 3, mode: 'first', order } }]);
console.log('回数', N, '　標準の遊び方　戦闘後の回復', EXP.afterHeal, '（気力の行だけ30%）');
console.log(['', ...DEP.map((d) => '深さ' + d)].join('\t'));
for (const [name, o] of rows) console.log([name, ...DEP.map((d) => { const x = rate(Object.assign({ depth: d }, o)); return P(x.c) + '（倒れ' + x.f.toFixed(2) + '）'; })].join('\t'));
