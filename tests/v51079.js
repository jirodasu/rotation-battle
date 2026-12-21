// v5.10.79（指示書 2026-12-22）予告と札
// 合格の基準（測る前に決めたもの）：
//  1 第1章の主・1ターン目「戦闘開始」→2・3ターン目「回さない」（補助列にネムリ＝攻撃補助+7）：毎ターン、予告の敵HPと実際の敵HPが同じ（指示書の実例と同じ条件）
//  2 攻撃列の全員に当たる技で2人が受けるとき、札に2人とも「名前 HP 前→後」の行がある。「ほか1人」「+1」の無名の表示がない。倒れる人の行にだけ「倒」
//  3 「倒」の印と予告の文字は札の中（右の辺で切れない）。横のはみ出し0。2枚の札は同じ大きさ・同じ明るさ
//  4 溜めの行（背の高い画面）：攻撃列の仲間の名前が1人1行
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const tipC = (p) => p.evaluate(() => { if (!document.getElementById('tip').hidden) document.getElementById('tipOk').click(); });
const toChoose = async (p) => { for (let i = 0; i < 120 && !(await p.evaluate(() => window.__rb.phase === 'choose' || window.__rb.phase === 'over')); i++) { await tipC(p); await p.waitForTimeout(150); } await tipC(p); await p.waitForTimeout(200); await tipC(p); };
(async () => {
  const b = await launch();
  { // 1
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ name: 't51079a.html' }) + '?qa&ch=1&loc=3&depth=1&v=none'); await p.waitForTimeout(1500); await tipC(p);
    const set = await p.evaluate(() => { const R = window.__rb, g = R.grid, all = g.flat().filter(Boolean); const w = all.reduce((a, u) => ((u.atkSup || 0) > ((a && a.atkSup) || 0) ? u : a), null); if (!w || !(w.atkSup >= 7)) return null; for (let r = 0; r < 3; r++) for (let c = 0; c < g[r].length; c++) g[r][c] = null; const rest = all.filter((u) => u !== w); g[0][0] = rest[0]; g[0][1] = rest[1]; g[1][0] = w; g[2][0] = rest[2]; R.enemy.hp = R.enemy.max = 400; R.render(); return { sup: w.name + '+' + w.atkSup, front: [rest[0].name, rest[1].name] }; });
    ok(!!set, '1 補助列に攻撃補助のある仲間を置いた ' + JSON.stringify(set));
    const seq = ['start', 'stay', 'stay', 'rot', 'stay']; const got = [];
    for (const a of seq) {
      if (a !== 'start') { await toChoose(p); if (await p.evaluate(() => window.__rb.phase === 'over')) break; }
      const f = await p.evaluate((a) => { const R = window.__rb, g = R.grid; const L = a === 'start' ? R.outlook(g, true, false) : a === 'rot' ? R.outlook(R.previewGrid(), true, true) : R.outlook(g, false, false); return { from: L.T.hp, left: L.left, maybe: L.foeMaybe, who: L.who }; }, a);
      await p.click(a === 'start' ? '#btnStart' : a === 'rot' ? '#btnRotate' : '#btnStay'); await toChoose(p);
      const real = await p.evaluate(() => window.__rb.enemy.hp);
      got.push(a + ' ' + f.from + '→予告' + f.left + '・実際' + real + (f.maybe ? '（運）' : ''));
      ok(f.maybe || f.left === real, '1 ' + a + '：予告の敵HPと実際が同じ ' + f.from + '→' + f.left + ' / 実際 ' + real + ' ' + JSON.stringify(f.who));
    }
    console.log('     ' + got.join(' | '));
    ok(!errs.length, '1 ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  for (const [W, H] of [[320, 568], [375, 667], [390, 844]]) { // 2・3・4
    const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ name: 't51079b.html' }) + '?qa&ch=1&loc=3&depth=1&v=none'); await p.waitForTimeout(1500); await tipC(p);
    await p.click('#btnStart'); await toChoose(p);
    await p.evaluate(() => { const R = window.__rb, E = R.enemy; E.hp = E.max = 400; E.pattern = E.pattern.map(() => ({ name: 'なぎはらい', glyph: '薙', rule: 'all', dmg: 8 })); const g = R.grid, all = g.flat().filter(Boolean); for (let r = 0; r < 3; r++) for (let c = 0; c < g[r].length; c++) g[r][c] = null; g[0][0] = all[0]; g[0][1] = all[1]; g[1][0] = all[2]; g[2][0] = all[3]; all[0].hp = 5; all[1].hp = 12; all[2].hp = 20; R.render(); });
    await p.waitForTimeout(700);
    const m = await p.evaluate(() => { const B = (e) => e.getBoundingClientRect(); const R = window.__rb; const L = R.outlook(R.grid, false, false);
      const card = (id) => { const bt = document.getElementById(id), r = B(bt); const rows = [...bt.querySelectorAll('.oc-r[data-k^="hurt"]:not(.oc-pad)')].map((e) => ({ n: e.querySelector('i').textContent, b: e.querySelector('b').textContent, ko: e.querySelector('b').classList.contains('ko'), iv: getComputedStyle(e.querySelector('i')).display !== 'none' })); const kos = [...bt.querySelectorAll('.oc-r b.ko')].map((e) => { const q = B(e), af = getComputedStyle(e, '::after'); return { right: q.right, w: q.width, sw: e.scrollWidth, cw: e.clientWidth }; }); const cut = [...bt.querySelectorAll('.oc-r b, .oc-r i')].filter((e) => e.scrollWidth > e.clientWidth + 1 || B(e).right > r.right + 0.5).map((e) => e.textContent); const chg = [...bt.querySelectorAll('.oc-chg')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.querySelector('i').textContent + ' ' + e.querySelector('b').textContent); return { w: Math.round(r.width), h: Math.round(r.height), op: getComputedStyle(bt).opacity, bg: getComputedStyle(bt).backgroundColor, rows, cut, chg, anon: /ほか\d人|\+\d(?!\d)/.test(bt.innerText.replace(/HP\s*\d+\s*\+\d+/g, '')) }; };
      return { hurt: L.hurt.map((h) => h.n + (h.ko ? '倒' : '')), stay: card('btnStay'), rot: card('btnRotate'), front: R.grid[0].filter(Boolean).map((u) => u.name), sw: document.documentElement.scrollWidth - innerWidth, tall: matchMedia('(max-height: 700px)').matches ? 0 : 1 }; });
    const S = m.stay, Rt = m.rot;
    ok(S.rows.length === m.hurt.length && m.hurt.length === 2 && S.rows.every((r) => r.n && r.iv && /→/.test(r.b)), W + ' 2 受ける2人とも「名前 HP 前→後」の行 ' + JSON.stringify(S.rows));
    ok(!S.anon && !Rt.anon, W + ' 2 「ほかN人」「+1」の無名の表示なし');
    ok(S.rows.every((r) => r.ko === m.hurt.some((h) => h === r.n + '倒')), W + ' 2 倒れる人の行にだけ「倒」 ' + JSON.stringify(m.hurt));
    ok(!S.cut.length && !Rt.cut.length && m.sw <= 0, W + ' 3 札の文字の切れ0・横はみ出し' + m.sw + ' ' + JSON.stringify(S.cut.concat(Rt.cut)));
    ok(S.w === Rt.w && S.h === Rt.h && S.op === Rt.op, W + ' 3 2枚の札は同じ大きさ・同じ明るさ ' + [S.w, S.h, S.op, Rt.w, Rt.h, Rt.op].join('/'));
    if (m.tall) ok(S.chg.length === m.front.length && m.front.every((n) => S.chg.some((x) => x.startsWith(n + ' 溜め'))), W + ' 4 溜めの行に名前（攻撃列の' + m.front.length + '人分） ' + JSON.stringify(S.chg));
    ok(!errs.length, W + ' ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
