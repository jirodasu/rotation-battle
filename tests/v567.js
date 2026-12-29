// v5.6.7 深さ3（亜種を2つ重ねる）と、深さ3だけの亜種（灯喰いの・飢えた・重ね鎧の）
// 合格の基準（測る前に決めたもの）：
//  1. v6.0.0：深さは地点で決まる。深さ1に亜種は出ない
//  2. 重ねるのは深さ4・5だけ（「a+b」）。鎧の＋重ね鎧の・群れの＋飢えた の組み合わせは出ない。深さ3だけの亜種は重ねたときだけ。深さ1〜3には出ない
//  3. 飢えた：HPが半分を切ると、「ちからをためる」の手番が大技になる（半分以上なら、ためる）
//  4. 重ね鎧の：入ったばかりの仲間の攻撃は防御を無視、ほかは防御を引く
//  5. 灯喰いの：仲間を倒すと、敵のHPが最大の15%回復し、技のダメージが+2
//  6. 亜種が2つの敵は、名前の上に亜種名が小さく出て、320幅で名前がはみ出さない。ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"trinity":1,"combo":1,"hmIntro":1}';
const DEEP = ['eater', 'starve', 'layer'];
(async () => {
  const b = await launch();
  const open = async (won) => { const ctx = await b.newContext({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' }); const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
    await p.addInitScript(([t, won]) => { try { if (!sessionStorage.getItem('s')) { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); if (won) localStorage.setItem('rb-exp', JSON.stringify({ clears: 1, won: { 'std:2': 1 } })); sessionStorage.setItem('s', '1'); } } catch (e) { /* */ } }, [TIPS, won]);
    await p.goto(testPage()); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(200); return { ctx, p }; };
  const mapV = (p) => p.evaluate(() => Object.values(window.__rb.run.map || {}).map((m) => m.variant).filter(Boolean));
  // 1・2（v6.0.0：深さは選ばず、地点で決まる。4地点ごとに1つ深くなる）
  { const { ctx, p } = await open(false);
    await p.evaluate(() => window.__rb.beginExp('std', 1)); const all = []; for (let i = 0; i < 25; i++) all.push(...await p.evaluate(() => { const R = window.__rb, m = R.expFillT(); return Object.keys(m).filter((id) => m[id].variant).map((id) => [R.dvDT(R.ROUTE.nodes[id].step), m[id].variant]); }));
    const V = (f) => all.filter(([d]) => f(d)).map((x) => x[1]), ng = ['armor+layer', 'layer+armor', 'swarm+starve', 'starve+swarm'], prs = V((d) => d >= 4).filter((k) => k.includes('+'));
    ok(!V((d) => d === 1).length && V((d) => d === 2).length > 0, '1 深さ1に亜種は出ない・深さ2には出る');
    ok(V((d) => d <= 3).every((k) => !k.includes('+') && !DEEP.includes(k)), '2 深さ1〜3には、重ねた亜種・重ねたときだけの亜種が出ない');
    ok(prs.length > 0 && prs.every((k) => k.split('+').length === 2 && k.split('+')[0] !== k.split('+')[1] && !ng.includes(k)) && prs.some((k) => DEEP.some((x) => k.includes(x))) && V((d) => d >= 4).filter((k) => !k.includes('+')).every((k) => !DEEP.includes(k)), '2 深さ4・5の重ねた亜種に、NGの組み合わせがない（' + prs.length + '件） ' + prs.slice(0, 4).join(' '));
    // 3 飢えた
    const st = await p.evaluate(() => { const R = window.__rb; R.run.node = 6; const e = R.expEnemy(7, 'starve+poison', 1); R.run.enemy = e; document.getElementById('runv').hidden = true; R.toPrepForTest(); const E = R.enemy, i = E.pattern.findIndex((a) => a.rule === 'charge'); if (i < 0) return { none: true }; R.setTurn(i + 1); const full = R.actOf(E).rule; E.hp = Math.floor(E.max / 2) - 1; const half = R.actOf(E);   /* フックの actOf はいまの手番 */ return { full, half: half.rule, big: !!half.big, dmg: half.dmg }; });
    ok(!st.none && st.full === 'charge' && st.half !== 'charge' && st.big && st.dmg > 0, '3 飢えた：半分を切ると、ためる手番が大技 ' + JSON.stringify(st));
    // 4 重ね鎧の
    const ly = await p.evaluate(() => { const R = window.__rb; const F = { def: 6, layer: true, hp: 10, max: 10 }; return [R.foeHit(20, F, true), R.foeHit(20, F, false), R.foeHit(20, { def: 6, hp: 1, max: 1 }, true)]; });
    ok(ly[0] === 20 && ly[1] === 14 && ly[2] === 14, '4 重ね鎧の：入ったばかりは防御無視（20）、ほかは引く（14）。重ね鎧でなければ引く ' + JSON.stringify(ly));
    // 5 灯喰いの
    const ea = await p.evaluate(async () => { const R = window.__rb; R.run.enemy = R.expEnemy(7, 'eater+armor', 1); R.toPrepForTest(); const E = R.enemy; E.hp = Math.floor(E.max / 2); const hp0 = E.hp, d0 = E.pattern.find((a) => a.dmg).dmg; const u = R.grid[0].find(Boolean); u.hp = 1; const c = R.grid[0].indexOf(u); await R.hitColumn(c, 99); return { hp0, hp1: E.hp, max: E.max, d0, d1: E.pattern.find((a) => a.dmg).dmg, gone: !R.grid[0][c] }; });
    ok(ea.gone && ea.hp1 - ea.hp0 === Math.round(ea.max * 0.15) && ea.d1 === ea.d0 + 2, '5 灯喰いの：仲間を倒すと HP +' + (ea.hp1 - ea.hp0) + '（最大 ' + ea.max + ' の15%）・技 ' + ea.d0 + '→' + ea.d1);
    // 6 名前
    await p.evaluate(() => { const R = window.__rb; R.run.enemy = R.expEnemy(7, 'eater+layer', 1); R.toPrepForTest(); }); await p.waitForTimeout(300);
    const nm = await p.evaluate(() => { const e = document.getElementById('ename'), s = e.querySelector('.e-pre'); const r = s && s.getBoundingClientRect(); return { pre: s ? s.textContent : '', h: r ? r.height : 0, sw: e.scrollWidth, cw: e.clientWidth, top: r ? r.top : -1 }; });
    ok(nm.pre === '灯喰いの重ね鎧の' && nm.h > 0 && nm.top >= 0 && nm.sw <= nm.cw + 1, '6 亜種名が名前の上に小さく出て、名前ははみ出さない ' + JSON.stringify(nm));
    ok(!p.__errs.length, '6 ページのエラーなし ' + p.__errs.join(' / '));
    await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
