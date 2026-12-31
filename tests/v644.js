// v6.4.4 負けた画面の「どこまで行けていたか」
//  1 全滅の画面の敵の残りHPは、戦闘の敵のHPと同じ数字。勝ったときは出ない
//  2 やり直しが残っているときは「遠征はここまで」と出さない
//  3 結果の画面の自己ベスト：届かない・並んだ・更新・前に踏破・初めて・前の10地点の遠征の記録（混ぜない）
//  4 320×568・393×760・英語で、横にはみ出さない・日本語が残らない・決定のボタンが画面の中
const { launch, testPage } = require('./_env');
let ng = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) ng++; };
const NOW = Date.parse('2026-12-30T12:00:00+09:00'), OLD = Date.parse('2026-12-20T12:00:00+09:00'), h = (node, at, clear) => ({ clear: !!clear, node, fal: 4, relics: [], ms: 1, at, sq: 'std', depth: 1 }), JP = /[ぁ-んァ-ヶ一-龥]/;
(async () => {
  const b = await launch(), errs = [];
  const run = async (W, H, lang, meta, node, o = {}) => {
    const p = await (await b.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce' })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(testPage({ name: 'v644.html' })); await p.waitForTimeout(300);
    await p.evaluate(([m, l]) => { if (m) localStorage.setItem('rb-exp', JSON.stringify(m)); localStorage.setItem('rb-v6', '1'); localStorage.setItem('rb-set', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('rb-set') || '{}'), { lang: l }))); }, [meta, lang]);
    const url = testPage({ name: 'v644' + lang + '.html' }); if (lang === 'en') { const fs = require('fs'), f = url.replace('file://', ''); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('window.__rbLang = "ja"', 'window.__rbLang = "en"')); }
    await p.goto(url); await p.waitForTimeout(400); await p.evaluate((m) => { if (m) localStorage.setItem('rb-exp', JSON.stringify(m)); }, meta);
    await p.evaluate(([n, rt]) => { const R = __rb; document.getElementById('cover').hidden = true; document.body.classList.remove('is-cover'); R.beginExp('std', 1); const r = R.run; if (rt) { r.node = n - 1; r.depth = R.dvDT(n); r.pendId = null; r.path = []; R.expAdvanceT([]); } else { r.node = n; r.rt = 1; } r.enemy = R.expEnemy(n + 1, null, 0); document.getElementById('runv').hidden = true; R.toPrepForTest(); document.getElementById('runv').hidden = true; }, [node, o.retry]); await p.waitForTimeout(300);
    await p.evaluate(() => { const t = document.getElementById('tip'); if (t) t.hidden = true; document.getElementById('btnStart').click(); }); await p.waitForFunction(() => __rb.phase === 'choose', null, { timeout: 30000 });
    await p.evaluate(() => { const R = __rb; R.enemy.hp = 9; R.run.members.forEach((m) => { m.hp = 0; }); R.finishT('lose'); }); await p.waitForTimeout(700);
    const box = (id) => p.evaluate((i) => { const v = document.getElementById(i), n = [...v.querySelectorAll('.nfoe, .nfoe *, .er, .er-b')].filter((e) => !e.closest('svg') && e.getClientRects().length), c = v.querySelector('.r-card').getBoundingClientRect(); return { over: n.some((e) => { const q = e.getBoundingClientRect(); return q.left < c.left - 1 || q.right > c.right + 1; }) || document.documentElement.scrollWidth > innerWidth, wrap: [...v.querySelectorAll('.nfoe-b small, .er-b')].some((e) => e.getBoundingClientRect().height > 30), txt: v.innerText, best: (v.querySelector('.er-b') || {}).innerText || '', mark: [...v.querySelectorAll('.er-n')].findIndex((e) => e.classList.contains('best')) + 1, hp: (v.querySelector('.nfoe-n') || {}).textContent || '', max: __rb.enemy.max, w: v.querySelector('.nfoe-b s') ? v.querySelector('.nfoe-b s').style.width : '' }; }, id);
    const A = await box('result'), btn = await p.evaluate(() => document.getElementById('next').getBoundingClientRect().bottom <= innerHeight); await p.evaluate(() => document.getElementById('next').click()); await p.waitForTimeout(700); const B = await box('runv'); await p.context().close(); return { A, B, btn };
  };
  const M = (best, H, x) => Object.assign({ runs: 4, clears: 0, best, hist: H }, x);
  for (const [W, H, l] of [[320, 568, 'ja'], [393, 760, 'ja'], [320, 568, 'en']]) {
    const r = await run(W, H, l, M(9, [h(10, NOW)]), 6), t = `${W} ${l} `;
    ok(r.A.hp.replace(/\s/g, '') === '9/' + r.A.max && r.A.w === Math.max(2, Math.round(900 / r.A.max)) + '%', t + '1 敵の残りHPは戦闘と同じ ' + r.A.hp + ' ' + r.A.w);
    ok(!r.A.over && !r.A.wrap && r.btn && !r.B.over && !r.B.wrap, t + '4 はみ出さない・折れない・ボタンが画面の中'); ok(r.B.mark === 10 && (l === 'en' ? /3 stops short of your best \(Stop 10\)/ : /自己ベストの地点10まで、あと3地点/).test(r.B.best), t + '3 届かない ' + r.B.best);
    if (l === 'en') ok(!JP.test(r.A.txt + r.B.best), t + '4 日本語が残らない ' + ((r.A.txt + r.B.best).match(/.{0,8}[ぁ-んァ-ヶ一-龥].{0,8}/) || ''));
  }
  for (const [nm, meta, node, re, mark] of [
    ['並んだ', M(6, [h(7, NOW)]), 6, /^自己ベストの地点7に並んだ$/, 0], ['更新', M(3, [h(4, NOW)]), 6, /^自己ベスト更新！\s*地点4→地点7$/, 0],
    ['前に踏破', M(20, [h(20, NOW, 1)], { clears: 1 }), 6, /^前に踏破した地点20まで、あと13地点$/, 20], ['前に踏破・最後の主で負けた', M(20, [h(20, NOW, 1)], { clears: 1 }), 19, /^あと1戦で踏破だった$/, 20],
    ['初めて', null, 6, /^$/, 0], ['前の10地点の記録だけ', M(10, [h(10, OLD, 1)], { clears: 2, won: { 'std:1': 2 } }), 6, /^$/, 0], ['前の記録と今の記録', M(10, [h(9, NOW), h(10, OLD, 1)], { clears: 2, won: { 'std:1': 2 } }), 6, /^自己ベストの地点9まで、あと2地点$/, 9]]) {
    const r = await run(393, 760, 'ja', meta, node); ok(re.test(r.B.best.trim()) && r.B.mark === mark, '3 ' + nm + '：' + (r.B.best || '（出さない）') + '・印 ' + r.B.mark);
  }
  { const r = await run(393, 760, 'ja', M(9, [h(10, NOW)]), 4, { retry: 1 }); ok(!/遠征はここまで/.test(r.A.txt) && /に敗れた/.test(r.A.txt) && /やり直す/.test(r.B.txt), '2 やり直しが残っているときは「遠征はここまで」と出さない'); }
  { // 5 盤の名前札に、HPの棒が重ならない（v6.4.4 の作りかけで、枠の名前が名前札と同じ .nm になり、名前が棒で消えた）
    const p = await (await b.newContext({ viewport: { width: 393, height: 760 }, isMobile: true, hasTouch: true })).newPage(); await p.goto(testPage({ name: 'v644.html' })); await p.waitForTimeout(500); await p.evaluate(() => { document.getElementById('cover').hidden = true; document.body.classList.remove('is-cover'); __rb.beginExp('std', 1); document.getElementById('runv').hidden = true; __rb.toPrepForTest(); document.getElementById('runv').hidden = true; }); await p.waitForTimeout(1300);
    const L = await p.evaluate(() => [...document.querySelectorAll('#board .tok')].filter((t) => t.querySelector('.nm') && t.querySelector('.hpb')).map((t) => { const g = document.createRange(), n = t.querySelector('.nm'), h = t.querySelector('.hpb').getBoundingClientRect(); g.selectNodeContents(n); const q = g.getBoundingClientRect(); return Math.round(Math.min(q.bottom, h.bottom) - Math.max(q.top, h.top)); })); ok(L.length === 4 && L.every((x) => x <= 3), '5 名前札とHPの棒が重ならない ' + L); await p.context().close();
  }
  ok(!errs.length, 'エラーなし ' + errs.slice(0, 2)); await b.close(); console.log(ng ? '不合格 ' + ng : '全て合格'); process.exit(ng ? 1 : 0);
})();
