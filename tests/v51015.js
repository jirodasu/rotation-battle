// v5.10.15 休息の香の札の位置。
// 合格の基準（作る前に決めたもの）：回すと、回復列に下がって回復した仲間ごとに「休息の香 +6」の札が出る。札の中心は、その仲間の回復列のマスの中で、
//   名前札（.nm）より上・マスの縦の中央より下（足もと）にある。攻撃列・補助列のマスには入らない。390×844・320×568、動きあり・動きを減らす設定の両方
const { launch, testPage, clickDock } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const sleep = (p, ms) => p.waitForTimeout(ms);
(async () => {
  const b = await launch();
  for (const [w, h] of [[390, 844], [320, 568]]) for (const rm of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: rm ? 'reduce' : 'no-preference' });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('rb-tips', '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"combo":1,"hmIntro":1,"bench":1,"einfo":1}'); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* */ } });
    await p.goto(testPage({ name: 'v51015.html' })); await sleep(p, 400); await p.click('#cover').catch(() => {});
    await p.evaluate(() => window.__rb.beginExp('std', 1)); await sleep(p, 400);
    await p.evaluate(() => { const R = window.__rb; R.run.relics = ['incense']; R.run.enemy = R.expEnemy(1); document.getElementById('runv').hidden = true; R.toPrepForTest(); }); await sleep(p, 400);
    await clickDock(p, '#btnStart'); for (let i = 0; i < 40 && !(await p.isVisible('#btnRotate')); i++) await sleep(p, 100);
    // 補助列（回すと回復列に下がる）の仲間に傷を付け、気力を足して回す
    await p.evaluate(() => { const R = window.__rb; R.grid[1].forEach((u) => { if (u) u.hp = Math.max(1, u.hp - 10); }); R.setGauge(3); R.render(); });
    const t0 = Date.now(); await clickDock(p, '#btnRotate');
    let seen = null;
    for (let i = 0; i < 40 && Date.now() - t0 < 1800; i++) {
      seen = await p.evaluate(() => { const ps = [...document.querySelectorAll('#fx .pop.rel')].filter((e) => /休息の香/.test(e.textContent)); if (!ps.length) return null;
        return ps.map((e) => { const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          const slot = [...document.querySelectorAll('#board .slot')].find((s) => { const q = s.getBoundingClientRect(); return cx >= q.left && cx <= q.right && cy >= q.top && cy <= q.bottom; });
          const nm = slot && slot.querySelector('.nm'), sq = slot && slot.getBoundingClientRect(), nr = nm && nm.getBoundingClientRect();
          return { row: slot ? slot.dataset.r : null, cy: Math.round(cy), mid: sq ? Math.round((sq.top + sq.bottom) / 2) : null, nmTop: nr ? Math.round(nr.top) : null }; }); });
      if (seen) break; await sleep(p, 50);
    }
    await sleep(p, 300);   // 動いているあいだに一度だけ測った値ではないことを、終わったあとにも確かめる
    const tag = `${w}×${h}${rm ? '・動きを減らす' : ''}`;
    ok(seen && seen.length && seen.every((s) => s.row === '2' && s.cy > s.mid && s.nmTop != null && s.cy < s.nmTop), tag + ' 休息の香の札が回復列のマスの足もと（縦の中央より下・名前札より上） ' + JSON.stringify(seen));
    ok(!errs.length, tag + ' エラーなし ' + errs.join('/'));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
