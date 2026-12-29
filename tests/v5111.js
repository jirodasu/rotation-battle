// 敵の強さが、ゲームと自動対戦の道具（tools/expsim.mjs）で同じか（v6.0.0 で書き直した。元は v5.11.1 の「深さごとの主の倍率」の確認。深さごとの倍率はなくなり、地点の倍率だけになった）
//  1 深さ1〜5の主5体の名前・HP・技の威力
//  2 ふつうの敵：全部の地点・候補・亜種4通りの HP・防御・技の威力
const { launch, testPage } = require('./_env'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const S = await import('file://' + path.join(__dirname, '..', 'tools', 'expsim.mjs'));
  const b = await launch(), errs = [], c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); window.__rbPhaseFree = true; });
  await p.goto(testPage({ name: 't51098.html' })); await p.waitForTimeout(500); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(600);
  const foe = async (d, st, old) => { await p.evaluate(([d, st, old]) => { const R = window.__rb; R.run.depth = d; let cur = 'start'; const path = []; for (let i = 1; i < st; i++) { cur = R.ROUTE.nodes[cur].next[0]; path.push(cur); } R.run.path = path; R.run.node = st - 1; R.ROUTE.nodes[cur].next.forEach((x) => { if (R.run.map[x]) R.run.map[x] = Object.assign({}, R.run.map[x], { variant: null, cu: undefined }); }); R.run.choices = R.routeChoices(); R.expEnterT(R.run.choices.find((c) => c.type === 'battle' && !c.elite)); }, [d, st, !!old]); await p.waitForTimeout(500);
    return p.evaluate(() => { const E = window.__rb.enemy; return { name: E.name, hp: E.hp, foe: window.__rb.run.node, a: E.pattern.filter((x) => x.dmg).map((x) => x.name + x.dmg).join('・') }; }); };
  for (const [d, st, nm] of [[1, 4, '一つ目の巨人'], [2, 8, '鼻曲がりの書守'], [3, 12, '影縫いの番人'], [4, 16, '先代オリ'], [5, 20, '毒翼の魔王']]) {
    const g = await foe(d, st), q = S.enemyAt(st, null, Object.assign({}, S.EXP, { depth: d }), null, 0), qa = q.pattern.filter((x) => x.dmg).map((x) => x.name + x.dmg).join('・');
    ok(g.name === nm && g.a === qa && g.hp === q.hp, '1 深さ' + d + 'の主はゲームと道具で同じ：' + g.name + ' HP' + g.hp + '/' + q.hp + ' ' + g.a + (g.a === qa ? '' : ' ／ ' + qa));
  }
  // ふつうの敵も、全部の地点・全部の候補で同じ
  const bad = []; let n = 0; for (let st = 1; st <= 19; st++) { if (st % 4 === 0) continue; for (const k of S.EXP.foes[Math.floor((st - 1) / 4)]) for (const v of [null, 'armor', 'poison', 'eater+layer']) { const g = await p.evaluate(([st, k, v]) => { const e = window.__rb.expEnemy(st, v, k, 0); return [e.hp, e.def, e.pattern.map((a) => a.dmg || 0).join()].join('/'); }, [st, k, v]), q = S.enemyAt(st, k, S.EXP, v, 0), h = [q.hp, q.def, q.pattern.map((a) => a.dmg || 0).join()].join('/'); n++; if (g !== h) bad.push([st, k, v, g, h]); } }
  ok(!bad.length, '2 ふつうの敵 ' + n + '通りも、ゲームと道具で同じ ' + JSON.stringify(bad.slice(0, 3)));
  ok(!errs.length, 'ページのエラーなし ' + errs.slice(0, 3).join(' / '));
  await b.close(); console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
