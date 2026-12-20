// v5.10.72 起動の直後に、旧デザインの7人（img/bg_tall.webp・bg_wide.webp）が一瞬出ない
// 合格の基準（測る前に決めたもの）：
//  1 表紙（.cover）に当たる CSS の背景に、bg_tall.webp・bg_wide.webp がない（起動直後の背景は暗い色だけ）
//  2 ページの最初の描画の時点（表紙の舞台を置く前）で、表紙の背景の画像が bg_tall・bg_wide ではない
//  3 少し待つと、表紙の背景は bg_title.webp になり、7人の絵（.c-stage .cp）が置かれている（390×844・320×568）
//  ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const b = await launch();
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    // 最初の描画の時点の背景：DOMContentLoaded の前に、表紙ができたらすぐ読む
    await p.addInitScript(() => {
      new MutationObserver((ms, mo) => { const cv = document.getElementById('cover'); if (cv && document.querySelector('.cover .c-inner')) { window.__firstBg = getComputedStyle(cv).backgroundImage; mo.disconnect(); } }).observe(document, { childList: true, subtree: true });
    });
    await p.goto(testPage()); await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const rules = []; for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; } const walk = (list) => { for (const x of list) { if (x.cssRules) walk(x.cssRules); else if (x.selectorText && /\.cover\b/.test(x.selectorText) && /bg_tall|bg_wide/.test(x.cssText)) rules.push(x.selectorText); } }; walk(rs); }
      const cv = document.getElementById('cover');
      return { rules, first: window.__firstBg || '(未取得)', now: getComputedStyle(cv).backgroundImage, cps: document.querySelectorAll('#cStage .cp').length };
    });
    const tag = w + '×' + h;
    ok(r.rules.length === 0, tag + ' 1 表紙の CSS に旧背景がない ' + r.rules.join(','));
    ok(r.first !== '(未取得)' && !/bg_tall|bg_wide/.test(r.first), tag + ' 2 最初の描画の背景 ' + r.first.slice(0, 60));
    ok(/bg_title\.webp/.test(r.now) && r.cps === 7, tag + ' 3 あとで bg_title と7人（' + r.cps + '人）');
    ok(errs.length === 0, tag + ' ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAIL ' + fails : 'PASS'); process.exit(fails ? 1 : 0);
})();
