// v5.10.75（2026-12-21 承認 2a・3a）
// 合格の基準（測る前に決めたもの）：
//  1 遠征の最後の勝利・負けの結果の画面に、★（.r-stars）と条件（.r-conds）が出ない。「いちばん活躍」は残る（勝ったとき）
//  2 英語の報酬の札：i の印が、右端の「›」（札の右から40pxの帯）に入らない。札の中に収まる。320・390
//  どれもページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const toBattle = async (p, W) => {
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(800);
  for (let i = 0; i < 8 && !(await p.evaluate(() => window.__rb.phase === 'prep' || window.__rb.phase === 'choose')); i++) { await p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card[data-i="0"]'); if (c) c.click(); const g = document.getElementById('rvGo'); if (g && !g.disabled) g.click(); }); await p.mouse.click(W / 2, 150); await p.waitForTimeout(500); }
};
(async () => {
  const b = await launch();
  for (const res of ['win', 'lose']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ name: 't51075.html' })); await p.waitForTimeout(400); await toBattle(p, 390);
    await p.click('#btnStart').catch(() => {}); await p.waitForTimeout(500);
    await p.evaluate((r) => { const R = window.__rb; if (r === 'win') R.run.node = R.EXP.nodes - 1; R.finishForTest(r); }, res); await p.waitForTimeout(1500);
    const s = await p.evaluate(() => ({ res: !document.getElementById('result').hidden, stars: document.querySelectorAll('#rStats .r-stars').length, conds: document.querySelectorAll('#rStats .r-conds').length, mvp: document.querySelectorAll('#rStats .r-mvp').length, t: document.getElementById('rTitle').textContent }));
    ok(s.res && s.stars === 0 && s.conds === 0 && (res === 'lose' || s.mvp === 1), '1 ' + res + '：結果の画面に★・条件なし（' + s.t + '）' + JSON.stringify(s));
    ok(!errs.length, '1 ' + res + ' ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  process.env.RB_LANG = 'en';
  for (const [W, H] of [[320, 568], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ name: 't51075en.html' })); await p.waitForTimeout(400); await toBattle(p, W);
    await p.evaluate(() => { window.__rb.expReward([]); }); await p.waitForTimeout(600);
    const r = await p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card.hd')].map((c) => { const a = c.getBoundingClientRect(), i = c.querySelector('.rv-info').getBoundingClientRect(); return { iR: Math.round(i.right), band: Math.round(a.right - 40), inside: i.left >= a.left && i.right <= a.right && i.top >= a.top && i.bottom <= a.bottom }; }));
    ok(r.length > 0 && r.every((x) => x.iR <= x.band && x.inside), W + ' 2 英語の札：i は「›」の帯に入らず札の中 ' + JSON.stringify(r));
    if (W === 320) await p.screenshot({ path: require('path').join(__dirname, 'out', 'v51075_en_320.png') });
    ok(!errs.length, W + ' 2 ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
