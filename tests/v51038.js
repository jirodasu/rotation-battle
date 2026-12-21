// v5.10.38 修正指示（2026-12-10）の確かめ。合格の基準（測る前に決めたもの）：
//  1. 練習（チュートリアル）の「赤い数字…」の見出しは、タップで次へ進み、続けて「維持」が光る（v5.10.37 では押す所が光らず止まって見えた）
//  2. A3 練習の選ぶ場面でも、敵の絵を押すと敵の詳細が開き、上の列の仲間を押すと仲間の詳細が開く。そのあと「維持」で進める
//  3. A2 地点の帯（地点1〜3）は、盤（仲間の顔・名前・HP）に重ならず、画面の中にある（390×844・375×667・320×568）
//  4. A4 敵の詳細は中身の高さに合わせる（下の空きが40px未満、または中身が画面より長い）
//  5. A6 英語の記録リセットの確認文で「records will」の間に空白がある。括弧の前にも空白がある
const { launch, testPage, tutWalk } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const sleep = (p, ms) => p.waitForTimeout(ms);
(async () => {
  const b = await launch();
  // 1・2 練習
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ bandTap: true, name: 'v51038a.html' })); await sleep(p, 500); await p.click('#cover').catch(() => {}); await sleep(p, 300);
    await p.click('#beginTut'); await sleep(p, 1200);
    await tutWalk(p, '赤い数字が出た仲間が、そのダメージを受ける'); await sleep(p, 400);
    const a = await p.evaluate(() => ({ tap: document.getElementById('coach').classList.contains('tap'), t: document.getElementById('coTitle').textContent }));
    ok(a.tap, '1 「赤い数字…」はタップで進む見出し（▼）：' + JSON.stringify(a));
    await p.mouse.click(10, 300); await sleep(p, 700);
    const c = await p.evaluate(() => { const s = document.getElementById('spot'), st = document.getElementById('btnStay').getBoundingClientRect(), sr = s && !s.hidden ? s.getBoundingClientRect() : null;
      return { t: document.getElementById('coach').hidden ? '' : document.getElementById('coTitle').textContent, tap: document.getElementById('coach').classList.contains('tap'), spotOnStay: !!sr && sr.left <= st.left + 4 && sr.right >= st.right - 4 && sr.top <= st.top + 4 && sr.bottom >= st.bottom - 4 }; });
    ok(c.t === '「回さない」：並びはそのままで、1ターン進む' && !c.tap && c.spotOnStay, '1 次に「「維持」で1ターン進む」が出て、「維持」が光る：' + JSON.stringify(c));
    // 2 敵の詳細・仲間の詳細
    const eb = await p.evaluate(() => { const st = document.getElementById('stage'), r = st.getBoundingClientRect();   // 見出しに隠れていない敵の絵の所
      for (let y = r.bottom - 6; y > r.top; y -= 8) for (let x = r.right - 10; x > r.left; x -= 12) { const h = document.elementFromPoint(x, y); if (h && st.contains(h) && !h.closest('#ticket')) return [x, y]; } return [r.left + r.width * 0.7, r.top + r.height * 0.4]; });
    await p.touchscreen.tap(eb[0], eb[1]); await sleep(p, 500);
    ok(await p.evaluate(() => !document.getElementById('foeSheet').hidden), '2 練習の選ぶ場面で、敵の絵を押すと敵の詳細が開く');
    await p.click('#cardClose').catch(() => {}); await sleep(p, 400);
    const ab = await p.evaluate(() => { const e = document.querySelector('#board .slot[data-r="0"] .tok'); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.touchscreen.tap(ab[0], ab[1]); await sleep(p, 500);
    ok(await p.evaluate(() => !document.getElementById('peek').hidden), '2 上の列の仲間を押すと、仲間の詳細が開く');
    await p.evaluate(() => { const x = document.querySelector('#peek .pk-x'); if (x) x.click(); }); await sleep(p, 300);
    const t0 = await p.evaluate(() => window.__rb.turn);
    await p.click('#btnStay'); await sleep(p, 1500);
    ok(await p.evaluate((t) => window.__rb.turn > t || window.__rb.phase !== 'choose', t0), '2 そのあと「維持」で進む');
    ok(!errs.length, '1・2 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  // 3 地点の帯・4 敵の詳細の高さ
  for (const [w, h] of [[390, 844], [375, 667], [320, 568]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('rb-tips', '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"combo":1,"hmIntro":1,"trinity":1,"bench":1,"einfo":1}'); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-exp', JSON.stringify({ runs: 20, clears: 16, best: 10, won: { 'std:1': 1 } })); } catch (e) { /* */ } });
    await p.goto(testPage({ name: 'v51038-' + w + '.html' })); await sleep(p, 400); await p.click('#cover').catch(() => {}); await sleep(p, 300);
    await p.evaluate(() => window.__rb.beginExp('std', 1)); await sleep(p, 400);
    for (let node = 0; node < 3; node++) {
      for (let i = 0; i < 40 && !(await p.isVisible('#chapter')); i++) { if (await p.isVisible('#rvGo') && /進む/.test(await p.textContent('#rvGo'))) await p.click('#rvGo').catch(() => {}); else await p.click('#rvCards .rv-card:not([disabled]), #rvCards .rv-cta', { timeout: 3000 }).catch(() => {}); await sleep(p, 60); }   // v5.10.74：勝利まとめの「報酬を選ぶ」も押す
      await sleep(p, 300);
      const r = await p.evaluate(() => { const c = document.getElementById('chapter'); if (c.hidden) return null; const q = c.getBoundingClientRect(); const toks = [...document.querySelectorAll('#board .tok')].map((e) => e.getBoundingClientRect()).filter((t) => t.width);
        const hit = (t) => Math.min(q.right, t.right) - Math.max(q.left, t.left) > 1 && Math.min(q.bottom, t.bottom) - Math.max(q.top, t.top) > 1;
        return { over: toks.filter(hit).length, toks: toks.length, inView: q.top >= 0 && q.bottom <= innerHeight, t: c.textContent.slice(0, 20) }; });
      ok(!!r && r.toks > 0 && r.over === 0 && r.inView, `3 ${w}×${h} 地点${node + 1}の帯が仲間（顔・名前・HP）に重ならない ` + JSON.stringify(r));
      if (node < 2) { await sleep(p, 2200); await p.click('#btnStart').catch(() => {}); await sleep(p, 300); await p.evaluate(() => window.__rb.finishForTest('win')); await sleep(p, 1600);
        for (let i = 0; i < 30 && !(await p.isVisible('#runv')); i++) { if (await p.isVisible('#tcLater')) await p.click('#tcLater').catch(() => {}); await sleep(p, 150); } }
    }
    await sleep(p, 2200);
    // 4 敵の詳細
    await p.evaluate(() => { const s = document.getElementById('stage'); s.click(); }); await sleep(p, 500);
    const f = await p.evaluate(() => { const s = document.getElementById('foeSheet'); if (s.hidden) return null; const q = s.getBoundingClientRect(), kids = [...s.children].map((e) => e.getBoundingClientRect().bottom); const last = Math.max(...kids); return { gap: Math.round(q.bottom - last), long: s.scrollHeight > s.clientHeight + 2, h: Math.round(q.height), H: innerHeight }; });
    ok(!!f && (f.gap < 40 || f.long), `4 ${w}×${h} 敵の詳細の下の空きが40px未満 ` + JSON.stringify(f));
    await p.click('#cardClose').catch(() => {}); await sleep(p, 300);
    ok(!errs.length, `3・4 ${w}×${h} エラーなし ` + errs.join(' / ')); await ctx.close();
  }
  // 5 英語の記録リセット
  { process.env.RB_LANG = 'en';
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('rb-exp', JSON.stringify({ runs: 3, clears: 1, best: 3, won: { 'std:1': 1 } })); } catch (e) { /* */ } });
    await p.goto(testPage({ name: 'v51038en.html' })); await sleep(p, 600); await p.click('#cover').catch(() => {}); await sleep(p, 300);
    await p.click('#setBtn').catch(() => {}); await sleep(p, 500);
    await p.evaluate(() => { const bt = [...document.querySelectorAll('#settings button')].find((x) => /^\s*Reset\s*$/.test(x.textContent)) || [...document.querySelectorAll('#settings button')].find((x) => /Reset/.test(x.textContent)); if (bt) bt.click(); }); await sleep(p, 600);
    const txt = await p.evaluate(() => document.getElementById('rcBody').innerText.replace(/\s+/g, ' '));
    ok(/records will be erased/.test(txt) && !/recordswill/.test(txt) && !/progress\(/.test(txt), '5 英語の確認文の語の間に空白がある：' + (txt.match(/following.{0,60}/) || [''])[0]);
    delete process.env.RB_LANG; await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
