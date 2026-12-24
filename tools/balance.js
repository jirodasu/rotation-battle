// 数値バランスの確かめ（v5.10.90）：本物の index.html を画面なしで動かし、同じ戦闘を自動で何度も戦わせて勝率の表を作る。
//   見るだけ。ゲームのルール・数値・保存は変えない（テスト用のコピーを開く）。
//   node tools/balance.js [深さ=4,5] [シード数=3] [並列=2] [腕前=normal]
// 腕前 normal（普通の人）：
//   いまの敵の行動が「大技」（大技の印、または「ためる」の次の攻撃）で、攻撃列にHP6割未満の仲間がいれば回す（元気なら受ける）。
//   回すと攻撃列が空になる（補助列にだれもいない）ときは回さない。
//   攻撃列にだれもいなければ回す。攻撃列の仲間のHPが3割を切っていて、いまの行動が攻撃なら回す。ほかは回さない。回せないとき（ボタンが押せない）は回さない。
// 戦う場所：QAジャンプ（?qa&ch=&loc=&foe=&depth=）。仲間は新しい遠征と同じ4人・全員全快。
//   各章の普通の戦闘（地点2・5・8）は、その章の敵の候補（深さ4からの敵も含む）を全部。章の主（地点3・6・10）も。
//   遠征の途中で仲間が強くなる分は入らないので、深さどうしの「差」を見る表として使う。
// 乱数はシードで固定する（同じシードなら同じ戦い）。結果は tools/out/balance-<日時>.json と画面の表。
const fs = require('fs'), path = require('path');
process.env.RB_KEEP_WIN = '1';
const { launch, testPage } = require('../tests/_env');
const DEPTHS = (process.argv[2] || '4,5').split(',').map(Number);
const SEEDS = +(process.argv[3] || 3), PAR = +(process.argv[4] || 2);
const CASES = process.env.BAL_ONE ? [JSON.parse(process.env.BAL_ONE)] : [
  ...[0, 'binder', 'statue', 'sentinel'].map((f) => ({ ch: 1, loc: 2, foe: f })),
  { ch: 1, loc: 3, foe: null },
  ...[1, 'binder', 'priest', 'gate'].map((f) => ({ ch: 2, loc: 5, foe: f })),
  { ch: 2, loc: 6, foe: null },
  ...['lizard', 'chorus', 'judge', 'hourglass'].map((f) => ({ ch: 3, loc: 8, foe: f })),
  { ch: 3, loc: 10, foe: null },
];
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1, whirl5: 1, einfo: 1, highhp: 1 });

async function one(b, base, c, depth, seed) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((a) => {
    let x = a.seed * 2654435761 >>> 0 || 1; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    try { localStorage.setItem('rb-tips', a.tips); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-fast', '1'); } catch (e) { /* */ }
  }, { seed, tips: TIPS });
  const q = '?qa&ch=' + c.ch + '&loc=' + c.loc + '&depth=' + depth + (c.foe != null ? '&foe=' + c.foe : '') + (c.v ? '&v=' + c.v : '');
  const out = { ch: c.ch, loc: c.loc, foe: c.foe, depth, seed, win: false, turns: 0, rot: 0, whirl: 0, fallen: 0, hpLeft: 0, name: '', errs };
  try {
    await p.goto(base + q); await p.waitForTimeout(1200);
    await p.click('#btnStart'); await p.waitForSelector('#btnStay:not([hidden])', { timeout: 60000 });
    out.name = await p.evaluate(() => window.__rb.enemy.name);
    for (let t = 0; t < 40; t++) {
      const st = await p.evaluate(() => {
        const R = window.__rb, e = R.enemy, P = e.pattern || [], n = P.length;
        const j = n ? (R.turn - 1) % n : 0, a = P[j] || {}, prev = n ? P[(j - 1 + n) % n] : {};
        const big = !!(a.big || (prev && prev.rule === 'charge' && a.dmg && n > 1));
        const front = R.grid[0].filter((u) => u && u.hp > 0);
        const weak = front.some((u) => u.hp / u.max < 0.3);
        const empty = !front.length;
        const tired = front.some((u) => u.hp / u.max < 0.6), nextEmpty = !R.grid[1].some((u) => u && u.hp > 0);
        const rb = document.getElementById('btnRotate');
        return { ph: R.phase, big, atk: !!a.dmg, weak, empty, tired, nextEmpty, canRot: !!rb && !rb.hidden && !rb.disabled };
      });
      if (st.ph !== 'choose') break;
      const rot = st.canRot && !st.nextEmpty && ((st.big && (st.tired || st.empty)) || st.empty || (st.weak && st.atk));
      if (rot) out.rot++;
      await p.click(rot ? '#btnRotate' : '#btnStay');
      for (let k = 0; k < 240; k++) { await p.waitForTimeout(150); const ph = await p.evaluate(() => window.__rb.phase); if (ph === 'choose' || ph === 'over') break; }
      out.turns++;
    }
    const r = await p.evaluate(() => {
      const R = window.__rb, e = R.enemy, alive = (x) => x && x.hp > 0;
      const win = e.party ? e.party.every((x) => !alive(x)) : !(e.hp > 0);
      const us = R.grid.flat().filter((u) => u);
      const hp = us.reduce((s, u) => s + Math.max(0, u.hp), 0), mx = us.reduce((s, u) => s + u.max, 0);
      return { win, fallen: (() => { const nm = new Set((R.run ? R.run.members.concat(R.run.gone || []) : us).map((u) => u.name)); return R.log.filter((l) => { const m = l.match(/^(.+)が倒れた/); return m && nm.has(m[1]); }).length; })(), hpLeft: mx ? hp / mx : 0, whirl: (R.log.join('\n').match(/隊列が逆に回った/g) || []).length, ph: R.phase };
    });
    Object.assign(out, r);
  } catch (e) { out.errs.push('止まり: ' + e.message.split('\n')[0]); }
  out.log = await p.evaluate(() => window.__rb.log.join('\n')).catch(() => ''); await ctx.close(); return out;
}

(async () => {
  const base = testPage({ name: 'balance.html' });
  const b = await launch({ files: false });
  const jobs = []; for (const d of DEPTHS) for (const c of CASES) for (let s = 1; s <= SEEDS; s++) jobs.push([c, d, s]);
  const res = []; let i = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: PAR }, async () => { while (i < jobs.length) { const [c, d, s] = jobs[i++]; const r = await one(b, base, c, d, s); res.push(r); process.stderr.write('.'); } }));
  await b.close();
  process.stderr.write('\n');
  const key = (r) => r.ch + '-' + r.loc + '-' + (r.foe == null ? '主' : r.foe);
  const rows = {}; res.forEach((r) => { const k = key(r); (rows[k] = rows[k] || { name: r.name, ch: r.ch, d: {} }); const g = (rows[k].d[r.depth] = rows[k].d[r.depth] || { n: 0, w: 0, t: 0, hp: 0, f: 0, wh: 0 }); g.n++; if (r.win) g.w++; g.t += r.turns; g.hp += r.hpLeft; g.f += r.fallen; g.wh += r.whirl; if (r.name) rows[k].name = r.name; });
  const P = (v) => Math.round(v * 100) + '%';
  console.log('敵'.padEnd(12, '　') + DEPTHS.map((d) => ('深さ' + d + ' 勝率／残HP／倒れ／ターン' + (d >= 5 ? '／渦' : '')).padEnd(22, '　')).join(''));
  Object.keys(rows).forEach((k) => { const R = rows[k]; console.log(('第' + R.ch + '章 ' + R.name).padEnd(12, '　') + DEPTHS.map((d) => { const g = R.d[d]; if (!g) return '—'.padEnd(22, '　'); return (P(g.w / g.n) + '／' + P(g.hp / g.n) + '／' + (g.f / g.n).toFixed(1) + '人／' + (g.t / g.n).toFixed(1) + (d >= 5 ? '／' + (g.wh / g.n).toFixed(1) : '')).padEnd(22, '　'); }).join('')); });
  DEPTHS.forEach((d) => { const a = res.filter((r) => r.depth === d); console.log('深さ' + d + ' 全体：勝率 ' + P(a.filter((r) => r.win).length / a.length) + '（' + a.length + '戦）'); });
  const errs = res.filter((r) => r.errs.length); if (errs.length) console.log('エラー・止まり：' + errs.length + '件 ' + errs.slice(0, 3).map((r) => key(r) + ' ' + r.errs[0]).join(' / '));
  const od = path.join(__dirname, 'out'); fs.mkdirSync(od, { recursive: true });
  const f = path.join(od, 'balance-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json'); fs.writeFileSync(f, JSON.stringify(res, null, 1));
  console.log('かかった時間 ' + Math.round((Date.now() - t0) / 1000) + '秒　記録 ' + path.relative(path.join(__dirname, '..'), f));
})();
