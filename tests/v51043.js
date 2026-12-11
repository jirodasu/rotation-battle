// v5.10.43：チュートリアルで、敵の絵（灯喰いネズミ）の大きさが見出しごとに変わらない／説明の窓のほかを暗くする
// 合格の基準（測る前に決めたもの）：
//  1. チュートリアルの見出しが進んで、ボタンの段や出来事の欄が出ても、敵の絵の幅と高さが変わらない（差1px以内。393×852・375×667・320×568）
//  2. 絵の高さは40px以上で、上のボタンの段（ホーム・履歴・？・音）にかぶらない（待機の揺れを含まない置き場所で測る。320×568 では測るときの盤の大きさで枠が2〜4px重なるが、枠の上の部分は透明で、描かれたネズミはボタンの段より下にある（画像で確かめた）ので6pxまでよい）
//  3. 普段の戦闘では、絵の大きさを止めない（style に height・width を付けない）
//  5. チュートリアルで説明の窓が出ているあいだは、窓のほかが暗い（光らせる所があれば .spot の影、なければ幕 #tutDim）。窓が消えると幕も消える
//  6. チュートリアルで「はじめての仕掛け」の窓が出たら幕で暗くし、閉じたら外す。普段の戦闘の「はじめての仕掛け」では暗くしない
//  4. ページのエラーなし
const { launch, testPage, tutWalk } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const art = (p) => p.evaluate(() => { const e = document.getElementById('eart'), sr = document.getElementById('stage').getBoundingClientRect(), s = sr, a = { width: e.offsetWidth, height: e.offsetHeight, top: sr.top + e.offsetTop };   /* 待機の揺れ（transform）を含まない置き場所で測る */ const bar = Math.max(...['homeBtn', 'helpBtn', 'logBtn'].map((id) => { const e = document.getElementById(id); return e && e.offsetParent ? e.getBoundingClientRect().bottom : 0; })); return { w: Math.round(a.width), h: Math.round(a.height), top: Math.round(a.top - s.top), gap: Math.round(a.top - bar), ph: window.__rb.phase }; });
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
  { const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ name: 'v51043-d.html' })); await p.waitForTimeout(500); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300);
    await p.click('#beginTut'); const bad = [];
    const dimSt = () => p.evaluate(() => ({ co: !document.getElementById('coach').hidden, sp: !document.getElementById('spot').hidden, dim: document.getElementById('tutDim').classList.contains('on') }));
    await tutWalk(p, 'free', async (pp, st) => { if (st.kind !== 'coach') return; await pp.waitForTimeout(300); const d = await dimSt(); if (d.co && !(d.sp || d.dim)) bad.push(st.text); });
    ok(bad.length === 0, '5 説明の窓のあいだは窓のほかが暗い ' + JSON.stringify(bad));
    await p.waitForTimeout(600); const d0 = await dimSt(); ok(!d0.co && !d0.dim, '5 窓が消えると幕も消える ' + JSON.stringify(d0));
    // 光らせる所のない説明（幕だけで暗くする）：光らせる所を外して確かめる
    await p.evaluate(() => { const c = document.getElementById('coach'); c.hidden = false; document.getElementById('spot').hidden = true; window.dispatchEvent(new Event('resize')); }); await p.waitForTimeout(400);
    const d1 = await dimSt(); ok(d1.dim, '5 光らせる所がない説明でも幕で暗くする ' + JSON.stringify(d1));
    await p.evaluate(() => { document.getElementById('coach').hidden = true; }); await p.waitForTimeout(300);
    await p.evaluate(() => { document.getElementById('tip').hidden = false; }); await p.waitForTimeout(300);
    const t1 = await p.evaluate(() => document.getElementById('tutDim').classList.contains('on'));
    await p.evaluate(() => { document.getElementById('tip').hidden = true; }); await p.waitForTimeout(300);
    const t2 = await p.evaluate(() => document.getElementById('tutDim').classList.contains('on'));
    ok(t1 && !t2, '6 練習の「はじめての仕掛け」の窓で暗くし、閉じたら外す ' + JSON.stringify([t1, t2]));
    ok(errs.length === 0, '4 ページのエラーなし（暗くする幕） ' + errs.join(' / '));
    await ctx.close(); }
  { const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    await p.goto(testPage({ name: 'v51043-n.html' })); await p.waitForTimeout(500); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(1000);
    await p.evaluate(() => { document.getElementById('runv').hidden = true; window.__rb.toPrepForTest(); }); await p.waitForTimeout(800);
    const st = await p.evaluate(() => document.getElementById('eart').style); 
    const s2 = await p.evaluate(() => { const a = document.getElementById('eart'); return [a.style.height, a.style.width, a.style.top]; });
    ok(!s2[0] && !s2[1] && !s2[2], '3 普段の戦闘では絵の大きさを止めない ' + JSON.stringify(s2));
    await p.evaluate(() => { document.getElementById('tip').hidden = false; }); await p.waitForTimeout(300);
    const t3 = await p.evaluate(() => document.getElementById('tutDim').classList.contains('on'));
    await p.evaluate(() => { document.getElementById('tip').hidden = true; });
    ok(!t3, '6 普段の戦闘の「はじめての仕掛け」では暗くしない');
    await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
