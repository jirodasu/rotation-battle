// v5.10.65 戦闘前の敵の紹介（陣立ての前に1枚 → タップで「戦闘開始」→ 陣立て）
// 合格の基準（測る前に決めたもの）：
//  1 遠征の戦闘に入ると、陣立ての前に紹介が出る。敵の名前・HP・素早さ・防御・行動パターン（技の数だけ）・攻略の一言がある。紹介の間はヒントの札を出さない
//  2 紹介をタップすると紹介が閉じ、「戦闘開始」の文字が出て、0.9秒ほどで消える。陣立てのボタンは「この並びで始める」（390px）。押すと戦闘が始まる
//  3 オープニングの実演でも紹介が出て、タップなしで自動で閉じ、実演が続く（戦闘が進む）
//  4 チュートリアルでも紹介が出る（ネズミ・攻略の一言あり）。タップで閉じると、練習の最初の文（目的とクリア）へ進む
//  5 英語版：紹介の中に日本語が残らない。狭い画面（320px）のボタンは「始める」
//  6 ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const sleep = (p, ms) => p.waitForTimeout(ms);
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1 });
const intro = (p) => p.evaluate(() => { const o = document.getElementById('foeIntro'); return { on: !o.hidden, auto: o.classList.contains('auto'), name: (o.querySelector('.fi-name') || {}).textContent || '', pat: o.querySelectorAll('.fi-p').length, st: (o.querySelector('.fi-st') || {}).textContent || '', tip: (o.querySelector('.fi-tip') || {}).textContent || '', txt: o.textContent }; });
async function toBattle(p) {
  await p.click('#begin'); await p.waitForSelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta', { state: 'visible', timeout: 30000 }); await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo');
  for (let i = 0; i < 60; i++) { await sleep(p, 150); if ((await intro(p)).on) break; }
}
(async () => {
  const b = await launch();
  // 1・2
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); } catch (e) { /* */ } }, TIPS);
    await p.goto(testPage({ foeIntro: true, name: 'v51065-a.html' })); await sleep(p, 300); await p.click('#cover'); await sleep(p, 300);
    await toBattle(p);
    const a = await intro(p), e = await p.evaluate(() => ({ name: window.__rb.enemy.name, n: window.__rb.enemy.pattern.length, ph: window.__rb.phase, tip: !document.getElementById('tip').hidden }));
    ok(a.on && a.name === e.name && a.pat === e.n && /HP/.test(a.st) && /素早さ/.test(a.st) && /防御/.test(a.st) && a.tip.length > 12 && e.ph === 'prep' && !e.tip, '1 陣立ての前に紹介（名前・数値・行動パターン' + a.pat + '/' + e.n + '・攻略）' + JSON.stringify({ name: a.name, tip: a.tip }));
    await sleep(p, 2500);
    ok((await intro(p)).on && await p.evaluate(() => document.getElementById('tip').hidden), '1 タップするまで紹介のまま。ヒントの札は出さない');
    await p.click('#foeIntro'); await sleep(p, 120);
    const g = await p.evaluate(() => ({ on: !document.getElementById('foeIntro').hidden, band: !document.getElementById('chapter').hidden, t: document.getElementById('chName').textContent, lbl: document.getElementById('startLbl').textContent }));
    ok(!g.on && g.band && g.t === '戦闘開始' && g.lbl === 'この並びで始める', '2 タップで「戦闘開始」の文字、ボタンは「この並びで始める」 ' + JSON.stringify(g));
    await sleep(p, 1200);
    ok(await p.evaluate(() => document.getElementById('chapter').hidden && window.__rb.phase === 'prep'), '2 「戦闘開始」の文字は消えて、陣立てのまま');
    await p.click('#btnStart'); let started = false; for (let i = 0; i < 80 && !started; i++) { await sleep(p, 250); started = await p.evaluate(() => window.__rb.phase !== 'prep'); }
    ok(started, '2 「この並びで始める」で戦闘が始まる');
    ok(!errs.length, '6 ページのエラーなし（遠征） ' + errs.join('/'));
    await ctx.close(); }
  // 3・4
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ opening: true, bandTap: true, foeIntro: true, name: 'v51065-b.html' })); await sleep(p, 500); await p.click('#cover').catch(() => {}); await sleep(p, 300);
    await p.click('#beginTut');
    let seen = null; for (let i = 0; i < 40 && !seen; i++) { await sleep(p, 150); const x = await intro(p); if (x.on) seen = x; }
    let gone = false; for (let i = 0; i < 40 && !gone; i++) { await sleep(p, 150); gone = !(await intro(p)).on; }
    let moved = false; for (let i = 0; i < 80 && !moved; i++) { await sleep(p, 150); moved = await p.evaluate(() => window.__rb.phase !== 'prep'); }
    ok(!!seen && seen.auto && seen.tip.length > 12 && gone && moved, '3 実演でも紹介（自動で閉じて、戦闘が進む） ' + JSON.stringify(seen && { name: seen.name, auto: seen.auto }));
    await p.click('#opdVeil').catch(() => {});   // 実演を飛ばして練習へ
    let t = null; for (let i = 0; i < 80 && !t; i++) { await sleep(p, 150); const x = await intro(p); if (x.on && /ネズミ|ラット/.test(x.name)) t = x; }
    ok(!!t && !t.auto && t.tip.length > 12, '4 チュートリアルでも紹介 ' + JSON.stringify(t && { name: t.name, tip: t.tip }));
    await sleep(p, 300); await p.click('#foeIntro');
    let first = ''; for (let i = 0; i < 40 && !first; i++) { await sleep(p, 150); first = await p.evaluate(() => (document.getElementById('coach').hidden ? '' : document.getElementById('coTitle').textContent)); }
    ok(!!first, '4 閉じると練習の最初の文へ：' + first);
    ok(!errs.length, '6 ページのエラーなし（実演・練習） ' + errs.join('/'));
    await ctx.close(); }
  // 5 英語・320px
  { process.env.RB_LANG = 'en'; const url = testPage({ foeIntro: true, name: 'v51065-en.html' }); delete process.env.RB_LANG;
    const ctx = await b.newContext({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-lang', 'en'); } catch (e) { /* */ } }, TIPS);
    await p.goto(url); await sleep(p, 300); await p.click('#cover'); await sleep(p, 300);
    await toBattle(p); await sleep(p, 300);
    const a = await intro(p), jp = (a.txt.match(/[ぁ-んァ-ヶ一-龠]+/g) || []);
    ok(a.on && !jp.length && /TIP/.test(a.tip), '5 英語版の紹介に日本語が残らない ' + (jp.join(',') || a.tip.slice(0, 60)));
    await p.click('#foeIntro'); await sleep(p, 1300);
    ok(await p.evaluate(() => /Begin/.test(document.getElementById('startLbl').textContent)), '5 320px のボタンは短く（英語：Begin） ' + await p.evaluate(() => document.getElementById('startLbl').textContent));
    ok(!errs.length, '6 ページのエラーなし（英語） ' + errs.join('/'));
    await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
