// v5.8.16 回復を見届けてから報酬を出す（表示だけ。ルール・セーブの形は変えない）
// v5.10.74（指示書 2026-12-21）：同じ画面の中で段を分ける形から、「勝利まとめ」→「報酬を選ぶ」→「報酬選択」の2枚に変えた。
//   1〜5 を新しい形で確かめる：1枚目に報酬の札はない／待っても・画面をタップしても進まず「報酬を選ぶ」で進む／そのタップで報酬は選ばれない／枠の位置は動かない／動きを減らす設定でも1枚目を出す
// 合格の基準（測る前に決めたもの）：
//  1 戦闘に勝って回復した仲間がいるとき：報酬の画面が出た直後（0.3秒）は、下の報酬の札が見えない（場所は取っている）
//  2 回復の演出が終わったころ（1.6秒）も札は隠れたまま（v5.8.17 からタップ式）。「タップで次へ」が出る。タップすると札が出て、そのあと押して選べる
//  3 待っているあいだに画面をタップすると、札がすぐ出る。そのタップで札が選ばれてしまわない
//  4 札が出ても、上の題・名簿の位置は動かない
//  5 動きを減らす設定では待たずに出る。地図の画面では待たない
//  6 どれもページのエラーなし
process.env.RB_PHASE_HOLD = '1';   // 段階的開示の本来の動きで確かめる
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const tipsOff = () => { try { localStorage.setItem('rb-tips', JSON.stringify({ stars: 1, gauge: 1, bind: 1, bench: 1, charge: 1, pierce: 1, entry: 1, trinity: 1, stamina: 1, combo: 1, hmIntro: 1 })); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* */ } };
const st = (p) => p.evaluate(() => { const c = document.getElementById('rvCards'), s = getComputedStyle(c), card = document.querySelector('#rvCards .rv-card');
  return { vis: s.visibility, map: document.getElementById('runv').classList.contains('is-map'), title: document.getElementById('rvTitle').textContent, h: card ? Math.round(card.getBoundingClientRect().height) : 0, rosterY: Math.round(document.getElementById('rvRoster').getBoundingClientRect().top) }; });
async function toWin(b, rm, w, h) {
  const ctx = await b.newContext({ viewport: { width: w || 393, height: h || 852 }, isMobile: true, hasTouch: true, reducedMotion: rm ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(tipsOff);
  await p.goto(testPage()); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(400);
  await p.click('#begin'); await p.waitForTimeout(700);
  await p.touchscreen.tap(195, 120); await p.waitForTimeout(300);   // v5.8.17：初めての地図は目標の吹き出しのあと、タップで道の札が出る
  const m0 = await st(p);
  await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.waitForTimeout(200); await p.click('#rvGo'); await p.waitForTimeout(1300);
  await p.evaluate(() => { const R = window.__rb; R.enemy.hp = 1; R.run.members.forEach((m) => { m.atk = 99; m.hp = Math.max(1, m.max - 10); }); });
  await p.click('#btnStart');
  for (let i = 0; i < 150; i++) { if (await p.evaluate(() => !document.getElementById('runv').hidden && document.getElementById('rvTitle').textContent === '勝利')) break; await p.waitForTimeout(50); }
  return { ctx, p, errs, m0 };
}
(async () => {
  const b = await launch();
  const cards = (p) => p.evaluate(() => ({ n: document.querySelectorAll('#rvCards .rv-card').length, title: document.getElementById('rvTitle').textContent, cta: !!document.querySelector('#rvCards .rv-cta'), rows: document.querySelectorAll('#rvWin .ws-r').length, top: Math.round(document.querySelector('#runv .r-card').getBoundingClientRect().top), tend: +window.__rb.run.tend || 0, relics: (window.__rb.run.relics || []).length }));
  { const { ctx, p, errs, m0 } = await toWin(b);
    ok(m0.map && m0.vis === 'visible', '5 地図の画面は待たずに出る：' + m0.vis);
    await p.waitForTimeout(300); const a = await cards(p);
    const heal = await p.evaluate(() => [...document.querySelectorAll('#rvWin .ws-g')].filter((e) => !/\+0$/.test(e.textContent)).length);
    ok(a.title === '勝利' && heal > 0 && a.n === 0 && a.cta && a.rows > 0, '1 出た直後は勝利まとめだけ（回復 ' + heal + '人・報酬の札 ' + a.n + '）');
    await p.waitForTimeout(1300); await p.touchscreen.tap(195, 40); await p.waitForTimeout(400); const c0 = await cards(p);
    ok(c0.n === 0 && c0.title === '勝利', '2 待っても・画面をタップしても進まない（「報酬を選ぶ」で進む）：札 ' + c0.n);
    await p.click('#rvCards .rv-cta'); await p.waitForTimeout(500); const c = await cards(p);
    ok(c.n === 4 && c.title === '報酬を1つ選ぶ' && c.tend === a.tend && c.relics === a.relics, '2・3 「報酬を選ぶ」で報酬が4つ出る。そのタップで報酬は選ばれない');
    ok(c.top === a.top, '4 枠の位置は動かない：' + a.top + '→' + c.top);
    await p.click('#rvCards .rv-card[data-i="0"]'); await p.waitForTimeout(600);
    ok(await p.evaluate(() => document.getElementById('runv').hidden || document.getElementById('rvTitle').textContent !== '報酬を1つ選ぶ'), '2 押して選べる');
    ok(!errs.length, '6 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  { const { ctx, p, errs } = await toWin(b, false, 320, 568);
    await p.waitForTimeout(200);
    const box = await p.evaluate(() => { const r = document.querySelector('#rvCards .rv-cta').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.touchscreen.tap(box[0], box[1]); await p.waitForTimeout(150);
    const a = await cards(p);
    ok(a.n === 4 && a.title === '報酬を1つ選ぶ', '3 320×568：「報酬を選ぶ」をタップすると報酬選択へ。報酬は選ばれていない：' + a.title);
    ok(!errs.length, '6 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  { const { ctx, p, errs } = await toWin(b, true);
    await p.waitForTimeout(100); const a = await cards(p);
    ok(a.title === '勝利' && a.rows > 0 && a.cta, '5 動きを減らす設定でも勝利まとめを出す（省かない）');
    ok(!errs.length, '6 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
