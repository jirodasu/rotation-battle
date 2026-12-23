// v5.10.19 段階的開示（リセット後の深さ1を遊んで見つけた所）。
// 合格の基準（作る前に決めたもの）：
//  1 戦闘の最初のターンの説明の吹き出し（「赤い数字は…」「押したままで、回したあとが見える」など）は、攻撃の数字（#fx .pop）が画面にあるあいだは出ない。
//    数字が消えたあとに出る（3.5秒以内）
//  2 勝ったあとの地図：最初の段は前の出来事（〜を手に入れた）だけが見え、地図・名簿・道の札は出ていない。タップすると地図と札が出て、
//    出来事の行は消える。最初の段の「タップで…」の案内は「タップで道を選ぶ」で、出来事の文に重ならない（320・375・390px幅）
//  4 ヒントの札（わかった）が開いているあいだは、吹き出しが1つも見えない。札を閉じたあとに吹き出しが出る
//  3 初めての地図（目標あり・出来事なし）：最初の段は目標だけで、地図に重ならない（地図は出ていない）。タップすると地図と札が出て、目標は消える
process.env.RB_PHASE_HOLD = '1';
const { launch, testPage, clickDock } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const sleep = (p, ms) => p.waitForTimeout(ms);
const TIPS = '{"stars":1,"gauge":1,"entry":1,"combo":1,"hmIntro":1,"bench":1,"einfo":1,"bind":1,"charge":1,"pierce":1,"stamina":1,"gate":1}';
const shown = (sel) => { const e = document.querySelector(sel); if (!e || e.hidden) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.3) return null; const q = e.getBoundingClientRect(); return q.width > 2 && q.height > 2 ? [q.left, q.top, q.right, q.bottom] : null; };
async function open(b, w, h, meta) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
  await p.addInitScript(([t, m]) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); if (m) localStorage.setItem('rb-exp', m); } catch (e) { /* */ } }, [TIPS, meta || '']);
  await p.goto(testPage({ name: 'v51019.html' })); await sleep(p, 400); await p.click('#cover').catch(() => {}); await sleep(p, 300);
  return { ctx, p };
}
const META = JSON.stringify({ runs: 3, clears: 1, best: 10, won: { 'std:1': 1 } });
(async () => {
  const b = await launch();
  // 1 説明の吹き出し
  { const { ctx, p } = await open(b, 390, 844, META);
    await p.evaluate(() => window.__rb.beginExp('std', 1)); await sleep(p, 400);
    await p.evaluate(() => { const R = window.__rb; R.run.enemy = R.expEnemy(1); document.getElementById('runv').hidden = true; R.toPrepForTest(); }); await sleep(p, 400);
    await clickDock(p, '#btnStart');
    let both = 0, seen = false, popSeen = false;
    for (let i = 0; i < 160; i++) { const s = await p.evaluate(() => { const pop = document.querySelectorAll('#fx .pop').length; return { pop, tip: [...document.querySelectorAll('.rb-bubble')].some((t) => !t.hidden && t.classList.contains('on')) }; });
      if (s.pop) popSeen = true; if (s.tip) seen = true; if (s.pop && s.tip) both++; if (seen && !s.pop && i > 40) break; await sleep(p, 50); }
    ok(!seen && both === 0, '1 説明の吹き出しは自動では出ない（v5.10.87。数字あり ' + popSeen + '・同時に見えた回数 ' + both + '・出た ' + seen + '）');
    ok(!p.__errs.length, '1 エラーなし ' + p.__errs.join('/')); await ctx.close(); }
  // 4 ヒントの札と吹き出し
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
    await p.addInitScript(([m]) => { try { localStorage.setItem('rb-tips', '{"stars":1,"combo":1,"hmIntro":1,"bench":1,"einfo":1,"bind":1,"charge":1,"pierce":1,"stamina":1,"gauge":1,"sup17":1,"swap23":1,"cut21":1,"spd24":1}'); localStorage.setItem('rb-used', '{"rot":1}'); localStorage.setItem('rb-swapdemo', '1');   /* v5.10.36：前の「突入技」のヒントは帯（26）になった。最初の選ぶ場面のヒントは「回すと●を2つ使う」 */ localStorage.setItem('rb-exp', m); } catch (e) { /* */ } }, [META]);
    await p.goto(testPage({ name: 'v51019b.html' })); await sleep(p, 400); await p.click('#cover').catch(() => {}); await sleep(p, 300);
    await p.evaluate(() => window.__rb.beginExp('std', 1)); await sleep(p, 400);
    await p.evaluate(() => { const R = window.__rb; R.run.enemy = R.expEnemy(1, null, 'gate')   /* v5.10.55：遠征に気力のヒントがなくなったので、選ぶ場面のヒントは「ねばつく体」で確かめる */; document.getElementById('runv').hidden = true; R.toPrepForTest(); }); await sleep(p, 400);
    await clickDock(p, '#btnStart');
    let tipSeen = false, both = 0, after = false, closed = false;
    for (let i = 0; i < 160; i++) {
      const s = await p.evaluate(() => ({ tip: !document.getElementById('tip').hidden, bub: [...document.querySelectorAll('.rb-bubble')].some((t) => !t.hidden && t.classList.contains('on')) }));
      if (s.tip) tipSeen = true; if (s.tip && s.bub) both++; if (closed && s.bub) after = true;
      if (s.tip && i > 30 && !closed) { await p.click('#tipOk'); closed = true; }
      if (after) break; await sleep(p, 50);
    }
    ok(tipSeen && both === 0 && !after, '4 ヒントの札が開いているあいだも、閉じたあとも、吹き出しは出ない（v5.10.87。同時 ' + both + ' 回・札 ' + tipSeen + '・閉じたあと ' + after + '）');
    ok(!p.__errs.length, '4 エラーなし ' + p.__errs.join('/')); await ctx.close(); }
  for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
    // 2 勝ったあとの地図
    { const { ctx, p } = await open(b, w, h, META);
      await p.evaluate(() => window.__rb.beginExp('std', 1)); await sleep(p, 400);
      await p.evaluate(() => { const R = window.__rb; R.run.enemy = R.expEnemy(1); document.getElementById('runv').hidden = true; R.toPrepForTest(); }); await sleep(p, 400);
      await clickDock(p, '#btnStart'); for (let i = 0; i < 40 && !(await p.isVisible('#btnRotate')); i++) await sleep(p, 100);
      await p.evaluate(() => window.__rb.finishForTest('win'));
      for (let i = 0; i < 40; i++) { await sleep(p, 300); if (await p.evaluate(() => /勝利/.test(document.getElementById('rvTitle').textContent))) break; }
      await sleep(p, 1500);
      if (await p.$('#rvCards .rv-cta')) { await p.click('#rvCards .rv-cta'); await sleep(p, 500); }   // v5.10.74：勝利まとめ→「報酬を選ぶ」で報酬選択
      for (let i = 0; i < 4 && !(await p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card')].some((c) => getComputedStyle(c).visibility !== 'hidden' && c.offsetParent))); i++) { await p.touchscreen.tap(w / 2, 30); await sleep(p, 500); }
      await p.click('#rvCards .rv-card >> nth=0');
      await sleep(p, 1500);
      const a = await p.evaluate((sh) => { const S = new Function('return ' + sh)(); return { title: document.getElementById('rvTitle').textContent, ev: S('#rvEvents'), evTxt: document.getElementById('rvEvents').textContent.slice(0, 30), track: S('#rvTrack'), roster: S('#rvRoster'), cards: S('#rvCards'), tap: S('#rvTap.on'), tapTxt: (document.getElementById('rvTap') || {}).textContent }; }, shown.toString());
      const hit = (x, y) => x && y && Math.min(x[2], y[2]) - Math.max(x[0], y[0]) > 1 && Math.min(x[3], y[3]) - Math.max(x[1], y[1]) > 1;
      ok(/どちら|章の主/.test(a.title) && a.ev && !a.track && !a.roster && !a.cards, `2 ${w}px 地図の最初の段は出来事だけ「${a.evTxt}」 地図${!!a.track} 名簿${!!a.roster} 札${!!a.cards}`);
      ok(a.tap && /道を選ぶ/.test(a.tapTxt) && !hit(a.tap, a.ev), `2 ${w}px 案内「${a.tapTxt}」が出て、出来事の文に重ならない`);
      await p.touchscreen.tap(w / 2, 30); await sleep(p, 700);
      const c = await p.evaluate((sh) => { const S = new Function('return ' + sh)(); return { ev: S('#rvEvents'), track: S('#rvTrack'), cards: S('#rvCards') }; }, shown.toString());
      ok(!c.ev && c.track && c.cards, `2 ${w}px タップで地図と札が出て、出来事の行は消える`);
      await p.screenshot({ path: require('path').join(__dirname, 'out', `v51019-map-${w}.png`) });
      ok(!p.__errs.length, `2 ${w}px エラーなし ` + p.__errs.join('/')); await ctx.close(); }
    // 3 初めての地図（目標）
    { const { ctx, p } = await open(b, w, h, '');
      await p.click('#begin'); await sleep(p, 900);
      const a = await p.evaluate((sh) => { const S = new Function('return ' + sh)(); return { sub: S('#rvSub'), txt: document.getElementById('rvSub').textContent.slice(0, 20), track: S('#rvTrack'), cards: S('#rvCards') }; }, shown.toString());
      ok(a.sub && /目標/.test(a.txt) && !a.track && !a.cards, `3 ${w}px 初めての地図の最初の段は目標だけ「${a.txt}」 地図${!!a.track} 札${!!a.cards}`);
      await p.touchscreen.tap(w / 2, 30); await sleep(p, 700);
      const c = await p.evaluate((sh) => { const S = new Function('return ' + sh)(); return { sub: S('#rvSub'), track: S('#rvTrack'), cards: S('#rvCards') }; }, shown.toString());
      ok(!c.sub && c.track && c.cards, `3 ${w}px タップで地図と札が出て、目標は消える`);
      ok(!p.__errs.length, `3 ${w}px エラーなし ` + p.__errs.join('/')); await ctx.close(); }
  }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
