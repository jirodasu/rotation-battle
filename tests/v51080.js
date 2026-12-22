// v5.10.80：予告（補助役が先に倒れると、その補助は数えない）／報酬の説明の括弧が1行だけ離れない
// 1 敵が先に動いて補助列のネムリ（攻撃補助+7）が倒れる → 予告の敵HP＝実際（5.10.79 は 385 と 392 で7ずれた）
// 2 補助役が倒れない同じ並びでは、補助+7を数えたまま一致
// 3 報酬の説明の括弧は、行の中に続けて置く（display: inline）。320/375/390
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const b = await launch();
  for (const [nm, rule, wantSup] of [['補助役が先に倒れる', 'mid', false], ['補助役が倒れない', 'all', true]]) {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ name: 't51080.html' }) + '?qa&ch=1&loc=3&depth=1&v=none'); await p.waitForTimeout(1500);
    const tip = () => p.evaluate(() => { if (!document.getElementById('tip').hidden) document.getElementById('tipOk').click(); }); await tip();
    const f = await p.evaluate((rule) => { const R = window.__rb, g = R.grid, all = g.flat().filter(Boolean), w = all.find((u) => u.atkSup >= 7), rest = all.filter((u) => u !== w);
      for (let r = 0; r < 3; r++) for (let c = 0; c < g[r].length; c++) g[r][c] = null; g[0][0] = rest[0]; g[1][0] = w; g[2][0] = rest[1]; w.hp = 3; rest[0].hp = rest[0].max;
      const E = R.enemy; E.hp = E.max = 400; E.spd = 99; E.pattern = E.pattern.map(() => ({ name: 'T', glyph: '薙', rule, dmg: 9 })); R.render(); const o = R.outlook(g, true, false); return { left: o.left, who: o.who, base: rest[0].atk, sup: w.atkSup, ko: o.hurt.some((h) => h.u === w && h.ko) }; }, rule);
    await p.click('#btnStart'); for (let i = 0; i < 120 && !(await p.evaluate(() => ['choose', 'over'].includes(window.__rb.phase))); i++) { await tip(); await p.waitForTimeout(150); }
    const real = await p.evaluate(() => window.__rb.enemy.hp);
    ok(f.ko === !wantSup, nm + '：場面ができている ' + JSON.stringify(f));
    ok(f.left === real, nm + '：予告の敵HP ' + f.left + '＝実際 ' + real); ok(!errs.length, nm + '：ページのエラーなし ' + errs.join());
    await p.close();
  }
  for (const [W, H] of [[320, 568], [375, 667], [390, 844]]) {
    const p = await (await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })).newPage();
    await p.goto(testPage({ name: 't51080r.html' })); await p.waitForTimeout(600); await p.click('#cover'); await p.waitForTimeout(400); await p.click('#begin'); await p.waitForTimeout(900);
    await p.evaluate(() => window.__rb.expReward([])); await p.waitForTimeout(700);
    const n = await p.evaluate(() => [...document.querySelectorAll('#rvCards .rw-line .nw')].map((e) => [e.textContent, getComputedStyle(e).display, getComputedStyle(e).fontSize === getComputedStyle(e.closest('.rw-line')).fontSize]));
    ok(n.length > 0 && n.every((x) => x[1] === 'inline' && x[2]), W + ' 報酬の括弧は行の中・同じ字の大きさ ' + JSON.stringify(n)); await p.close();
  }
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
