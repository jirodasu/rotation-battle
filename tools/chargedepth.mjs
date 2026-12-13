// 溜め（試作 ?charge）の深さごとの踏破率（測るだけ・数値は変えない）。戦闘後の回復（afterHeal）を変えた場合も
//   node tools/chargedepth.mjs [回数=1000]
import { playRun, SMART, EXP } from './expsim.mjs';
const N = +(process.argv[2] || 1000), CH = { per: 0.5, cap: 3 }, P = (v) => (v * 100).toFixed(1) + '%';
const rate = (over) => { let c = 0, f = 0; for (let i = 1; i <= N; i++) { const r = playRun(i * 7919, SMART, {}, Object.assign({ size: 4 }, over)); if (r.clear) c++; f += r.fallen || 0; } return { c: c / N, f: f / N }; };
console.log('回数', N, '　標準の遊び方（危ないときに回す）　戦闘後の回復の今の値', EXP.afterHeal);
console.log('深さ　気力(回復30%・以前の本編)　溜め(回復30%)　溜め(回復20%・いまの本編)　気力(回復20%)');
for (let d = 1; d <= 7; d++) {
  const a = rate({ depth: d, charge: null, afterHeal: 0.3 }), b = rate({ depth: d, charge: CH }), c = rate({ depth: d, charge: CH, afterHeal: 0.2 }), e = rate({ depth: d, charge: null, afterHeal: 0.2 });
  console.log(' ' + d + '　　' + [a, b, c, e].map((x) => (P(x.c) + '（倒れ' + x.f.toFixed(1) + '）').padEnd(14, '　')).join(''));
}
