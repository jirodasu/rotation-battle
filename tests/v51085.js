// v5.10.85：改善提案 第2弾の3（同じ敵を続けない・新しい敵3体）・2（道の印と報酬の3択）・1（並びの見本と3ターン先の見込み）
process.env.RB_RW2 = '1';
const { launch, testPage } = require('./_env');
(async () => {
  const en = process.env.RB_LANG === 'en', b = await launch({ files: true }), url = testPage({ name: 't51085' + (en ? 'e' : '') + '.html' }); let ng = 0;
  const ok = (c, m) => { console.log((c ? 'OK ' : 'NG ') + m); if (!c) ng++; }, JA = /[ぁ-んァ-ヶ一-龥]/;
  const meta = (runs) => localStorage.setItem('rb-exp', JSON.stringify(runs ? { runs, best: 10, clears: 2, ach: { first: 1, mid: 1, honor: 1 }, won: { 'std:1': 1 } } : {}));
  const open = async (w, h, runs) => { const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }), p = await c.newPage(); p.er = []; p.on('pageerror', (e) => p.er.push(e.message)); await p.goto(url); await p.evaluate(meta, runs); await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => { document.getElementById('cover').hidden = true; document.body.classList.remove('is-cover'); }); return p; };
  const tip = (p) => p.evaluate(() => { const t = document.getElementById('tip'); if (!t.hidden) document.getElementById('tipOk').click(); });
  // 1段目：地図の中身（深さ1〜4・各150回）
  { const p = await open(390, 844, 3);
    const R = await p.evaluate(() => { const N = __rb.ROUTE.nodes, o = { adj: 0, sib: 0, ty: 0, ev: 0, no: 0, chief: 0, deep: 0, pool: {}, both: 0 }; const ch = (s) => (s <= 3 ? 0 : s <= 6 ? 1 : 2);
      for (let i = 0; i < 600; i++) { const d = i % 4 + 1; __rb.beginExp('std', d); const dd = __rb.run.depth, m = __rb.run.map, F = (id) => m[id] && (['battle', 'fort', 'boss'].includes(N[id].kind) || m[id].camp === 'elite'), k = (id) => (m[id].foe === 'chief' ? __rb.EXP.chiefFoe[ch(N[id].step)] : m[id].foe);
        const walk = (id, last, evs) => { let l = last, e = evs; if (id !== 'start') { if (F(id)) { if (k(id) === last) o.adj++; l = k(id); } else if (m[id].camp === 'event') { if (N[id].step <= 7 && evs.includes(m[id].ev)) o.ev++; e = evs.concat(m[id].ev); } } const T = N[id].next.filter(F); if (T.length > 1) { o.both++; if (k(T[0]) === k(T[1])) o.sib++; if (m[T[0]].rw === m[T[1]].rw) o.ty++; } N[id].next.forEach((x) => walk(x, l, e)); }; walk('start', null, []);
        Object.keys(m).forEach((id) => { if (!F(id)) return; const s = N[id].step; if (s === 10 ? m[id].rw : !m[id].rw) o.no++; if ([3, 6].includes(s) && m[id].rw !== 'relic') o.chief++; if (dd >= 4 && [1, 4, 7].includes(s) && !__rb.EXP.deepFoes[ch(s)].includes(m[id].foe)) o.deep++; o.pool[m[id].foe] = 1; }); }
      return o; });
    ok(R.adj === 0, '続けて同じ敵に当たる道がない（章の主も含む） ' + R.adj); ok(R.both > 1000 && R.sib === 0 && R.ty === 0, '同時に選べる2つの戦いは、敵も報酬の種類も違う ' + [R.both, R.sib, R.ty]); ok(!R.ev, '章の最初の3つの出来事は、全部ちがう ' + R.ev);
    ok(!R.no && !R.chief, '最後の主のほかは報酬の種類があり、章の主はレリック'); ok(!R.deep, '深さ4の章の最初は、深さ4の敵のまま'); ok(['statue', 'priest', 'judge'].every((x) => R.pool[x]), '新しい3体が出る ' + Object.keys(R.pool).join());
    // 前の版で始めた遠征（種類なし）は4種類から1つ
    const old = await p.evaluate(() => { __rb.beginExp('std', 1); Object.values(__rb.run.map).forEach((x) => { delete x.rw; }); __rb.expShowMap([]); const t = document.querySelector('.route').textContent; __rb.expEnterT(__rb.run.choices.find((c) => c.type === 'battle')); __rb.expReward([]); return { t, n: document.querySelectorAll('.rw-s').length, k: [...document.querySelectorAll('#rvCards .rv-card')].length }; });
    if (!en) { const ev = await p.evaluate(() => { const L = []; for (const k of ['ember', 'shrine', 'cask']) { __rb.beginExp('std', 1); __rb.run.events.push('地点1　倒れた者の灯：x', '地点4　道端の祠：x'); __rb.expEvent({ ev: k, step: 9 }); L.push(document.getElementById('rvTitle').textContent); } return L; }); ok(ev.every((x) => x === '灯油の樽'), 'この遠征で会った出来事は、まだ会っていないものに替わる ' + ev.join()); }
    ok(old.k === 4 && !old.n, '前の版の続きの遠征は、報酬が4種類から1つのまま'); ok(!p.er.length, 'エラーなし ' + p.er.join()); await p.context().close(); }
  // 初めての遠征：地点1は専用の戦闘、地点2に新しい敵を出さない、見本のボタンは出ない
  { const p = await open(390, 844, 0), R = await p.evaluate(() => { let bad = 0, f = 0; for (let i = 0; i < 80; i++) { __rb.beginExp('std', 1); const m = __rb.run.map; if (m['s1-0'].foe !== 'first') f++; ['s2-0', 's2-1', 's2-2'].forEach((x) => { if (m[x] && m[x].foe === 'statue') bad++; }); } __rb.expEnterT(__rb.run.choices.find((c) => c.type === 'battle')); return { bad, f }; }); await p.waitForTimeout(500);
    ok(!R.bad && !R.f, '初めての遠征の最初の2地点は今までの敵'); ok(await p.evaluate(() => document.getElementById('btnForms').hidden), '初めての戦闘では「並びの見本」を出さない'); await p.context().close(); }
  for (const [w, h] of [[390, 844], [375, 667], [320, 568]]) {
    const p = await open(w, h, 3), S = w + 'x' + h + '：';
    const go = (foe, step, rw) => p.evaluate(([foe, st, rw]) => { __rb.beginExp('std', 1); const r = __rb.run, N = __rb.ROUTE.nodes, rid = Object.keys(N).find((x) => N[x].step === st && N[x].kind === 'battle'); r.map[rid] = { foe, variant: null, rw }; r.node = st - 1; r.path = []; let q = rid; for (let k = st - 1; k > 0; k--) { q = Object.keys(N).find((x) => N[x].step === k && N[x].next.includes(q)); r.path.unshift(q); } r.hist = r.path.map(() => 'battle'); r.choices = __rb.routeChoices(); __rb.expShowMap([]); window.__rid = rid; }, [foe, step, rw]);
    const enter = async () => { await p.evaluate(() => __rb.expEnterT(__rb.run.choices.find((c) => c.rid === __rid))); await p.waitForTimeout(700); await tip(p); await p.waitForTimeout(150); };
    await go('judge', 8, 'relic');  await p.waitForTimeout(400);
    const M = await p.evaluate(() => { const q = (e) => e.getBoundingClientRect(), R = q(document.querySelector('.route')), sg = [...document.querySelectorAll('.rw-s')].map(q); return { n: sg.length, out: sg.filter((r) => r.left < R.left - 1 || r.right > R.right + 1 || r.top < R.top - 1).length, hit: sg.filter((a, i) => sg.some((z, j) => j > i && a.left < z.right - 2 && z.left < a.right - 2 && a.top < z.bottom - 2 && z.top < a.bottom - 2)).length, lb: [...document.querySelectorAll('.lb.s.rw')].map((e) => e.textContent), cards: document.getElementById('rvCards').innerText, all: document.querySelector('#runv .r-card').innerText }; });
    ok(M.n >= 4 && !M.out && !M.hit, S + '報酬の印が地図の中・重ならない ' + JSON.stringify([M.n, M.out, M.hit])); ok((en ? /Relic/ : /勝つと\s*レリック/).test(M.cards) && M.lb.length === 2, S + '札と地図に報酬の種類 ' + M.lb.join('｜')); if (en) ok(!JA.test(M.all), S + '英語の地図に日本語が残らない ' + (M.all.match(/.*[ぁ-んァ-ヶ一-龥].*/) || '')); 
    await enter();
    const D = await p.evaluate(() => { const q = (i) => { const r = document.getElementById(i).getBoundingClientRect(); return [r.width, r.height, r.bottom].map(Math.round); }; return { a: q('btnPrepRot'), b: q('btnForms'), c: q('btnStart'), top: document.querySelector('.slot').getBoundingClientRect().top, ov: [...document.querySelectorAll('#prCol .btn')].some((e) => e.scrollWidth > e.clientWidth + 1) }; });
    ok(D.a[1] >= 43 && D.b[1] >= 43 && D.b[2] <= h && D.c[0] > D.a[0] && !D.ov, S + '下の枠：並びを回す・並びの見本・始める ' + JSON.stringify(D));
    const before = await p.evaluate(() => JSON.stringify(__rb.grid.map((R) => R.map((u) => u && [u.uid, u.hp, u.chg || 0, u.atkReady]))));
    await p.click('#btnForms'); await p.waitForTimeout(250);
    const F = await p.evaluate(() => { const c = document.querySelector('.fs-c').getBoundingClientRect(); return { t: c.top, b: c.bottom, k: [...document.querySelectorAll('.fs-k')].map((e) => e.innerText.replace(/\n+/g, ' ')), out: [...document.querySelectorAll('.fs-k > b, .fs-n, .fs-h small')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent), all: document.getElementById('formSheet').innerText, n: [...document.querySelectorAll('.fs-k')].map((e) => e.querySelectorAll('.uc-disc').length) }; });
    ok(F.k.length === 3 && F.n.every((x) => x === 4) && F.t >= 0 && F.b <= h + 1 && !F.out.length, S + '見本が3つ・画面に入る ' + F.k.join(' ／ ') + F.out.join()); if (en) ok(!JA.test(F.all), S + '英語の見本に日本語が残らない');
    ok(before === await p.evaluate(() => JSON.stringify(__rb.grid.map((R) => R.map((u) => u && [u.uid, u.hp, u.chg || 0, u.atkReady])))) && await p.evaluate(() => __rb.phase === 'prep' && __rb.turn === 1), S + '見込みを計算しても、盤・HP・ターンが変わらない');
    await p.click('#fsGo'); ok(before === await p.evaluate(() => JSON.stringify(__rb.grid.map((R) => R.map((u) => u && [u.uid, u.hp, u.chg || 0, u.atkReady])))), S + '「このままにする」で並びは変わらない');
    await p.click('#btnForms'); await p.click('.fs-k[data-f="1"]'); await p.click('#fsGo'); await p.waitForTimeout(650);
    const G = await p.evaluate(() => ({ g: __rb.grid.map((R) => R.map((u) => (u ? u.id : '-')).join()).join('/'), dom: [...document.querySelectorAll('#board .slot')].map((s) => !!s.querySelector('.tok[data-id]')).join(), hid: document.getElementById('formSheet').hidden }));
    ok(G.g === 'warrior,-/witch,samurai/cleric,-' && G.hid, S + '「1人で受ける」が盤に入る ' + G.g); await p.click('#btnStart'); await p.waitForFunction(() => __rb.phase === 'choose' || __rb.phase === 'over', null, { timeout: 30000 }); ok(await p.evaluate(() => document.getElementById('prCol').hidden), S + '戦闘が始まると見本のボタンは消える');
    // 3種類の報酬
    for (const t of ['relic', 'up', 'ally']) for (const lack of [0, 1]) {
      await go('judge', 8, t); await enter(); const R = await p.evaluate(async (lack) => { if (lack) __rb.run.members.pop(); __rb.expReward([]); await new Promise((r) => setTimeout(r, 150)); return { n: [...document.querySelectorAll('#rvCards .rv-card .rv-txt b')].map((e) => e.textContent), mem: __rb.run.members.length }; }, lack);
      const J = R.n.slice(0, 3), okk = en ? new Set(R.n).size === R.n.length && R.n.length === 4 : R.n.length === 4 && new Set(R.n).size === 4 && (t === 'relic' ? J.every((x) => !/強化|鍛錬|入れ替え|補充/.test(x)) : t === 'up' ? J.every((x) => /突入技の強化/.test(x)) : J.every((x) => (lack ? /補充/ : /入れ替え/).test(x))) && (lack && t !== 'ally' ? /補充/ : /鍛錬/).test(R.n[3]);
      ok(okk, S + t + (lack ? '・仲間が欠けている' : '') + '：' + R.n.join('｜')); if (en) ok(!JA.test(R.n.join()), S + '英語の報酬に日本語が残らない ' + R.n.join('｜')); }
    // 祈り手：回復の予告と実際が同じ
    await go('priest', 5, 'up'); await enter(); await p.evaluate(() => { __rb.grid.flat().forEach((u) => { if (u) u.hp = u.max = 300; }); __rb.enemy.hp = __rb.enemy.max = 900; __rb.render(); }); await p.click('#btnStart'); let heal = 0, bad = [];
    for (let k = 0; k < 4; k++) { await p.waitForFunction(() => __rb.phase === 'choose', null, { timeout: 30000 }); await p.waitForTimeout(200); await tip(p); const x = await p.evaluate(() => { const L = __rb.outlook(__rb.grid, false, false); return { left: L.left, m: L.mended, t: document.getElementById('ticket').innerText.replace(/\n+/g, ' ') }; }); await p.click('#btnStay'); await p.waitForTimeout(80); await p.waitForFunction(() => __rb.phase === 'choose', null, { timeout: 30000 }); const y = await p.evaluate(() => __rb.enemy.hp); if (x.left !== y) bad.push([x.left, y]); if (x.m) { heal++; if (!en && h > 700) ok(/自分を回復/.test(x.t), S + '予告に「自分を回復」 ' + x.t); } }
    ok(heal >= 1 && !bad.length, S + '祈り手の回復の予告が実際と同じ ' + heal + '回 ' + JSON.stringify(bad)); ok(!p.er.length, S + 'エラーなし ' + p.er.join()); await p.context().close();
  }
  await b.close(); console.log(ng ? 'NG ' + ng + '件' : '全部OK'); process.exit(ng ? 1 : 0);
})();
