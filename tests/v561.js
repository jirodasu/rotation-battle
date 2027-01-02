// v5.6.1 踏破の結末（案A）
// 合格の基準（測る前に決めたもの）：
//  1. 初めて踏破すると、結果の画面の上に結末の物語（v6.6.0：倒れた仲間がいれば8枚、いなければ6枚）が重なって出る。2枚目で灯を置き、3枚目はその人のひとこと。5枚目に、この遠征で倒れた仲間の名前が出る。最後の1枚だけ「結果へ」が出る
//  2. 倒れた仲間の1枚：輪の灯は絵のまんなかを中心に並ぶ（灯の中心の平均が絵の中心から6px以内）。冒頭の物語の3枚目（降りていく灯）も同じ
//  3. 「結果へ」で閉じると、結果の画面（見出し「灯を継いだ」）が見え、見た記録（rb-dive-st7 の end:x）が残る
//  4. 2回目の踏破では結末は出ない。見出しは「灯を継いだ」
//  5. 誰も倒れずに踏破したときは、倒れた仲間の1枚は出ない
//  6. 393×852・320×568・844×390：文が画面に収まり、絵と重ならない。「とばす」「結果へ」が画面の中。ページのエラーなし
process.env.RB_STORY = '1';
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"trinity":1,"bench":1,"combo":1,"hmIntro":1}';
const ST = () => { const s = document.getElementById('story'), t = document.getElementById('stTxt'), r = t.getBoundingClientRect(), go = document.getElementById('stGo'), sk = document.getElementById('stSkip').getBoundingClientRect();
  const g = go.getBoundingClientRect(), art = document.getElementById('stArt').getBoundingClientRect(), on = [...document.querySelectorAll('#stDots i')].findIndex((i) => i.classList.contains('on'));
  const lamps = [...document.querySelectorAll('#stArt .st-lamp')].map((l) => { const b = l.getBoundingClientRect(); return b.left + b.width / 2; });
  const lampDx = lamps.length ? Math.round(Math.abs(lamps.reduce((a, x) => a + x, 0) / lamps.length - (art.left + art.width / 2))) : 0;
  return { open: !s.hidden, text: t.textContent, on, n: document.querySelectorAll('#stDots i').length, go: !go.hidden, goText: go.textContent, lampDx, lampN: lamps.length,
    fit: r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && t.scrollWidth <= t.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth,
    noOverlap: Math.max(0, Math.min(art.right, r.right) - Math.max(art.left, r.left)) * Math.max(0, Math.min(art.bottom, r.bottom) - Math.max(art.top, r.top)) < 2,
    skipIn: sk.top >= 0 && sk.right <= innerWidth + 1, goIn: go.hidden || (g.bottom <= innerHeight + 1 && g.top >= 0) };
};
const clearRun = (fallen) => { const R = window.__rb; R.beginExp('std', 1); const r = R.run; r.node = 19; r.dvc = 'x'; for (let k = 0; k < fallen; k++) { const m = r.members.pop(); m.fate = 'fallen'; r.gone.push(m); } const names = r.gone.map((m) => m.name); R.expEnd(true, []); return names; };
(async () => {
  const b = await launch();
  for (const [w, h] of [[393, 852], [320, 568], [844, 390]]) {
    const tag = w + '×' + h;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((t) => { try { if (!sessionStorage.getItem('s')) { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-order-n', '5'); localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); sessionStorage.setItem('s', '1'); } } catch (e) { /* */ } }, TIPS);
    await p.addInitScript('window.__st = ' + ST.toString());
    await p.goto(testPage()); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(300);
    // 2（冒頭）：タイトルの「物語」から降りていく灯の絵（v5.7.6：冒頭を4枚に詰めて、続きの1枚目＝5枚目に移った。v5.10.33：仲間3人が持つ灯3個になった）
    await p.click('#storyBtn'); await p.waitForTimeout(200); await p.click('#slList .sl-item[data-k="open"]'); await p.waitForTimeout(200);   // v5.10：物語は一覧（冒頭の物語＋会話）から開く
    for (let k = 0; k < 3; k++) { await p.mouse.click(Math.round(w / 2), Math.round(h * 0.2)); await p.waitForTimeout(120); }
    const op = await p.evaluate(() => window.__st());
    ok(op.on === 3 && op.n === 4 && op.go, tag + ' 2 冒頭の物語は4枚（v6.0.0：10地点のころの「十二の門」の続き3枚は、深さごとの物語に替わった）');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    // 1 初めての踏破（1人倒れた）
    const names = await p.evaluate(clearRun, 1); await p.waitForTimeout(400);
    const pages = [await p.evaluate(() => window.__st())];
    for (let k = 0; k < 7; k++) { await p.mouse.click(Math.round(w / 2), Math.round(h * 0.2)); await p.waitForTimeout(120); pages.push(await p.evaluate(() => window.__st())); }
    ok(pages[0].open && pages[0].n === 8 && /大きなあくび/.test(pages[0].text) && /底の台に/.test(pages[1].text) && /飯も持ってきて|縫ってくれば/.test(pages[2].text) && /足あとが/.test(pages[4].text) && /次の灯を運ぼう/.test(pages[7].text), tag + ' 1 初めての踏破で結末が出る（倒れた仲間がいれば8枚）');
    ok(names.length === 1 && pages[5].text.includes(names[0]), tag + ' 1 6枚目に倒れた仲間の名前 ' + names[0] + '：' + pages[5].text.slice(0, 20));
    ok(pages.map((s) => s.on).join() === '0,1,2,3,4,5,6,7' && pages.slice(0, 7).every((s) => !s.go) && pages[7].go && pages[7].goText === '結果へ', tag + ' 1 1枚ずつ進み、最後だけ「結果へ」');
    ok(pages[5].lampDx <= 6 && pages[5].lampN >= 12, tag + ' 2 輪の灯が絵のまんなかを中心に並ぶ（ずれ ' + pages[5].lampDx + 'px）');
    ok(pages.every((s) => s.fit && s.noOverlap && s.skipIn && s.goIn), tag + ' 6 どの枚も文が収まり、絵と重ならず、ボタンが画面の中 ' + JSON.stringify(pages.filter((s) => !(s.fit && s.noOverlap && s.skipIn && s.goIn)).map((s) => s.on)));
    await p.click('#stGo'); await p.waitForTimeout(500);
    const r1 = await p.evaluate(() => ({ story: !document.getElementById('story').hidden, runv: !document.getElementById('runv').hidden, t: document.getElementById('rvTitle').textContent, k: !!JSON.parse(localStorage.getItem('rb-dive-st7') || '{}')['end:x'] }));
    ok(!r1.story && r1.runv && r1.t === '灯を継いだ' && r1.k, tag + ' 3 「結果へ」で結果の画面に戻る ' + JSON.stringify(r1));
    // 4 2回目
    await p.evaluate(clearRun, 0); await p.waitForTimeout(400);
    const r2 = await p.evaluate(() => ({ story: !document.getElementById('story').hidden, t: document.getElementById('rvTitle').textContent }));
    ok(!r2.story && r2.t === '灯を継いだ', tag + ' 4 2回目の踏破では結末は出ない ' + JSON.stringify(r2));
    // 5 誰も倒れずに（結末をまだ見ていない状態に戻して）
    await p.evaluate(() => localStorage.removeItem('rb-dive-st7'));
    await p.evaluate(clearRun, 0); await p.waitForTimeout(300);
    for (let k = 0; k < 5; k++) { await p.mouse.click(Math.round(w / 2), Math.round(h * 0.2)); await p.waitForTimeout(120); }
    const z = await p.evaluate(() => window.__st());
    ok(z.on === 5 && z.n === 7 && /^それでも、/.test(z.text), tag + ' 5 誰も倒れなければ、倒れた仲間の1枚は無い（7枚）：' + z.text.slice(0, 16));
    ok(!errs.length, tag + ' 6 ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
