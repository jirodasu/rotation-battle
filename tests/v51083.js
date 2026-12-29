// v5.10.83：強敵・章の最初の出来事・隊の最初の持ち物・深さの階段（ルールと数値）
const { launch, testPage } = require('./_env');
const WANT = [['一つ目の巨人', 130, 15], ['鼻曲がりの書守', 178, 20], ['影縫いの番人', 270, 18], ['先代オリ', 273, 30], ['毒翼の魔王', 300, 31]];   // v6.0.0 の値（自動対戦で決めたもの）
(async () => {
  const b = await launch(), url = testPage({ name: 't51083.html' }); let ng = 0;
  const ok = (c, m) => { console.log((c ? 'OK ' : 'NG ') + m); if (!c) ng++; };
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(), er = []; p.on('pageerror', (e) => er.push(e.message));
  const boot = async (meta) => { await p.goto(url); await p.evaluate((m) => { localStorage.clear(); if (m) localStorage.setItem('rb-exp', JSON.stringify(m)); localStorage.setItem('rb-firstmap', '1'); localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); localStorage.setItem('rb-tips', '{"gauge":1,"swap23":1,"swapmv":1,"einfo":1,"bind":1,"charge":1,"trinity":1,"bench":1,"mid":1,"highhp":1,"doom":1,"pierce":1,"stayed":1}'); }, meta); await p.reload(); await p.waitForTimeout(400); };
  const META = { runs: 9, best: 9, clears: 3, ach: { first: 1, mid: 1, honor: 1 }, won: { 'std:1': 1, 'std:2': 1, 'std:3': 1 } };
  // 1 初めての遠征：地点1は専用の戦闘と休息のまま、第1章に強敵は出ない
  await boot(null);
  const f = await p.evaluate(() => { const R = __rb; R.beginExp('std', 1); return R.run.map; });
  const KIND = await p.evaluate(() => { const N = __rb.ROUTE.nodes, o = {}; for (const k in N) if (N[k].kind === 'camp') o[k] = N[k].step; return o; });
  ok(f['s1-0'].foe === 'first' && Object.keys(KIND).filter((k) => KIND[k] <= 2).every((k) => f[k].camp === 'rest') && Object.keys(KIND).filter((k) => KIND[k] === 5).every((k) => f[k].camp === 'event') && Object.keys(KIND).filter((k) => KIND[k] === 6).every((k) => f[k].camp === 'elite'), '初めての遠征：地点1・2は休息のまま、深さ2から出来事と強敵');
  // 2 地図の中身（150回）。v6.0.0：深さ1〜5が1つの地図に入る。亜種の割合は tests/depth.js の4
  await boot(META);
  const M = await p.evaluate(() => { const R = __rb, bad = []; for (let i = 0; i < 150; i++) { R.beginExp('std', 1); const m = R.run.map; for (const k in m) { const n = R.ROUTE.nodes[k], at = (n.step - 1) % 4; if (n.kind === 'camp') { if (at === 0 && m[k].camp !== 'event') bad.push(k + m[k].camp); if (at === 1 && m[k].camp !== 'elite') bad.push(k + m[k].camp); if (at === 2 && !['rest', 'event'].includes(m[k].camp)) bad.push(k + m[k].camp); } if (m[k].cu) bad.push(k + 'cu'); } } return bad; });
  ok(!M.length, '各深さの1つ目は出来事、2つ目は強敵、3つ目は休息か出来事 ' + JSON.stringify(M.slice(0, 5)));
  // 3 主のHPと技は、地点の倍率だけで決まる（v6.0.0：前の版の「深さ2〜4の主の倍率」は、地点の倍率にまとめた）
  const C = await p.evaluate(() => { const R = __rb; R.beginExp('std', 1); return R.EXP.chiefs.map((s) => { const e = R.expEnemy(s, null, 'chief', 0); return [e.name, e.hp, Math.max(...e.pattern.map((a) => a.dmg || 0))]; }); });
  ok(JSON.stringify(C) === JSON.stringify(WANT), '5体の主の名前・HP・いちばん強い技 ' + JSON.stringify(C));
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
  // 7 前の版（10地点）で始めた遠征は、v6.0.0 で終わりになる（tests/v600.js の2）
  ok(!er.length, 'エラーなし ' + er.join()); await b.close(); console.log(ng ? 'NG ' + ng + '件' : '全部OK'); process.exit(ng ? 1 : 0);
})();
