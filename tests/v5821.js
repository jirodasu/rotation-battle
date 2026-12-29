// v5.8.21 深さ4・5の枠と、亜種を重ねる割合（2026-11-17 承認：深さ3は35%・深さ4と5は50%・深さ3〜5の敵のHP・技の底上げ deepMul はやめる）
// v6.0.0：深さを選ぶ画面がなくなったので、深さの札・深さ4へ挑むボタンの確認（前の3〜6）は消した。残したのは次の2つ
//  2 底上げなし：同じ地点・同じ敵・同じ亜種なら、深さの番号で HP と技のダメージは変わらない
//  7 QA の depth=4・depth=5 が効く。どれもページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"trinity":1,"bench":1,"combo":1,"hmIntro":1,"lamp":1,"stayed":1,"mid":1}';
async function open(b, meta, w, h, q) {
  const ctx = await b.newContext({ viewport: { width: w || 390, height: h || 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
  await p.addInitScript(([t, m]) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-ending', '1'); if (m && !sessionStorage.getItem('seeded')) { localStorage.setItem('rb-exp', m); sessionStorage.setItem('seeded', '1'); } } catch (e) { /* */ } }, [TIPS, meta ? JSON.stringify(meta) : null]);
  await p.goto(testPage() + (q || '')); await p.waitForTimeout(300); await p.click('#cover').catch(() => {}); await p.waitForTimeout(400);
  return { ctx, p };
}
const W3 = { clears: 3, best: 13, ach: { first: 1, mid: 1 }, won: { 'std:1': 1, 'std:2': 1, 'std:3': 1 } };
const W4 = { clears: 4, best: 13, ach: { first: 1, mid: 1 }, won: { 'std:1': 1, 'std:2': 1, 'std:3': 1, 'std:4': 1 } };
const start = (p, d) => p.evaluate((d) => { document.getElementById('runv').hidden = true; window.__rb.beginExp('std', d); return window.__rb.run.depth; }, d);
(async () => {
  const b = await launch();
  { const { ctx, p } = await open(b, W3);
    // 2 底上げなし（重ねる割合は tests/depth.js の4、深さの進み方は tests/v600.js で確かめる）
    const e = await p.evaluate(() => { const R = window.__rb, o = {}; R.beginExp('std', 1); [2, 3, 4, 5].forEach((d) => { R.run.depth = d; const x = R.expEnemy(7, 'armor', 1); o[d] = [x.hp, x.pattern.filter((a) => a.dmg).map((a) => a.dmg).join(',')].join('/'); }); return o; });
    ok(new Set(Object.values(e)).size === 1, '2 HP と技は、深さの番号では変わらない（地点の倍率だけで決まる） ' + JSON.stringify(e));
    ok(!p.__errs.length, 'エラーなし ' + p.__errs.join(' / ')); await ctx.close(); }
  // 7 QA
  for (const d of [4, 5]) { const { ctx, p } = await open(b, null, 390, 844, '?qa&ch=2&loc=5&depth=' + d); await p.waitForTimeout(600);
    const s = await p.evaluate(() => ({ d: window.__rb.run && window.__rb.run.depth, ph: window.__rb.phase }));
    ok(s.d === d, '7 QA depth=' + d + ' ' + JSON.stringify(s));
    ok(!p.__errs.length, 'エラーなし ' + p.__errs.join(' / ')); await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
