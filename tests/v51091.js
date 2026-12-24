// v5.10.91 音に合わせた動き・補助の固有の動き・戦士とアーチャーの補助と騎士の攻撃補助をなくす
// 合格の基準（測る前に決めたもの）：
//  1 補助の数字：戦士 0/0・騎士 0/8・サムライ 5/0・魔女 7/7・神官 0/5・僧侶 2/2・アーチャー 0/0
//  2 前の版の保存（遠征の途中・戦闘の途中）から再開しても、なくした補助は0になる
//  3 補助の固有の見せ方：サムライ・僧侶＝クナイ3本、騎士＝大盾、僧侶＝気の壁、魔女＝魔法の盾、神官＝金の魔法の盾。それぞれ1回の補助で出て、2秒で全部消える（残りかすなし）
//  4 結果は変わらない：動きあり・×2・動きを減らす・演出を飛ばす で、同じ戦闘の敵HPと仲間のHPが全部同じ。動きを減らす・飛ばすでは固有の見せ方は出ない
//  5 音は動きの瞬間に鳴る：防御の音は盾が出たあと、ダメージの音はその0.12秒以上あと。溜めを放つ音は攻撃の音の0.2秒以上前
//  6 ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const base = testPage({ name: 't51091.html' });
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1, whirl5: 1, einfo: 1, highhp: 1, sup17: 1, entry26: 1 });
const errs = [];
async function open(b, o) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: o.rm ? 'reduce' : 'no-preference' }); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(([t, f]) => { try { localStorage.setItem('rb-tips', t); ['rb-swapdemo', 'rb-story', 'rb-story2', 'rb-firstmap'].forEach((k) => localStorage.setItem(k, '1')); if (f) localStorage.setItem('rb-fast', '1'); } catch (e) { /* */ } }, [TIPS, o.fast]);
  await p.goto(base + (o.q || '?qa&ch=1&loc=2&foe=statue&v=none&depth=1')); await p.waitForTimeout(1500); return { ctx, p };
}
// sup：補助列の2人。前は戦士とサムライ。敵は前列全員を1回なぎはらうだけ
async function fight(b, sup, o) {
  const { ctx, p } = await open(b, o);
  await p.click('#btnStart'); await p.waitForSelector('#btnStay:not([hidden])', { timeout: 60000 });
  await p.evaluate((sup) => {
    const R = window.__rb, g = R.grid; g.forEach((r) => r.fill(null));
    const mk = (id, r, c) => { const m = R.newMember(id, 25); m.uid = 'T' + r + c; m.trait = null; R.applyAge(m, true); m.atkReady = m.defReady = true; g[r][c] = m; };
    mk('warrior', 0, 0); mk('samurai', 0, 1); mk(sup[0], 1, 0); mk(sup[1], 1, 1);
    const E = R.enemy; E.hp = E.max = 400; E.def = 1; E.spd = 1; E.pattern = [Object.assign({}, E.pattern[0], { dmg: 12, pierce: false })]; R.render();
    window.__cls = {}; window.__snd = [];
    new MutationObserver((l) => l.forEach((x) => x.addedNodes.forEach((n) => { const c = n.className; if (typeof c === 'string' && /magic-shield|great-shield|ki-wall|kunai/.test(c)) { window.__cls[c] = (window.__cls[c] || 0) + 1; window.__snd.push(['fx', performance.now()]); } }))).observe(document.getElementById('fx'), { childList: true });
    ['guard', 'hurt', 'buff'].forEach((k) => { const f = R.SFX[k]; R.SFX[k] = function (...a) { window.__snd.push([k, performance.now()]); return f.apply(this, a); }; });
  }, sup);
  await p.click('#btnStay');
  if (o.skip) { await p.waitForTimeout(150); await p.evaluate(() => document.getElementById('btnSkip').click()); }
  for (let k = 0; k < 120; k++) { await p.waitForTimeout(150); if (await p.evaluate(() => ['choose', 'over'].includes(window.__rb.phase))) break; }
  await p.waitForTimeout(2100);
  const r = await p.evaluate(() => ({ foe: window.__rb.enemy.hp, us: window.__rb.grid.flat().filter(Boolean).map((u) => u.job + u.hp).join(','), cls: window.__cls, left: document.querySelectorAll('#fx .wfx').length, snd: window.__snd }));
  await ctx.close(); return r;
}
(async () => {
  const b = await launch();
  { const { ctx, p } = await open(b, {});
    const v = await p.evaluate(() => ['warrior', 'knight', 'samurai', 'witch', 'cleric', 'monk', 'archer'].map((id) => { const m = window.__rb.newMember(id, 25); return m.base.atkSup + '/' + m.base.defSup; }).join(' '));
    ok(v === '0/0 0/8 5/0 7/7 0/5 2/2 0/0', '1 補助の数字 ' + v); await ctx.close(); }
  for (const at of ['地図', '戦闘']) {   // 2：保存の中の数字を前の版に戻してから再開
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); ['rb-swapdemo', 'rb-story', 'rb-story2', 'rb-firstmap'].forEach((k) => localStorage.setItem(k, '1')); } catch (e) { /* */ } }, TIPS);
    await p.goto(base); await p.waitForTimeout(500); await p.click('#cover'); await p.waitForTimeout(250); await p.click('#begin'); await p.waitForTimeout(500);
    await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(1300);
    if (at === '戦闘') { if (await p.evaluate(() => window.__rb.phase) === 'prep') await p.click('#btnStart'); await p.waitForSelector('#btnStay:not([hidden])', { timeout: 60000 }); await p.waitForTimeout(500); }
    const old = await p.evaluate(() => { let n = 0; for (const k of Object.keys(localStorage)) { let o; try { o = JSON.parse(localStorage.getItem(k)); } catch (e) { continue; } if (!o || !o.run || !o.run.members) continue; o.run.members.forEach((m) => { if (m.job === 'warrior') { m.atkSup = 1; m.defSup = 2; m.base.atkSup = 1; m.base.defSup = 2; n++; } }); if (o.battle && o.battle.units) Object.values(o.battle.units).forEach((u) => { if ('atkSup' in u || u.job === 'warrior') { if (u.job === 'warrior' || !u.job) { u.atkSup = u.job ? 1 : u.atkSup; u.defSup = u.job ? 2 : u.defSup; } } }); localStorage.setItem(k, JSON.stringify(o)); window.__k = k; window.__v = JSON.stringify(o); } return { n, bat: !!(window.__v && JSON.parse(window.__v).battle) }; });
    await p.evaluate(() => { const v = window.__v, k = window.__k, s = Storage.prototype.setItem; Storage.prototype.setItem = function (a, x) { return s.call(this, a, a === k ? v : x); }; });   // 閉じるときの上書きを防ぐ
    await p.reload(); await p.waitForTimeout(500); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#resume'); await p.waitForTimeout(1200);
    const w = await p.evaluate(() => window.__rb.run.members.filter((m) => m.job === 'warrior').map((m) => [m.atkSup, m.defSup, m.base.atkSup, m.base.defSup].join('/')));
    ok(old.n > 0 && w.length > 0 && w.every((x) => x === '0/0/0/0') && (at !== '戦闘' || old.bat), '2 前の版の保存（' + at + 'の途中）から再開：戦士の補助は0 ' + w.join(' ') + ' ' + JSON.stringify(old)); await ctx.close();
  }
  const WANT = { samurai: { a: 'wfx kunai' }, monk: { a: 'wfx kunai', d: 'wfx ki-wall' }, knight: { d: 'wfx great-shield' }, witch: { d: 'wfx magic-shield' }, cleric: { d: 'wfx magic-shield gold' } };
  for (const sup of [['samurai', 'knight'], ['monk', 'cleric'], ['witch', 'archer']]) {
    const tag = sup.join('＋'), n = await fight(b, sup, {}), want = {};
    sup.forEach((id) => { const W = WANT[id] || {}; if (W.a) want[W.a] = (want[W.a] || 0) + 3; if (W.d) want[W.d] = (want[W.d] || 0) + 1; });
    const got = {}; Object.keys(n.cls).forEach((k) => { const c = k.replace(' stuck', ''); got[c] = (got[c] || 0) + n.cls[k]; });
    ok(JSON.stringify(Object.entries(got).sort()) === JSON.stringify(Object.entries(want).sort()) && n.left === 0, '3 ' + tag + '：固有の見せ方が出て、消える ' + JSON.stringify(got) + ' 残り' + n.left);
    const gi = n.snd.findIndex((x) => x[0] === 'guard'), g = n.snd[gi], h = n.snd.slice(gi).find((x) => x[0] === 'hurt'), f = n.snd.slice(0, gi).reverse().find((x) => x[0] === 'fx');
    ok(g && h && f && g[1] > f[1] && h[1] - g[1] >= 120, '5 ' + tag + '：盾が出てから防御の音、そのあとダメージの音 +' + Math.round(h[1] - g[1]) + 'ms');
    for (const [k, o] of [['×2', { fast: true }], ['動きを減らす', { rm: true }], ['飛ばす', { skip: true }]]) {
      const r = await fight(b, sup, o); ok(r.foe === n.foe && r.us === n.us && (o.fast ? Object.keys(r.cls).length > 0 : Object.keys(r.cls).length === 0) && r.left === 0, '4 ' + tag + '・' + k + '：結果が同じ 敵' + r.foe + '（' + n.foe + '） ' + r.us + ' ' + Object.keys(r.cls).length + '種');
    }
  }
  { const { ctx, p } = await open(b, {});   // 5：溜めを放つ
    await p.click('#btnStart'); await p.waitForSelector('#btnStay:not([hidden])', { timeout: 60000 });
    await p.evaluate(() => { const R = window.__rb, E = R.enemy; E.hp = E.max = 900; E.pattern = [Object.assign({}, E.pattern[0], { dmg: 1 })]; R.units(R.grid).forEach(({ u }) => { u.hp = u.max; }); window.__s = []; ['combo', 'attack', 'entryHit'].forEach((k) => { const f = R.SFX[k]; R.SFX[k] = function (...a) { window.__s.push([k, performance.now() + (k === 'entryHit' ? (a[1] || 0) * 1000 : 0), !!a[1]]); return f.apply(this, a); }; }); });
    for (const x of ['Stay', 'Rotate', 'Rotate', 'Rotate']) { await p.evaluate(() => window.__rb.setGauge(9)); await p.click('#btn' + x); await p.waitForTimeout(400); for (let k = 0; k < 80; k++) { await p.waitForTimeout(200); if (await p.evaluate(() => window.__rb.phase) === 'choose') break; } }
    const s = await p.evaluate(() => window.__s), i = s.findIndex((x) => x[0] === 'combo' && x[2]), nx = s.slice(i + 1).find((x) => x[0] !== 'combo');
    ok(i >= 0 && nx && nx[1] - s[i][1] >= 200, '5 溜めを放つ音は、攻撃の音の ' + (nx ? Math.round(nx[1] - s[i][1]) : '—') + 'ms 前'); await ctx.close(); }
  ok(!errs.length, '6 ページのエラーなし ' + errs.slice(0, 3).join(' / '));
  await b.close(); console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
