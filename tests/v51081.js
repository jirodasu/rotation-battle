// v5.10.81：改善提案1・2と、左右の印の削除、並べ替えの手本
const { launch, testPage } = require('./_env');
(async () => {
  const b = await launch({ files: true }), url = testPage({ name: 't51081.html' }); let ng = 0;
  const ok = (c, m) => { console.log((c ? 'OK ' : 'NG ') + m); if (!c) ng++; };
  for (const [w, h] of [[390, 844], [393, 759], [375, 667], [320, 568]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); const er = []; p.on('pageerror', (e) => er.push(e.message));
    await p.goto(url + '?qa&ch=1&loc=2&depth=1&v=none'); await p.waitForTimeout(3200);
    const S = w + 'x' + h + '：';
    ok(await p.evaluate(() => !document.querySelector('.ctag') && ![...document.querySelectorAll('#board *')].some((e) => /^(左|右)$/.test(e.textContent.trim()))), S + '盤に「左」「右」の印がない');
    const d0 = await p.evaluate(() => { const t = document.getElementById('tip'); return { on: !t.hidden && t.dataset.k === 'swap23', box: t.getBoundingClientRect().toJSON(), btn: document.getElementById('tipOk').getBoundingClientRect().toJSON(), n: document.querySelectorAll('#tipDemo .sw-u svg').length }; });
    ok(d0.on && d0.n === 4, S + '並べ替えの手本が4人の絵つきで出る'); ok(d0.box.top >= 0 && d0.box.bottom <= h && d0.btn.bottom <= h && d0.btn.height >= 44, S + '手本と「わかった」が画面に入る');
    // 手本の結末：オリはネムリの真後ろ、サギリはオリの隣
    const end = await p.evaluate(async () => { const c = (j) => { const r = document.querySelector('.sw-u[data-j="' + j + '"]').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; };
      for (let i = 0; i < 160; i++) { if (/トワだけ/.test(document.getElementById('swCap').textContent)) break; await new Promise((r) => setTimeout(r, 60)); }
      await new Promise((r) => setTimeout(r, 300)); return { cap: document.getElementById('swCap').textContent, o: c('cleric'), n: c('witch'), s: c('samurai'), t: c('warrior') }; });
    ok(/トワだけ/.test(end.cap) && end.o[0] === end.n[0] && end.o[1] > end.n[1] && end.s[1] === end.o[1] && end.s[0] > end.o[0] && end.t[1] < end.n[1], S + '手本の最後は、オリがネムリの後ろ・サギリがオリの隣 ' + JSON.stringify(end));
    const g0 = await p.evaluate(() => __rb.grid.flat().map((u) => (u ? u.name : '-')).join()); await p.click('#tipOk'); await p.waitForTimeout(300);
    ok(g0 === await p.evaluate(() => __rb.grid.flat().map((u) => (u ? u.name : '-')).join()), S + '手本を見ても、本当の並びは変わらない');
    const chk = async (lab) => { const r = await p.evaluate(() => {
      const E = __rb.enemy, P = E.pattern, L = P.length, q = (s) => document.querySelector(s).getBoundingClientRect(), hit = (a, c) => a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1;
      const cells = [...document.querySelectorAll('#ticket .tq')], bad = [];
      if (cells.length !== 2) bad.push('枠が2つでない（v5.10.97：いま・次）'); { const m = document.getElementById('foeMore'), a = m.getBoundingClientRect(); if (m.hidden || a.width < 44 || a.height < 44 || a.right > innerWidth || cells.some((c) => hit(c.getBoundingClientRect(), a)) || Math.abs(a.top - cells[0].getBoundingClientRect().top) > 1) bad.push('≫ のボタンが正しくない'); }
      cells.forEach((c, k) => { const a = P[(__rb.turn - 1 + k) % L], nm = c.querySelector('b.disp:not(.tq-n)'); if (!nm.textContent.startsWith(a.name)) bad.push(k + '番目の技が違う'); if (nm.scrollWidth > nm.clientWidth + 1) bad.push(a.name + 'が切れる');
        const prev = k ? P[(__rb.turn - 2 + k) % L] : null; if (k && !!c.classList.contains('big') !== !!(a.dmg && (a.big || a.doom || prev.rule === 'charge'))) bad.push('大技の印が違う');
        const n = c.querySelector('.tq-n, .t-dmg'), hd = [...c.querySelectorAll('.tq-k s')].filter((e) => e.offsetParent); if (n && hd.some((e) => hit(e.getBoundingClientRect(), n.getBoundingClientRect()))) bad.push(a.name + 'の数字と見出しが重なる'); if (n && k && !n.textContent.startsWith(String(a.dmg))) bad.push('数字が違う'); });
      const t = q('#ticket'); if (hit(q('.ehp'), t) || hit(q('#ename'), t)) bad.push('予告が敵の名前・HPに重なる'); const es = document.getElementById('espd'); if (es.offsetParent && hit(es.getBoundingClientRect(), t)) bad.push('素早さ・防御が隠れる');
      if (t.bottom > q('.slot').top + 1) bad.push('予告が盤に重なる'); if (document.documentElement.scrollHeight > innerHeight + 1) bad.push('画面からはみ出す');
      document.querySelectorAll('.oc-r[data-k="foe"]').forEach((e) => { if (!e.offsetParent) return; const m = e.dataset.say.match(/HP (\d+)から(\d+)/), i = e.querySelector('.oc-bar i'), s = e.querySelector('.oc-bar s'); if (Math.abs(parseFloat(i.style.width) - m[2] / E.max * 100) > .2 || Math.abs(parseFloat(s.style.width) - Math.max(0, m[1] - m[2]) / E.max * 100) > .2 || !i.offsetHeight && +m[2]) bad.push('棒の長さが違う'); });
      return bad; }); ok(!r.length, S + lab + (r.length ? ' ' + r.join('・') : ' 2枠・≫・HP・棒が正しい')); };
    await chk('陣立て'); await p.click('#btnStart');
    for (let k = 0; k < 4; k++) { await p.waitForFunction(() => __rb.phase === 'choose' || __rb.phase === 'over', null, { timeout: 30000 }); if (await p.evaluate(() => __rb.phase === 'over')) break; await p.waitForTimeout(700); await p.evaluate(() => { const t = document.getElementById('tip'); if (!t.hidden) document.getElementById('tipOk').click(); }); await chk('ターン' + (k + 1)); await p.click('#btnStay'); await p.waitForTimeout(400); }
    if (await p.evaluate(() => __rb.phase !== 'over')) { await p.waitForFunction(() => __rb.phase === 'choose' || __rb.phase === 'over', null, { timeout: 30000 }); }
    if (await p.evaluate(() => __rb.phase === 'choose')) for (const hp of [1, 12, 40, 999]) { const r = await p.evaluate(async (x) => { __rb.enemy.hp = x; __rb.enemy.max = Math.max(x, __rb.enemy.max); __rb.render(); await new Promise((q) => setTimeout(q, 80));
      return ['btnRotate', 'btnStay'].map((id, i) => { const L = __rb.outlook(i ? __rb.grid : __rb.previewGrid(), !i, !i); return [document.getElementById(id).classList.contains('lit'), document.getElementById(id).disabled ? false : L.dealt > 0 && L.left <= 0 && !L.foeMaybe]; }); }, hp); ok(r.every((x) => x[0] === x[1]), S + '敵HP' + hp + '：倒せる札だけ光る ' + JSON.stringify(r)); }
    ok(!er.length, S + 'エラーなし ' + er.join()); await p.close();
  }
  await b.close(); console.log(ng ? 'NG ' + ng + '件' : '全部OK'); process.exit(ng ? 1 : 0);
})();
