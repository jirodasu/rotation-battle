// v5.10.59 本人の溜め（2026-12-17 承認）
//  1 攻撃列で「回さない」を2回：攻撃列の仲間の駒に溜めの点が2つ。補助列・回復列の仲間には点がない。列の目盛り（.rail .chg）は出ない
//  2 回す（1回目）：入る仲間（補助列）に溜めがないので、「回す」の札の溜めの行は「なし」。溜めた仲間は回復列に下がっても点が残る
//  3 回す（2回目）：溜めた仲間が補助列へ。「回す」の札の溜めの行は「一撃+100%」（溜め2×50%）
//  4 回す（3回目）：溜めた仲間が攻撃列に戻り、溜めを使う。予告の敵HPと実際が一致。記録に「が溜め2を放つ」。駒の点は消える
//  5 一巡りの灯は働かない（第2章でも、3回回して灯の目盛りは0・灯の印なし）
//  v6.2.0（2026-12-30 承認）：サムライ・アーチャー・魔女・神官・僧侶は1つで満タン。待つべき数は、戦士・騎士が2、ほかは1（下の W）
//  6 どれもページのエラーなし
const { launch, testPage } = require('./_env');
let fail = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fail++; };
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, combo: 1, hmIntro: 1, trinity: 1, bench: 1, einfo: 1, gate: 1, lamp: 1, stayed: 1, mid: 1, highhp: 1, doom: 1, rel: 1, entry26: 1 });
async function waitChoose(p) { for (let i = 0; i < 150; i++) { const s = await p.evaluate(() => [window.__rb.phase, !document.getElementById('tip').hidden]); if (s[1]) await p.click('#tipOk'); else if (s[0] === 'choose' || s[0] === 'over') return s[0]; await p.waitForTimeout(100); } return 'timeout'; }
(async () => {
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* なし */ } }, TIPS);
  await p.goto(testPage()); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300);
  await p.evaluate(() => window.__rb.beginExp('std', 1)); await p.waitForTimeout(600);
  await p.evaluate(() => { const R = window.__rb; R.run.node = R.EXP.chiefs[0]; R.run.enemy = R.expEnemy(R.run.node + 1, null, 0); R.run.enemy.hp = R.run.enemy.max = 900; document.getElementById('runv').hidden = true; R.toPrepForTest();
    R.grid.flat().forEach((u) => { if (u) { u.max = 999; u.hp = 999; } }); R.render(); });
  await p.waitForTimeout(300); await p.click('#btnStart'); await waitChoose(p);
  const st = () => p.evaluate(() => { const R = window.__rb, id = (u) => u && u.uid;
    const dots = (u) => { const el = u && document.querySelector('#board .tok[data-id="' + u.uid + '"] .uchg'); return el ? el.querySelectorAll('s').length : 0; };
    const want = (u) => (['warrior', 'knight'].includes(u.job) ? 2 : 1);
    return { full: R.grid.map((row) => row.every((u) => !u || dots(u) === want(u))), rows: R.grid.map((row) => row.map((u) => (u ? dots(u) : null))), front: R.grid[0].map(id), meter: !!document.querySelector('.rail .chg'), rot: (document.querySelector('#ocRot [data-k="chg"] b') || {}).textContent || null, stay: (document.querySelector('#ocStay [data-k="chg"] b') || {}).textContent || null,
      fc: (() => { const s = document.querySelector('#ocRot [data-k="foe"]'); const m = s && /から(\d+)/.exec(s.dataset.say); return m ? +m[1] : null; })(), hp: R.enemy.hp, combo: R.combo, torch: !!document.querySelector('#board .torch') }; });
  // 1
  await p.click('#btnStay'); await waitChoose(p); await p.click('#btnStay'); await waitChoose(p);
  const s1 = await st();
  ok(s1.full[0] && s1.rows[1].concat(s1.rows[2]).filter((x) => x != null).every((x) => x === 0) && !s1.meter, '1 「回さない」2回：攻撃列の駒に点2つ、ほかの列は0・列の目盛りなし ' + JSON.stringify(s1.rows));
  ok(s1.front.length && /^(溜め )?2→3$/.test(s1.stay || ''), '1 「回さない」の札の溜めの行は「2→3」：' + s1.stay);   // v5.10.79：行の左に名前、数字の前に「溜め」（指示書 2026-12-22 項目5）
  const charged = s1.front.filter(Boolean);
  // 2
  ok(s1.rot === 'なし', '2 入る仲間に溜めがないとき、「回す」の札の溜めは「なし」：' + s1.rot);
  await p.click('#btnRotate'); await waitChoose(p);
  const s2 = await st();
  ok(s2.full[2], '2 溜めた仲間は回復列に下がっても点が残る ' + JSON.stringify(s2.rows));
  // 3
  await p.click('#btnRotate'); await waitChoose(p);
  const s3 = await st();
  ok(s3.full[1] && /一撃\+100%/.test(s3.rot || ''), '3 補助列に溜め2の仲間：「回す」の札は一撃+100%：' + s3.rot);
  // 4
  const pre = s3.fc;
  await p.click('#btnRotate'); await waitChoose(p);
  const s4 = await st(); const lg = await p.evaluate(() => window.__rb.log.slice(-40).join('\n'));
  ok(pre != null && pre === s4.hp, '4 予告の敵HPと実際が一致：予告 ' + pre + '・実際 ' + s4.hp);
  ok(/が溜め2を放つ/.test(lg), '4 記録に「が溜め2を放つ」');
  ok(s4.rows[0].filter((x) => x != null).every((x) => x === 0) && JSON.stringify(s4.front.filter(Boolean).sort()) === JSON.stringify(charged.sort()), '4 溜めた仲間が攻撃列に戻り、点は消える ' + JSON.stringify(s4.rows));
  // 5
  ok(s4.combo === 0 && !s4.torch, '5 一巡りの灯は働かない（第2章・3回回して灯の目盛り ' + s4.combo + '・灯の印 ' + s4.torch + '）');
  ok(!errs.length, '6 エラーなし ' + errs.join(' / '));
  await b.close();
  console.log(fail ? '不合格 ' + fail + ' 件' : '全て合格'); process.exit(fail ? 1 : 0);
})();
