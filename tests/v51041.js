// v5.10.41：オープニングの実演を、アーケードのデモの形に（題字の止め絵 → DEMO の表示で戦闘 → 題字の止め絵 → 練習）
// 合格の基準（測る前に決めたもの）：
//  1. 「チュートリアル」を押した直後は題字の止め絵が出ていて、「DEMO」の表示は見えない。まだ戦闘は始まっていない（準備の場面）
//  2. 題字が消えたあと、戦闘が動いているあいだは「DEMO」が見える（点滅）
//  3. 敵を倒したあと、結果の場面で題字の止め絵がもう一度、画面に見える（下の欄が隠れても隠れない）
//  4. そのあと練習（灯喰いネズミ）へ進み、受けの幕と題字は消える
//  5. 題字の止め絵でタップすると、すぐ練習へ進む
//  6. ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const sleep = (p, ms) => p.waitForTimeout(ms);
const st = (p) => p.evaluate(() => { const v = document.getElementById('opdVeil'), L = document.getElementById('opdLogo'), d = v.querySelector('.opd-demo');
  return { veil: !v.hidden, logo: L.classList.contains('on'), logoVis: getComputedStyle(L).visibility === 'visible' && L.children.length >= 2, demo: getComputedStyle(d).visibility === 'visible', ph: window.__rb.phase, e: window.__rb.enemy ? window.__rb.enemy.name : '' }; });
async function open(b) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
  await p.goto(testPage({ opening: true, bandTap: true, name: 'v51041.html' })); await sleep(p, 500); await p.click('#cover').catch(() => {}); await sleep(p, 300);
  return { ctx, p };
}
(async () => {
  const b = await launch();
  { const { ctx, p } = await open(b);
    await p.click('#beginTut'); await sleep(p, 300);
    const s0 = await st(p);
    ok(s0.veil && s0.logo && s0.logoVis && !s0.demo && s0.ph === 'prep', '1 始めは題字の止め絵、DEMO は出ない ' + JSON.stringify(s0));
    let sawDemo = false, endLogo = null;
    for (let i = 0; i < 1200; i++) { const s = await st(p);
      if (!s.logo && s.ph !== 'prep' && s.demo) sawDemo = true;
      if (s.ph === 'over' && s.logo) { await sleep(p, 600); endLogo = await st(p); break; }
      if (/ネズミ/.test(s.e)) break; await sleep(p, 100); }
    ok(sawDemo, '2 戦闘のあいだは DEMO が見える');
    ok(endLogo && endLogo.veil && endLogo.logoVis && !endLogo.demo, '3 倒したあと題字の止め絵が見える ' + JSON.stringify(endLogo));
    let rat = null; for (let i = 0; i < 100; i++) { const s = await st(p); if (/ネズミ/.test(s.e) && !s.veil) { rat = s; break; } await sleep(p, 100); }
    ok(rat && !rat.logo, '4 練習へ進み、幕と題字は消える ' + JSON.stringify(rat));
    ok(p.__errs.length === 0, '6 ページのエラーなし ' + p.__errs.join(' / '));
    await ctx.close(); }
  { const { ctx, p } = await open(b);
    await p.click('#beginTut'); await sleep(p, 400);
    await p.evaluate(() => document.getElementById('opdVeil').click());
    let rat = false; for (let i = 0; i < 60; i++) { rat = await p.evaluate(() => document.getElementById('opdVeil').hidden && /ネズミ/.test(window.__rb.enemy.name)); if (rat) break; await sleep(p, 100); }
    ok(rat, '5 題字の止め絵でタップすると、すぐ練習へ');
    ok(p.__errs.length === 0, '6 ページのエラーなし（飛ばす） ' + p.__errs.join(' / '));
    await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
