// v5.10.43：チュートリアルで、敵の絵（灯喰いネズミ）の大きさが見出しごとに変わらない
// 合格の基準（測る前に決めたもの）：
//  1. チュートリアルの見出しが進んで、ボタンの段や出来事の欄が出ても、敵の絵の幅と高さが変わらない（差1px以内。393×852・375×667・320×568）
//  2. 絵の高さは40px以上で、上のボタンの段（ホーム・履歴・？・音）にかぶらない（絵の枠の上の部分は透明なので、枠の重なりは6pxまでよい。320×568 で描かれたネズミがボタンの段より下にあることは画像で確かめた）
//  3. 普段の戦闘では、絵の大きさを止めない（style に height・width を付けない）
//  4. ページのエラーなし
const { launch, testPage, tutWalk } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const art = (p) => p.evaluate(() => { const a = document.getElementById('eart').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(); const bar = Math.max(...['homeBtn', 'helpBtn', 'logBtn'].map((id) => { const e = document.getElementById(id); return e && e.offsetParent ? e.getBoundingClientRect().bottom : 0; })); return { w: Math.round(a.width), h: Math.round(a.height), top: Math.round(a.top - s.top), gap: Math.round(a.top - bar), ph: window.__rb.phase }; });
(async () => {
  const b = await launch();
  for (const [w, h] of [[393, 852], [375, 667], [320, 568]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ name: 'v51043-' + w + '.html' })); await p.waitForTimeout(500); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300);
    await p.click('#beginTut'); await p.waitForTimeout(400);
    const seen = [];
    await tutWalk(p, 'end', async (pp) => { if (await pp.evaluate(() => window.__rb.phase !== 'over')) seen.push(await art(pp)); });
    const ws = seen.map((x) => x.w), hs = seen.map((x) => x.h);
    ok(seen.length >= 5 && Math.max(...ws) - Math.min(...ws) <= 1 && Math.max(...hs) - Math.min(...hs) <= 1, '1 ' + w + 'x' + h + ' 見出しが進んでも絵の大きさが同じ ' + JSON.stringify([...new Set(seen.map((x) => x.w + 'x' + x.h))]) + '（' + seen.length + '回）');
    ok(seen.every((x) => x.h >= 40 && x.gap >= -6), '2 ' + w + ' 絵が40px以上で上のボタンにかぶらない ' + JSON.stringify(seen.slice(-1)));
    ok(errs.length === 0, '4 ' + w + ' ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  { const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    await p.goto(testPage({ name: 'v51043-n.html' })); await p.waitForTimeout(500); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(1000);
    await p.evaluate(() => { document.getElementById('runv').hidden = true; window.__rb.toPrepForTest(); }); await p.waitForTimeout(800);
    const st = await p.evaluate(() => document.getElementById('eart').style); 
    const s2 = await p.evaluate(() => { const a = document.getElementById('eart'); return [a.style.height, a.style.width, a.style.top]; });
    ok(!s2[0] && !s2[1] && !s2[2], '3 普段の戦闘では絵の大きさを止めない ' + JSON.stringify(s2));
    await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
