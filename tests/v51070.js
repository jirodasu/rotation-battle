// v5.10.70：報酬4択の縦リスト（指示書 2026-12-20）
//  1 320・375・390：4行とも同じ高さ（固定）。名前・効果1行・右端の数字が切れない。横はみ出し0px
//  2 数字の右端が4行でそろう（ばらつき2px以内）。新規・重ねの印が数字の下に1つ
//  3 報酬の行に金・赤の強調がない（数字・効果・印の文字色が金や赤でない）
//  4 説明（長押しの吹き出し）を開いても、行の位置・大きさは0pxも動かない
//  5 1回のタップで報酬が1回だけ入る（続けて押しても2回入らない）。報酬の中身（4択の種類・効果の文）は前と同じ
//  6 英語のときは、これまでの札のまま（辞書の照合があるため）。ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const toReward = async (p) => {
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(800);
  for (let i = 0; i < 8 && !(await p.evaluate(() => window.__rb.phase === 'prep' || window.__rb.phase === 'choose')); i++) { await p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); if (c) c.click(); const g = document.getElementById('rvGo'); if (g && g.getBoundingClientRect().width) g.click(); }); await p.waitForTimeout(800); }
  await p.evaluate(() => window.__rb.expReward([])); await p.waitForTimeout(1300);
};
const ROWS = () => [...document.querySelectorAll('#rvCards .rv-card.rw')].map((c) => { const r = c.getBoundingClientRect(), q = (s) => c.querySelector(s), cut = (e) => (e ? e.scrollWidth - e.clientWidth : 0);
  const gold = (e) => { if (!e) return false; const m = getComputedStyle(e).color.match(/\d+/g).map(Number); return (m[0] > 150 && m[1] > 110 && m[2] < 90) || (m[0] > 150 && m[1] < 90 && m[2] < 90); };
  return { x: r.x, y: r.y, w: r.width, h: r.height, numR: q('.rw-num').getBoundingClientRect().right, num: q('.rw-num').textContent, mk: (q('.rw-mk') || {}).textContent || '', cut: cut(q('.rv-txt b')) + cut(q('.rw-line')) + cut(q('.rw-num')), hot: [q('.rw-num'), q('.rw-line'), q('.rw-mk')].some(gold) }; });
(async () => {
  const b = await launch();
  for (const [W, H] of [[320, 568], [375, 667], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ name: 't51070.html' })); await p.waitForTimeout(400); await toReward(p);
    const rows = await p.evaluate(ROWS), sw = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const hs = rows.map((r) => Math.round(r.h)), nr = rows.map((r) => r.numR);
    ok(rows.length === 4 && hs.every((h) => h === hs[0]) && rows.every((r) => r.cut <= 0) && sw <= 0, W + ' 1 4行とも高さ ' + hs[0] + 'px・切れなし・横はみ出し ' + sw + 'px ' + JSON.stringify(rows.map((r) => [Math.round(r.h), r.cut])));
    ok(Math.max(...nr) - Math.min(...nr) <= 2 && rows.every((r) => /^(新規|重ね)$/.test(r.mk)), W + ' 2 数字の右端がそろう（' + nr.map(Math.round).join('/') + '）・印は1つ ' + JSON.stringify(rows.map((r) => r.num + ' ' + r.mk)));
    ok(rows.every((r) => !r.hot), W + ' 3 報酬の行の数字・効果・印に金・赤を使わない');
    // 長押しで説明を出す
    const before = JSON.stringify(rows.map((r) => [r.x, r.y, r.w, r.h]));
    const box = await p.evaluate(() => { const r = document.querySelector('#rvCards .rv-card.rw[data-i="1"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await p.mouse.move(box.x, box.y); await p.mouse.down(); await p.waitForTimeout(700);
    await p.mouse.up(); await p.waitForTimeout(300);   // 押している間は押した手応え（:active で2px沈む）があるので、指を離して吹き出しが出ている間に測る
    const bub = await p.evaluate(() => { const d = document.getElementById('rvDetail'); return !!d && !d.hidden && d.getBoundingClientRect().height > 0; });
    const after = JSON.stringify((await p.evaluate(ROWS)).map((r) => [r.x, r.y, r.w, r.h]));
    ok(bub && before === after, W + ' 4 説明（長押し）を開いても行は動かない（吹き出し ' + bub + '）');
    if (W === 390) {
      // 二重タップ：手当てを2回続けて押しても1回だけ
      const t0 = await p.evaluate(() => +window.__rb.run.tend || 0);
      const i = await p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card.rw')].findIndex((c) => /鍛錬/.test(c.textContent)));
      await p.evaluate((i) => { const c = document.querySelector('#rvCards .rv-card[data-i="' + i + '"]'); c.click(); c.click(); }, i); await p.waitForTimeout(800);
      const t1 = await p.evaluate(() => +window.__rb.run.tend || 0);
      ok(i >= 0 && t1 === t0 + 2, '5 続けて2回押しても報酬は1回だけ（大きな鍛錬＝鍛錬2回分。' + t0 + '→' + t1 + '）');
    }
    ok(!errs.length, W + ' 6 ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  // 英語：これまでの札のまま
  { process.env.RB_LANG = 'en'; const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    await p.addInitScript(() => { try { const s = JSON.parse(localStorage.getItem('rb-set') || '{}'); s.lang = 'en'; localStorage.setItem('rb-set', JSON.stringify(s)); } catch (e) {} });
    await p.goto(testPage({ name: 't51070e.html' })); await p.waitForTimeout(400); await toReward(p);
    const r = await p.evaluate(() => ({ rw: document.querySelectorAll('#rvCards .rv-card.rw').length, all: document.querySelectorAll('#rvCards .rv-card').length, lang: document.documentElement.lang }));
    ok(r.lang !== 'en' || (r.rw === 0 && r.all >= 4), '6 英語のときはこれまでの札（' + JSON.stringify(r) + '）');
    await ctx.close(); }
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
