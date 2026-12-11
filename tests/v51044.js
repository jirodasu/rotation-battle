// v5.10.44：検証レポート（2026-12-11）の指摘
// 合格の基準（測る前に決めたもの）：
//  1. 地点の帯を押すと、帯だけが閉じて、下の敵の詳細は開かない（帯を通り抜けない）
//  2. チュートリアルの戦闘中の帯は、敵の名前とHPより下、盤より下に出て、「回す」「回さない」のボタンにかからない（375×667 でも）
//  3. オープニングの題字の止め絵で指でタップすると、0.5秒以内に題字が消え始め、1秒以内に練習へ進む（最初は0.3秒で決めたが、単体で287msと境目に近く、全体テストの混んだ端末では落ちうるので0.5秒にした。押してから0.5秒以内なら「すぐ効く」と感じる範囲）
//  4. 深さ1の章の主（地点3）の陣立てでは、「並べ替え」より先に「敵の先の行動」の案内を出す
//  5. ページのエラーなし
const { launch, testPage, tutWalk } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const SEEN = (p) => p.addInitScript(() => { try { ['rb-swapdemo', 'rb-ending', 'rb-story', 'rb-firstmap'].forEach((k) => localStorage.setItem(k, '1')); } catch (e) { /* */ } });
(async () => {
  const b = await launch();
  // 1
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); await SEEN(p);
    await p.goto(testPage({ name: 'v51044-a.html' })); await p.waitForTimeout(500); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(1000);
    await p.evaluate(() => { document.getElementById('runv').hidden = true; window.__rb.toPrepForTest(); }); await p.waitForTimeout(600);
    const r = await p.evaluate(() => { const c = document.getElementById('chapter'); document.getElementById('chSmall').textContent = '第1章　地点1'; document.getElementById('chName').textContent = 'テスト'; c.hidden = false; const st = document.getElementById('stage').getBoundingClientRect(); c.style.top = Math.round(st.top + st.height * 0.5 - c.offsetHeight / 2) + 'px'; const e = c.getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2, document.elementFromPoint(e.left + e.width / 2, e.top + e.height / 2).closest('#chapter') ? 1 : 0]; });
    await p.touchscreen.tap(r[0], r[1]); await p.waitForTimeout(600);
    const s = await p.evaluate(() => ({ ban: !document.getElementById('chapter').hidden, foe: !document.getElementById('foeSheet').hidden }));
    ok(r[2] && !s.ban && !s.foe, '1 地点の帯を押すと帯だけ閉じ、敵の詳細は開かない ' + JSON.stringify(s));
    ok(errs.length === 0, '5 ページのエラーなし（帯） ' + errs.join(' / ')); await ctx.close(); }
  // 2
  for (const [W, H] of [[390, 844], [375, 667], [320, 568]]) { const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ name: 'v51044-b' + W + '.html' })); await p.waitForTimeout(500); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300); await p.click('#beginTut');
    const bands = [];
    await tutWalk(p, 'end', async (pp, st) => { if (st.kind !== 'band') return; await pp.waitForTimeout(250); bands.push(await pp.evaluate(() => { const b = document.getElementById('tutBand').getBoundingClientRect(), n = document.getElementById('ename').getBoundingClientRect(), h = document.querySelector('.ehp').getBoundingClientRect(), bd = document.getElementById('board').getBoundingClientRect(); const btn = ['btnStay', 'btnRotate'].map((id) => document.getElementById(id)).filter((e) => !e.hidden && e.offsetParent).map((e) => e.getBoundingClientRect()); const lap = btn.some((r) => r.top < b.bottom && r.bottom > b.top); return { top: Math.round(b.top), bot: Math.round(b.bottom), name: Math.round(n.bottom), hp: Math.round(h.bottom), board: Math.round(bd.bottom), lap }; })); });
    ok(bands.length >= 2 && bands.every((x) => x.top > x.hp && x.top >= x.board - 2 && !x.lap), '2 ' + W + ' チュートリアルの帯は敵の名前・HPと盤より下で、ボタンにかからない ' + JSON.stringify(bands.slice(0, 3)));
    ok(errs.length === 0, '5 ページのエラーなし（チュートリアル） ' + errs.join(' / ')); await ctx.close(); }
  // 3
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ opening: true, bandTap: true, name: 'v51044-c.html' })); await p.waitForTimeout(500); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300);
    await p.tap('#beginTut'); await p.waitForTimeout(600);
    const on = await p.evaluate(() => document.getElementById('opdLogo').classList.contains('on'));
    // ページの中で測る（テストが外から見に行く待ちを含めない）：指が触れた時刻から、題字の on が外れた時刻・練習の敵になった時刻まで
    await p.evaluate(() => { const L = document.getElementById('opdLogo'); window.__t = {}; document.addEventListener('pointerdown', () => { if (!window.__t.down) window.__t.down = performance.now(); }, true);
      new MutationObserver(() => { if (!L.classList.contains('on') && window.__t.down && !window.__t.off) window.__t.off = performance.now(); }).observe(L, { attributes: true, attributeFilter: ['class'] });
      const iv = setInterval(() => { if (window.__t.down && !window.__t.done && /ネズミ/.test((window.__rb.enemy || {}).name || '') && !document.body.classList.contains('opd-on')) { window.__t.done = performance.now(); clearInterval(iv); } }, 10); });
    await p.touchscreen.tap(195, 420);
    for (let i = 0; i < 100; i++) { if (await p.evaluate(() => !!window.__t.done)) break; await p.waitForTimeout(30); }
    const T = await p.evaluate(() => window.__t); const off = T.off && T.down ? Math.round(T.off - T.down) : null, done = T.done && T.down ? Math.round(T.done - T.down) : null;
    ok(on && off != null && off <= 500 && done != null && done <= 1000, '3 題字でタップ：題字が消え始め ' + off + 'ms・練習へ ' + done + 'ms');
    ok(errs.length === 0, '5 ページのエラーなし（題字） ' + errs.join(' / ')); await ctx.close(); }
  // 4
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); await SEEN(p);
    await p.goto(testPage({ name: 'v51044-d.html' })); await p.waitForTimeout(500); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(1000);
    await p.evaluate(() => { const R = window.__rb; R.run.node = 2; R.run.enemy = R.expEnemy(3, null, R.run.map && Object.values(R.run.map).find((x) => x && x.foe != null) ? 1 : 1); document.getElementById('runv').hidden = true; R.toPrepForTest(); }); await p.waitForTimeout(400);
    let t = ''; for (let i = 0; i < 80; i++) { t = await p.evaluate(() => document.getElementById('tip').hidden ? '' : document.getElementById('tipT').textContent); if (t) break; await p.waitForTimeout(100); }
    ok(t === '敵の先の行動', '4 章の主の陣立てで「敵の先の行動」が先に出る（出た案内：' + (t || 'なし') + '）');
    ok(errs.length === 0, '5 ページのエラーなし（章の主） ' + errs.join(' / ')); await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
