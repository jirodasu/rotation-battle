// v5.10.79（指示書 2026-12-22）画面：地図・報酬・勝利まとめ・敵紹介・吹き出し（320/375/390）
// 合格の基準（測る前に決めたもの）：
//  M 地図：「いまここ」の文字なし。見出しに深さ・章・地点n/10。凡例に地図のアイコン全部。後光が地点に重ならない・枠で切れない。次に行ける地点が現在地より明るい。現在地に白い輪。見出し・凡例の切れ0
//  W 勝利まとめ：「報酬を選ぶ」の下端が画面の高さの85%以上。回復の行は同じ高さ・数字の右端がそろう（差2px以下）
//  R 報酬：4行が同じ高さ、最下行の下端が画面の高さの85%以上。左の説明に数字がない（右端と同じ数字の重なり0）。切れ0・名前の切れ0・数字の右端の差2px以下・i の押せる広さ44×44以上
//  E 敵紹介：右端の全部に「誰に」と単位（ダメ）か、何をするか。2回以上は合計。切れ0・右端の差2px以下
//  H 「回せば、倒れずにすむ」の吹き出しが、名前・HPの札を覆わない
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const toWin = async (p, W) => {
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(800);
  for (let i = 0; i < 8 && !(await p.evaluate(() => window.__rb.phase === 'prep' || window.__rb.phase === 'choose')); i++) { await p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); if (c) c.click(); const g = document.getElementById('rvGo'); if (g && g.getBoundingClientRect().width) g.click(); }); await p.waitForTimeout(800); }
  await p.evaluate(() => { const R = window.__rb.run; R.members[0].hp = 10; R.members[1].up = { atk: window.__rb.EXP.up.atk * 2 }; });   // 戦闘のあとの回復と、強化2回のバッジを出す
  for (let k = 0; k < 40; k++) { if (await p.evaluate(() => !document.getElementById('runv').hidden && document.querySelectorAll('#rvCards .rv-card.rw').length === 4)) break;
    // v5.10.74：勝利まとめ（1枚目）のバッジを測ってから「報酬を選ぶ」
    if (await p.evaluate(() => !!document.querySelector('#rvCards .rv-cta'))) { await p.waitForTimeout(500); await p.evaluate(() => { const B = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }; window.__wsB = [...document.querySelectorAll('#rvWin .ws-up, #rvWin .ws-g')].map((e) => ({ t: e.textContent, fs: parseFloat(getComputedStyle(e).fontSize), r: B(e), m: e.closest('.ws-r') })); }); await p.click('#rvCards .rv-cta'); await p.waitForTimeout(500); continue; }
    await p.evaluate(() => { const E = window.__rb.enemy; if (E) E.hp = 1; if (!document.getElementById('tip').hidden) document.getElementById('tipOk').click(); const s = document.getElementById('btnStart'); if (s && !s.hidden) s.click(); else { const r = document.getElementById('btnStay'); if (r && !r.hidden && !r.disabled) r.click(); } }); await p.waitForTimeout(700); }
  await p.waitForTimeout(2500);
  for (let k = 0; k < 6 && await p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card.rw'); return !c || getComputedStyle(c).visibility === 'hidden' || +getComputedStyle(c).opacity < 1; }); k++) { await p.mouse.click(W / 2, 150); await p.waitForTimeout(700); }
  await p.waitForTimeout(800);
};

(async () => {
  const b = await launch();
  for (const [W, H] of [[320, 568], [375, 667], [390, 844]]) {
    // M
    { const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage();
      await p.goto(testPage({ name: 't51079m.html' })); await p.waitForTimeout(600); await p.click('#cover'); await p.waitForTimeout(400); await p.click('#begin'); await p.waitForTimeout(900);
      for (const k of [0, 2, 3, 5]) {
        await p.evaluate((k) => { const R = window.__rb, N = R.ROUTE.nodes; let id = 'start'; const path = []; for (let i = 0; i < k; i++) { id = N[id].next[0]; path.push(id); } R.run.path = path; R.run.node = k; R.run.choices = R.routeChoices(); R.expShowMap([]); }, k);
        await p.waitForTimeout(500);
        const m = await p.evaluate(() => { const B = (e) => e.getBoundingClientRect(); const sv = document.querySelector('#rvTrack svg'), r = B(sv);
          const seals = [...sv.querySelectorAll('.rt-n.mk')].map((g) => B(g.querySelector('.seal')));
          const glows = [...sv.querySelectorAll('circle[fill="url(#rtaGlow)"]')].map(B);
          const ov = glows.filter((gb) => seals.some((sd) => { const d = Math.hypot((sd.left + sd.right) / 2 - (gb.left + gb.right) / 2, (sd.top + sd.bottom) / 2 - (gb.top + gb.bottom) / 2); return d > 2 && d < gb.width / 2 + sd.width / 2 - 1; })).length;
          const edge = glows.filter((gb) => gb.left < r.left - .5 || gb.right > r.right + .5 || gb.top < r.top - .5 || gb.bottom > r.bottom + .5).length;
          const lum = (st) => { const e = sv.querySelector('.rt-n.mk.' + st + ' .seal'); if (!e) return -1; const c = getComputedStyle(e).fill.match(/\d+/g).map(Number); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
          const hd = document.querySelector('.rt-hd'), lg = document.querySelector('.rt-lg'), lb = [...sv.querySelectorAll('.lb')];   // v5.10.82：凡例はやめ、地点の下の字と敵の顔に替えた
          const icons = new Set([...sv.querySelectorAll('.rt-n.mk')].map((g) => g.getAttribute('class').match(/k-(\w+)/)[1]));
          const cut = [hd, ...lb].filter((e) => (e === hd && e.scrollWidth > e.clientWidth + 1) || B(e).right > innerWidth + .5 || B(e).left < -.5).length;
          return { txt: /いまここ/.test(document.getElementById('runv').innerText), hd: hd.textContent, lg: !!lg, face: [...sv.querySelectorAll('.k-battle.mk, .k-fort.mk, .k-boss.mk')].every((g) => g.querySelector('.rtfc')), camp: [...sv.querySelectorAll('.k-camp.mk.avail, .k-camp.mk.locked')].every((g) => g.querySelector('.lb')), icons: [...icons], ov, edge, av: lum('avail'), here: lum('here'), ring: !!sv.querySelector('.here-o'), cut, sw: document.documentElement.scrollWidth - innerWidth }; });
        ok(!m.txt && /深さ\d+　第\d章 .+　地点\d+\/10/.test(m.hd) && !m.lg && m.face && m.camp, W + ' M' + k + ' 文字の札なし・見出し「' + m.hd + '」・戦う地点に顔・休息と出来事に字（凡例なし）');
        ok(m.ov === 0 && m.edge === 0 && m.av > m.here && m.ring && m.cut === 0 && m.sw <= 0, W + ' M' + k + ' 後光の重なり' + m.ov + '・枠の見切れ' + m.edge + '・明るさ 次' + Math.round(m.av) + '＞現在地' + Math.round(m.here) + '・白い輪' + m.ring + '・切れ' + m.cut);
      }
      await ctx.close(); }
    // W・R
    { const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
      await p.goto(testPage({ name: 't51079r.html' })); await p.waitForTimeout(400);
      await p.evaluate(() => { new MutationObserver(() => { if (!window.__wm && document.querySelector('#rvCards .rv-cta') && document.querySelectorAll('#rvWin .ws-r').length) { setTimeout(() => { const B = (e) => e.getBoundingClientRect(); const cta = document.querySelector('#rvCards .rv-cta'); if (!cta) return; window.__wm = { cta: B(cta).bottom, H: innerHeight, rows: [...document.querySelectorAll('#rvWin .ws-r')].map((r) => ({ h: Math.round(B(r).height), g: B(r.querySelector('.ws-g')).right, f: B(r.querySelector('.ws-ft')).right })) }; }, 600); } }).observe(document.body, { subtree: true, childList: true }); });
      await toWin(p, W); await p.waitForTimeout(400);
      const w = await p.evaluate(() => window.__wm);
      ok(!!w && w.cta >= w.H * 0.85 && new Set(w.rows.map((r) => r.h)).size === 1 && Math.max(...w.rows.map((r) => r.g)) - Math.min(...w.rows.map((r) => r.g)) <= 2, W + ' W 勝利まとめ：報酬を選ぶの下端 ' + (w && Math.round(w.cta)) + '/' + H + '（' + (w && Math.round(w.cta / w.H * 100)) + '%）・行の高さ ' + (w && JSON.stringify(w.rows.map((r) => r.h))));
      const r = await p.evaluate(() => { const B = (e) => e.getBoundingClientRect(); return [...document.querySelectorAll('#rvCards .rv-card.rw')].map((c) => { const cb = B(c), L = c.querySelector('.rw-line'), i = c.querySelector('.rv-info'); let hit = null;
        if (i) { const q = B(i), cx = (q.left + q.right) / 2, cy = (q.top + q.bottom) / 2; hit = [[-21, -21], [21, -21], [-21, 21], [21, 21]].filter(([dx, dy]) => { const e = document.elementFromPoint(cx + dx, cy + dy); return e && e.closest('.rv-info') === i; }).length; }
        return { h: Math.round(cb.height), bottom: cb.bottom, line: L.textContent, nums: [...c.querySelectorAll('.rw-num')].map((x) => x.textContent), rel: [...c.querySelectorAll('.rw-num')].map((x) => cb.right - B(x).right), cut: L.scrollHeight - L.clientHeight, nameCut: c.querySelector('.rv-txt b').scrollWidth - c.querySelector('.rv-txt b').clientWidth, hit }; }); });
      const rel = r.flatMap((x) => x.rel), dup = r.filter((x) => /\d/.test(x.line.replace(/強化2回目|2回目|1本目|1回ごと|1人/g, '')) );
      ok(r.length === 4 && new Set(r.map((x) => x.h)).size === 1 && Math.max(...r.map((x) => x.bottom)) >= H * 0.85, W + ' R 4行が同じ高さ ' + r[0].h + 'px・最下行の下端 ' + Math.round(Math.max(...r.map((x) => x.bottom))) + '/' + H);
      ok(!dup.length, W + ' R 左の説明に数字なし（右端と重ならない） ' + JSON.stringify(dup.map((x) => x.line)));
      ok(r.every((x) => x.cut <= 1 && x.nameCut <= 0) && Math.max(...rel) - Math.min(...rel) <= 2, W + ' R 切れ0・名前の切れ0・右端の差 ' + (Math.max(...rel) - Math.min(...rel)).toFixed(1) + 'px');
      ok(r.every((x) => x.hit === 4), W + ' R i の押せる広さ 44×44（四隅が i に当たる） ' + JSON.stringify(r.map((x) => x.hit)));
      ok(!errs.length, W + ' R ページのエラーなし ' + errs.join(' / '));
      await ctx.close(); }
    // E
    for (const q of ['?qa&ch=1&loc=3&depth=1&v=none', '?qa&ch=2&loc=6&v=swarm&depth=1']) {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage();
      await p.goto(testPage({ name: 't51079e.html' }) + q); await p.waitForTimeout(1500); await p.evaluate(() => { if (!document.getElementById('tip').hidden) document.getElementById('tipOk').click(); });
      await p.click('#eart').catch(() => {}); await p.waitForTimeout(500);
      const e = await p.evaluate(() => { const B = (e) => e.getBoundingClientRect(); const sh = document.getElementById('foeSheet'); if (sh.hidden) return null; return { sh: B(sh).bottom, rows: [...sh.querySelectorAll('.ep')].map((x) => { const d = x.querySelector('.ep-d'), r = B(x); return { t: d.innerText.replace(/\s+/g, ' '), rel: r.right - B(d).right, cut: [...x.querySelectorAll('*')].filter((y) => y.scrollWidth > y.clientWidth + 1 || B(y).right > r.right + .5).length }; }) }; });
      ok(!!e && e.rows.length && e.rows.every((x) => /に|ためる|縛る|回復|防御/.test(x.t) && (/ダメ/.test(x.t) || /—|\+|防\+/.test(x.t)) && (!/×\d/.test(x.t) || /計\d+/.test(x.t))), W + ' E 右端に誰に・単位・合計 ' + JSON.stringify(e && e.rows.map((x) => x.t)));
      ok(!!e && e.rows.every((x) => !x.cut) && Math.max(...e.rows.map((x) => x.rel)) - Math.min(...e.rows.map((x) => x.rel)) <= 2 && e.sh <= H, W + ' E 切れ0・右端の差2px以下・画面に収まる');
      await ctx.close(); }
    // H
    { const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage();
      await p.goto(testPage({ name: 't51079h.html' })); await p.waitForTimeout(600); await p.click('#cover'); await p.waitForTimeout(400); await p.click('#begin'); await p.waitForTimeout(900);
      const tip = () => p.evaluate(() => { if (!document.getElementById('tip').hidden) document.getElementById('tipOk').click(); });
      for (let i = 0; i < 30 && !(await p.evaluate(() => window.__rb.phase === 'prep')); i++) { await tip(); await p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); if (c) c.click(); const g = document.getElementById('rvGo'); if (g && !g.disabled && g.offsetParent) g.click(); }); await p.waitForTimeout(400); }
      await tip(); await p.click('#btnStart'); for (let i = 0; i < 80 && !(await p.evaluate(() => window.__rb.phase === 'choose')); i++) { await tip(); await p.waitForTimeout(150); }
      await tip();
      await p.evaluate(() => { const R = window.__rb, E = R.enemy; E.hp = E.max = 300; E.pattern = E.pattern.map(() => ({ name: 'なぎはらい', glyph: '薙', rule: 'all', dmg: 9 })); R.grid[0].forEach((u) => { if (u) u.hp = 4; }); R.grid[1].forEach((u) => { if (u) u.hp = Math.max(u.hp, 20); }); R.render(); });
      await p.waitForTimeout(1200);
      const h = await p.evaluate(() => { const B = (e) => e.getBoundingClientRect(); const d = document.getElementById('saveHint'); if (!d || d.hidden) return null; const a = B(d); return [...document.querySelectorAll('#board .tok .nm')].filter((e) => { const q = B(e); return q.width && Math.min(a.right, q.right) - Math.max(a.left, q.left) > 1 && Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top) > 1; }).map((e) => e.textContent); });
      ok(Array.isArray(h) && h.length === 0, W + ' H 吹き出しが名前・HPを覆わない ' + JSON.stringify(h));
      await ctx.close(); }
  }
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
