// v5.10.74 指示書（2026-12-21）：戦闘終了後の段階的開示（勝利まとめ→報酬選択）＋図鑑の動き
// 合格の基準（測る前に決めたもの）：
//  A 1枚目「勝利まとめ」：題は「勝利」。★・条件・「いちばん活躍」は出さない。仲間ごとに1行（顔36px・名前、右に「HP 前→後」「回復+N」）。
//    右端のばらつき2px以内。「強化N」は名前の右（名前と同じ高さ帯）、「回復+N」はHPの塊の中。行の中の箱は重ならない。押せるのは「報酬を選ぶ」1つ（高さ56px以上）
//  B 2枚目「報酬選択」：勝利・仲間の顔・回復の札・まとめの行は出さない。報酬は4つ（各行44px以上）、数字の右端のばらつき2px以内
//  C 1枚目→2枚目で枠（.r-card）の位置と大きさの差は0px。320・375・390で横のはみ出し0px・枠の中のスクロール0（切れなし）
//  D 文字：名前14px以上、補助12px以上、どれも11px以上。動きを減らす設定で、誰も回復しない勝利でも1枚目を省かない
//  E 図鑑：2倍速の設定のまま絵を押しても、攻撃の動きは途中で切れない（460ms のあいだ攻撃の動きが続き、そのあと待機に戻る）。
//    図鑑の待機は 700ms、体全体の揺れ（cbIdleW 2.4秒）がある。タイトルの絵の待機の長さは変わらない（素材どおり）。ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const toWin = async (p, W, setup) => {
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(800);
  for (let i = 0; i < 8 && !(await p.evaluate(() => window.__rb.phase === 'prep' || window.__rb.phase === 'choose')); i++) { await p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card[data-i="0"]'); if (c) c.click(); const g = document.getElementById('rvGo'); if (g && !g.disabled) g.click(); }); await p.mouse.click(W / 2, 150); await p.waitForTimeout(500); }
  await p.evaluate(setup);
  // 1ターン戦ってから勝ちにする（HPを減らした仲間が攻撃列で倒れると、攻撃する仲間がいなくなって勝てないことがあった）
  for (let k = 0; k < 40; k++) { if (await p.evaluate(() => !document.getElementById('runv').hidden)) break;
    if (k === 6) { await p.evaluate(() => window.__rb.finishForTest('win')); await p.waitForTimeout(1500); continue; }
    await p.evaluate(() => { const E = window.__rb.enemy; if (E) E.hp = 1; if (!document.getElementById('tip').hidden) document.getElementById('tipOk').click(); const s = document.getElementById('btnStart'); if (s && !s.hidden) s.click(); else { const r = document.getElementById('btnStay'); if (r && !r.hidden) r.click(); } }); await p.waitForTimeout(400); }
  // 会話が開く勝利（初めての敵など）では、会話の札を「あとで」で閉じてから勝利まとめが出る
  for (let k = 0; k < 10 && await p.evaluate(() => document.getElementById('runv').hidden); k++) { await p.evaluate(() => { const l = document.getElementById('tcLater'); if (l && !document.getElementById('talkCard').hidden) l.click(); const s = document.getElementById('tkSkip'); if (s && s.offsetParent) s.click(); }); await p.waitForTimeout(500); }
  await p.waitForTimeout(1200);
};
const SNAP = () => { const B = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? [r.left, r.top, r.right, r.bottom] : null; }, over = (a, b) => a && b && a[0] < b[2] - 0.5 && b[0] < a[2] - 0.5 && a[1] < b[3] - 0.5 && b[1] < a[3] - 0.5;
  const vis = (e) => !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0;
  const card = document.querySelector('#runv .r-card'), fs = (e) => (e ? parseFloat(getComputedStyle(e).fontSize) : 99);
  const rows = [...document.querySelectorAll('#rvWin .ws-r')].map((r) => { const q = (s) => r.querySelector(s), P = [q('.uc-disc'), q('.ws-nm'), q('.ws-up'), q('.ws-ft'), q('.ws-g')].map(B), ov = [];
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) if (over(P[i], P[j])) ov.push(i + '-' + j);
    const nm = P[1], up = P[2], upMid = up && (up[1] + up[3]) / 2;
    return { disc: P[0] && Math.round(P[0][2] - P[0][0]), ftR: P[3] && P[3][2], gR: P[4] && P[4][2], ov, upOk: !up || (upMid > nm[1] && upMid < nm[3] && up[0] >= nm[2]), gIn: !!q('.ws-hp .ws-g'), ft: q('.ws-ft').textContent, g: q('.ws-g').textContent, fs: [fs(q('.ws-nm')), fs(q('.ws-ft')), fs(q('.ws-ft small')), fs(q('.ws-g')), fs(q('.ws-up'))], h: r.getBoundingClientRect().height };
  });
  const cta = [...document.querySelectorAll('#rvCards button')].filter(vis);
  const txt = card.innerText;
  return { card: B(card), cardScroll: card.scrollHeight - card.clientHeight, sw: document.documentElement.scrollWidth - innerWidth, title: document.getElementById('rvTitle').textContent, stars: vis(document.getElementById('rvStars')), mvp: /活躍/.test(txt), rows,
    btns: cta.map((b) => ({ t: b.textContent, h: b.getBoundingClientRect().height, cls: b.className })), roster: [...document.querySelectorAll('#rvRoster .rv-m')].filter(vis).length, healNote: vis(document.getElementById('rvHealNote')), heal: [...document.querySelectorAll('.rv-heal')].filter(vis).length, win: vis(document.getElementById('rvWin')),
    rw: [...document.querySelectorAll('#rvCards .rv-card.rw')].map((c) => ({ h: c.getBoundingClientRect().height, numR: B(c.querySelector('.rw-num'))[2] })), pickFs: fs(document.querySelector('.rv-pick small')) };
};
const SETUP = () => { const R = window.__rb.run; R.members[0].hp = 10; R.members[2].hp = 14; R.members[1].up = { atk: window.__rb.EXP.up.atk * 2 }; R.members[1].hp = R.members[1].max - 3; };
(async () => {
  const b = await launch();
  for (const [W, H] of [[320, 568], [375, 667], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ name: 't51074.html' })); await p.waitForTimeout(400); await toWin(p, W, SETUP);
    const a = await p.evaluate(SNAP), n = await p.evaluate(() => window.__rb.run.members.length);
    const R = a.rows, rr = R.map((r) => r.ftR).concat(R.map((r) => r.gR));
    ok(a.title === '勝利' && !a.stars && !a.mvp && R.length === n && R.every((r) => r.disc === 36 && /^HP \d+→\d+\/\d+$/.test(r.ft.replace(/\s+/g, ' ').replace('→ ', '→')) && /^回復\+\d+$/.test(r.g) && r.gIn), W + ' A 勝利まとめ：★・活躍なし、' + R.length + '行 ' + JSON.stringify(R.map((r) => [r.ft, r.g])));
    ok(Math.max(...rr) - Math.min(...rr) <= 2 && R.every((r) => !r.ov.length && r.upOk) && R.some((r) => r.fs[4] < 99), W + ' A 右端のばらつき ' + (Math.max(...rr) - Math.min(...rr)).toFixed(1) + 'px・重なりなし・強化は名前の右 ' + JSON.stringify(R.map((r) => r.ov)));
    ok(a.btns.length === 1 && a.btns[0].t === '報酬を選ぶ' && a.btns[0].h >= 56 && /primary/.test(a.btns[0].cls), W + ' A 押せるのは「報酬を選ぶ」だけ（高さ ' + (a.btns[0] && a.btns[0].h) + '）');
    ok(R.every((r) => r.fs[0] >= 14 && r.fs.slice(1).every((x) => x >= 12)) && R.every((r) => r.h >= 44), W + ' D 文字 ' + JSON.stringify(R[0].fs) + '・行の高さ ' + R.map((r) => Math.round(r.h)).join('/'));
    if (W === 320) await p.screenshot({ path: require('path').join(__dirname, 'out', 'v51074_320_1.png') });
    await p.click('#rvCards .rv-cta'); await p.waitForTimeout(700);
    const c = await p.evaluate(SNAP), nr = c.rw.map((x) => x.numR);
    ok(c.title === '報酬を1つ選ぶ' && !c.win && c.roster === 0 && !c.heal && !c.healNote && !c.stars && c.rw.length === 4 && c.rw.every((x) => x.h >= 44) && Math.max(...nr) - Math.min(...nr) <= 2, W + ' B 報酬選択：報酬4つだけ・数字の右端 ' + nr.map(Math.round).join('/'));
    const d = a.card.map((v, i) => Math.abs(v - c.card[i]));
    ok(Math.max(...d) === 0 && a.sw <= 0 && c.sw <= 0 && a.cardScroll <= 0 && c.cardScroll <= 0, W + ' C 枠の差 ' + Math.max(...d) + 'px・はみ出し ' + a.sw + '/' + c.sw + '・枠のスクロール ' + a.cardScroll + '/' + c.cardScroll);
    ok(c.pickFs >= 12, W + ' D 注記の文字 ' + c.pickFs + 'px');
    if (W === 320) await p.screenshot({ path: require('path').join(__dirname, 'out', 'v51074_320_2.png') });
    ok(!errs.length, W + ' ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  { // D 動きを減らす設定・誰も回復しない勝利でも、1枚目を省かない
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ name: 't51074.html' })); await p.waitForTimeout(400); await toWin(p, 390, () => {});
    const a = await p.evaluate(SNAP);
    ok(a.title === '勝利' && a.rows.length > 0 && a.btns.length === 1 && a.rows.every((r) => /回復\+0/.test(r.g)), 'D 動きを減らす・回復なしでも勝利まとめが出る ' + JSON.stringify(a.rows.map((r) => r.g)));
    ok(!errs.length, 'D ページのエラーなし ' + errs.join(' / ')); await ctx.close();
  }
  { // E 図鑑（2倍速の設定のまま）
    const ctx = await b.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('rb-fast', '1'); localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-exp', JSON.stringify({ runs: 3, clears: 1, ach: { first: 1 }, won: { 'std:1': 1 } })); } catch (e) { /* */ } });
    await p.goto(testPage({ name: 't51074z.html' })); await p.waitForTimeout(600); await p.click('#press').catch(() => {}); await p.click('#cover').catch(() => {}); await p.waitForTimeout(1200);
    const title = await p.evaluate(() => { const sv = document.querySelector('#cStage svg.mimu'); const a = sv && sv.__ma && sv.__ma[0]; return a ? a.effect.getTiming().duration : null; });
    await p.click('#zukanBtn'); await p.waitForTimeout(400);
    const i = await p.$eval('#zkGrid .zk-card:not(.unk)', (c) => c.dataset.i); await p.click('#zkGrid .zk-card[data-i="' + i + '"]'); await p.waitForTimeout(600);
    const idle = await p.evaluate(() => { const sv = document.querySelector('#zkBig svg.mimu'), a = sv.__ma && sv.__ma[0], cs = getComputedStyle(sv); return { d: a ? a.effect.getTiming().duration : null, it: a ? a.effect.getTiming().iterations : null, an: cs.animationName, ad: cs.animationDuration }; });
    ok(idle.d === 700 && idle.it === Infinity && idle.an === 'cbIdleW' && idle.ad === '2.4s', 'E 図鑑の待機 700ms・体全体の揺れ ' + JSON.stringify(idle));
    // 押してから待機に戻るまでの時間を、ページの中で測る（2倍速で割ると約260msで戻っていた）
    await p.evaluate(() => { const sv = document.querySelector('#zkBig svg.mimu'); window.__z = { sv, m0: sv.__ma }; document.getElementById('zkBig').addEventListener('click', () => { const z = window.__z; z.t0 = performance.now(); z.atk = z.sv.__ma; setTimeout(() => { const a = z.atk[0]; z.at = { d: a.effect.getTiming().duration, it: a.effect.getTiming().iterations, rate: a.playbackRate }; const tick = () => { if (z.sv.__ma !== z.atk) { z.back = Math.round(performance.now() - z.t0); const b = z.sv.__ma[0]; z.end = { d: b && b.effect.getTiming().duration, it: b && b.effect.getTiming().iterations }; } else requestAnimationFrame(tick); }; tick(); }, 0); }); });
    await p.click('#zkBig'); await p.waitForTimeout(1200);
    const z = await p.evaluate(() => ({ at: window.__z.at, back: window.__z.back, end: window.__z.end }));
    ok(z.at && z.at.d === 460 && z.at.it === 1 && z.at.rate === 1 && z.back >= 440 && z.back <= 700 && z.end.d === 700 && z.end.it === Infinity, 'E 2倍速の設定でも図鑑の攻撃は切れない（460ms 等速→' + z.back + 'ms で待機） ' + JSON.stringify(z));
    ok(title == null || title !== 700, 'E タイトルの絵の待機の長さは素材どおり（' + title + 'ms）');
    const fast = await p.evaluate(() => localStorage.getItem('rb-fast'));
    ok(fast === '1', 'E 2倍速の設定は残る（次の戦闘は2倍速）');
    const sw = await p.evaluate(() => { const d = document.getElementById('zkDetail'); return { sw: document.documentElement.scrollWidth - innerWidth, dsw: d.scrollWidth - d.clientWidth }; });
    ok(sw.sw <= 0 && sw.dsw <= 0, 'E 320で図鑑の詳しい画面の横はみ出し ' + JSON.stringify(sw));
    ok(!errs.length, 'E ページのエラーなし ' + errs.join(' / ')); await ctx.close();
  }
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
