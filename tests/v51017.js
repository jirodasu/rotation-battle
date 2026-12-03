// v5.10.17 指示書（2026-12-03）の残件：A1 語の途中の改行／A2 勝利の画面の回復の説明・「タップで次へ」／B1 新しい遠征の確認文。
// 合格の基準（作る前に決めたもの）：
//  A1・B1 320・375・390px幅で、記録リセットの確認文（#rcBody）・新しい遠征の確認文（#ncBody）・「一巡りの灯」の説明（#hmIntro）の各行の
//         行頭が、文節の切れ目（ゲームの jwBounds＝BudouX）か空白のあとにある。語の途中で折れた行が1つもない
//  A2 段階表示ありで勝利の画面を出し、静止したところで：回復の説明（#rvHealNote）が幅100px以上・高さ10px以上の読める行として枠の中に見え、
//     名簿（#rvRoster）に重ならない。倒れた仲間がいる勝利でも同じで、さらに「タップで次へ」（#rvTap）が見えて（不透明度0.5以上）、
//     名簿・回復の説明・最期の言葉の行（#rvEvents）のどれにも重ならない（320・375・390px幅）
process.env.RB_PHASE_HOLD = '1';   // 勝利の画面は段を分けて出す（テスト用の「全部いっぺんに出す」を使わない）
const { launch, testPage, clickDock } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const sleep = (p, ms) => p.waitForTimeout(ms);
const SIZES = [[320, 568], [375, 667], [390, 844]];
const TIPS = '{"stars":1,"gauge":1,"entry":1,"combo":1,"hmIntro":1,"bench":1,"einfo":1,"bind":1,"charge":1,"pierce":1}';
// 要素の中の行頭の字を調べ、文節の切れ目でない所で折れていたら返す
const MIDWORD = (sel) => { const out = [];
  document.querySelectorAll(sel).forEach((el) => {
    const txt = el.textContent, w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let idx = 0, prevB = null, n; const starts = [];
    let blk = null; const blockOf = (nd) => { let e = nd.parentElement; while (e && e !== el && /^inline/.test(getComputedStyle(e).display)) e = e.parentElement; return e; };
    while ((n = w.nextNode())) { const bk = blockOf(n); if (bk !== blk) { blk = bk; prevB = null; }   // 箇条書きの項目などの区切りは折り返しではない
      for (let j = 0; j < n.length; j++) { const r = document.createRange(); r.setStart(n, j); r.setEnd(n, j + 1); const rc = r.getClientRects()[0]; if (rc && rc.width > 0) { if (prevB != null && rc.top >= prevB - 2) starts.push(idx); prevB = rc.bottom; } idx++; } }
    const bd = window.__rbJw(txt);
    starts.forEach((i) => { const c = txt[i], pv = txt[i - 1]; if (/\s/.test(c) || /\s/.test(pv) || /[、。・]/.test(pv) || bd.has(i)) return; /* 句読点・中黒のあとは折ってよい */ out.push(txt.slice(Math.max(0, i - 6), i) + '／' + txt.slice(i, i + 6)); });
  }); return out; };
async function open(b, w, h, tips, init) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
  await p.addInitScript(([t]) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* */ } }, [tips]);
  if (init) await p.addInitScript(init);
  await p.goto(testPage({ name: 'v51017.html' })); await sleep(p, 500);
  return { ctx, p };
}
(async () => {
  const b = await launch();
  for (const [w, h] of SIZES) {
    // A1 記録リセットの確認文
    { const { ctx, p } = await open(b, w, h, TIPS);
      await p.click('#cover').catch(() => {}); await sleep(p, 300);
      await p.click('#setBtn'); await sleep(p, 300); await p.click('#setReset'); await sleep(p, 400);
      const vis = await p.isVisible('#rcBody'), mw = await p.evaluate(MIDWORD, '#rcBody');
      ok(vis && !mw.length, `A1 ${w}px 記録リセットの確認文に語の途中の改行なし ` + mw.join(' '));
      await ctx.close(); }
    // A1 「一巡りの灯」の説明
    { const { ctx, p } = await open(b, w, h, TIPS);
      await p.click('#cover').catch(() => {}); await sleep(p, 300);
      await p.evaluate(() => { document.getElementById('hmIntro').hidden = false; }); await sleep(p, 300);
      const mw = await p.evaluate(MIDWORD, '#hmIntro .hm-story, #hmIntro li');
      ok(!mw.length, `A1 ${w}px 「一巡りの灯」の説明に語の途中の改行なし ` + mw.join(' '));
      await ctx.close(); }
    // B1 新しい遠征の確認文（続きの記録があるときに「遠征へ」）
    { const { ctx, p } = await open(b, w, h, TIPS);
      await p.click('#cover').catch(() => {}); await sleep(p, 300);
      await p.evaluate(() => window.__rb.beginExp('std', 1)); await sleep(p, 500);
      await p.reload(); await sleep(p, 600); await p.click('#cover').catch(() => {}); await sleep(p, 300);
      await p.evaluate(() => document.getElementById('begin').click()); await sleep(p, 400);
      const vis = await p.isVisible('#ncBody'), mw = await p.evaluate(MIDWORD, '#ncBody');
      ok(vis && !mw.length, `B1 ${w}px 新しい遠征の確認文に語の途中の改行なし ` + mw.join(' '));
      await ctx.close(); }
    // A2 勝利の画面（倒れた仲間なし・あり）
    for (const die of [false, true]) {
      const { ctx, p } = await open(b, w, h, TIPS);
      await p.click('#cover').catch(() => {}); await sleep(p, 300);
      await p.evaluate(() => window.__rb.beginExp('std', 1)); await sleep(p, 500);
      await p.evaluate(() => { const R = window.__rb; R.run.enemy = R.expEnemy(2); R.run.node = 1; document.getElementById('runv').hidden = true; R.toPrepForTest(); }); await sleep(p, 500);
      await clickDock(p, '#btnStart'); for (let i = 0; i < 50 && !(await p.isVisible('#btnRotate')); i++) await sleep(p, 100);
      await p.evaluate((d) => { const R = window.__rb; R.grid.forEach((row) => row.forEach((u) => { if (u) u.hp = Math.max(1, Math.round(u.max * 0.5)); })); if (d) { const u = R.grid[0].find((x) => x); u.hp = 0; u.dead = true; } R.render(); }, die);
      await p.evaluate(() => window.__rb.finishForTest('win')); await sleep(p, 4500);
      const r = await p.evaluate(() => { const g = (s) => { const e = document.querySelector(s); if (!e || e.hidden) return null; const q = e.getBoundingClientRect(); return q.width ? { l: q.left, t: q.top, r: q.right, b: q.bottom, op: +getComputedStyle(e).opacity, vis: getComputedStyle(e).visibility } : null; };
        const ev = document.getElementById('rvEvents'), evr = ev && ev.children.length ? g('#rvEvents') : null;
        return { note: g('#rvHealNote'), roster: g('#rvRoster'), tap: g('#rvTap'), events: evr, card: g('#runv .r-card'), txt: (document.getElementById('rvHealNote').textContent || '').slice(0, 30) }; });
      const hit = (a, c) => a && c && Math.min(a.r, c.r) - Math.max(a.l, c.l) > 1 && Math.min(a.b, c.b) - Math.max(a.t, c.t) > 1;
      const tag = `A2 ${w}px ${die ? '倒れた仲間あり' : '倒れた仲間なし'}`;
      const n = r.note;
      ok(n && n.vis === 'visible' && n.op > 0.9 && n.r - n.l >= 100 && n.b - n.t >= 10 && n.t >= r.card.t && n.b <= r.card.b + 1 && !hit(n, r.roster), tag + ' 回復の説明が読める行として見える 「' + r.txt + '」 ' + JSON.stringify(n && [n.l, n.t, n.r, n.b].map(Math.round)));
      const t = r.tap;
      ok(t && t.op >= 0.5 && t.b <= r.card.b + 1 && !hit(t, r.roster) && !hit(t, n) && !hit(t, r.events), tag + ' 「タップで次へ」が見えて、名簿・回復の説明・最期の言葉に重ならない ' + JSON.stringify(t && [t.t, t.b, t.op].map((v) => Math.round(v * 100) / 100)));
      await p.screenshot({ path: require('path').join(__dirname, 'out', `v51017-win-${w}-${die ? 'die' : 'ok'}.png`) });
      ok(!p.__errs.length, tag + ' エラーなし ' + p.__errs.join('/'));
      await ctx.close();
    }
  }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
