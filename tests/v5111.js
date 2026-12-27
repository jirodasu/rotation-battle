// v5.11.1 山の順番を直す：深さ2〜4だけ、地点3の主「一つ目の巨人」を弱く、地点10の主「毒翼の魔王」を少し強く
// 合格の基準（主のHPは、深さ2からの×1.1を含む、実際の戦闘の値）：
//  1 深さ2〜4の巨人：HP118・「ぶちかまし」19・「大槌」11
//  2 深さ2〜4の魔王：HP184・全体の大技17・一人への大技23
//  3 自動対戦の道具（tools/expsim.mjs）の敵も、ゲームと同じ数値（深さ1〜5の主3体）
//  5 前の版で始めた遠征の途中（地図の cu が1.1のまま）では、巨人も魔王も前の数値のまま
//  6 新しい遠征の地図には、主の倍率が入る
//  4 深さ1・5と、地点6の主は前のまま
const { launch, testPage } = require('./_env'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const S = await import('file://' + path.join(__dirname, '..', 'tools', 'expsim.mjs'));
  const b = await launch(), errs = [], c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); window.__rbPhaseFree = true; });
  await p.goto(testPage({ name: 't51098.html' })); await p.waitForTimeout(500); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(600);
  const foe = async (d, st, old) => { await p.evaluate(([d, st, old]) => { const R = window.__rb; R.run.depth = d; let cur = 'start'; const path = []; for (let i = 1; i < st; i++) { cur = R.ROUTE.nodes[cur].next[0]; path.push(cur); } R.run.path = path; R.run.node = st - 1; R.ROUTE.nodes[cur].next.forEach((x) => { if (R.run.map[x]) R.run.map[x] = Object.assign({}, R.run.map[x], { variant: null, cu: old ? 1.1 : R.run.depth < 2 ? undefined : 1.1 * (((R.EXP.stepMul || {})[R.run.depth] || {})[st] || { hp: 1 }).hp }); }); R.run.choices = R.routeChoices(); R.expEnterT(R.run.choices.find((c) => c.type === 'battle' && !c.elite)); }, [d, st, !!old]); await p.waitForTimeout(500);
    return p.evaluate(() => { const E = window.__rb.enemy; return { name: E.name, hp: E.hp, foe: window.__rb.run.node, a: E.pattern.filter((x) => x.dmg).map((x) => x.name + x.dmg).join('・') }; }); };
  const all = {};
  for (const d of [1, 2, 3, 4, 5]) for (const st of [3, 6, 10]) {
    const g = await foe(d, st), q = S.enemyAt(st, null, Object.assign({}, S.EXP, { depth: d }), null, 0), qa = q.pattern.filter((x) => x.dmg).map((x) => x.name + x.dmg).join('・'); all[d + '-' + st] = g;
    const qh = Math.round(q.hp * (d >= 2 ? 1.1 : 1)); ok(g.a === qa && Math.abs(g.hp - qh) <= 1, '3 深さ' + d + ' 地点' + st + 'はゲームと道具で同じ：' + g.name + ' HP' + g.hp + '/' + qh + ' ' + g.a + (g.a === qa ? '' : ' ／ ' + qa));
  }
  for (const d of [2, 3, 4]) {
    const G = all[d + '-3'], M = all[d + '-10'];
    ok(G.hp === 118 && G.a.includes('ぶちかまし19') && G.a.includes('大槌11'), '1 深さ' + d + ' の巨人は弱い HP' + G.hp + ' ' + G.a);
    ok(M.hp === 184 && M.a.includes('17') && M.a.includes('23'), '2 深さ' + d + ' の魔王は少し強い HP' + M.hp + ' ' + M.a);
    ok(all[d + '-6'].hp === 115 && all[d + '-6'].a === all['1-6'].a, '4 深さ' + d + ' の地点6の主は前のまま HP' + all[d + '-6'].hp);
  }
  ok(all['1-3'].hp === 120 && all['1-10'].hp === 152, '4 深さ1の主のHPは前のまま ' + all['1-3'].hp + '・' + all['1-10'].hp);
  ok(all['5-3'].hp === 151 && all['5-3'].a.includes('ぶちかまし21') && all['5-10'].hp === 192 && all['5-10'].a.includes('尾の一撃23'), '4 深さ5の巨人・魔王は前のまま HP' + all['5-3'].hp + ' ' + all['5-3'].a);
  { const G = await foe(3, 3, true), M = await foe(3, 10, true); ok(G.a.includes('ぶちかまし20') && G.a.includes('大槌12') && M.a.includes('尾の一撃21') && M.hp === 167, '5 前の版の遠征の続きは前のまま 巨人 ' + G.a + ' HP' + G.hp + ' ／ 魔王 ' + M.a + ' HP' + M.hp); }
  { await p.evaluate(() => localStorage.setItem('rb-exp', JSON.stringify({ runs: 9, best: 9, clears: 5, ach: { first: 1, mid: 1, honor: 1 }, won: { 'std:1': 1, 'std:2': 1, 'std:3': 1, 'std:4': 1 } }))); await p.reload(); await p.waitForTimeout(500);
    const cu = await p.evaluate(() => [1, 2, 3, 4, 5].map((d) => { __rb.beginExp('std', d); return [3, 6, 10].map((s) => +(__rb.run.map['s' + s + '-0'].cu || 1).toFixed(3)).join('/'); })); ok(JSON.stringify(cu) === JSON.stringify(['1/1/1', '0.99/1.1/1.21', '0.99/1.1/1.21', '0.99/1.1/1.21', '1.1/1.1/1.1']), '6 新しい地図の主の倍率 ' + JSON.stringify(cu)); }
  ok(!errs.length, 'ページのエラーなし ' + errs.slice(0, 3).join(' / '));
  await b.close(); console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
