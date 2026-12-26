// v5.10.96 深さ5の敵 HP×1.15・威力×1.1／報酬の「仲間」をなくし「呼び戻す」「大きな鍛錬」に
// 合格の基準：
//  1 同じ敵を深さ4と5で作ると、HPは1.15倍・技の威力は1.1倍（それぞれ±1）。深さ1〜4は同じまま。敵を作るたびに倍率が重ならない
//  2 「隊と深さ」の深さ5に、強くなる分が書いてある
//  3 地図の報酬の種類は「レリック・突入技・鍛錬」だけ（「仲間」はない）。前の版の地図の「仲間」は「鍛錬」として出る
//  4 大きな鍛錬：全員の最大HP+6、いまのHPはそのまま、run.tend+2
//  5 2人倒れているとき：あとに倒れた方が戻り、もう1人は残る。もう一度取ると、もう1人も戻る。4人を超えない
//  6 休息で呼び戻しても「誰も欠けず」は取れない
//  7 途中で閉じて開き直しても、戻った仲間がいる。ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const b = await launch(), errs = [], c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); window.__rbPhaseFree = true; });
  await p.goto(testPage({ name: 't51096.html' })); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(250); await p.click('#begin'); await p.waitForTimeout(500);
  const d = await p.evaluate(() => { const R = window.__rb, out = []; const keep = R.run.depth; for (const st of [2, 5, 8]) for (const k of ['judge', 'priest', 'lizard']) { const at = (dp) => { R.run.depth = dp; const e = R.expEnemy(st, null, k, 0) || {}; return { hp: e.hp, d: (e.pattern || []).map((a) => a.dmg || 0) }; }; const L = [1, 3, 4, 5, 5].map(at); out.push({ st, k, L }); } R.run.depth = keep; return out; });
  const near = (a, b) => Math.abs(a - b) <= 1; ok(d.length === 9 && d.every((x) => x.L[0].hp > 0 && x.L[0].hp === x.L[1].hp && x.L[1].hp === x.L[2].hp && near(x.L[3].hp, x.L[2].hp * 1.15) && x.L[3].hp > x.L[2].hp && x.L[3].d.every((v, i) => near(v, x.L[2].d[i] * 1.1)) && JSON.stringify(x.L[3]) === JSON.stringify(x.L[4])), '1 深さ5だけ HP×1.15・威力×1.1 ' + JSON.stringify(d.slice(0, 3).map((x) => [x.k, x.L[2].hp + '→' + x.L[3].hp, x.L[2].d + '→' + x.L[3].d])));
  ok(await p.evaluate(() => /HPが15%、技の威力が10%増える/.test(window.__rb.XDEPTH ? window.__rb.XDEPTH[4].desc : document.documentElement.innerHTML)), '2 深さ5の説明に書いてある');
  const step = async (rw, fall) => p.evaluate(([rw, fall]) => { const R = window.__rb, run = R.run; for (let k = 0; k < fall; k++) { const m = run.members.pop(); m.hp = 0; m.fate = 'fallen'; run.gone.push(m); } run.members.forEach((m) => { m.hp = Math.max(1, m.max - 9); }); const c = run.choices[0], id = R.routeNodeId(c); run.map[id] = Object.assign({}, run.map[id], { rw }); run.pendId = id; R.expReward([]); return { hp: run.members.map((m) => m.hp), max: run.members.map((m) => m.max), tend: +run.tend || 0, gone: run.gone.map((m) => m.uid) }; }, [rw, fall]);
  const pick = async (re) => { const i = await p.evaluate((s) => [...document.querySelectorAll('#rvCards .rv-card')].findIndex((c) => new RegExp(s).test(c.textContent)), re); if (i < 0) return false; await p.click('#rvCards .rv-card[data-i="' + i + '"]'); await p.waitForTimeout(500); return true; };
  const st = () => p.evaluate(() => { const r = window.__rb.run; return { u: r.members.map((m) => m.uid), hp: r.members.map((m) => m.hp), max: r.members.map((m) => m.max), tend: +r.tend || 0, gone: r.gone.map((m) => m.uid) }; });
  const a = await step('ally', 0); ok(await p.evaluate(() => !/入れ替え|補充|見習い/.test(document.getElementById('rvCards').textContent)), '3 前の版の「仲間」の地点も、入れ替え・補充は出ない'); await pick('大きな鍛錬'); const a2 = await st();
  ok(a2.max.every((v, i) => v === a.max[i] + 6) && a2.hp.every((v, i) => v === a.hp[i]) && a2.tend === a.tend + 2, '4 大きな鍛錬 ' + a.max + '→' + a2.max + '・HP ' + a2.hp);
  const mp = await p.evaluate(() => { const R = window.__rb, r = R.run; r.choices.forEach((c) => { const id = R.routeNodeId(c); if (c.type === 'battle') r.map[id] = Object.assign({}, r.map[id], { rw: 'ally' }); }); r.choices = R.routeChoices(); R.expShowMap([]); return document.getElementById('runv').innerText; }); ok(/勝つと\s*鍛錬/.test(mp) && !/勝つと\s*仲間/.test(mp), '3 地図では「勝つと 鍛錬」');
  const g = await step('up', 2); await pick('呼び戻す'); const g2 = await st(); ok(g2.u.length === 3 && g2.u.includes(g.gone[1]) && g2.gone.join() === g.gone[0], '5 あとに倒れた方が戻る ' + g.gone + ' → 残り ' + g2.gone);
  await p.evaluate(() => { window.__rb.run.node = 3; }); await step('up', 0); await pick('呼び戻す'); const g3 = await st(); ok(g3.u.length === 4 && !g3.gone.length && new Set(g3.u).size === 4, '5 もう1人も戻って4人');
  await p.reload(); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(250); await p.click('#resume'); await p.waitForTimeout(700); const g4 = await st(); ok(g4.u.join() === g3.u.join() && !g4.gone.length, '7 開き直しても4人 ' + g4.u);
  const e = await p.evaluate(() => { const R = window.__rb, r = R.run; r.events = ['地点2　オリが、灯のそばに戻ってきた']; r.gone = []; r.node = 9; R.expEnd(true, []); const m = JSON.parse(localStorage.getItem('rb-exp')); return { nf: !!(m.ach || {}).nofall, fal: m.hist[0].fal }; }); ok(!e.nf && e.fal === 1, '6 休息で呼び戻した遠征は「誰も欠けず」にならない ' + JSON.stringify(e));
  ok(!errs.length, '7 ページのエラーなし ' + errs.slice(0, 3).join(' / ')); await b.close(); console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
