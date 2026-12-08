// v5.10.32 戦闘中の回転：キャラが少しかがんで跳び、弧を描いて次の列に着地する（戦闘準備の回転は前のまま）
//  1 戦闘中の回転：仲間ごとに5つの区切りの動き。かがむ（縦に縮む）→ 跳ぶ（途中で上に浮く）→ 着地でつぶれる。かかる時間は420msのまま
//  2 戦闘準備の回転：前と同じ3つの区切り・620ms
//  3 動きが終わると仲間は自分のマスにいて、transform-origin が戻る。ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const b = await launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__an = []; const o = Element.prototype.animate; Element.prototype.animate = function (kf, op) { try { if (this.classList && this.classList.contains('tok') && Array.isArray(kf)) window.__an.push({ kf: kf.map((k) => k.transform), d: op && op.duration }); } catch (e) { /* */ } return o.apply(this, arguments); }; });
  await p.goto(testPage() + '?qa&ch=1&loc=1&foe=0&v=none'); await p.waitForTimeout(900);
  // 2 戦闘準備
  await p.evaluate(() => { window.__an = []; }); await p.click('#btnPrepRot'); await p.waitForTimeout(800);
  const pr = await p.evaluate(() => window.__an);
  ok(pr.length > 0 && pr.every((a) => a.kf.length === 3 && a.d === 620), '2 戦闘準備の回転は前のまま ' + JSON.stringify(pr.map((a) => [a.kf.length, a.d])));
  const toChoose = async () => { for (let k = 0; k < 150; k++) { await p.waitForTimeout(80); if (await p.evaluate(() => window.__rb.phase === 'choose')) break; } };
  await p.click('#btnStart'); await toChoose();
  // 1 戦闘中
  await p.evaluate(() => { window.__an = []; }); await p.click('#btnRotate'); await p.waitForTimeout(60);
  const bt = await p.evaluate(() => window.__an);
  const num = (s) => (s.match(/-?\d*\.?\d+/g) || []).map(Number);
  const good = bt.length > 0 && bt.every((a) => {
    if (a.kf.length !== 5 || a.d !== 420) return false;
    const t0 = num(a.kf[0]), t1 = num(a.kf[1]), t2 = num(a.kf[2]), t3 = num(a.kf[3]);
    const lift = t2[1] < t0[1] * 0.5 - 10;          // 途中は、まっすぐ進むより10px以上上
    const crouch = t1[4] < 1 && t1[3] > 1;           // かがむ：横に広がり縦に縮む
    const land = t3[4] < 1 && t3[3] > 1;             // 着地：つぶれる
    return lift && crouch && land;
  });
  ok(good, '1 戦闘中の回転はかがむ→跳ぶ→着地・420ms ' + JSON.stringify(bt.map((a) => [a.kf.length, a.d])) + (good ? '' : JSON.stringify(bt[0].kf)));
  await p.waitForTimeout(700);
  // 3
  const end = await p.evaluate(() => [...document.querySelectorAll('#board .tok[data-id]')].map((t) => { const a = t.getBoundingClientRect(), s = t.parentElement.getBoundingClientRect(); return { o: t.style.transformOrigin, an: t.getAnimations().length, inSlot: a.left >= s.left - 2 && a.right <= s.right + 2 && a.top >= s.top - 40 && a.bottom <= s.bottom + 40 }; }));
  ok(end.every((e) => !e.o && !e.an && e.inSlot), '3 動きのあと自分のマス・transform-origin が戻る ' + JSON.stringify(end));
  ok(!errs.length, '3 ページのエラーなし ' + JSON.stringify(errs));
  await b.close(); console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
