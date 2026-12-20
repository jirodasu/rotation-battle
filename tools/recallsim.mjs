// v5.10.69：回復列の回復・休息の呼び戻しの前後を、隊×深さで比べる（指示書 2026-12-20）
//   node tools/recallsim.mjs [回数=500] ['{"recall":null}' など上書き]
//   戦闘を常に／倒れた仲間がいたら休む（呼び戻せるときは呼び戻す）。標準の戦い方（SMART）
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { playRun, SMART } from './expsim.mjs';
const SRC = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8');
const XSQ = [...SRC.slice(SRC.indexOf('const XSQ = ['), SRC.indexOf('const XDEPTH')).matchAll(/name: '([^']+)'[^\n]*?party: (\[\[[^\n]*?\]\])/g)].map((m) => ({ name: m[1], party: JSON.parse(m[2].replace(/'/g, '"')) }));
const n = +(process.argv[2] || 500), over0 = process.argv[3] ? JSON.parse(process.argv[3]) : {};
const P = (v) => (v * 100).toFixed(1) + '%';
let restN = 0;
const strats = { 戦闘を常に: { node: () => 'battle' }, 倒れたら休む: { node: (t, s, R, st) => (st && st.members.length < st.party ? (restN++, 'rest') : 'battle') } };
console.log(['隊', '深さ', ...Object.keys(strats), '休息/遠征', '呼び戻し/遠征'].join('\t'));
for (const sq of [{ name: '標準の隊', party: null }].concat(XSQ.filter((x) => x.name !== '標準の隊'))) for (const d of [1, 2, 3, 4]) {
  const row = [sq.name, d]; let rc = 0; restN = 0;
  for (const [k, st] of Object.entries(strats)) {
    let c = 0; for (let i = 1; i <= n; i++) { const r = playRun(i * 7919, SMART, st, Object.assign({ size: 4, depth: d }, sq.party ? { party: sq.party } : {}, over0)); if (r.clear) c++; if (k === '倒れたら休む') rc += r.recalls || 0; }
    row.push(P(c / n));
  }
  row.push((restN / n).toFixed(2), (rc / n).toFixed(2)); console.log(row.join('\t'));
}
