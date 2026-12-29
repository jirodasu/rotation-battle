// v5.10.82：地図の顔・報酬の前と後（2段で決める）。予告した「後」の数字が、取ったあとの実際と同じか
process.env.RB_PHASE_HOLD = '1'; process.env.RB_RW2 = '1';
const { launch, testPage } = require('./_env');
(async () => {
  const b = await launch({ files: true }), url = testPage({ name: 't51082.html' }); let ng = 0;
  const ok = (c, m) => { console.log((c ? 'OK ' : 'NG ') + m); if (!c) ng++; };
  for (const [w, h] of [[390, 844], [375, 667], [320, 568]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }), p = await c.newPage(), er = []; p.on('pageerror', (e) => er.push(e.message)); const S = w + 'x' + h + '：';
    await p.goto(url); await p.waitForTimeout(500);
    await p.evaluate(() => { localStorage.setItem('rb-exp', JSON.stringify({ runs: 3, best: 9, clears: 1 })); localStorage.setItem('rb-tips', '{"gauge":1,"swap23":1,"swapmv":1,"einfo":1,"bind":1,"charge":1,"trinity":1,"bench":1,"mid":1,"highhp":1,"doom":1,"pierce":1,"stayed":1}'); }); await p.reload(); await p.waitForTimeout(500);
    const skip = async () => { for (let i = 0; i < 6; i++) { await p.waitForTimeout(260); await p.evaluate(() => { if (document.querySelector('#runv .ph-wait')) document.getElementById('runv').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); } await p.waitForTimeout(500); };
    await p.evaluate(() => { document.getElementById('cover').hidden = true; document.body.classList.remove('is-cover'); __rb.beginExp('std', 1); }); await skip();
    for (const [node, path] of [[0, []], [1, []], [4, []], [6, []], [17, []]]) {
      await p.evaluate(([n, pa]) => { const R = __rb, r = R.run; pa = []; { let c = 'start'; for (let i = 0; i < n; i++) { const x = R.ROUTE.nodes[c].next; c = x[i % x.length]; pa.push(c); } } r.path = pa; r.depth = R.dvDT(n + 1); r.node = n; r.hist = pa.map(() => 'battle'); r.choices = R.ROUTE.nodes[pa.length ? pa[pa.length - 1] : 'start'].next.map((x) => R.routeChoice(x)).sort((a, b) => (a.type === 'battle' ? -1 : 1)); R.expShowMap([]); }, [node, path]); await skip();
      const r = await p.evaluate(() => { const bad = [], M = [...document.querySelectorAll('.route .rt-n.mk:has(.seal)')], sv = document.querySelector('.route').getBoundingClientRect(), C = M.map((g) => { const q = g.querySelector('.seal').getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, r: q.width / 2, fight: /k-(battle|fort|boss)/.test(g.getAttribute('class')), fc: g.querySelector('.rtfc') }; });
        C.forEach((a, i) => { if (a.fight && !(a.fc && document.querySelector(a.fc.getAttribute('href')))) bad.push('顔がない'); if (a.x - a.r < sv.left - 1 || a.x + a.r > sv.right + 1 || a.y - a.r < sv.top - 1 || a.y + a.r > sv.bottom + 1) bad.push('枠から出る'); C.slice(i + 1).forEach((q) => { if (Math.hypot(a.x - q.x, a.y - q.y) < a.r + q.r - 1) bad.push('地点が重なる'); }); });
        document.querySelectorAll('.route .lb').forEach((t) => { const q = t.getBoundingClientRect(); if (q.left < sv.left - 1 || q.right > sv.right + 1 || q.bottom > sv.bottom + 1) bad.push(t.textContent + 'が枠から出る'); });
        if (!document.querySelector('.route .k-fort .lb, .route .k-boss .lb')) bad.push('主の名前がない'); if (document.querySelector('.rt-lg')) bad.push('凡例が残っている'); const cd = document.querySelector('#runv .r-card'); if (cd.scrollHeight > cd.clientHeight + 2) bad.push('1画面に入らない'); return bad; });
      ok(!r.length, S + '地図（地点' + (node + 1) + '）' + r.join('・'));
    }
    // 報酬：レリック12種を1つずつ＋ほかの報酬。予告と実際を比べる
    for (const id of ['shield', 'incense', 'bell', 'stance', 'whet', 'cup', 'cloak', 'veil', 'lens', 'chart', 'stone', 'fang']) {
      if (w !== 390 && !['whet', 'cloak'].includes(id)) continue;
      const ready = await p.evaluate((id) => { const R = __rb, r = R.run; r.relics = R.EXP.relics.map((x) => x.id).filter((x) => x !== id); r.enemy = R.expEnemy(1, null, 0); r.node = 0; r.path = []; r.pendId = 's1-0'; r.map['s1-0'].rw = 'relic'; document.getElementById('runv').hidden = true; document.getElementById('result').hidden = true; R.toPrepForTest(); R.enemy.hp = 1; R.render(); document.getElementById('btnStart').click(); return true; }, id); if (!ready) continue;
      for (let k = 0; k < 60; k++) { await p.waitForTimeout(250); if (await p.evaluate(() => { const rv = document.getElementById('runv'); if (rv.classList.contains('rw2')) return true; const ct = document.querySelector('.rv-cta'); if (document.querySelector('#runv .ph-wait')) rv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); else if (ct) ct.click(); return false; })) break; }
      const r0 = await p.evaluate(() => ({ on: document.getElementById('runv').classList.contains('rw2'), dis: document.getElementById('rwGo') && document.getElementById('rwGo').disabled, n: document.querySelectorAll('.rw-own .ro[data-rl]').length }));
      if (!r0.on || !r0.dis || r0.n !== 11) { ok(false, S + id + ' 報酬の画面 ' + JSON.stringify(r0)); continue; }
      if (id === 'shield' || w !== 390) { const nC = await p.evaluate(() => document.querySelectorAll('#rvCards .rv-card').length); ok(nC >= 2, S + id + ' 札 ' + nC + '枚（残りのレリックが1つのときは、レリックと鍛錬だけ）'); for (let i = 0; i < nC; i++) { await p.click('#rvCards .rv-card[data-i="' + i + '"]'); await p.waitForTimeout(280);
          const f = await p.evaluate(() => { const bad = [], cd = document.querySelector('#runv .r-card'), pv = document.getElementById('rwPv'); if (!document.getElementById('runv').classList.contains('rw2')) bad.push('押しただけで決まった'); if (cd.scrollHeight > cd.clientHeight + 2) bad.push('1画面に入らない' + (cd.scrollHeight - cd.clientHeight)); if (pv.scrollHeight > pv.clientHeight + 1 || [...pv.querySelectorAll('.rp-g,.rp-1')].some((e) => e.scrollWidth > e.clientWidth + 1)) bad.push('枠からあふれる'); if (document.getElementById('rwGo').disabled) bad.push('決めるボタンが押せない'); document.querySelectorAll('.rv-card.rw .rv-txt b, .rv-card.rw .rw-line').forEach((e) => { const q = e.getBoundingClientRect(), k = e.closest('.rv-card').getBoundingClientRect(); if (e.scrollWidth > e.clientWidth + 1 || q.top < k.top - 1 || q.bottom > k.bottom + 1) bad.push(e.textContent + 'が切れる'); }); return bad; }); ok(!f.length, S + id + ' 行' + (i + 1) + ' ' + f.join('・')); } }
      await p.click('#rvCards .rv-card[data-i="0"]'); await p.waitForTimeout(120);
      const cmp = await p.evaluate(async (id) => { const R = __rb, r = R.run, D = R.EXP.relics.find((x) => x.id === id), g = [...document.querySelectorAll('#rwPv .rp-m b')].map((e) => { const m = e.textContent.split('→').map(Number); return m[m.length - 1]; });
        const val = { whet: (m) => m.atk + 2, bell: (m) => m.atk + 2 + ((m.entry && m.entry.atk) || 0) + (m.entry ? 4 : 0), cup: (m) => m.rest + 3, cloak: (m) => (m.defSup > 0 ? m.defSup + 2 : 0), stone: null }; const txt = document.getElementById('rwPv').textContent; document.getElementById('rwGo').click(); await new Promise((q) => setTimeout(q, 200));
        const got = r.relics.includes(id), f = id === 'stone' ? (m) => m.max : val[id]; return { got, ok: f ? JSON.stringify(g) === JSON.stringify(r.members.map(f)) : txt.includes(D.desc.slice(0, 4)), g }; }, id);
      ok(cmp.got && cmp.ok, S + id + ' 予告と実際 ' + JSON.stringify(cmp)); await skip();
    }
    ok(!er.length, S + 'エラーなし ' + er.join()); await c.close();
  }
  await b.close(); console.log(ng ? 'NG ' + ng + '件' : '全部OK'); process.exit(ng ? 1 : 0);
})();
