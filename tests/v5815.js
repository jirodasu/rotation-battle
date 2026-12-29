// v5.8.15 結果の画面：次の挑戦のボタンと、勲章の使い道（表示だけ。ルール・セーブの形は変えない）
// 合格の基準（測る前に決めたもの）：
//  （v6.0.0：深さを選ばなくなり、勲章の使い道もなくしたので書き直した）
//  1 踏破：大きい札は「もう一度、環廊へ」。押すと同じ隊で、深さ1から始まる
//  3 深さ2を越えて終わると「開いた：速攻の隊」。次に開くものは重ねて出さない
//  4 何も開かない回は「次に開く」を出す。隊が選べる人には隊の名前を添える
//  5 勲章の枚数は出さない
//  6 320×568・390×844 で、札と下の2つのボタンが画面の中に収まる。どれもページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"trinity":1,"bench":1,"combo":1,"hmIntro":1}';
async function open(b, meta, w, h) {
  const ctx = await b.newContext({ viewport: { width: w || 390, height: h || 844 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(([t, m]) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-ending', '1'); if (m && !sessionStorage.getItem('seeded')) { localStorage.setItem('rb-exp', m); sessionStorage.setItem('seeded', '1'); } } catch (e) { /* */ } }, [TIPS, meta ? JSON.stringify(meta) : null]);
  await p.goto(testPage()); await p.waitForTimeout(300); await p.click('#cover').catch(() => {}); await p.waitForTimeout(400); await p.click('#begin'); await p.waitForTimeout(600);
  return { ctx, p, errs };
}
const end = (p, sq, d, clear, node) => p.evaluate(([sq, d, clear, node]) => { const R = window.__rb; if (sq) { document.getElementById('runv').hidden = true; R.beginExp(sq, d); } if (node != null) R.run.node = node; R.expEnd(clear, []); }, [sq, d, clear, node]);
const view = (p) => p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card'); return { t: c.querySelector('b').textContent, d: c.querySelector('.rv-d').textContent, ev: document.getElementById('rvEvents').innerText.replace(/\s+/g, ' '), n: document.querySelectorAll('#rvCards .rv-card').length }; });
const go = async (p) => { await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.waitForTimeout(700); return p.evaluate(() => [window.__rb.run.sq, window.__rb.run.depth]); };
(async () => {
  const b = await launch();
  { const { ctx, p, errs } = await open(b, null);
    await end(p, null, 0, true); const v = await view(p);
    ok(v.n === 1 && v.t === 'もう一度、環廊へ' && /踏破 1回/.test(v.d) && !/次に開く/.test(v.d), '1 初めての踏破：「' + v.t + '」' + v.d);
    ok(!/勲章/.test(v.ev), '5 勲章は出ない：' + v.ev);
    const s = await go(p); ok(s[0] === 'std' && s[1] === 1, '1 押すと同じ隊・深さ1から ' + s);
    ok(!errs.length, '1 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  { const { ctx, p, errs } = await open(b, null);
    await end(p, null, 0, false, 9); const v = await view(p);
    ok(/開いた：速攻の隊/.test(v.ev) && !/次に開く/.test(v.d), '3 深さ2を越えて負け：「開いた：速攻の隊」。次に開くものは重ねない ' + v.ev + '｜' + v.d);
    ok(!errs.length, '3 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  { const { ctx, p, errs } = await open(b, null);
    await end(p, null, 0, false, 5); await p.evaluate(() => { document.getElementById('runv').hidden = true; window.__rb.beginExp('std', 1); window.__rb.run.node = 4; window.__rb.expEnd(false, []); }); const v = await view(p);
    ok(/次に開く：深さ2を越えると新しい隊/.test(v.d) && /標準|新しい4人/.test(v.d), '4 何も開かない回は、次に開くものを出す ' + v.d);
    ok(!errs.length, '4 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  { const { ctx, p, errs } = await open(b, { runs: 2, clears: 2, best: 20, ach: { first: 1, mid: 1, d3: 1, d4: 1, nofall: 1 }, deep: { std: 5, fast: 5 } });
    await end(p, 'fast', 1, true); const v = await view(p);
    ok(v.t === 'もう一度、環廊へ' && /　速攻$/.test(v.d), '4 隊が選べる人には、いまの隊の名前を添える ' + v.d);
    const s = await go(p); ok(s[0] === 'fast' && s[1] === 1, '4 押すと同じ速攻 ' + s);
    ok(!errs.length, '4 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  for (const [w, h] of [[320, 568], [390, 844]]) {
    const { ctx, p, errs } = await open(b, null, w, h);
    await end(p, null, 0, true); await p.waitForTimeout(300);
    const r = await p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card, .rv-skip, .rv-aux')].map((e) => { const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.right), Math.round(q.bottom)]; }).concat([[innerWidth, innerHeight]]));
    const vp = r.pop();
    ok(r.length === 3 && r.every((x) => x[0] >= 0 && x[1] <= vp[0] && x[2] <= vp[1]), '6 ' + w + '×' + h + '：札とボタンが画面の中 ' + JSON.stringify(r));
    ok(!errs.length, '6 エラーなし ' + errs.join(' / ')); await ctx.close();
  }
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
