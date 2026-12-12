// v5.10.46：2人バディの試作を取り除いた（2026-12-12 Jiro さんの判断：踏破率の高い2人しか選ばれない／回す意味が「倒れないため」だけになる）
// 合格の基準（測る前に決めたもの）：
//  1. URL に ?buddy を付けても、遠征はいつもどおり4人・2列で始まり、2人を選ぶ画面は出ない
//  2. ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { try { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1'); ['rb-swapdemo', 'rb-ending', 'rb-story', 'rb-firstmap'].forEach((k) => localStorage.setItem(k, '1')); } catch (e) { /* */ } });
  await p.goto(testPage({ name: 'v51046.html' }) + '?buddy'); await p.waitForTimeout(500); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300);
  await p.evaluate(() => document.getElementById('begin').click()); await p.waitForTimeout(900);
  const s = await p.evaluate(() => ({ n: window.__rb.run.members.length, buddy: !!window.__rb.run.buddy, cols: window.__rb.cols, pick: [...document.querySelectorAll('#runv h2, #rvTitle')].some((e) => /前に立つ仲間/.test(e.textContent)) }));
  ok(s.n === 4 && !s.buddy && s.cols === 2 && !s.pick, '1 ?buddy を付けても4人・2列で始まり、2人を選ぶ画面は出ない ' + JSON.stringify(s));
  ok(errs.length === 0, '2 ページのエラーなし ' + errs.join(' / '));
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
