// v5.10.98 深さ1を易しく：地点3の主「一つ目の巨人」の威力だけ下げる
// 合格の基準：
//  1 深さ1の地点3：「ぶちかまし」19・「大槌」11（最大HP20の魔女が満タンから一撃で倒れない）。深さ2〜4は 20・12（v5.11.1 から、これは前の版で始めた遠征の続き＝地図の cu:1 の数値。新しい遠征は v5111 で確かめる）
//  2 主のHPと、深さ1のほかの地点の威力は前のまま（EXP.dmg どおり）
//  3 自動対戦の道具（tools/expsim.mjs）の敵も、ゲームと同じ数値
const { launch, testPage } = require('./_env'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const S = await import('file://' + path.join(__dirname, '..', 'tools', 'expsim.mjs'));
  const b = await launch(), errs = [], c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); window.__rbPhaseFree = true; });
  await p.goto(testPage({ name: 't51098.html' })); await p.waitForTimeout(500); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(600);
  const foe = async (d, st) => { await p.evaluate(([d, st]) => { const R = window.__rb; R.run.depth = d; let cur = 'start'; const path = []; for (let i = 1; i < st; i++) { cur = R.ROUTE.nodes[cur].next[0]; path.push(cur); } R.run.path = path; R.run.node = st - 1; R.ROUTE.nodes[cur].next.forEach((x) => { if (R.run.map[x]) R.run.map[x] = Object.assign({}, R.run.map[x], { variant: null, cu: 1 }); }); R.run.choices = R.routeChoices(); R.expEnterT(R.run.choices.find((c) => c.type === 'battle' && !c.elite)); }, [d, st]); await p.waitForTimeout(500);
    return p.evaluate(() => { const E = window.__rb.enemy; return { name: E.name, hp: E.hp, foe: window.__rb.run.node, a: E.pattern.filter((x) => x.dmg).map((x) => x.name + x.dmg).join('・') }; }); };
  const hp = {};
  for (const d of [1, 2, 3, 4, 5]) {
    const g = await foe(d, 3), q = S.enemyAt(3, null, Object.assign({}, S.EXP, { depth: d, stepMul: null }), null, 0), qa = q.pattern.filter((x) => x.dmg).map((x) => x.name + x.dmg).join('・'); hp[d] = g.hp;
    ok(/一つ目の巨人/.test(g.name) && g.a === qa && g.hp === q.hp, '3 深さ' + d + ' 地点3はゲームと道具で同じ：' + g.name + ' HP' + g.hp + '/' + q.hp + ' ' + g.a + ' ／ ' + qa);
    if (d < 5) ok(g.a.includes(d === 1 ? 'ぶちかまし19' : 'ぶちかまし20') && g.a.includes(d === 1 ? '大槌11' : '大槌12'), '1 深さ' + d + ' の威力 ' + g.a);
  }
  ok(hp[1] === hp[2] && hp[1] === hp[3], '2 主のHPは同じ ' + hp[1]);
  for (const st of [6, 10]) { const g1 = await foe(1, st), g2 = await foe(2, st); ok(g1.a === g2.a && g1.hp === g2.hp, '2 地点' + st + 'は深さ1と2で同じ威力 ' + g1.name + ' ' + g1.a); }
  ok(!errs.length, 'ページのエラーなし ' + errs.slice(0, 3).join(' / '));
  await b.close(); console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
