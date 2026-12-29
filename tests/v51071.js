// v5.10.71：勝利・報酬画面の数字と文言（修正指示書 2026-12-20・本人「効果が一目で分からない」）
//  1 右端は「何が（言葉）／数字／新規・重ね」。増える量は +N・-N、入れ替え・補充の最大HPは「+」なし。4行とも同じ高さ、数字の右端がそろう（2px以内）
//  2 効果の文は2行に収まり切れない（行の箱からはみ出さない）。名前も切れない。横はみ出し0px
//  3 i・右端の言葉・数字・印の箱が重ならない。i を押すと説明が出て、報酬は選ばれない。続けて2回押しても報酬は1回
//  4 注記は「（敵からこぼれた灯。遠征中は残る・iで説明）」で、色は赤・橙・金でなく、背景とのコントラスト4.5以上。右端の「›」はない
//  5 上の顔のバッジは「HP+N」（戦闘のあとの回復）と「強化N」（突入技の強化の回数）で、11px以上・重ならない
//    （v5.10.74 から：勝利まとめの行の「回復+N」と「強化N」）
//  6 行の読み上げ（aria-label）に、画面の数字がそのまま入る。ページのエラーなし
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
const SNAP = () => { const B = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, over = (a, b) => a && b && a[0] < b[2] - 0.5 && b[0] < a[2] - 0.5 && a[1] < b[3] - 0.5 && b[1] < a[3] - 0.5;
  const rows = [...document.querySelectorAll('#rvCards .rv-card.rw')].map((c) => { const q = (s) => c.querySelector(s), L = q('.rw-line'), N = q('.rv-txt b');
    const parts = [q('.rv-info'), q('.rw-lab'), q('.rw-num'), q('.rw-mk')].map(B), ov = [];
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) if (parts[i] && parts[j] && q('.rw-lab').textContent && over(parts[i], parts[j])) ov.push(i + '-' + j);
    return { rect: B(c), h: c.getBoundingClientRect().height, lab: q('.rw-lab').textContent, num: q('.rw-num').textContent, mk: q('.rw-mk') ? q('.rw-mk').textContent : '', numR: B(q('.rw-num'))[2], lineOver: L.scrollHeight - L.clientHeight, lines: Math.round(L.scrollHeight / parseFloat(getComputedStyle(L).lineHeight)), nameCut: N.scrollWidth - N.clientWidth, ov, aria: c.getAttribute('aria-label') || '', after: getComputedStyle(c, '::after').display, name: N.textContent }; });
  const note = document.querySelector('.rv-pick small'), bg = (e) => { for (let n = e; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return 'rgb(255,255,255)'; };
  const badges = window.__wsB || [];   // v5.10.74：顔のバッジは勝利まとめの行の「強化N」「回復+N」（toWin で測った）
  const bOv = []; badges.forEach((a, i) => badges.forEach((b, j) => { if (j > i && a.m === b.m && over(a.r, b.r)) bOv.push(a.t + '×' + b.t); }));
  return { rows, note: note && { t: note.textContent, c: getComputedStyle(note).color, bg: bg(note) }, badges: badges.map((x) => [x.t, x.fs]), bOv, sw: document.documentElement.scrollWidth - innerWidth };
};
const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => +x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
(async () => {
  const b = await launch();
  for (const [W, H] of [[320, 568], [375, 667], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ name: 't51071.html' })); await p.waitForTimeout(400); await toWin(p, W);
    const s = await p.evaluate(SNAP), R = s.rows, hs = R.map((r) => Math.round(r.h)), nr = R.map((r) => r.numR);
    const fmt = R.every((r) => (/呼び戻す/.test(r.name) ? /^\d+$/.test(r.num) : r.num === '' || /^[+\-−]\d+(\/回)?$/.test(r.num)) && (/呼び戻す/.test(r.name) ? r.mk === '' : /^(新規|重ね)$/.test(r.mk)));
    ok(R.length === 4 && hs.every((h) => h === hs[0]) && Math.max(...nr) - Math.min(...nr) <= 2 && fmt, W + ' 1 右端「言葉／数字／印」・高さ ' + hs[0] + '・数字の右端 ' + nr.map(Math.round).join('/') + ' ' + JSON.stringify(R.map((r) => r.lab + r.num + ' ' + r.mk)));
    ok(R.every((r) => r.lineOver <= 1 && r.lines <= 4 && r.nameCut <= 0) && s.sw <= 0, W + ' 2 効果の文は4行まで（v5.10.79：行を枠いっぱいに高くした。指示書 2026-12-22 項目6）・切れなし・名前も切れない・横はみ出し ' + s.sw + ' ' + JSON.stringify(R.map((r) => [r.lines, r.lineOver, r.nameCut])));
    ok(R.every((r) => !r.ov.length && r.after === 'none'), W + ' 3 i・言葉・数字・印の箱が重ならない・右端の「›」なし ' + JSON.stringify(R.map((r) => r.ov)));
    const cr = s.note ? contrast(s.note.c, s.note.bg) : 0, m = s.note ? s.note.c.match(/\d+/g).map(Number) : [0, 0, 0], warm = m[0] > 150 && m[0] > m[2] + 40;
    ok(s.note && s.note.t === '（敵からこぼれた灯。遠征中は残る・iで説明）' && !warm && cr >= 4.5, W + ' 4 注記の文と色（' + (s.note ? s.note.c + ' / ' + s.note.bg : '') + '・コントラスト ' + cr.toFixed(2) + '）');
    ok(s.badges.some((x) => /^回復\+\d+$/.test(x[0])) && s.badges.some((x) => /^強化\d+$/.test(x[0])) && s.badges.every((x) => x[1] >= 11) && !s.bOv.length, W + ' 5 顔のバッジ ' + JSON.stringify(s.badges) + ' 重なり ' + JSON.stringify(s.bOv));
    ok(R.every((r) => r.aria.includes(r.lab + r.num) && r.aria.includes(r.mk)), W + ' 6 読み上げに画面の数字 ' + JSON.stringify(R.map((r) => r.aria.slice(-16))));
    if (W === 320) {
      const before = JSON.stringify(R.map((r) => r.rect));
      const box = await p.evaluate(() => { const r = document.querySelector('#rvCards .rv-card.rw[data-i="1"] .rv-info').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
      const t0 = await p.evaluate(() => JSON.stringify(window.__rb.run.members.map((m) => [m.max, JSON.stringify(m.up || {})])) + (window.__rb.run.relics || []).join());
      await p.mouse.click(box.x, box.y); await p.waitForTimeout(500);
      const st = await p.evaluate(() => { const d = document.getElementById('rvDetail'); return { bub: !!d && !d.hidden && d.getBoundingClientRect().height > 0, n: document.querySelectorAll('#rvCards .rv-card.rw').length, vis: !document.getElementById('runv').hidden }; });
      const t1 = await p.evaluate(() => JSON.stringify(window.__rb.run.members.map((m) => [m.max, JSON.stringify(m.up || {})])) + (window.__rb.run.relics || []).join());
      const after = JSON.stringify((await p.evaluate(SNAP)).rows.map((r) => r.rect));
      await p.screenshot({ path: require('path').join(__dirname, 'out', 'v51071_320_info.png') });
      ok(st.bub && st.n === 4 && st.vis && t0 === t1 && before === after, '3 i を押すと説明が出て、報酬は選ばれない・行は動かない ' + JSON.stringify(st));
      const t2 = await p.evaluate(() => +window.__rb.run.tend || 0), hi = await p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card.rw')].findIndex((c) => /鍛錬/.test(c.textContent)));
      await p.evaluate((i) => { const c = document.querySelector('#rvCards .rv-card[data-i="' + i + '"]'); c.click(); c.click(); }, hi); await p.waitForTimeout(800);
      const t3 = await p.evaluate(() => +window.__rb.run.tend || 0);
      ok(hi >= 0 && t3 === t2 + 2, '3 続けて2回押しても報酬は1回（大きな鍛錬＝鍛錬2回分。' + t2 + '→' + t3 + '）');
    }
    ok(!errs.length, W + ' 6 ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
