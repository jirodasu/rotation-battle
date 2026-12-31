// v6.4.2　はじめての仕掛け：説明している所を明るく残し、枠で囲んで、札から矢印でつなぐ
//  どの説明でも、枠が1つ以上・矢印が1本・札は枠に重ならない・画面からはみ出さない・題は切れない。英語に日本語が残らない
process.env.RB_PHASE_HOLD = '1';
const fs = require('fs'); const { launch, testPage } = require('./_env');
let fail = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fail++; };
(async () => {
  const b = await launch(), errs = [];
  for (const [W, H, lang] of [[320, 568, 'ja'], [393, 760, 'ja'], [430, 932, 'ja'], [320, 568, 'en']]) {
    const url = testPage({ name: 'v642' + W + lang + '.html' }), f = url.replace('file://', ''); let h = fs.readFileSync(f, 'utf8'); const a = 'const k = tipList(act, seen, used)'; if (!h.includes(a)) { ok(false, 'テストの差しこみ口が無い'); break; }
    h = h.replace(a, 'const k = window.__fk || tipList(act, seen, used)'); if (lang === 'en') h = h.replace('window.__rbLang = "ja"', 'window.__rbLang = "en"'); fs.writeFileSync(f, h);
    const p = await (await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true })).newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { for (const k of ['rb-story', 'rb-story2', 'rb-swapdemo']) localStorage.setItem(k, '1'); }); await p.goto(url); await p.waitForTimeout(500);
    const go = async (foe, turns) => { await p.evaluate((x) => { document.getElementById('cover').hidden = true; document.body.classList.remove('is-cover'); const R = __rb; R.beginExp('std', 1); R.run.node = 5; R.run.enemy = R.expEnemy(6, null, x); R.run.members.forEach((m) => { m.hp = m.max; }); document.getElementById('runv').hidden = true; R.toPrepForTest(); document.getElementById('runv').hidden = true; }, foe); await p.waitForTimeout(1300);
      for (let t = 0; t < turns; t++) { await p.evaluate(() => { if (!document.getElementById('tip').hidden) document.getElementById('tipOk').click(); __rb.enemy.hp = __rb.enemy.max = 900; __rb.run.members.forEach((m) => { m.hp = m.max; }); document.getElementById(__rb.phase === 'prep' ? 'btnStart' : 'btnStay').click(); }); await p.waitForTimeout(150);
        for (let i = 0; i < 400; i++) { const s = await p.evaluate(() => { const q = document.getElementById('tutBand'); if (!q.hidden) q.click(); if (!document.getElementById('tip').hidden) document.getElementById('tipOk').click(); return __rb.phase; }); if (s === 'choose' || s === 'over') break; await p.waitForTimeout(50); } } await p.waitForTimeout(700); };
    const bad = []; let n = 0; const see = async (k) => { await p.evaluate((x) => { window.__fk = x; __rb.voT.force(x); window.__fk = ''; }, k); await p.waitForTimeout(950); n++;
      const g = await p.evaluate(() => { const t = document.getElementById('tip'), q = t.getBoundingClientRect(), h = [...document.querySelectorAll('#tipVeil .sp-box')].map((e) => e.getBBox()), T = document.getElementById('tipT'); return { k: t.hidden ? '' : t.dataset.k, n: h.length, line: document.querySelectorAll('#tipVeil .sp-line').length, over: h.filter((r) => r.x < q.right && r.x + r.width > q.left && r.y < q.bottom - 1 && r.y + r.height > q.top + 1).length, out: q.top < 0 || q.bottom > innerHeight || q.left < 0 || q.right > innerWidth, cut: T.scrollWidth > T.clientWidth + 1, txt: t.innerText }; });
      if (k === 'swap23') { if (g.k !== k || g.out) bad.push(k); } else if (g.k !== k || !g.n || g.line !== 1 || g.over || g.out || g.cut) bad.push(k + JSON.stringify(g)); if (lang === 'en' && /[ぁ-んァ-ヶ一-龥]/.test(g.txt)) bad.push(k + ' 日本語 ' + g.txt.match(/.*[ぁ-んァ-ヶ一-龥].*/)[0]); await p.evaluate(() => document.getElementById('tipOk').click()); };
    await go(0, 0); await see('swap23'); await see('inc'); await see('einfo'); await go(0, 1); for (const k of ['dm', 'hold', 'res20', 'spd24', 'doom']) await see(k); await go('sentinel', 2); await see('highhp'); await see('cut21'); await go('shade', 1); await see('stayed'); await go('bat', 0); await see('mid'); await see('pierce'); await go('gate', 1); await see('gate');
    ok(!bad.length, `${W}×${H} ${lang} 説明 ${n} 種：枠・矢印・置き場所 ${bad.join(' / ')}`);
    await see('hold'); ok(await p.evaluate(() => !document.querySelector('#tipVeil svg') || document.getElementById('tip').hidden), `${W} ${lang} 閉じると、枠も消える`); await p.context().close();
  }
  ok(!errs.length, 'エラーなし ' + errs.slice(0, 3).join(' / ')); await b.close(); console.log(fail ? '不合格 ' + fail : '全て合格'); process.exit(fail ? 1 : 0);
})();
