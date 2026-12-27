// v5.10.83：強敵・章の最初の出来事・隊の最初の持ち物・深さの階段（ルールと数値）
const { launch, testPage } = require('./_env');
(async () => {
  const b = await launch(), url = testPage({ name: 't51083.html' }); let ng = 0;
  const ok = (c, m) => { console.log((c ? 'OK ' : 'NG ') + m); if (!c) ng++; };
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(), er = []; p.on('pageerror', (e) => er.push(e.message));
  const boot = async (meta) => { await p.goto(url); await p.evaluate((m) => { localStorage.clear(); if (m) localStorage.setItem('rb-exp', JSON.stringify(m)); localStorage.setItem('rb-firstmap', '1'); localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); localStorage.setItem('rb-tips', '{"gauge":1,"swap23":1,"swapmv":1,"einfo":1,"bind":1,"charge":1,"trinity":1,"bench":1,"mid":1,"highhp":1,"doom":1,"pierce":1,"stayed":1}'); }, meta); await p.reload(); await p.waitForTimeout(400); };
  const META = { runs: 9, best: 9, clears: 3, ach: { first: 1, mid: 1, honor: 1 }, won: { 'std:1': 1, 'std:2': 1, 'std:3': 1 } };
  // 1 初めての遠征：地点1は専用の戦闘と休息のまま、第1章に強敵は出ない
  await boot(null);
  const f = await p.evaluate(() => { const R = __rb; R.beginExp('std', 1); return R.run.map; });
  ok(f['s1-0'].foe === 'first' && f['s1-1'].camp === 'rest' && f['s2-0'].camp === 'rest' && f['s2-2'].camp === 'rest' && f['s5-0'].camp === 'elite' && f['s4-1'].camp === 'event', '初めての遠征：第1章は今までどおり、第2章から出来事と強敵');
  // 2 深さごとの地図の中身（各150回）
  await boot(META);
  const M = await p.evaluate(() => { const R = __rb, out = {}; for (const d of [1, 2, 3, 4]) { const o = { n: 0, vr: 0, pr: 0, bad: [] }; for (let i = 0; i < 150; i++) { R.beginExp('std', d); R.run.node = 0; const m = R.run.map; for (const s of [1, 4, 7]) for (const k in m) if (R.ROUTE.nodes[k].step === s && R.ROUTE.nodes[k].kind === 'camp' && m[k].camp !== 'event') o.bad.push(k + m[k].camp); for (const k in m) { const n = R.ROUTE.nodes[k]; if ([2, 5, 8].includes(n.step) && n.kind === 'camp' && m[k].camp !== 'elite') o.bad.push(k); if (n.step === 9 && n.kind === 'camp' && !['rest', 'event'].includes(m[k].camp)) o.bad.push(k); if (m[k].foe === 'chief' && Math.abs((m[k].cu || 1) - (d >= 2 ? 1.1 * ({ 3: 0.9, 10: 1.1 }[n.step] || 1) : 1)) > 1e-6) o.bad.push(k + 'cu'); if (n.kind === 'battle' && n.step !== 5) { o.n++; if (m[k].variant) o.vr++; if (/\+/.test(m[k].variant || '')) o.pr++; } } } out[d] = [o.vr / o.n, o.pr / o.n, o.bad.slice(0, 5)]; } return out; });
  ok(Object.values(M).every((x) => !x[2].length), '地点1・4・7は出来事、2・5・8は強敵、9は休息か出来事、主の印は深さ2から ' + JSON.stringify(Object.values(M).map((x) => x[2])));
  ok(Math.abs(M[1][0] - .3) < .05 && M[2][0] === 1 && M[3][0] === 1 && M[4][0] === 1 && M[1][1] === 0 && M[2][1] === 0 && Math.abs(M[3][1] - .35) < .05 && Math.abs(M[4][1] - .7) < .05, '亜種の割合 30%/必ず、重ね 35%/70% ' + JSON.stringify(Object.values(M).map((x) => [x[0].toFixed(2), x[1].toFixed(2)])));
  // 3 主のHPと、技の威力（上げない）。v5.10.98：深さ1の地点3だけ技が弱いので、地点3の技は深さ3と比べる
  const C = await p.evaluate(() => { const R = __rb, g = (d) => { R.beginExp('std', d); return [3, 6, 10].map((s) => { const e = R.expEnemy(s, null, 'chief', 0); return [e.hp, e.pattern.map((a) => a.dmg || 0).join()]; }); }; const a = g(1), b2 = g(2), z = g(3); return a.map((x, i) => [x[0], b2[i][0], (i ? x[1] : z[0][1]) === b2[i][1]]); });
  // v5.11.1（山の順番を直す・承認済み）：深さ2の地点3はさらに×0.9（技も弱い）、地点10はさらに×1.1（技も強い）。地点6は前のまま
  ok([.99, 1.1, 1.21].every((k, i) => Math.abs(C[i][1] / C[i][0] - k) < .01) && C[1][2] && !C[2][2], '深さ2の主のHPは×0.99・×1.1・×1.21、地点6の技は同じ ' + JSON.stringify(C));
  // 4 隊の最初の持ち物
  const Q = await p.evaluate(() => ['std', 'fast', 'guard', 'twin'].map((q) => { __rb.beginExp(q, 1); return __rb.run.relics.join(); }));
  ok(JSON.stringify(Q) === JSON.stringify(['', 'bell', 'whet', 'cloak']), '最初の持ち物 ' + JSON.stringify(Q));
  // 5 強敵：倍率・札・倒れた仲間がいれば休息
  const at = (fall) => p.evaluate((fall) => { const R = __rb; R.beginExp('std', 1); const r = R.run; r.path = ['s1-0']; r.node = 1; r.hist = ['battle']; if (fall) { const m = r.members.pop(); m.fate = 'fallen'; r.gone.push(m); } r.choices = R.routeChoices(); R.expShowMap([]); const c = r.choices[1], base = R.expEnemy(2, c.variant || null, (r.map[c.rid] || {}).foe, 0); return { ty: c.type, el: !!c.elite, hp: base.hp, pat: base.pattern.map((a) => a.dmg || 0), card: document.querySelectorAll('#rvCards .rv-card')[1].textContent, dis: document.querySelectorAll('#rvCards .rv-card')[1].disabled, n: r.choices.length }; }, fall);
  const e0 = await at(false), e1 = await at(true);
  ok(e0.el && e0.n === 2 && /強敵/.test(e0.card) && /報酬2つ/.test(e0.card) && !e0.dis, '全員いれば強敵が選べる ' + e0.card.slice(0, 60)); ok(e1.ty === 'rest' && /休息/.test(e1.card) && !e1.dis, '倒れた仲間がいれば休息（呼び戻し） ' + e1.card.slice(0, 50));
  // 6 強敵に勝つと報酬を2回選び、地点は1つだけ進む
  await at(false); const want = await p.evaluate(() => { const R = __rb, c = R.run.choices[1], x = R.expEnemy(2, c.variant || null, R.run.map[c.rid].foe, 0); return { hp: Math.round(x.hp * 1.25), pat: x.pattern.map((a) => (a.dmg ? Math.round(a.dmg * 1.1) : 0)) }; });
  await p.click('#rvCards .rv-card[data-i="1"]'); await p.click('#rvGo'); await p.waitForTimeout(1200);
  const g = await p.evaluate(() => ({ hp: __rb.enemy.max, pat: __rb.enemy.pattern.map((a) => a.dmg || 0) })); ok(g.hp === want.hp && JSON.stringify(g.pat) === JSON.stringify(want.pat), '強敵はHP×1.25・技×1.1 ' + JSON.stringify([g, want]));
  const win = async () => { await p.evaluate(() => { __rb.enemy.hp = 1; __rb.render(); }); await p.click('#btnStart'); }; await win();
  const cta = async () => { await p.waitForSelector('.rv-cta', { state: 'visible', timeout: 40000 }); await p.click('.rv-cta'); await p.waitForTimeout(400); }; await cta();
  const t1 = await p.evaluate(() => [document.getElementById('rvTitle').textContent, __rb.run.node, __rb.run.members.map((m) => m.max).join()]);
  // 1つ目を選ぶ前に読み込み直しても、決着から選び直せる（報酬は二重に付かない）
  await p.click('#rvCards .rv-card[data-i="3"]'); await p.waitForTimeout(500);
  const t2 = await p.evaluate(() => [document.getElementById('rvTitle').textContent, __rb.run.node, __rb.run.tend || 0]);
  ok(/1つ目/.test(t1[0]) && /2つ目/.test(t2[0]) && t1[1] === 1 && t2[1] === 1 && t2[2] === 2, '報酬の1つ目→2つ目（地点はまだ進まない） ' + JSON.stringify([t1, t2]));
  await p.reload(); await p.waitForTimeout(600); await p.evaluate(() => { document.getElementById('cover').hidden = true; __rb.resumeExp(); }); await cta();
  const t3 = await p.evaluate(() => [document.getElementById('rvTitle').textContent, __rb.run.tend || 0]); ok(/1つ目/.test(t3[0]) && t3[1] === 0, '2つ目の途中で閉じても、決着から選び直し（二重に付かない） ' + JSON.stringify(t3));
  await p.click('#rvCards .rv-card[data-i="3"]'); await p.waitForTimeout(500); await p.click('#rvCards .rv-card[data-i="3"]'); await p.waitForTimeout(700);
  const t4 = await p.evaluate(() => [document.getElementById('runv').classList.contains('is-map'), __rb.run.node, __rb.run.tend, __rb.run.path.length, document.getElementById('rvEvents').textContent]); ok(t4[0] && t4[1] === 2 && t4[2] === 4 && t4[3] === 2 && (t4[4].match(/鍛錬/g) || []).length >= 1, '2つ選ぶと地点が1つ進み、大きな鍛錬が2つ（鍛錬4回分。v5.10.96） ' + JSON.stringify(t4));
  // 7 前の版で始めた遠征（強敵も印もない地図）は、そのまま続く
  const o = await p.evaluate(() => { const R = __rb; R.beginExp('std', 2); const r = R.run; Object.values(r.map).forEach((c) => { delete c.cu; if (c.camp) { c.camp = 'rest'; delete c.foe; delete c.variant; } }); r.path = ['s1-0']; r.node = 1; r.hist = ['battle']; r.choices = R.routeChoices(); R.expShowMap([]); const d = R.expEnemy(3, null, 'chief', 0).hp; return [r.choices.map((c) => c.type + (c.elite ? '強' : '')).join(), d]; }); ok(o[0] === 'battle,rest' && o[1] === C[0][0], '前の版の遠征の続きは、休息と主のHPが前のまま ' + JSON.stringify(o));
  ok(!er.length, 'エラーなし ' + er.join()); await b.close(); console.log(ng ? 'NG ' + ng + '件' : '全部OK'); process.exit(ng ? 1 : 0);
})();
