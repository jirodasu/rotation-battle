// v5.10.26 表示の整理（Jiro さんの指示5つ）。戦闘の数値・ルール・セーブは変えない
//  1 地図：上のアーチ・薔薇窓、下の地下水路・崩れた石・ろうそくを描かない（地の色と両側の柱・メダル・道は残る）
//  2 地図の戦闘の札：「防」「速」を出さない（HP・報酬はそのまま）
//  3 勝利の画面：上の小さな行（環廊・深さ・章・地点）を出さない。回復の一文は「最大HPの20%回復」だけ（v5.10.54 まで30%）
//  4 前の出来事だけの段（ev-first）：章と深さの行を出さない。v5.10.27 から地図の段でも出さない
//  5 戦闘の敵の札の素早さの絵は、敵の詳細の「素早さ」と同じ稲妻
//  どれもページのエラーなし
const { launch, testPage, clickDock } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1 });
const BOLT = 'M13.5 2 5 13.5h6L9.5 22 19 9.5h-6.2Z';
(async () => {
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); } catch (e) { /* */ } }, TIPS);
  await p.goto(testPage()); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(900);
  const m = await p.evaluate(() => { const s = document.querySelector('#rvTrack svg.rt-a'); if (!s) return null;
    return { arch: s.querySelectorAll('.rta-arch').length, candle: s.querySelectorAll('ellipse[fill="#ffcf73"]').length, water: s.querySelectorAll('path[stroke="url(#rtaWater)"]').length, rose: [...s.querySelectorAll('circle')].filter((c) => c.getAttribute('cx') === '180' && c.getAttribute('cy') === '40').length,
      bg: s.querySelectorAll('.rta-bg').length, pillar: s.querySelectorAll('rect[y="100"]').length, seals: s.querySelectorAll('.seal').length, roads: s.querySelectorAll('.rt-l').length }; });
  ok(!!m && m.arch === 0 && m.candle === 0 && m.water === 0 && m.rose === 0 && m.bg === 1 && m.pillar === 2 && m.seals > 3 && m.roads > 3, '1 地図：アーチ・薔薇窓・水路・石・ろうそくなし、地の色・柱・メダル・道は残る ' + JSON.stringify(m));
  const c = await p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  const bt = c.filter((t) => /^(戦闘|章の主) /.test(t));
  ok(bt.length >= 1 && bt.every((t) => /HP ?\d+/.test(t) && !/防 ?\d/.test(t) && !/速 ?\d/.test(t)), '2 地図の戦闘の札に「防」「速」がない ' + JSON.stringify(bt));
  await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(1500);
  await p.click('#btnStart'); await p.waitForSelector('#btnRotate:not([hidden])', { timeout: 60000 }); await p.waitForTimeout(400);
  const ic = await p.evaluate(() => [...document.querySelectorAll('#espd .sic path')].map((x) => x.getAttribute('d')));
  ok(ic[0] === '' + 'M13.5 2 5 13.5h6L9.5 22 19 9.5h-6.2Z' && ic.length === 2, '5 敵の札の素早さの絵は詳細と同じ稲妻 ' + JSON.stringify(ic));
  let win = null;
  for (let i = 0; i < 60 && !win; i++) {
    const ph = await p.evaluate(() => window.__rb.phase);
    if (ph === 'choose') { await p.evaluate(() => { const R = window.__rb; (R.foeList ? R.foeList() : [R.enemy]).forEach((f) => { f.hp = 1; }); }); await p.click('#btnStay'); }
    await p.waitForTimeout(300);
    win = await p.evaluate(() => { const v = document.getElementById('runv'); if (v.hidden || document.getElementById('rvTitle').textContent !== '勝利') return null; const s = document.getElementById('rvSmall');
      return { small: getComputedStyle(s).display, txt: s.textContent, heal: document.getElementById('rvSub').textContent }; });   /* v5.10.74：回復の一文は勝利まとめの上の一文（#rvSub） */
  }
  ok(!!win && win.small === 'none' && win.heal === '最大HPの20%回復', '3 勝利の画面：上の小さな行なし・回復の一文は「最大HPの20%回復」だけ ' + JSON.stringify(win));
  // 4 前の出来事の段（v51019 と同じく段階表示ありで。勝つ → 報酬 → 地図の最初の段）
  process.env.RB_PHASE_HOLD = '1';
  { const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const q = await c2.newPage(); q.on('pageerror', (e) => errs.push(e.message));
    await q.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-exp', JSON.stringify({ runs: 3, clears: 1, best: 10, won: { 'std:1': 1 } })); } catch (e) { /* */ } }, TIPS);
    await q.goto(testPage({ name: 'v51026b.html' })); await q.waitForTimeout(400); await q.click('#cover').catch(() => {}); await q.waitForTimeout(300);
    await q.evaluate(() => window.__rb.beginExp('std', 1)); await q.waitForTimeout(400);
    await q.evaluate(() => { const R = window.__rb; R.run.enemy = R.expEnemy(1); document.getElementById('runv').hidden = true; R.toPrepForTest(); }); await q.waitForTimeout(400);
    await clickDock(q, '#btnStart'); for (let i = 0; i < 40 && !(await q.isVisible('#btnRotate')); i++) await q.waitForTimeout(100);
    await q.evaluate(() => window.__rb.finishForTest('win'));
    for (let i = 0; i < 40; i++) { await q.waitForTimeout(300); if (await q.evaluate(() => /勝利/.test(document.getElementById('rvTitle').textContent))) break; }
    await q.waitForTimeout(1500);
    if (await q.$('#rvCards .rv-cta')) { await q.click('#rvCards .rv-cta'); await q.waitForTimeout(500); }   // v5.10.74：勝利まとめ→「報酬を選ぶ」
    for (let i = 0; i < 4 && !(await q.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card')].some((c) => getComputedStyle(c).visibility !== 'hidden' && c.offsetParent))); i++) { await q.touchscreen.tap(195, 30); await q.waitForTimeout(500); }
    await q.click('#rvCards .rv-card >> nth=0'); await q.waitForTimeout(1500);
    const ev = await q.evaluate(() => ({ ev: document.getElementById('runv').classList.contains('ev-first'), small: getComputedStyle(document.getElementById('rvSmall')).display, txt: document.getElementById('rvSmall').textContent }));
    await q.touchscreen.tap(195, 420); await q.waitForTimeout(800);
    const mp = await q.evaluate(() => ({ ev: document.getElementById('runv').classList.contains('ev-first'), small: getComputedStyle(document.getElementById('rvSmall')).display, txt: document.getElementById('rvSmall').textContent }));
    ok(ev.ev && ev.small === 'none' && !mp.ev && mp.small === 'none', '4 前の出来事の段も地図の段も章と深さの行なし（地図の段は v5.10.27 から） ' + JSON.stringify({ ev, mp }));
    await c2.close(); }
  ok(!errs.length, 'ページのエラーなし ' + errs.join(' / '));
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
