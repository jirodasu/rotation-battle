// 溜め（試作 ?charge）・戦闘後の回復10% で、深さ1〜4の敵ごとに「何手（ターン）で倒せるか」を測る（測るだけ・数値は変えない）
//   上手い人：10手の回す／回さないの全1024通りから、勝てる手順でいちばん短いもの（同じ手数なら倒れる仲間が少ない方）
//   初心者：回す・回さないを半々のでたらめに選ぶ
//   node tools/fastkill.mjs [遠征の回数=300]
import { playRun } from './expsim.mjs';
const N = +(process.argv[2] || 300), CH = { per: 0.5, cap: 3 };
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const P = (v) => (v * 100).toFixed(0) + '%';
for (let d = 1; d <= 4; d++) {
  console.log('\n== 深さ' + d);
  const tab = {};
  for (const [who, pol] of [['上手い人', 'fast'], ['初心者', null]]) {
    const rr = rng(4242), policy = pol || (() => rr() < 0.5);
    for (let i = 1; i <= N; i++) playRun(i * 7919, policy, { onBattle: (b) => { const k = (b.chief ? '★' : '') + b.base; const t = (tab[k] = tab[k] || { step: b.step, chief: b.chief }); const x = (t[who] = t[who] || { n: 0, win: 0, sum: 0, min: 99, turnsAll: [] }); x.n++; if (b.res.win) { x.win++; x.sum += b.res.turns; x.min = Math.min(x.min, b.res.turns); x.turnsAll.push(b.res.turns); } } }, { size: 4, depth: d, charge: CH, afterHeal: 0.1 });
  }
  Object.entries(tab).sort((a, b) => a[1].step - b[1].step).forEach(([k, t]) => {
    const f = (x) => (x && x.win ? '最短' + x.min + '手・平均' + (x.sum / x.win).toFixed(1) + '手（勝率' + P(x.win / x.n) + '・' + x.n + '戦）' : x ? '勝てず（' + x.n + '戦）' : '—');
    console.log(('地点' + t.step + ' ' + k).padEnd(18, '　'), '上手い人 ' + f(t['上手い人']), '　初心者 ' + f(t['初心者']));
  });
}
