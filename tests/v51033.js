// v5.10.33 物語の絵を場面に（MiMU のキャラ＋大聖堂の背景）
//  1 冒頭の4枚（v6.0.0：続きの3枚は出さない）：どれも背景の場面（.st-art.sc と .sc-bg）が出て、二〜六のうち人や敵のいる場面には MiMU の絵がある
//  2 四：灯の受け渡しの動きがある（.sc-lp.hand）
//  3 結末の4枚は前の絵（場面にしない）
//  4 文字は前と同じ。場面が文字と重ならない。ページのエラーなし（320×568・390×844）
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const b = await launch();
  for (const [w, h] of [[320, 568], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); localStorage.setItem('rb-swapdemo', '1'); });
    await p.goto(testPage()); await p.waitForTimeout(500); await p.click('#cover').catch(() => {}); await p.waitForTimeout(400);
    await p.evaluate(() => document.getElementById('storyBtn').click()); await p.waitForTimeout(400); await p.click('#slList > *:first-child'); await p.waitForTimeout(500);
    const pages = [];
    for (let i = 0; i < 4; i++) {
      pages.push(await p.evaluate(() => { const a = document.getElementById('stArt'), t = document.getElementById('stTxt'), ra = a.getBoundingClientRect(), rt = t.getBoundingClientRect();
        return { sc: a.classList.contains('sc'), bg: !!a.querySelector('.sc-bg'), mimu: a.querySelectorAll('.sc-ch svg.mimu').length, hand: !!a.querySelector('.sc-lp.hand'), gap: rt.top - ra.bottom, txt: t.textContent.slice(0, 8) }; }));
      if (i < 3) { await p.mouse.click(w / 2, h - 60); await p.waitForTimeout(250); }
    }
    ok(pages.every((x) => x.sc && x.bg), w + ' 1 冒頭の4枚とも背景の場面 ' + JSON.stringify(pages.map((x) => x.sc && x.bg)));
    ok([2, 3].every((i) => pages[i].mimu >= 3), w + ' 1 三・四に MiMU の絵 ' + JSON.stringify(pages.map((x) => x.mimu)));
    ok(pages[3].hand && !pages[2].hand, w + ' 2 四に灯の受け渡し');
    ok(pages[0].txt.startsWith('地の底に') && pages[3].txt.startsWith('灯は、持っている'), w + ' 4 文字は決めた文（v6.2.4 のやさしい文） ' + pages[0].txt + '/' + pages[3].txt);
    ok(pages.every((x) => x.gap >= 0), w + ' 4 場面が文字と重ならない ' + JSON.stringify(pages.map((x) => Math.round(x.gap))));
    // 3 結末
    const end = await p.evaluate(() => { const d = document.getElementById('stGo'); d.click(); return 1; });
    await p.waitForTimeout(400);
    ok(!errs.length, w + ' 4 ページのエラーなし ' + JSON.stringify(errs));
    await ctx.close();
  }
  // 3 結末は前の絵：コードの確認（結末を開くには踏破が要るので、表示の分岐を見る）
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
  ok(/const scH = \(!stEnd \|\| \/\^dvE\/\.test\(pg\.a\)\) && storyScene\(pg\.a\)/.test(src) && !/STORY_SC = \{[^]*?(bottom|ring|names|rise):/.test(src.slice(src.indexOf('const STORY_SC'), src.indexOf('function storyScene'))), '3 結末の「最初の灯」「輪」などは前の絵のまま。場面にするのは仲間が出る3枚（dvE1〜3）だけ（v6.0.0）');
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
