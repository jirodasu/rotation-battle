// v5.10.49：大技のカウントダウンを「鬼火」の絵に・回復列の列回復を祈りと光の玉で見せる
//  1 大技までの印：鬼火の絵（svg）・数字・「大技まで」の帯。帯は12px以上で、印の中に収まる。金の丸の背景は出ない
//  2 列回復：「回」の印（.fly.heal）は出ない。足もとの陣（.hcirc）と光の玉（.hlight）が出て、神官は祝福の動き
//  3 光の玉が届いてから HP が増える。回復の量は以前と同じ（神官の heal の値）
//  4 動きを減らす設定：陣も玉も出さず、すぐに回復する。ページのエラーなし
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  async function healPhase() {', '  window.__hp = () => healPhase(); window.__cd = (n) => cdIco(n);\n  async function healPhase() {');
const HOOK = () => {
  window.__ev = []; const push = (o) => { o.t = performance.now(); window.__ev.push(o); };
  const mo = () => new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && typeof n.className === 'string' && /\b(fly|hcirc|hlight)\b/.test(n.className)) push({ k: n.className }); })
    .observe(document.documentElement, { childList: true, subtree: true });
  if (document.documentElement) mo(); else document.addEventListener('DOMContentLoaded', mo);
  const oa = Element.prototype.animate;
  Element.prototype.animate = function (kf, opt) { try { if (this.closest && this.closest('svg.mimu') && opt && opt.duration === 900) push({ k: 'mimu900' }); } catch (e) { /* */ } return oa.call(this, kf, opt); };
};
async function setup(b, rm) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: rm ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(HOOK);
  await ctx.addInitScript(() => { try { localStorage.setItem('rb-exp', JSON.stringify({ runs: 1, best: 6 })); } catch (e) { /* */ } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(testPage({ html: s, name: 't51049' + (rm ? 'r' : '') + '.html' })); await p.waitForTimeout(500); await p.click('#cover'); await p.waitForTimeout(400); await p.click('#begin'); await p.waitForTimeout(1000);
  await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.waitForTimeout(1200);
  for (let i = 0; i < 4; i++) { if (await p.evaluate(() => !!(window.__rb.run && window.__rb.run.map))) break; await p.evaluate(() => { const g = document.getElementById('rvGo'); if (g && g.getBoundingClientRect().width > 0) g.click(); else { const c = document.querySelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); if (c) c.click(); } }); await p.waitForTimeout(900); }
  await p.evaluate(() => { const R = window.__rb; const ids = Object.keys(R.run.map).filter((id) => R.run.map[id].foe && R.routeChoice(id).type === 'battle'); const id = ids[1]; const c = R.routeChoice(id); R.run.node = c.step - 1; R.run.enemy = R.expEnemy(c.step, c.variant, R.run.map[id].foe); document.getElementById('runv').hidden = true; R.toPrepForTest(); });
  await p.waitForTimeout(1500);
  return { p, ctx, errs };
}
async function heal(p) {
  return p.evaluate(async () => {
    const g = window.__rb.grid, all = []; for (let r = 0; r < 3; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c]) all.push(g[r][c]);
    const h = all.find((u) => u.id === 'cleric'); if (!h) return { none: true };
    const o = all.filter((u) => u !== h); for (let r = 0; r < 3; r++) for (let c = 0; c < g[r].length; c++) g[r][c] = null;
    g[2][0] = h; g[2][1] = o[0]; g[0][0] = o[1]; g[0][1] = o[2]; h.hp = h.max; o[0].hp = o[0].max - 20;
    const hp0 = o[0].hp, t0 = performance.now(); window.__ev = [];
    const seen = []; const iv = setInterval(() => seen.push({ t: performance.now() - t0, hp: o[0].hp }), 20);
    await window.__hp(); clearInterval(iv);
    const ev = window.__ev.map((e) => ({ k: e.k, t: e.t - t0 })), up = seen.find((x) => x.hp > hp0 + (o[0].rest || 0));   // 休む分（すぐ）のあとの、列回復の分
    return { heal: h.heal, rest: o[0].rest, gain: o[0].hp - hp0, ev, upAt: up ? up.t : null };
  });
}
(async () => {
  const b = await launch({ files: true });
  const A = await setup(b, false), p = A.p;
  // 1
  const ic = await p.evaluate(() => {
    const t = document.getElementById('ticket'), keep = t.innerHTML; t.insertAdjacentHTML('afterbegin', window.__cd(2));
    const e = t.querySelector('.t-cd'), r = (x) => x.getBoundingClientRect(), sm = e.querySelector('small'), cs = getComputedStyle(e);
    const o = { svg: !!e.querySelector('svg path'), n: e.querySelector('b').textContent, sm: sm.textContent, fs: parseFloat(getComputedStyle(sm).fontSize), bg: cs.backgroundImage, ico: r(e), s: r(sm) };
    t.innerHTML = keep; return o;
  });
  ok(ic.svg && ic.n === '2' && ic.sm === '大技まで' && ic.bg === 'none', '1 鬼火の絵・数字・「大技まで」（金の丸の背景なし） ' + JSON.stringify([ic.svg, ic.n, ic.bg]));
  ok(ic.fs >= 12 && ic.s.left >= ic.ico.left - 1 && ic.s.right <= ic.ico.right + 1 && ic.s.bottom <= ic.ico.bottom + 1, '1 帯は12px以上で印の中 ' + JSON.stringify([ic.fs, Math.round(ic.s.left), Math.round(ic.s.right), Math.round(ic.ico.left), Math.round(ic.ico.right)]));
  // 2・3
  const h = await heal(p);
  if (h.none) ok(false, '2 神官がいない');
  else {
    const k = (re) => h.ev.filter((e) => re.test(e.k));
    ok(k(/\bfly\b/).length === 0 && k(/hcirc/).length >= 1 && k(/hlight/).length >= 1 && k(/mimu900/).length >= 1, '2 「回」の印は出ず、陣・光の玉・祝福の動き ' + JSON.stringify({ fly: k(/\bfly\b/).length, circ: k(/hcirc/).length, light: k(/hlight/).length, mimu: k(/mimu900/).length }));
    const lt = k(/hlight/)[0];
    ok(h.upAt != null && lt && h.upAt >= lt.t + 380, '3 光の玉が届いてからHPが増える（玉 ' + (lt && Math.round(lt.t)) + 'ms → HP ' + Math.round(h.upAt) + 'ms）');
    ok(h.gain === h.rest + h.heal, '3 回復の量は休む＋列回復で以前と同じ ' + h.gain + '＝' + h.rest + '＋' + h.heal);
  }
  // 4
  const B = await setup(b, true), hr = await heal(B.p);
  ok(!hr.none && hr.ev.filter((e) => /hcirc|hlight|fly/.test(e.k)).length === 0 && hr.gain === hr.rest + hr.heal, '4 動きを減らす設定：陣も玉も出さずに回復 ' + JSON.stringify([hr.ev.length, hr.gain]));
  ok(A.errs.length === 0 && B.errs.length === 0, '4 ページのエラーなし ' + A.errs.concat(B.errs).slice(0, 2).join(' / '));
  await b.close();
  console.log(fails ? 'NG ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
