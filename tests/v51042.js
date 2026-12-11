// v5.10.42：バグ探しで見つけた画面の崩れ
// 合格の基準（測る前に決めたもの）：
//  1. 仲間の詳細：数字の段（素早さ・攻撃・攻撃補助・防御補助・休んで回復）が、名前のすぐ下で、詳細の見えている範囲に全部入る（390×844・375×667・320×568、日本語と英語の 375）。
//     数字の下の名前どうしが重ならない
//  2. 詳細の中を送れるときは、下の端をぼかす印（more）が付き、いちばん下まで送ると外れる
//  3. 選ぶ場面の吹き出し（回せば倒れずにすむ など）は、回す・回さないを押したら閉じる
//  4. ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"trinity":1,"bench":1,"combo":1,"hmIntro":1}';
async function prep(b, w, h, name) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
  await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); } catch (e) { /* */ } }, TIPS);
  await p.goto(testPage({ name })); await p.waitForTimeout(400); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(1000);
  await p.evaluate(() => { document.getElementById('runv').hidden = true; window.__rb.toPrepForTest(); }); await p.waitForTimeout(600);
  return { ctx, p };
}
const measure = (p) => p.evaluate(() => {
  const pk = document.getElementById('peek'), g = pk.querySelector('.pk-grid'), hd = pk.querySelector('.pk-head'); if (pk.hidden || !g) return null;
  const pr = pk.getBoundingClientRect(), gr = g.getBoundingClientRect(), hr = hd.getBoundingClientRect();
  const sm = [...g.querySelectorAll('.st small')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
  let lap = 0; for (let i = 0; i + 1 < sm.length; i++) if (sm[i].right > sm[i + 1].left + 1 && Math.abs(sm[i].top - sm[i + 1].top) < 4) lap++;
  return { inside: gr.bottom <= pr.bottom - 2 && gr.top >= pr.top, under: gr.top >= hr.bottom - 1 && gr.top - hr.bottom < 12, lap, more: pk.classList.contains('more'), sh: pk.scrollHeight, ch: pk.clientHeight };
});
(async () => {
  const b = await launch();
  for (const [w, h, en] of [[390, 844], [375, 667], [320, 568], [375, 667, 1]]) {
    if (en) process.env.RB_LANG = 'en'; else delete process.env.RB_LANG;
    const { ctx, p } = await prep(b, w, h, 'v51042-' + w + (en ? 'en' : '') + '.html');
    await p.evaluate(() => { const s = [...document.querySelectorAll('#board .slot')].find((x) => x.querySelector('img,svg')); if (s) s.click(); }); await p.waitForTimeout(500);
    const m = await measure(p);
    ok(m && m.inside && m.under && m.lap === 0, '1 ' + w + 'x' + h + (en ? ' 英語' : '') + ' 数字の段が名前の下で全部見える ' + JSON.stringify(m));
    if (m && m.sh > m.ch + 4) {
      ok(m.more, '2 ' + w + ' 続きがあるときは下の端をぼかす');
      await p.evaluate(() => { const pk = document.getElementById('peek'); pk.scrollTop = pk.scrollHeight; }); await p.waitForTimeout(200);
      const m2 = await measure(p); ok(m2 && !m2.more, '2 ' + w + ' いちばん下まで送るとぼかしが外れる');
    }
    ok(p.__errs.length === 0, '4 ' + w + ' ページのエラーなし ' + p.__errs.join(' / '));
    await ctx.close();
  }
  delete process.env.RB_LANG;
  // 3：吹き出しを出してから押すと閉じる
  { const { ctx, p } = await prep(b, 390, 844, 'v51042-bub.html');
    await p.click('#btnStart'); for (let i = 0; i < 80; i++) { if (await p.evaluate(() => window.__rb.phase === 'choose')) break; await p.waitForTimeout(100); }
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 'saveHint'; d.className = 'rb-bubble on'; d.textContent = 'テスト'; document.body.appendChild(d); });
    await p.evaluate(() => document.getElementById('btnStay').click()); await p.waitForTimeout(500);
    const on = await p.evaluate(() => { const d = document.getElementById('saveHint'); return !!d && !d.hidden && d.classList.contains('on'); });
    ok(!on, '3 押したら選ぶ場面の吹き出しは閉じる');
    ok(p.__errs.length === 0, '4 ページのエラーなし（吹き出し） ' + p.__errs.join(' / '));
    await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
