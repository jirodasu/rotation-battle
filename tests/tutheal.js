// チュートリアルを最後まで（v5.10.36：光っているボタンだけを押す）。回復列で休む帯が出たら撮る
const { launch, indexURL, tutWalk } = require('./_env');
(async () => {
  const b = await launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(indexURL); await p.waitForTimeout(400);
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#beginTut'); await p.waitForTimeout(1300);
  const seen = await tutWalk(p, 'end', async (pg, st) => { if (st.text === 'いちばん下の列では、HPが戻る') { await pg.waitForTimeout(300); await pg.screenshot({ path: '/home/claude/qa/tut-heal.png' }).catch(() => {}); } });
  console.log('steps:', seen.map((x) => x.text).join(' > '));
  console.log('result:', await p.evaluate(() => document.getElementById('rTitle').textContent), 'errors', JSON.stringify(errs));
  await b.close();
})();
