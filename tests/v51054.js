// v5.10.54：溜めを本番に・戦闘後の回復 30→20%・魔女ネムリの攻撃補助を魔法の動きで見せる
//  1 魔女が補助列から攻撃補助をするとき、「攻」の印（.fly.atk）は出ず、紫の陣（.hcirc.arc）と紫の光の玉（.hlight.arc）が出て、ネムリは魔法の動き（0.7秒）
//  2 攻撃補助の量は以前と同じ（攻撃のダメージに atkSup が乗る）
//  3 動きを減らす設定：陣も玉も出さず、補助は乗る
//  4 戦闘後の回復は 20%（EXP.afterHeal）。勝ったあとの文も「最大HPの20%」。ページのエラーなし
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  async function playerAttack(u, r, c) {', '  window.__pa = (u, r, c) => playerAttack(u, r, c);\n  async function playerAttack(u, r, c) {');
const HOOK = () => {
  window.__ev = []; const push = (o) => { o.t = performance.now(); window.__ev.push(o); };
  const mo = () => new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && typeof n.className === 'string' && /\b(fly|hcirc|hlight)\b/.test(n.className)) push({ k: n.className }); })
    .observe(document.documentElement, { childList: true, subtree: true });
  if (document.documentElement) mo(); else document.addEventListener('DOMContentLoaded', mo);
  const oa = Element.prototype.animate;
  Element.prototype.animate = function (kf, opt) { try { if (this.closest && this.closest('svg.mimu') && opt && (opt.duration === 700 || opt.duration === 900)) push({ k: 'mimu' + opt.duration }); } catch (e) { /* */ } return oa.call(this, kf, opt); };
};
async function setup(b, rm) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: rm ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(HOOK);
  await ctx.addInitScript(() => { try { localStorage.setItem('rb-exp', JSON.stringify({ runs: 1, best: 6 })); } catch (e) { /* */ } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(testPage({ html: s, name: 't51054' + (rm ? 'r' : '') + '.html' })); await p.waitForTimeout(500); await p.click('#cover'); await p.waitForTimeout(400); await p.click('#begin'); await p.waitForTimeout(1000);
  await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.waitForTimeout(1200);
  for (let i = 0; i < 4; i++) { if (await p.evaluate(() => !!(window.__rb.run && window.__rb.run.map))) break; await p.evaluate(() => { const g = document.getElementById('rvGo'); if (g && g.getBoundingClientRect().width > 0) g.click(); else { const c = document.querySelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); if (c) c.click(); } }); await p.waitForTimeout(900); }
  await p.evaluate(() => { const R = window.__rb; const ids = Object.keys(R.run.map).filter((id) => R.run.map[id].foe && R.routeChoice(id).type === 'battle'); const id = ids[1]; const c = R.routeChoice(id); R.run.node = c.step - 1; R.run.enemy = R.expEnemy(c.step, c.variant, R.run.map[id].foe); document.getElementById('runv').hidden = true; R.toPrepForTest(); });
  await p.waitForTimeout(1500);
  return { p, ctx, errs };
}
async function sup(p) {
  return p.evaluate(async () => {
    const R = window.__rb, g = R.grid, all = []; for (let r = 0; r < 3; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c]) all.push(g[r][c]);
    const w = all.find((u) => u.id === 'witch'); if (!w) return { none: true };
    const o = all.filter((u) => u !== w); for (let r = 0; r < 3; r++) for (let c = 0; c < g[r].length; c++) g[r][c] = null;
    g[1][0] = w; g[0][0] = o[0]; g[0][1] = o[1]; g[2][1] = o[2] || null; w.atkReady = true; const as = w.atkSup; R.enemy.hp = 900; R.render();
    const hp0 = R.enemy.hp, t0 = performance.now(); window.__ev = [];
    await window.__pa(o[0], 0, 0);
    const ev = window.__ev.map((e) => ({ k: e.k, t: e.t - t0 }));
    return { as, dealt: hp0 - R.enemy.hp, atk: o[0].atk, ready: w.atkReady, ev };
  });
}
(async () => {
  const b = await launch({ files: true });
  const A = await setup(b, false), p = A.p;
  const r = await sup(p);
  if (r.none) ok(false, '1 魔女がいない');
  else {
    const k = (re) => r.ev.filter((e) => re.test(e.k));
    ok(k(/\bfly\b/).length === 0 && k(/hcirc.*arc|arc.*hcirc/).length >= 1 && k(/hlight.*arc/).length >= 1 && k(/mimu700/).length >= 1, '1 「攻」の印は出ず、紫の陣・紫の光の玉・ネムリの魔法の動き ' + JSON.stringify({ fly: k(/\bfly\b/).length, circ: k(/hcirc/).length, light: k(/hlight/).length, mimu: k(/mimu700/).length }));
    ok(r.as > 0 && r.ready === false && r.dealt >= r.as, '2 攻撃補助は乗る（補助 ' + r.as + '・与えたダメージ ' + r.dealt + '・攻撃 ' + r.atk + '）');
  }
  const B = await setup(b, true), rr = await sup(B.p);
  ok(!rr.none && rr.ev.filter((e) => /hcirc|hlight|fly/.test(e.k)).length === 0 && rr.ready === false, '3 動きを減らす設定：陣も玉も出さず補助は乗る ' + JSON.stringify([rr.ev.length, rr.dealt]));
  const h = await p.evaluate(() => { const s = document.documentElement.outerHTML; const m = s.match(/afterHeal: ([0-9.]+), variantRate/); return m ? +m[1] : null; });
  ok(h === 0.2, '4 戦闘後の回復は20% ' + h);
  ok(A.errs.length === 0 && B.errs.length === 0, '4 ページのエラーなし ' + A.errs.concat(B.errs).slice(0, 2).join(' / '));
  await b.close();
  console.log(fails ? 'NG ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
