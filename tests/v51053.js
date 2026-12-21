// v5.10.53：溜めの試作（?charge・指示書 2026-12-13）。v5.10.54 で本番に（?charge なしで同じ。保存の分け方はやめた）
//  1 遠征の戦闘で、気力の表示・言葉がどこにも無い（画面の文字・読み上げの名前・遊び方）。回すボタンは毎ターン押せる
//  2 溜めは戦闘の始めで0。「回さない」で+1、最大3（4回目の「回さない」でも3のまま）。回すと0に戻る（全部使う）
//  3 溜め 0・1・2・3 のそれぞれで回し、「回す」の予告の敵のHPと、実際の敵のHPが一致する。突入技の攻撃は 切り上げ(元×(1+0.5×溜め))
//  4 予告の行：「回さない」は「溜め n→n+1」（最大なら「3 最大」）、「回す」は「突入+50×n%」（0なら「なし」）
//  5 次の戦闘の始めで溜めは0。保存の名前は以前のまま（「chg:」は付かない。v5.10.54）
//  6 320・375・390：溜めの目盛りは攻撃列の左の帯の中で、仲間の顔・赤い数字・剣の数字・回す/回さないのボタン・帯の「攻撃」の字と印に重ならない。
//    陣立て→戦闘開始→判断の場面で盤面が動かない
//  7 ?charge を付けても同じ（溜めの目盛りが出て、気力の●は出ない）。ページのエラーなし
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const BASE = testPage({ html, name: 't51053.html' });
async function toBattle(p) {
  await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(1000);
  await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta').catch(() => {}); await p.waitForTimeout(1200);
  for (let i = 0; i < 4; i++) { if (await p.evaluate(() => !!(window.__rb.run && window.__rb.run.map))) break; await p.evaluate(() => { const g = document.getElementById('rvGo'); if (g && g.getBoundingClientRect().width > 0) g.click(); else { const c = document.querySelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); if (c) c.click(); } }); await p.waitForTimeout(900); }
  await p.evaluate(() => { const R = window.__rb; const ids = Object.keys(R.run.map).filter((id) => R.run.map[id].foe && R.routeChoice(id).type === 'battle'); const id = ids[0]; const c = R.routeChoice(id); R.run.node = c.step - 1; R.run.enemy = R.expEnemy(c.step, c.variant, R.run.map[id].foe); document.getElementById('runv').hidden = true; R.toPrepForTest(); });
  await p.waitForTimeout(1200);
}
const waitChoose = async (p) => { for (let i = 0; i < 300; i++) { if (await p.evaluate(() => window.__rb.phase === 'choose' && !document.getElementById('btnStay').hidden && !document.getElementById('btnStay').disabled)) break; await p.waitForTimeout(60); } await p.evaluate(() => { const t = document.getElementById('tip'); if (t && !t.hidden) document.getElementById('tipOk').click(); }); await p.waitForTimeout(150); };
const SNAP = () => { const o = {}; const an = document.getAnimations().map((a) => { const t = a.currentTime, run = a.playState === 'running'; try { a.pause(); a.currentTime = 0; } catch (e) { /* */ } return { a, t, run }; });
  const R = (k, e) => { if (!e || e.offsetParent === null) return; const r = e.getBoundingClientRect(); o[k] = [r.x, r.y, r.width, r.height].map((v) => Math.round(v)); };
  R('舞台', document.getElementById('stage')); R('盤', document.getElementById('board')); document.querySelectorAll('#board .slot').forEach((e) => R('マス' + e.dataset.r + e.dataset.c, e));
  an.forEach(({ a, t, run }) => { try { a.currentTime = t; if (run) a.play(); } catch (e) { /* */ } }); return o; };
(async () => {
  const b = await launch({ files: true });
  // ---- 1〜5（390×844）
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.clear(); } } catch (e) { /* */ } });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE); await toBattle(p);
    await p.click('#btnStart'); await waitChoose(p);
    const kw = await p.evaluate(() => { const app = document.getElementById('app'); const txt = app.innerText + ' ' + [...document.querySelectorAll('[aria-label]')].filter((e) => e.offsetParent !== null).map((e) => e.getAttribute('aria-label')).join(' ') + ' ' + document.getElementById('help').innerText + document.getElementById('help').textContent; return { hit: /気力/.test(txt), at: (txt.match(/.{0,12}気力.{0,12}/) || [''])[0], rotOk: !document.getElementById('btnRotate').disabled }; });
    ok(!kw.hit && kw.rotOk, '1 気力の表示・言葉がどこにも無く、回すボタンは押せる ' + kw.at);
    const st = () => p.evaluate(() => ({ c: window.__rbChg().charge, meter: (document.querySelector('#board .rail.r0 .chg b') || {}).textContent, on: document.querySelectorAll('#board .rail.r0 .chg i.on').length, stayRow: (document.querySelector('#ocStay .oc-chg b') || {}).textContent, rotRow: (document.querySelector('#ocRot .oc-chg b') || {}).textContent }));
    const s0 = await st();
    ok(s0.c === 0 && s0.meter === '0' && s0.on === 0 && s0.stayRow === '0→1' && s0.rotRow === 'なし', '2・4 戦闘の始めは溜め0（目盛り0・予告「0→1」「なし」） ' + JSON.stringify(s0));
    // 敵と仲間が倒れないようにして、回す・回さないを重ねる
    const tough = () => p.evaluate(() => { const R = window.__rb; R.enemy.hp = 900; R.enemy.max = Math.max(R.enemy.max || 0, 900); R.units().forEach(({ u }) => { u.max = Math.max(u.max, 400); u.hp = u.max; }); R.render(); });
    const press = async (id) => { await tough(); const pre = await p.evaluate((id) => { const R = window.__rb, say = [...document.querySelectorAll('#' + (id === 'btnRotate' ? 'ocRot' : 'ocStay') + ' [data-say]')].map((e) => e.dataset.say); const ents = R.units().filter((x) => x.r === 1 && x.u.entry && x.u.entry.atk).map((x) => ({ n: x.u.name, atk: x.u.entry.atk })); return { say, ents, c: window.__rbChg().charge, turn: R.turn }; }, id);
      await p.evaluate((id) => document.getElementById(id).click(), id);
      for (let i = 0; i < 400; i++) { const q = await p.evaluate(() => ({ ph: window.__rb.phase, t: window.__rb.turn })); if (q.ph === 'choose' && q.t !== pre.turn) break; if (q.ph === 'over') break; await p.waitForTimeout(40); }
      await p.waitForTimeout(150);
      const post = await p.evaluate(() => ({ hp: window.__rb.enemy.hp, c: window.__rbChg().charge, log: window.__rb.log.slice(-12).join(' ') }));
      await p.evaluate(() => { const t = document.getElementById('tip'); if (t && !t.hidden) document.getElementById('tipOk').click(); });
      return { pre, post }; };
    const seq = [];
    // 溜め0で回す → 1回ためて回す → 2回 → 3回 → 4回（最大で止まる）
    for (const k of [0, 1, 2, 3]) {
      for (let i = 0; i < k; i++) { const r = await press('btnStay'); seq.push({ k: 'stay', before: r.pre.c, after: r.post.c }); }
      const sr = await p.evaluate(() => (document.querySelector('#ocStay .oc-chg b') || {}).textContent);
      const rr = await p.evaluate(() => (document.querySelector('#ocRot .oc-chg b') || {}).textContent);
      const r = await press('btnRotate');
      const fm = r.pre.say.map((x) => x.match(/^敵 HP (\d+)から(\d+)/)).find(Boolean);
      seq.push({ k: 'rot', at: r.pre.c, after: r.post.c, fc: fm ? +fm[2] : null, real: r.post.hp, rows: [sr, rr], ents: r.pre.ents.map((e) => e.n + ':' + e.atk + '→' + Math.ceil(e.atk * (1 + 0.5 * r.pre.c))), log: (r.post.log.match(/溜め\d+を放った[^。]*。/) || [''])[0] });
    }
    for (let i = 0; i < 4; i++) { const r = await press('btnStay'); seq.push({ k: 'stay', before: r.pre.c, after: r.post.c }); }
    const rots = seq.filter((x) => x.k === 'rot'), stays = seq.filter((x) => x.k === 'stay');
    ok(stays.every((x) => x.after === Math.min(3, x.before + 1)) && stays[stays.length - 1].after === 3 && rots.every((x) => x.after === 0), '2 「回さない」で+1・最大3、回すと0 ' + JSON.stringify(seq.map((x) => x.k === 'rot' ? 'R' + x.at + '→' + x.after : 'S' + x.before + '→' + x.after)));
    ok(rots.map((x) => x.at).join() === '0,1,2,3' && rots.every((x) => x.fc != null && x.fc === x.real), '3 溜め0〜3で回したときの予告と実際の敵のHPが一致 ' + JSON.stringify(rots.map((x) => ({ 溜め: x.at, 予告: x.fc, 実際: x.real, 突入: x.ents }))));
    ok(rots.every((x) => x.rows[0] === (x.at >= 3 ? '3 最大' : x.at + '→' + (x.at + 1)) && x.rows[1] === (x.at ? '一撃+' + 25 * x.at + '%' : 'なし')) && rots.filter((x) => x.at).every((x) => /溜め\d+を放った/.test(x.log)), '4 予告の行（回さない／回す）とログ ' + JSON.stringify(rots.map((x) => x.rows)));
    // 5 次の戦闘で0・保存の分離
    await p.evaluate(() => { const R = window.__rb; R.enemy.hp = 1; R.render(); });
    await press('btnStay').catch(() => {});
    await p.evaluate(() => { const R = window.__rb; document.getElementById('result') && (document.getElementById('result').hidden = true); R.toPrepForTest(); });
    await p.waitForTimeout(600); await p.click('#btnStart').catch(() => {}); await waitChoose(p);
    const nx = await p.evaluate(() => ({ c: window.__rbChg().charge, keys: Object.keys(localStorage) }));
    ok(nx.c === 0, '5 次の戦闘の始めは溜め0 ' + nx.c);
    ok(nx.keys.length > 0 && nx.keys.every((k) => !/^chg:/.test(k)) && nx.keys.includes('rb-exp'), '5 保存の名前は以前のまま（「chg:」なし） ' + JSON.stringify(nx.keys.slice(0, 6)));
    ok(errs.length === 0, '7 ページのエラーなし ' + errs.slice(0, 2).join(' / '));
    await ctx.close();
  }
  // ---- 6 3つの幅
  for (const [W, H] of [[320, 568], [375, 667], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    await p.goto(BASE); await toBattle(p);
    const a = await p.evaluate(SNAP);
    await p.click('#btnStart'); await waitChoose(p);
    await p.evaluate(() => document.getElementById('btnStay').click()); await waitChoose(p);
    const c = await p.evaluate(SNAP);
    const moved = Object.keys(a).filter((k) => c[k] && JSON.stringify(a[k]) !== JSON.stringify(c[k]));
    const ov = await p.evaluate(() => { const m = document.querySelector('#board .rail.r0 .chg'); if (!m) return { none: true }; const R = (e) => e.getBoundingClientRect(), r = R(m), rail = R(m.closest('.rail'));
      const hit = (q) => Math.min(r.right, q.right) - Math.max(r.left, q.left) > 0 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 0;
      const bad = [...document.querySelectorAll('#board .tok .disc, #board .tok .inc, #board .tok .dm, #btnRotate, #btnStay, #board .rail.r0 > svg, #board .rail.r0:not(.chg-tight) > em')].filter((e) => e.offsetParent !== null && hit(R(e))).map((e) => e.id || (e.className && e.className.baseVal != null ? 'svg' : e.className) || e.tagName);
      return { bad, inRail: r.left >= rail.left - 1 && r.right <= rail.right + 1 && r.top >= rail.top - 1 && r.bottom <= rail.bottom + 1, val: m.querySelector('b').textContent };
    });
    await p.screenshot({ path: path.join(__dirname, 'out', 'v51053_' + W + '.png') });
    ok(!ov.none && ov.inRail && ov.bad.length === 0 && ov.val === '1', W + '×' + H + ' 6 溜めの目盛りは攻撃列の左の帯の中で、顔・数字・ボタンに重ならない ' + JSON.stringify(ov));
    ok(moved.length === 0, W + '×' + H + ' 6 陣立て→判断の場面で盤面が動かない ' + moved.slice(0, 3).map((k) => k + JSON.stringify(a[k]) + '→' + JSON.stringify(c[k])).join(' '));
    await ctx.close();
  }
  // ---- 7 ?charge を付けても同じ
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE + '?charge'); await toBattle(p); await p.click('#btnStart'); await waitChoose(p);
    const r = await p.evaluate(() => ({ chg: !!document.querySelector('#board .chg') && !!document.querySelector('.oc-chg'), hook: typeof window.__rbChg, pips: document.querySelectorAll('#rotMeter .pips i').length, keys: Object.keys(localStorage).filter((k) => /^chg:/.test(k)).length }));
    ok(r.chg && r.hook === 'function' && r.pips === 0 && r.keys === 0, '7 ?charge を付けても同じ（溜めあり・気力の●なし・保存の名前もそのまま） ' + JSON.stringify(r));
    ok(errs.length === 0, '7 ページのエラーなし（?charge） ' + errs.slice(0, 2).join(' / '));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'NG ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
