// 空想曲線 vol.23 の仮当て（?uivol23）の見比べ用スクリーンショット（手で流す道具。run-all には入れない）
//   node tests/shots-uiv23.js [出力先] [フラグ...]   例：node tests/shots-uiv23.js /tmp/out '' 1 2
const { launch, testPage } = require('./_env'); const path = require('path'); const fs = require('fs');
const OUTD = process.argv[2] || path.join(__dirname, 'out', 'uiv23'); fs.mkdirSync(OUTD, { recursive: true });
const FLAGS = process.argv.length > 3 ? process.argv.slice(3) : ['', '1', '2'];
const WIDTHS = [[320, 640], [375, 812], [390, 844]];
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"combo":1,"hmIntro":1}';
(async () => {
  const b = await launch(); const base = testPage();
  for (const fl of FLAGS) for (const [w, h] of WIDTHS) {
    const q = fl === '' ? '' : '?uivol23=' + fl, tag = (fl === '' ? 'off' : 'v' + fl) + '-' + w;
    // 戦闘（決断の場面）
    { const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', deviceScaleFactor: 2 });
      const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
      await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-firstmap', '1'); } catch (e) { /* */ } }, TIPS);
      await p.goto(base + q); await p.waitForTimeout(400); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300);
      await p.click('#begin').catch(() => {}); await p.waitForTimeout(600);
      await p.evaluate(() => { const R = window.__rb; R.run.enemy = R.expEnemy(1, null, 0); document.getElementById('runv').hidden = true; R.toPrepForTest(); });
      await p.waitForTimeout(300); await p.click('#btnStart');
      for (let k = 0; k < 80; k++) { if (await p.evaluate(() => !document.getElementById('btnRotate').hidden && getComputedStyle(document.getElementById('dock')).visibility !== 'hidden')) break; await p.waitForTimeout(120); }
      await p.waitForTimeout(700);
      await p.screenshot({ path: path.join(OUTD, 'battle-' + tag + '.png') });
      if (errs.length) console.log('ERR', tag, errs);
      await ctx.close(); }
    // 会話（深さ1）
    { const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', deviceScaleFactor: 2 });
      await ctx.addInitScript(() => { try { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-exp', JSON.stringify({ runs: 3, clears: 1, ach: { first: 1 }, won: { 'std:1': 1 }, zk: { seen: {}, kill: {}, talk: { 1: 1 } } })); } catch (e) { /* */ } });
      const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
      await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + q); await p.waitForTimeout(400); await p.click('#press').catch(() => {}); await p.waitForTimeout(1200);
      await p.click('#storyBtn'); await p.waitForTimeout(300); await p.click('#slList .sl-item[data-k="1"]'); await p.waitForTimeout(700);
      await p.screenshot({ path: path.join(OUTD, 'talk-l-' + tag + '.png') });
      await p.mouse.click(w / 2, h / 2); await p.waitForTimeout(600);
      await p.screenshot({ path: path.join(OUTD, 'talk-r-' + tag + '.png') });
      if (errs.length) console.log('ERR', tag, errs);
      await ctx.close(); }
    console.log('撮影', tag);
  }
  await b.close();
})();
