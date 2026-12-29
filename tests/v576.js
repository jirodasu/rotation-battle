// v5.7.6 物語の続き（提案C）：冒頭は4枚、残り3枚は第1主を倒して第2章の地図に入るとき
// 合格の基準（測る前に決めたもの）：
//  （v6.0.0 で書き直し：20地点の遠征では、この続き3枚は出さない。下の1〜3は前の版の基準）
//  1. 第2章の地図（地点4）に入ると、まだ見ていなければ「物語の続き」3枚が出る。番号は「五」から、1枚目は「冒険者」を含む、最後のボタンは「貝殻の書庫へ」
//  2. 「貝殻の書庫へ」で閉じると、一巡りの灯の説明（hmIntro）が続けて出る（まだ見ていなければ）。rb-story2 が記録される
//  3. もう一度第2章の地図を開いても、続きは出ない
//  4. 第1章の地図（地点2）では出ない。タイトルの「物語」は、続きを見たあとは7枚。ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"trinity":1,"combo":1,"bench":1}';   // hmIntro は未読
(async () => {
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-order-n', '9'); } catch (e) { /* */ } }, TIPS);
  // 続きは未読から（_env は goto のあと既読にする）
  await p.goto(testPage()); await p.evaluate(() => localStorage.removeItem('rb-story2')); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(900);
  const st = () => p.evaluate(() => ({ open: !document.getElementById('story').hidden, num: document.getElementById('stNum').textContent, text: document.getElementById('stTxt').textContent, n: document.querySelectorAll('#stDots i').length, go: document.getElementById('stGo').hidden ? '' : document.getElementById('stGo').textContent, hm: !!document.getElementById('hmIntro') }));
  // 4：第1章（地点2）の地図
  await p.evaluate(() => { const R = window.__rb; R.run.node = 1; R.run.choices = R.routeChoices(); R.expShowMap([]); }); await p.waitForTimeout(300);
  const c1 = await st();
  ok(!c1.open, '4 第1章（地点2）の地図では続きは出ない');
  // 1：深さ2（地点5）の地図でも、10地点のころの「物語の続き」は出ない（v6.0.0：深さごとの物語に替わった。中身は tests/v601.js）
  await p.evaluate(() => { const R = window.__rb; R.run.node = 4; R.run.choices = R.routeChoices(); R.expShowMap([]); }); await p.waitForTimeout(300);
  ok(!(await st()).open, '1 深さ2の地図で、前の版の「続き」は出ない');
  // 4：タイトルの「物語」は4枚
  await p.evaluate(() => { localStorage.removeItem('rb-exp-save'); }); await p.reload(); await p.waitForTimeout(400);
  if (await p.evaluate(() => document.getElementById('cover').classList.contains('gate'))) { await p.click('#cover'); await p.waitForTimeout(300); }
  await p.click('#storyBtn'); await p.waitForTimeout(200); await p.click('#slList .sl-item[data-k="open"]'); await p.waitForTimeout(200);   // v5.10：物語は一覧（冒頭の物語＋会話）から開く
  const t0 = await st();
  ok(t0.open && t0.n === 4 && t0.num === '一', '4 タイトルの「環廊の物語」は冒頭の4枚 ' + JSON.stringify({ n: t0.n, num: t0.num }));
  ok(!errs.length, '4 ページのエラーなし ' + errs.join(' / '));
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
