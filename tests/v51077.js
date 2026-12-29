// v5.10.77（指示書 2026-12-21「予告の不一致」）：決断の札（回す／回さない）の予告と、実際に受けたダメージが一致する
// 合格の基準（測る前に決めたもの）：
//  1 攻撃列が空・敵の技が「攻撃列の全員」・回す：予告の「受ける」は、回して攻撃列に入る仲間とその数。実際と同じ。「無傷」ではない
//  2 攻撃列が空・回さない：補助列の仲間が2倍で受ける予告。実際と同じ
//  3 攻撃列に仲間がいる・回す／回さない：予告と実際が同じ
//  4 2回当たる技（ランダム）で、攻撃列の1人目が1回目で倒れると、2回目は補助列へ2倍で当たる。予告にもその仲間が入る（以前は入らなかった）
//  5 狙いが決まった技（HP最低）が2回当たり、1回目で倒れたら、2回目は同じ列の後ろの列にいない限り当たらない。予告と実際が同じ
//  どれもページのエラーなし
const { launch, testPage, clickDock } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
async function scene(b, o) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(testPage({ name: 't51077.html' })); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(800);
  for (let i = 0; i < 12 && !(await p.evaluate(() => window.__rb.phase === 'prep')); i++) { await p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card[data-i="0"]'); if (c) c.click(); const g = document.getElementById('rvGo'); if (g && !g.disabled) g.click(); }); await p.mouse.click(195, 150); await p.waitForTimeout(500); }
  await p.click('#btnStart'); await p.waitForTimeout(400);
  const tip = () => p.evaluate(() => { if (!document.getElementById('tip').hidden) document.getElementById('tipOk').click(); });
  for (let i = 0; i < 40 && !(await p.evaluate(() => window.__rb.phase === 'choose')); i++) { await tip(); await p.waitForTimeout(250); }
  await tip();
  const pre = await p.evaluate((o) => {
    const R = window.__rb, E = R.enemy, g = R.grid; E.hp = E.max = 500;
    const act = { name: 'テスト技', glyph: '咆', rule: o.rule, dmg: 9, pierce: true }; if (o.hits) act.hits = o.hits;
    E.pattern = [act, act, act, act, act, act, act, act];
    const all = g.flat().filter(Boolean); for (let r = 0; r < 3; r++) for (let c = 0; c < g[r].length; c++) g[r][c] = null;
    o.lay.forEach((row, r) => row.forEach((k, c) => { if (k != null) g[r][c] = all[k]; }));
    if (o.hp) Object.keys(o.hp).forEach((k) => { all[+k].hp = o.hp[k]; });
    R.render();
    const f = R.outlook(o.rot ? R.previewGrid() : g, o.rot, o.rot);
    const btn = document.getElementById(o.rot ? 'ocRot' : 'ocStay').innerText.replace(/\s+/g, ' ');
    return { hurt: f.hurt.map((h) => h.n + ':' + h.d).sort(), ko: f.hurt.filter((h) => h.ko).map((h) => h.n).sort(), safe: !f.o.d && !f.o.maybe, maybe: f.o.maybe, btn };
  }, o);
  const before = await p.evaluate(() => window.__rb.grid.flat().filter(Boolean).map((u) => [u.name, u.hp, u.max]));
  await clickDock(p, o.rot ? '#btnRotate' : '#btnStay'); await p.waitForTimeout(300);   // v6.0.0：説明の札が盤の下（ボタンの上）に出るので、出ていたら閉じてから押す
  for (let i = 0; i < 80 && !(await p.evaluate(() => window.__rb.phase === 'choose' || window.__rb.phase === 'over')); i++) { await tip(); await p.waitForTimeout(200); }
  const after = await p.evaluate(() => window.__rb.grid.flat().filter(Boolean).map((u) => [u.name, u.hp]));
  // 受けたダメージ：回復（回復列で休む・祝福など）を引いた正味ではなく、倒れたか・減ったかで見る
  const real = before.map(([n, h]) => { const a = after.find((x) => x[0] === n); return { n, ko: !a, d: a ? h - a[1] : h }; }).filter((x) => x.ko || x.d > 0);
  await ctx.close();
  return { pre, real: real.map((x) => x.n + (x.ko ? '倒' : ':' + x.d)).sort(), realKo: real.filter((x) => x.ko).map((x) => x.n).sort(), realHit: real.map((x) => x.n).sort(), errs };
}
(async () => {
  const b = await launch();
  const C = [
    ['1 攻撃列が空・全員・回す', { rule: 'all', rot: true, lay: [[null, null], [0, 1], [2, 3]] }],
    ['2 攻撃列が空・全員・回さない', { rule: 'all', rot: false, lay: [[null, null], [0, 1], [2, 3]] }],
    ['3 攻撃列あり・全員・回す', { rule: 'all', rot: true, lay: [[0, 1], [2, null], [3, null]] }],
    ['3 攻撃列あり・全員・回さない', { rule: 'all', rot: false, lay: [[0, 1], [2, null], [3, null]] }],
    ['4 ランダム2回・1人目が倒れて補助列へ', { rule: 'random', hits: 2, rot: false, lay: [[0, null], [null, 1], [2, 3]], hp: { 0: 5 } }],
    ['5 HP最低2回・1人目が倒れたら同じ列の後ろへ', { rule: 'lowhp', hits: 2, rot: false, lay: [[0, null], [null, 1], [2, 3]], hp: { 0: 5 } }]
  ];
  for (const [nm, o] of C) {
    const r = await scene(b, o);
    const hurtN = r.pre.hurt.map((x) => x.split(':')[0]).sort();
    ok(!r.pre.maybe && JSON.stringify(hurtN) === JSON.stringify(r.realHit) && JSON.stringify(r.pre.ko) === JSON.stringify(r.realKo) && (r.realHit.length ? !r.pre.safe : r.pre.safe), nm + '：予告 ' + JSON.stringify(r.pre.hurt) + ' 倒' + JSON.stringify(r.pre.ko) + ' ／ 実際 ' + JSON.stringify(r.real) + ' ／ 札「' + r.pre.btn + '」');
    if (o.rule === 'all' && o.rot && !o.lay[0].some((x) => x != null)) ok(!/無傷/.test(r.pre.btn), nm + '：札に「無傷」と出ない');
    ok(!r.errs.length, nm + '：ページのエラーなし ' + r.errs.join(' / '));
  }
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
