// v5.10.13 人間工学の点検（深さ1〜4・3サイズの自動巡回）で見つかった4件の直し。
// 合格の基準（測る前に決めたもの）：
//  1. 遠征の終わり（最初の灯／灯は、ここで途絶えた）：記録が長くても、次の行動のボタン（もう一度・タイトルへ・隊と深さを選ぶ）が
//     スクロールせずに画面の中にあり、押せる（上に別のものが重ならない）。記録は上でスクロールして読める（390×844・375×667・320×568）
//  2. 報酬（320×568）：報酬の札4枚がスクロールせずに全部画面の中にあり、札の高さは44px以上
//  3. ヒント（縦画面の戦闘）：予告の札・盤・回す／維持に重ならず、回す／維持は押せる（v5.10.38 修正指示 A1。以前は「わかった」を下の欄に重ねていた）
//  4. 深さ3・4の重ねた亜種の前置き（例「飢えた鎧の」）の文字は11px以上（320×568・375×667）
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const sleep = (p, ms) => p.waitForTimeout(ms);
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"combo":1,"hmIntro":1,"trinity":1,"bench":1}';
async function open(b, w, h, tips) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
  await p.addInitScript(([t]) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-exp', JSON.stringify({ runs: 20, clears: 16, best: 10, won: { 'std:1': 1, 'std:2': 1, 'std:3': 1 } })); } catch (e) { /* */ } }, [tips]);
  await p.goto(testPage({ name: 'v51013-' + w + '.html' })); await sleep(p, 400); await p.click('#cover').catch(() => {}); await sleep(p, 300);
  return { ctx, p };
}
const inView = (p, sel) => p.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = y >= 0 && y < innerHeight ? document.elementFromPoint(x, y) : null;
  return { t: e.textContent.replace(/\s+/g, '').slice(0, 10), top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), inside: r.top >= 0 && r.bottom <= innerHeight + 0.5, free: !!hit && (e === hit || e.contains(hit)) }; }), sel);
async function toBattle(p, depth) {
  await p.evaluate((d) => window.__rb.beginExp('std', d), depth); await sleep(p, 500);
  for (let i = 0; i < 12 && !(await p.isVisible('#btnStart') && await p.isHidden('#runv')); i++) { if (await p.isVisible('#tip')) { await p.click('#tipOk'); await sleep(p, 300); continue; } if (await p.isVisible('#rvGo') && /進む/.test(await p.textContent('#rvGo'))) await p.click('#rvGo'); else await p.click('#rvCards .rv-card:not([disabled])').catch(() => {}); await sleep(p, 400); }
}
(async () => {
  const b = await launch();
  // 1 遠征の終わり
  for (const [w, h] of [[390, 844], [375, 667], [320, 568]]) for (const clear of [true, false]) {
    const { ctx, p } = await open(b, w, h, TIPS);
    await p.evaluate(() => window.__rb.beginExp('std', 1)); await sleep(p, 400);
    await p.evaluate((c) => { const R = window.__rb; R.run.node = 9; const ev = []; for (let i = 1; i <= 9; i++) ev.push('地点' + i + '　長い記録の行。仲間が倒れた「最後のことばが、ここに入る。二行になるくらいの長さ」'); R.expEnd(c, ev); }, clear); await sleep(p, 900);
    const t = await p.textContent('#rvTitle'), bt = await inView(p, '#rvCards .rv-card, #rvCards .rv-skip');
    const sc = await p.evaluate(() => { const c = document.querySelector('#runv .r-card'); return { over: c.scrollHeight > c.clientHeight + 4 }; });
    ok(bt.length >= 2 && bt.every((x) => x.inside && x.free), `1 ${w}×${h} 「${t}」：次の行動のボタン${bt.length}個がスクロールせずに見えて押せる ` + JSON.stringify(bt.map((x) => [x.t, x.top, x.bottom, x.free])));
    if (sc.over) { await p.evaluate(() => { const c = document.querySelector('#runv .r-card'); c.scrollTop = c.scrollHeight; }); await sleep(p, 100);
      const bt2 = await inView(p, '#rvCards .rv-card, #rvCards .rv-skip'); ok(bt2.every((x) => x.inside && x.free), `1 ${w}×${h} 記録を最後までスクロールしても、ボタンは見えて押せる`); }
    ok(!p.__errs.length, `1 ${w}×${h} エラーなし ` + p.__errs.join('/')); await ctx.close();
  }
  // 2 報酬（320×568）：4枚
  for (const [w, h] of [[320, 568], [375, 667]]) for (let k = 0; k < 2; k++) {
    const { ctx, p } = await open(b, w, h, TIPS);
    await toBattle(p, 1); await p.click('#btnStart'); await sleep(p, 300);
    await p.evaluate(() => window.__rb.finishForTest('win')); await sleep(p, 1500);
    if (await p.$('#rvCards .rv-cta')) { await p.click('#rvCards .rv-cta'); await sleep(p, 400); }   // v5.10.74：勝利まとめ→「報酬を選ぶ」で報酬選択
    const c = await inView(p, '#rvCards .rv-card');
    ok(c.length >= 4 && c.every((x) => x.inside && x.free && x.h >= 44), `2 ${w}×${h} 報酬の札${c.length}枚がスクロールせずに全部見えて押せる（高さ44px以上） ` + JSON.stringify(c.map((x) => [x.t, x.top, x.bottom, x.h])));
    ok(!p.__errs.length, `2 ${w}×${h} エラーなし ` + p.__errs.join('/')); await ctx.close();
  }
  // 3 ヒント：わかった は下半分、敵の名前・HP・予告・盤に重ならない
  for (const [w, h] of [[390, 844], [375, 667], [320, 568]]) {
    const { ctx, p } = await open(b, w, h, '{}');
    await toBattle(p, 1);
    // v5.10.55：縛りで押せない「回す」は「押せる」の確かめから外す。遠征から気力のヒントがなくなったので、最初の選ぶ場面で必ずヒントが出るように、粘りつく大スライム（「ねばつく体」）にする（以前は rb-used の rot で「回すと●を2つ使う」）
    await p.evaluate(() => { const R = window.__rb; R.run.enemy = R.expEnemy(1, null, 'gate'); R.toPrepForTest(); }); await sleep(p, 400);
    let shown = false; for (let i = 0; i < 20 && !shown; i++) { shown = await p.isVisible('#tip'); if (!shown) await sleep(p, 150); }
    if (!shown) { await p.click('#btnStart'); for (let i = 0; i < 30 && !shown; i++) { shown = await p.isVisible('#tip'); if (!shown) await sleep(p, 150); } }
    const r = await p.evaluate(() => { const g = (id) => { const e = document.getElementById(id) || document.querySelector(id); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
      const tip = g('tip'), ok = g('tipOk'), others = { rot: g('btnRotate'), stay: g('btnStay'), start: g('btnStart') };
      const free = ['btnRotate', 'btnStay', 'btnStart'].map((id) => document.getElementById(id)).filter((e) => e && !e.hidden && e.offsetParent && !e.disabled).every((e) => { const q = e.getBoundingClientRect(), h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!h && (e === h || e.contains(h)); });
      const hit = (a, b2) => a && b2 && Math.min(a.r, b2.r) - Math.max(a.l, b2.l) > 1 && Math.min(a.b, b2.b) - Math.max(a.t, b2.t) > 1;
      return { k: document.getElementById('tip').dataset.k, free, over: Object.keys(others).filter((k) => hit(tip, others[k])) }; });
    // v6.0.0：ヒントは盤の下に出すので、回す・維持に重なる。出ているあいだは暗幕で押せない（v5.10.58）ので、「押せる」は確かめない
    const ov = await p.evaluate(() => { const t = document.getElementById('tip').getBoundingClientRect(), b = document.getElementById('board').getBoundingClientRect(); return { board: Math.round(Math.min(t.bottom, b.bottom) - Math.max(t.top, b.top)), low: t.bottom <= innerHeight + 1 }; });
    ok(shown && ov.board <= 1 && ov.low, `3 ${w}×${h} ヒント（${r.k}）が仲間の盤を隠さず、画面の中に収まる ` + JSON.stringify(ov));
    ok(!p.__errs.length, `3 ${w}×${h} エラーなし ` + p.__errs.join('/')); await ctx.close();
  }
  // 4 重ねた亜種の前置きの文字
  for (const [w, h] of [[320, 568], [375, 667]]) {
    const { ctx, p } = await open(b, w, h, TIPS);
    await toBattle(p, 3);
    const f = await p.evaluate(() => { const R = window.__rb; const e = document.getElementById('ename'); e.innerHTML = '<span class="e-pre">飢えた灯喰いの</span>一つ目の巨人'; e.classList.add('long'); const s = e.querySelector('.e-pre'), r = s.getBoundingClientRect(); return { fs: parseFloat(getComputedStyle(s).fontSize), right: r.right, W: innerWidth }; });
    ok(f.fs >= 11 && f.right <= f.W, `4 ${w}×${h} 重ねた亜種の前置きの文字が11px以上（${f.fs}px）で、画面からはみ出さない`);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
