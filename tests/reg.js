const { launch, indexURL, closeTip, clickDock, tutWalk } = require('./_env'); const { introTap } = require('./_env');
(async () => {
  const b = await launch();
  const errs = [];
  // main mode
  {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    p.on('pageerror', e => errs.push('main: ' + e.message));
    await p.goto(indexURL); await p.waitForTimeout(400);
    await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(800); await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(900);
    await introTap(p);
    await p.click('#btnStart');
    let opened = false;
    for (let i = 0; i < 80; i++) {
      await p.waitForTimeout(600);
      if (await p.evaluate(() => !document.getElementById('result').hidden || !document.getElementById('runv').hidden)) break;   // v5.3.3 途中の勝利は報酬の画面へ
      const can = await p.evaluate(() => !document.getElementById('btnRotate').hidden && getComputedStyle(document.getElementById('dock')).visibility !== 'hidden');
      if (can) {
        if (await p.evaluate(() => !document.getElementById('tip').hidden)) { await p.click('#tipOk'); await p.waitForTimeout(200); continue; }   // ヒントが敵の絵に重なることがある（負荷で出る時刻がずれる）。先に閉じる
        if (!opened) { await p.click('#eart'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(200); opened = true; }
        const dis = await p.evaluate(() => document.getElementById('btnRotate').disabled);   // 縛り・気力不足では回せない
        if (await p.evaluate(() => !document.getElementById('tip').hidden)) { await p.click('#tipOk'); await p.waitForTimeout(200); continue; }   // v5.8.17：ヒントのあいだは判断が止まる。先に「わかった」
        await clickDock(p, i % 2 && !dis ? '#btnRotate' : '#btnStay');
      }
    }
    console.log('main:', await p.evaluate(() => document.getElementById('rTitle').textContent));
  }
  // tutorial
  {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    p.on('pageerror', e => errs.push('tut: ' + e.message));
    await p.goto(indexURL); await p.waitForTimeout(400);
    await p.click('#cover'); await p.waitForTimeout(300); await p.click('#beginTut'); await p.waitForTimeout(1300);
    const seenT = await tutWalk(p, 'end');   // v5.10.36：光っているボタンだけを押して最後まで
    const steps = seenT.filter((x) => x.kind === 'coach').length;
    console.log('tut:', await p.evaluate(() => document.getElementById('rTitle').textContent), 'coach steps', steps);
    // チュートリアルを終えたら「本番モードへ」で遠征が始まる
    await p.click('#next'); await p.waitForTimeout(900);
    console.log('afterTut:', await p.evaluate(() => (window.__rb && window.__rb.run ? window.__rb.run.mode : null) || document.getElementById('rvTitle').textContent));
  }
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
