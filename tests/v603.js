// v6.0.1：中身が札の高さをわずかに超えるとき、札が上下にゆれ続けない。
// 合格の基準：遠征の札（やり直し）を出して0.9秒待ったあと、14コマのあいだ位置が1通り。縦の5つの大きさと横（844×390）。中身を 0〜640px まで6pxずつ足しても同じ（あふれ始める境目を必ず通る）
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const b = await launch(), errs = [];
  for (const [w, h] of [[844, 390], [320, 568], [375, 667], [390, 844], [430, 932]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage()); await p.waitForTimeout(400); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300);
    await p.evaluate(() => { const R = window.__rb; R.beginExp('std', 1); const o = JSON.stringify({ run: R.run, uidSeq: 99, rseed: 5 }); R.run.ck = o; R.retryShowT(); }); await p.waitForTimeout(900);
    const move = () => p.evaluate(async () => { const e = document.querySelector('#rvCards'), s = new Set(); for (let i = 0; i < 14; i++) { await new Promise((r) => requestAnimationFrame(r)); const r = e.getBoundingClientRect(); s.add(r.top.toFixed(1) + ',' + r.height.toFixed(1)); } return s.size; });
    const bad = []; let n = 0, more = 0;
    // 札を閉じずに中身だけ足して、あふれる量を少しずつ変える
    await p.evaluate(() => { const f = document.createElement('div'); f.id = 'pad'; f.style.cssText = 'flex:none;width:10px'; document.querySelector('#runv .r-card').appendChild(f); });
    for (let d = 0; d <= 640; d += 6) { await p.evaluate((x) => { document.getElementById('pad').style.height = x + 'px'; document.querySelector('#runv .r-card').dispatchEvent(new Event('scroll')); }, d); await p.waitForTimeout(90); const k = await move(); n++; more += await p.evaluate(() => +document.querySelector('#runv .r-card').classList.contains('more')); if (k !== 1) bad.push(d + 'px:' + k + '通り'); }
    ok(n === 107 && more > 0 && !bad.length, w + '×' + h + '：札がゆれ続けない（' + n + '通りの高さ・影が付いたのは ' + more + '） ' + bad.join(' '));
    await c.close();
  }
  ok(!errs.length, 'ページのエラーなし ' + errs.join('/')); await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
