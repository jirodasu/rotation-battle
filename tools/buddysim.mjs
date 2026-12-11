// バディ（2人）の試作の数値を決める自動対戦（2026-12-12 承認：標準の遊び方の踏破率を、いつもの遊び方と同じ約47%に合わせる）
//   node tools/buddysim.mjs [1組あたりの回数=30] [敵HPの倍率,…] [敵の攻撃の倍率,…]
//   前と後ろの組は、7職業から作れる全42組（同じ職業2人は除く）の平均。鍛錬の報酬は { atk, hp }
import { playRun, SMART, EXP } from './expsim.mjs';
import { JOBS } from './sim.mjs';
const N = +(process.argv[2] || 30), HP = (process.argv[3] || '0.4,0.5,0.6').split(',').map(Number), DM = (process.argv[4] || '0.7,0.85,1').split(',').map(Number);
const TRAIN = { atk: 2, hp: 6 };
const pairs = []; JOBS.forEach((a) => JOBS.forEach((b) => { if (a.id !== b.id) pairs.push([a.id, b.id]); }));
const p = (v) => (v * 100).toFixed(1) + '%';
const base = (() => { let c = 0; for (let i = 1; i <= 300; i++) if (playRun(i * 7919, SMART, {}, { size: 4 }).clear) c++; return c / 300; })();
console.log('いつもの遊び方（4人）の標準の踏破率', p(base));
for (const hp of HP) for (const dmg of DM) {
  let c = 0, n = 0; const per = {};
  pairs.forEach(([f, b], k) => { let cc = 0; for (let i = 1; i <= N; i++) { const r = playRun((i + k * 1000) * 7919, SMART, {}, { buddy: { pair: [f, b], hp, dmg, train: TRAIN } }); if (r.clear) cc++; } per[f + '/' + b] = cc / N; c += cc; n += N; });
  const top = Object.entries(per).sort((a, b) => b[1] - a[1]);
  console.log(`敵HP×${hp} 攻撃×${dmg}：標準の踏破率 ${p(c / n)}　強い組 ${top.slice(0, 3).map(([k, v]) => k + ' ' + p(v)).join('・')}　弱い組 ${top.slice(-3).map(([k, v]) => k + ' ' + p(v)).join('・')}`);
}
