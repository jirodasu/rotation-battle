// v5.10.7 三位一体をなくす（敵は毎回1体。2026-11-30 承認）
//  1 地図：どの深さでも三位一体は出ない。地点5の戦闘は亜種なし（深さ2でも）
//  2 図鑑：三位一体の3体は、会ったことがある人にだけ出る（会っていない人は一覧にも数にも入らない）
//  3 実績：「三位一体を討つ」は一覧にない
const { launch, testPage } = require('./_env'); const path = require('path'); const fs = require('fs');
let ng = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) ng++; };
const URL = testPage();
(async () => {
  const b = await launch();
  const page = async (meta) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript((m) => { try { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-exp', JSON.stringify(m)); } catch (e) { /* */ } }, meta);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(URL); await p.waitForTimeout(400); await p.click('#press').catch(() => {}); await p.waitForTimeout(1200);
    return { p, errs, ctx };
  };
  { // 1
    const { p, errs, ctx } = await page({ runs: 1, zk: { seen: { rat: 1 }, kill: {}, talk: {} } });
    await p.click('#begin'); await p.waitForTimeout(800);
    ok(await p.evaluate(() => !!window.__rb.run), '1 遠征が始まる');
    const r = await p.evaluate(() => { const R = window.__rb, ids = Object.keys(R.ROUTE.nodes), out = { tri: 0, calm: 0, calmVar: 0 };
      for (const d of [1, 2, 3, 4]) for (let k = 0; k < 6; k++) { R.run.depth = d; const m = R.expFill();
        ids.forEach((id) => { if (!m[id] || m[id].foe === undefined) return; if (m[id].foe === 'trinity') out.tri++; if (R.ROUTE.nodes[id].step === 5) { out.calm++; if (m[id].variant) out.calmVar++; } }); }
      return out; });
    ok(r.tri === 0, '1 どの深さでも三位一体は出ない ' + JSON.stringify(r));
    ok(r.calm > 0 && r.calmVar === 0, '1 地点5の戦闘は亜種なし（深さ1〜4） ' + JSON.stringify(r));
    ok(!errs.length, '1 エラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  const zk = async (seen) => {
    const { p, errs, ctx } = await page({ runs: 3, clears: 1, ach: { first: 1 }, won: { 'std:1': 1 }, zk: { seen, kill: {}, talk: {} } });
    await p.click('#zukanBtn'); await p.waitForTimeout(300); await p.click('#zkT1'); await p.waitForTimeout(300);
    const r = await p.evaluate(() => ({ n: document.querySelectorAll('#zkGrid .zk-card').length, cnt: document.getElementById('zkCount').textContent, names: [...document.querySelectorAll('#zkGrid .zk-card b')].map((x) => x.textContent) }));
    let detail = null;
    if (seen.statue) { const i = await p.$$eval('#zkGrid .zk-card', (a) => { const c = a.find((x) => /鎮守の像/.test(x.textContent)); return c ? c.dataset.i : null; });
      if (i != null) { await p.click('#zkGrid .zk-card[data-i="' + i + '"]'); await p.waitForTimeout(400); detail = await p.evaluate(() => document.getElementById('zkDetail').innerText); } }
    await ctx.close(); return { r, detail, errs };
  };
  { // 2
    const A = await zk({ rat: 1 });
    ok(A.r.n === 19 && /\/ 19/.test(A.r.cnt), '2 会っていない人にも、各章の敵になった3体が「？？？」で出る（19体。v5.10.85） ' + JSON.stringify(A.r.n) + ' ' + A.r.cnt);
    const B = await zk({ rat: 1, statue: 1, priest: 1, judge: 1 });
    ok(B.r.n === 19 && /\/ 19/.test(B.r.cnt) && B.r.names.includes('鎮守の像'), '2 会ったことがある人：3体が出る（19体） ' + B.r.n + ' ' + B.r.cnt);
    ok(/祈りの間・影の回廊の戦闘/.test(B.detail || ''), '2 鎮守の像の頁は「祈りの間・影の回廊の戦闘」');
    const C = await zk({ rat: 1, priest: 1 });
    ok(C.r.n === 19 && C.r.names.includes('祈り手'), '2 会った1体は名前が出る ' + C.r.n);
    ok(!A.errs.length && !B.errs.length && !C.errs.length, '2 エラーなし ' + A.errs.concat(B.errs, C.errs).join(' / '));
  }
  { // 3
    const src = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8'), xa = src.slice(src.indexOf('const XACH = ['), src.indexOf('];', src.indexOf('const XACH = [')));
    ok(/id: 'first'/.test(xa) && !/id: 'tri'/.test(xa), '3 実績の一覧に「三位一体を討つ」がない');
  }
  await b.close();
  console.log(ng ? '不合格 ' + ng + ' 件' : '全て合格'); process.exit(ng ? 1 : 0);
})();
