// v5.9.0 深さ4の新しい敵（第1弾）：重石の番兵・重い扉の番人・時告げの砂時計と、深さ4の「章の最初の列の戦闘は新しい敵」（2026-11-18 承認・案B）
// 合格の基準（測る前に決めたもの）：
//  1 地図：深さごとに決まった敵が出る（v6.0.0。スライムは深さ2・5、番兵は深さ3・5、大鴉は深さ4）
//  2 重石の番兵：押し潰しは攻撃列でHPがいちばん多い仲間に当たる。同じHPなら左。予告の数字と実際の被ダメージが一致する
//  3 粘りつく大スライム（v5.10.55 から）：1ターン目（戦闘開始）は陣立てで並べ替えられる・2ターン目（最初の選ぶ場面）は縛りで回せない・3ターン目からは回せる（以前は「最初の回転は気力3」）
//  4 時告げの砂時計：5ターン目に「終の刻まで あと3ターン」、7ターン目に「あと1ターン」。8ターン目は「終の刻」（防無効）で、数えの表示は出ない
//  5 ヒント：初めて会った戦闘の選ぶフェーズで（準備の案内と重ねずに）「元気な仲間ほど狙う」「重い扉」「終の刻が近い」がそれぞれ1回出る
//  6 QA の foe=sentinel|gate|hourglass が効く。どれもページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const ALL = { stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1, lamp: 1, stayed: 1, mid: 1, highhp: 1, gate: 1, doom: 1 };
const META = { runs: 3, clears: 3, best: 13, ach: { first: 1, mid: 1 }, won: { 'std:1': 1, 'std:2': 1, 'std:3': 1 } };
async function open(b, q, tips) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(([t, m]) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-ending', '1'); localStorage.setItem('rb-exp', m); } catch (e) { /* */ } }, [JSON.stringify(tips || ALL), JSON.stringify(META)]);
  await p.goto(testPage() + (q || '')); await p.waitForTimeout(400); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300);
  await p.evaluate(() => { document.getElementById('runv').hidden = true; window.__rb.beginExp('std', 4); }); await p.waitForTimeout(500);
  return { ctx, p, errs };
}
// step：地点（倍率）。foe：敵の鍵
const prep = (p, step, foe) => p.evaluate(([s, f]) => { const R = window.__rb; R.run.node = s - 1; R.run.enemy = R.expEnemy(s, null, f); document.getElementById('runv').hidden = true; R.toPrepForTest(); R.enemy.hp = R.enemy.max = 900; R.render(); }, [step, foe]);
const waitChoose = async (p) => { for (let i = 0; i < 300; i++) { const s = await p.evaluate(() => [window.__rb.phase, !document.getElementById('tip').hidden]); if (s[1]) await p.evaluate(() => document.getElementById('tipOk').click()); else if (s[0] === 'choose') return; await p.waitForTimeout(40); } };
const fc = (p, ghost) => p.evaluate((gh) => { const R = window.__rb, g = gh ? R.previewGrid() : R.grid, o = R.incoming(g, R.phase === 'prep', gh), m = {};
  Object.keys(o).forEach((k) => { const [r, c] = k.split(',').map(Number); if (g[r][c]) m[g[r][c].uid] = { d: o[k].d, r, c }; }); return m; }, ghost);
const hps = (p) => p.evaluate(() => { const R = window.__rb, m = {}; R.units(R.grid).forEach(({ u, r, c }) => { m[u.uid] = { hp: u.hp, r, c }; }); return m; });
(async () => {
  const b = await launch();
  // 1 地図
  { const { ctx, p, errs } = await open(b);
    const r = await p.evaluate(() => { const R = window.__rb, o = {}; for (let i = 0; i < 60; i++) { const m = R.expFill(); Object.keys(m).forEach((id) => { const n = R.ROUTE.nodes[id], f = m[id].foe; if (f == null || !n || R.expIsChief(n.step)) return; const d = R.dvDT(n.step); (o[d] = o[d] || {})[f] = 1; }); } return Object.keys(o).map((d) => Object.keys(o[d]).filter((k) => k !== 'first').sort().join(',')); });
    ok(JSON.stringify(r) === JSON.stringify(['0,bat,binder,statue', 'binder,gate,priest,skel', 'judge,sentinel,statue,zombie', 'beholder,chorus,hourglass,lizard', 'beholder,gate,judge,lizard,sentinel']), '1 深さごとに出る敵（v6.0.0） ' + JSON.stringify(r));
    ok(!errs.length, '1 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  // 2 重石の番兵：1ターン目＝押し潰し（HP最多）
  for (const tie of [false, true]) {
    const { ctx, p, errs } = await open(b);
    await prep(p, 2, 'sentinel');
    await p.evaluate((t) => { const R = window.__rb, F = R.units(R.grid).filter((x) => x.r === 0).sort((a, b) => a.c - b.c); if (F.length === 2) { F[0].u.hp = t ? 30 : 20; F[1].u.hp = t ? 30 : 40; } R.render(); }, tie);
    const f0 = await fc(p, false), h0 = await hps(p);
    await p.click('#btnStart'); await waitChoose(p);
    const h1 = await hps(p);
    const front = Object.keys(h0).filter((k) => h0[k].r === 0).sort((a, b) => h0[a].c - h0[b].c);
    const hit = front.filter((k) => h1[k] && h1[k].hp < h0[k].hp);
    const want = tie ? front[0] : front.reduce((a, k) => (h0[k].hp > h0[a].hp ? k : a), front[0]);
    ok(front.length === 2 && hit.length === 1 && hit[0] === want && f0[want] && h0[want].hp - h1[want].hp === f0[want].d, '2 押し潰し：' + (tie ? '同じHPなら左' : 'HPがいちばん多い仲間') + ' 予告 ' + JSON.stringify(f0) + ' 前 ' + JSON.stringify(h0) + ' 後 ' + JSON.stringify(h1));
    const card = await p.evaluate(() => window.__rb.enemyCardHTML());
    ok(/HPが最も多い/.test(card), '2 敵の札に「HPが最も多い」');
    ok(!errs.length, '2 エラーなし ' + errs.join(' / ')); await ctx.close();
  }
  // 3 重い扉の番人
  { const { ctx, p, errs } = await open(b);
    await prep(p, 5, 'gate'); await p.click('#btnStart'); await waitChoose(p);
    // v5.10.55：仕掛けを「最初の回転は気力3」から「2ターン目は回せない（縛り）」に変えた（遠征の気力をなくしたため。Jiro さん承認 2026-12-13）
    const st = () => p.evaluate(() => ({ turn: window.__rb.turn, block: document.getElementById('btnRotate').dataset.block || '', dis: document.getElementById('btnRotate').disabled, why: document.getElementById('btnRotate').dataset.why || '' }));
    const s1 = await st();
    await p.click('#btnStay'); await waitChoose(p); const s2 = await st();
    await p.click('#btnStay'); await waitChoose(p); const s3 = await st();
    const lg = await p.evaluate(() => window.__rb.log.join('\n'));
    // 1ターン目は戦闘開始（陣立てで並べ替えて始める）。最初の選ぶ場面が2ターン目
    ok(s1.turn === 2 && s1.block === 'bind' && s1.dis && /縛られている/.test(s1.why) && /ねばつく体。このターンは隊列を回せない/.test(lg), '3 2ターン目（最初の選ぶ場面）は縛りで回せない（記録にも出る） ' + JSON.stringify(s1));
    ok(s2.turn === 3 && !s2.block && !s2.dis, '3 3ターン目からは回せる ' + JSON.stringify(s2));
    ok(s3.turn === 4 && !s3.block && !s3.dis, '3 4ターン目も回せる ' + JSON.stringify(s3));
    ok(!errs.length, '3 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  // 4 時告げの砂時計
  { const { ctx, p, errs } = await open(b);
    await prep(p, 14, 'hourglass'); await p.click('#btnStart'); await waitChoose(p);
    const at = async (t) => { await p.evaluate((x) => window.__rb.setTurn(x), t); await p.waitForTimeout(80); return p.evaluate(() => ({ t: document.getElementById('ticket').textContent.replace(/\s+/g, ' '), name: window.__rb.actOf(window.__rb.enemy).name, pierce: !!window.__rb.actOf(window.__rb.enemy).pierce })); };
    const t4 = await at(4), t5 = await at(5), t7 = await at(7), t8 = await at(8);
    ok(!/終の刻まで/.test(t4.t) && /終の刻まで あと3ターン/.test(t5.t) && /終の刻まで あと1ターン/.test(t7.t), '4 5ターン目に「あと3」、7ターン目に「あと1」（4ターン目は出ない） ' + JSON.stringify([t4.t, t5.t, t7.t]));
    ok(t8.name === '終の刻' && t8.pierce && !/終の刻まで/.test(t8.t), '4 8ターン目は「終の刻」（防無効）で、数えは出ない ' + JSON.stringify(t8));
    ok(!errs.length, '4 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  // 5 ヒント
  for (const [foe, key, title, turn] of [['sentinel', 'highhp', '元気な仲間ほど狙う', 0], ['gate', 'gate', 'ねばつく体', 0], ['hourglass', 'doom', '終の刻が近い', 5]]) {
    const t = Object.assign({}, ALL); delete t[key];
    const { ctx, p, errs } = await open(b, '', t);
    await prep(p, 5, foe); await p.click('#btnStart');   // どれも選ぶフェーズで出る（準備は陣立ての案内と重ねない）
    if (turn) { await p.waitForTimeout(400); await p.evaluate((x) => window.__rb.setTurn(x), turn); }
    if (key === 'highhp') {   // v6.4.0：最初の選ぶ場面は「ため」のターン。ここでは出ず、その技が来る次のターンで出る
      for (let i = 0; i < 300 && (await p.evaluate(() => window.__rb.phase)) !== 'choose'; i++) await p.waitForTimeout(40);
      await p.waitForTimeout(700); ok(await p.evaluate(() => document.getElementById('tip').hidden || document.getElementById('tip').dataset.k !== 'highhp'), '5 「' + title + '」は、ためのターンには出ない');
      await p.evaluate(() => { if (!document.getElementById('tip').hidden) document.getElementById('tipOk').click(); document.getElementById('btnStay').click(); });
    }
    let seen = ''; for (let i = 0; i < 400; i++) { seen = await p.evaluate(() => (document.getElementById('tip').hidden ? '' : document.getElementById('tipT').textContent)); if (seen === title) break; if (seen) await p.evaluate(() => document.getElementById('tipOk').click()); await p.waitForTimeout(40); }
    ok(seen === title, '5 ヒント「' + title + '」：' + seen);
    ok(!errs.length, '5 エラーなし ' + errs.join(' / ')); await ctx.close();
  }
  // 6 QA
  for (const [f, q] of [['sentinel', 'ch=1&loc=2'], ['gate', 'ch=2&loc=5'], ['hourglass', 'ch=4&loc=13']]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-ending', '1'); } catch (e) { /* */ } });
    await p.goto(testPage() + '?qa&depth=4&v=none&foe=' + f + '&' + q); await p.waitForTimeout(1200);
    const n = await p.evaluate(() => window.__rb.enemy && window.__rb.enemy.name);
    ok(n === { sentinel: '重石の番兵', gate: '粘りつく大スライム', hourglass: '時告げの大鴉' }[f], '6 QA foe=' + f + '：' + n);
    ok(!errs.length, '6 エラーなし ' + errs.join(' / ')); await ctx.close();
  }
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
